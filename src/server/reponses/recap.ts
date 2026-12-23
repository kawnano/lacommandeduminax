import "server-only";
import { and, eq, inArray } from "drizzle-orm";
import type { Id, Phase, RecapDTO, RecapResumeDTO, Valeur } from "@/lib/types";
import { edition, proposition, recapPrive, reponseSignee, resultat } from "../../../db/schema";
import { figurineDuCompte } from "@/lib/figurines";
import { ErreurAcces } from "../acces";
import { prenomsBande } from "../bande";
import * as awards from "../awards/editions";
import { clesEdition } from "../chiffrement";
import { db } from "../db";
import { calculerRecap } from "../regles/recap";
import { phaseAtteinte } from "../regles/phases";
import type { CompteConnecte } from "../session";
import { lireRecapPrive } from "./recap-prive";
import { enCandidats, mesDonnees, nommesEdition, palmaresEdition, versValeurs } from "./service";

type LigneEdition = typeof edition.$inferSelect;

/** Mon récap d'une édition du site (dès les propositions). Les accès sont vérifiés par l'appelant. */
export async function recapPourCompte(e: LigneEdition, compte: CompteConnecte, groupeId: Id): Promise<RecapDTO> {
  const phase = e.phase as Phase;
  if (e.origine !== "site" || !phaseAtteinte(phase, "propositions")) throw new ErreurAcces("MAUVAISE_PHASE", "Pas encore de récap pour cette édition.");
  const [questions, participants] = await Promise.all([awards.questionsEdition(e), awards.participantsGroupe(groupeId)]);
  const d = await mesDonnees(e, compte.id, questions);
  // Après la fin du vote, mes réponses secrètes viennent de ma copie privée.
  if (phaseAtteinte(phase, "ceremonie")) {
    for (const [id, v] of Object.entries(await lireRecapPrive(clesEdition(e.id), e.id, compte.id))) if (!d.reponses.has(id)) d.reponses.set(id, v);
  }
  const valeurs = await versValeurs([...d.reponses.values()]);
  const mesReponses: Record<Id, Valeur> = Object.fromEntries([...d.reponses.keys()].map((id, i) => [id, valeurs[i]]));

  const categories = questions.filter((q) => q.type === "categorie").map((q) => q.id);
  const noteQ = questions.find((q) => q.type === "note");
  const [props, notesSignees, notesTotaux, nommes, gagnants] = await Promise.all([
    categories.length ? db().select().from(proposition).where(inArray(proposition.questionId, categories)) : [],
    noteQ ? db().select({ valeur: reponseSignee.valeur }).from(reponseSignee).where(eq(reponseSignee.questionId, noteQ.id)) : [],
    noteQ ? db().select({ libelle: resultat.libelle, nb: resultat.nb }).from(resultat).where(eq(resultat.questionId, noteQ.id)) : [],
    phaseAtteinte(phase, "nominations") ? nommesEdition(questions) : null,
    phase === "publiee" && categories.length
      ? db().select({ q: resultat.questionId, cle: resultat.candidatCle }).from(resultat).where(and(inArray(resultat.questionId, categories), eq(resultat.rang, 1)))
      : null,
  ]);

  const autresPropositions = new Map<Id, Map<string, number>>();
  const autres = new Set<Id>();
  const parCompte = new Map<Id, Map<Id, Set<string>>>();
  for (const p of props) {
    if (p.compteId === compte.id) continue;
    autres.add(p.compteId);
    const parCle = autresPropositions.get(p.questionId) ?? new Map<string, number>();
    parCle.set(p.candidatCle, (parCle.get(p.candidatCle) ?? 0) + 1);
    autresPropositions.set(p.questionId, parCle);
    const duCompte = parCompte.get(p.compteId) ?? new Map<Id, Set<string>>();
    duCompte.set(p.questionId, (duCompte.get(p.questionId) ?? new Set<string>()).add(p.candidatCle));
    parCompte.set(p.compteId, duCompte);
  }
  // La musique du récap : les sons les plus proposés de l'édition (tout le monde, sans les noms).
  const sonQ = questions.find((q) => q.type === "categorie" && q.source === "son");
  const sons = new Map<string, number>();
  for (const p of props) if (p.questionId === sonQ?.id) sons.set(p.candidatCle, (sons.get(p.candidatCle) ?? 0) + 1);
  const meilleursSons = [...sons.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([cle]) => cle);
  const [sonsBande, palmares] = await Promise.all([
    sonQ && meilleursSons.length ? enCandidats(new Map([[sonQ.id, meilleursSons]])).then((c) => c[sonQ.id] ?? []) : [],
    phase === "publiee" ? palmaresEdition(e) : null,
  ]);
  // Les notes : signées pendant l'édition ; sinon les totaux de la fin du vote (note secrète).
  const notes = notesSignees.length
    ? notesSignees.flatMap((n) => ((n.valeur as { type: string; note?: number }).type === "note" ? [(n.valeur as { note: number }).note] : []))
    : notesTotaux.flatMap((t) => Array.from({ length: t.nb ?? 0 }, () => Number(t.libelle)));

  const membre = participants.find((m) => m.compteId === compte.id) ?? { compteId: compte.id, nomAffiche: compte.nomAffiche, figurine: figurineDuCompte(prenomsBande(), null, compte.identifiant) };
  const ensembles = (m: Map<Id, string[]>) => new Map([...m.entries()].map(([id, cles]) => [id, new Set(cles)]));
  const parGagnant = new Map<Id, string[]>();
  for (const g of gagnants ?? []) if (g.cle) parGagnant.set(g.q, [...(parGagnant.get(g.q) ?? []), g.cle]);

  return calculerRecap(
    {
      edition: awards.resumeEdition(e),
      membre,
      questions,
      mesPropositions: await enCandidats(d.propositions),
      mesReponses,
      autresPropositions,
      participants: autres.size,
      notes,
      nommes: nommes ? ensembles(nommes) : null,
      gagnants: gagnants ? ensembles(parGagnant) : null,
      palmares,
      parCompte,
      sonsBande,
    },
    participants,
  );
}

/** Les éditions du site où j'ai répondu à quelque chose : une ligne par récap, la plus récente d'abord. */
export async function mesRecaps(compte: CompteConnecte, groupeId: Id): Promise<RecapResumeDTO[]> {
  const editions = (await db().select().from(edition).where(and(eq(edition.groupeId, groupeId), eq(edition.origine, "site"))))
    .filter((e) => phaseAtteinte(e.phase as Phase, "propositions"))
    .sort((a, b) => b.numero - a.numero);
  const liste: RecapResumeDTO[] = [];
  for (const e of editions) {
    const questions = await awards.questionsEdition(e);
    const ids = questions.map((q) => q.id);
    if (!ids.length) continue;
    const [trace] = await db()
      .select({ q: proposition.questionId })
      .from(proposition)
      .where(and(eq(proposition.compteId, compte.id), inArray(proposition.questionId, ids)))
      .limit(1);
    let repondu = Boolean(trace);
    if (!repondu) {
      const [signee] = await db()
        .select({ q: reponseSignee.questionId })
        .from(reponseSignee)
        .where(and(eq(reponseSignee.compteId, compte.id), inArray(reponseSignee.questionId, ids)))
        .limit(1);
      const [prive] = await db()
        .select({ e: recapPrive.editionId })
        .from(recapPrive)
        .where(and(eq(recapPrive.editionId, e.id), eq(recapPrive.compteId, compte.id)))
        .limit(1);
      repondu = Boolean(signee || prive);
    }
    if (!repondu && !phaseAtteinte(e.phase as Phase, "ceremonie")) repondu = (await mesDonnees(e, compte.id, questions)).reponses.size > 0;
    if (repondu) liste.push({ editionId: e.id, nom: e.nom, annee: e.annee, numero: e.numero });
  }
  return liste;
}

