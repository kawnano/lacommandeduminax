import "server-only";
import { and, asc, eq, inArray } from "drizzle-orm";
import type {
  CalendrierDTO,
  CandidatDTO,
  CandidatEntree,
  EditionDTO,
  EditionResumeDTO,
  Id,
  PalmaresDTO,
  ParticipationDTO,
  Phase,
  PropositionsCategorieDTO,
  PropositionsDTO,
  QuestionDTO,
  Resultat,
  ResultatQuestionDTO,
  Valeur,
  ValeurEntree,
} from "@/lib/types";
import { edition, nomme, proposition, question, reponseSecrete, reponseSignee, resultat } from "../../../db/schema";
import { garderRecapsPrives } from "./recap-prive";
import { ErreurAcces } from "../acces";
import * as awards from "../awards/editions";
import { chiffrer, cleRangement, clesEdition, dechiffrer, empreintesEgales, type ClesEdition } from "../chiffrement";
import { avecSurnoms } from "@/lib/bande";
import { db } from "../db";
import { fichierDe, medias } from "../fichiers/service";
import { calculerClassement } from "../regles/classement";
import { calculerNommes, compterPropositions, NB_NOMMES } from "../regles/nommes";
import { peutPasserA, peutRevenirA, phaseAtteinte } from "../regles/phases";
import { echec, ok } from "../resultat";
import type { CompteConnecte } from "../session";
import { candidatsParCles, libelleCandidat, resoudreCandidats, sourceAccepte } from "./candidats";

/**
 * Propositions, nominations, votes et réponses d'une édition, puis la fin du vote (B4).
 * Les accès (session, membre, administrateur) sont vérifiés par les lectures et actions qui appellent.
 */

type LigneEdition = typeof edition.$inferSelect;
type LigneQuestion = typeof question.$inferSelect;
type Transaction = Parameters<Parameters<ReturnType<typeof db>["transaction"]>[0]>[0];

/** Forme gardée en base (signée en clair, secrète chiffrée). Les candidats sont gardés par leur clé. */
export type Stockee =
  | { type: "vote"; cles: string[] }
  | { type: "oeuvre"; cles: string[] }
  | { type: "note"; note: number }
  | { type: "mot"; texte: string }
  | { type: "choix"; option: string }
  | { type: "choix_multiple"; options: string[] }
  | { type: "membre"; compteId: Id; texte?: string }
  | { type: "moment"; texte?: string; fichierId?: Id };

// --- Clés et verrous ------------------------------------------------------------------

/** Clés de l'édition ; refuse tout si la clé du serveur a changé depuis l'ouverture. */
function clesVerifiees(e: LigneEdition): ClesEdition {
  const cles = clesEdition(e.id);
  if (e.empreinteCle && !empreintesEgales(e.empreinteCle, cles.empreinte)) {
    throw new ErreurAcces("MAUVAISE_PHASE", "La clé des réponses a changé : réponses bloquées. Préviens l'administrateur.");
  }
  return cles;
}

/** Question et édition, l'édition verrouillée le temps de la transaction (un changement d'étape attend). */
async function questionVerrouillee(tx: Transaction, questionId: Id, groupeId: Id) {
  if (!/^[0-9a-f-]{36}$/.test(questionId)) throw new ErreurAcces("INTROUVABLE", "Question introuvable.");
  const [q] = await tx.select().from(question).where(eq(question.id, questionId));
  if (!q) throw new ErreurAcces("INTROUVABLE", "Question introuvable.");
  const [e] = await tx.select().from(edition).where(eq(edition.id, q.editionId)).for("share");
  if (!e || e.groupeId !== groupeId || e.origine !== "site") throw new ErreurAcces("INTROUVABLE", "Question introuvable.");
  return { q, e };
}

const exigerPhase = (e: LigneEdition, phase: Phase) => {
  if (e.phase !== phase) throw new ErreurAcces("MAUVAISE_PHASE", "Cette étape est fermée.");
};

const contientSoi = (compteId: Id, liste: CandidatDTO[]) => liste.some((c) => c.genre === "membre" && c.membre.compteId === compteId);

// --- Écritures -------------------------------------------------------------------------

/** Remplace mes propositions d'une catégorie (liste vide : tout retirer). */
export async function proposer(compte: CompteConnecte, groupeId: Id, questionId: Id, entrees: CandidatEntree[]): Promise<Resultat<CandidatDTO[]>> {
  return db().transaction(async (tx) => {
    const { q, e } = await questionVerrouillee(tx, questionId, groupeId);
    exigerPhase(e, "propositions");
    if (q.type !== "categorie") return echec("INVALIDE", "Cette question n'est pas une catégorie.");
    if (entrees.length > q.maxChoix) return echec("INVALIDE", `${q.maxChoix} propositions au maximum.`);
    const candidats = await resoudreCandidats(entrees, groupeId);
    if (!candidats) return echec("INVALIDE", "Proposition inconnue ou en double.");
    if (candidats.some((c) => !sourceAccepte(q.source as QuestionDTO["source"], c))) return echec("INVALIDE", "Ce choix ne correspond pas à la catégorie.");
    if (contientSoi(compte.id, candidats)) return echec("INTERDIT", "Pas de vote pour soi.");
    await tx.delete(proposition).where(and(eq(proposition.questionId, q.id), eq(proposition.compteId, compte.id)));
    if (candidats.length) {
      await tx.insert(proposition).values(candidats.map((c, ordre) => ({ questionId: q.id, compteId: compte.id, candidatCle: c.cle, ordre })));
    }
    return ok(candidats);
  });
}

/** Remplace mon vote d'une catégorie : les nommés dans l'ordre du podium (secret, chiffré). */
export async function voter(compte: CompteConnecte, groupeId: Id, questionId: Id, cles: string[]): Promise<Resultat<CandidatDTO[]>> {
  return db().transaction(async (tx) => {
    const { q, e } = await questionVerrouillee(tx, questionId, groupeId);
    exigerPhase(e, "vote");
    if (q.type !== "categorie") return echec("INVALIDE", "Cette question n'est pas une catégorie.");
    if (cles.length > q.maxVote) return echec("INVALIDE", `${q.maxVote} choix au maximum.`);
    if (new Set(cles).size !== cles.length) return echec("INVALIDE", "Choix en double.");
    const nommes = new Set((await tx.select({ cle: nomme.candidatCle }).from(nomme).where(eq(nomme.questionId, q.id))).map((n) => n.cle));
    if (cles.some((c) => !nommes.has(c))) return echec("INVALIDE", "On ne vote que pour les nommés.");
    const candidats = await candidatsParCles(cles);
    if (contientSoi(compte.id, candidats)) return echec("INTERDIT", "Pas de vote pour soi.");
    await ecrireSecret(tx, e, compte.id, q.id, cles.length ? { type: "vote", cles } : null);
    return ok(candidats);
  });
}

async function ecrireSecret(tx: Transaction, e: LigneEdition, compteId: Id, questionId: Id, valeur: Stockee | null) {
  const cles = clesVerifiees(e);
  const cle = cleRangement(cles, compteId, questionId);
  if (valeur === null) {
    await tx.delete(reponseSecrete).where(eq(reponseSecrete.cle, cle));
    return;
  }
  const valeurChiffree = chiffrer(cles, cle, valeur);
  await tx
    .insert(reponseSecrete)
    .values({ cle, questionId, valeurChiffree })
    .onConflictDoUpdate({ target: reponseSecrete.cle, set: { valeurChiffree } });
}

/** Répond à une question qui n'est pas une catégorie ; null efface. Secrète : chiffrée ; sinon signée. */
export async function repondre(compte: CompteConnecte, groupeId: Id, questionId: Id, entree: ValeurEntree | null): Promise<Resultat<Valeur | null>> {
  return db().transaction(async (tx) => {
    const { q, e } = await questionVerrouillee(tx, questionId, groupeId);
    exigerPhase(e, q.etape);
    if (q.type === "categorie") return echec("INVALIDE", "Une catégorie se remplit avec proposer et voter.");
    let stockee: Stockee | null = null;
    if (entree !== null) {
      const v = await valider(q, entree, compte, groupeId);
      if (!v.ok) return v;
      stockee = v.donnees;
    }
    if (q.secrete) {
      await ecrireSecret(tx, e, compte.id, q.id, stockee);
    } else {
      await tx.delete(reponseSignee).where(and(eq(reponseSignee.questionId, q.id), eq(reponseSignee.compteId, compte.id)));
      if (stockee) await tx.insert(reponseSignee).values({ questionId: q.id, compteId: compte.id, valeur: stockee });
    }
    return ok(stockee ? await versValeur(stockee) : null);
  });
}

/** Les options telles qu'on les montre (avec les surnoms des figurines) : c'est ce texte qui est enregistré. */
const optionsAffichees = (q: LigneQuestion) => (q.options ?? []).map((o) => avecSurnoms(o));

async function valider(q: LigneQuestion, entree: ValeurEntree, compte: CompteConnecte, groupeId: Id): Promise<Resultat<Stockee>> {
  if (entree.type !== q.type) return echec("INVALIDE", "Réponse d'un autre type.");
  switch (entree.type) {
    case "oeuvre": {
      if (entree.candidats.length < 1 || entree.candidats.length > q.maxChoix) return echec("INVALIDE", `${q.maxChoix} choix au maximum.`);
      const candidats = await resoudreCandidats(entree.candidats, groupeId);
      if (!candidats || candidats.some((c) => !sourceAccepte(q.source as QuestionDTO["source"], c))) return echec("INVALIDE", "Choix invalide.");
      if (contientSoi(compte.id, candidats)) return echec("INTERDIT", "Pas de vote pour soi.");
      return ok({ type: "oeuvre", cles: candidats.map((c) => c.cle) });
    }
    case "choix":
      return optionsAffichees(q).includes(entree.option) ? ok({ type: "choix", option: entree.option }) : echec("INVALIDE", "Option inconnue.");
    case "choix_multiple": {
      const options = [...new Set(entree.options)];
      const permises = optionsAffichees(q);
      if (!options.length || options.length > q.maxChoix || options.some((o) => !permises.includes(o))) return echec("INVALIDE", "Option inconnue.");
      return ok({ type: "choix_multiple", options });
    }
    case "membre": {
      if (entree.compteId === compte.id) return echec("INTERDIT", "Pas de vote pour soi.");
      const cible = await resoudreCandidats([{ cle: `membre:${entree.compteId}` }], groupeId);
      if (!cible) return echec("INVALIDE", "Membre inconnu.");
      return ok(entree.texte ? { type: "membre", compteId: entree.compteId, texte: entree.texte } : { type: "membre", compteId: entree.compteId });
    }
    case "moment": {
      // La photo ou la vidéo a déjà été envoyée par cette personne (`POST /api/fichiers`).
      const fichier = entree.mediaId ? await fichierDe(entree.mediaId, compte.id) : null;
      if (entree.mediaId && !fichier) return echec("INVALIDE", "Photo ou vidéo introuvable.");
      if (!entree.texte && !fichier) return echec("INVALIDE", "Ajoute une photo, une vidéo ou quelques mots.");
      return ok({ type: "moment", ...(entree.texte ? { texte: entree.texte } : {}), ...(fichier ? { fichierId: fichier.id } : {}) });
    }
    case "note":
      return ok({ type: "note", note: entree.note });
    case "mot":
      return ok({ type: "mot", texte: entree.texte });
  }
}

type ParCle = ReadonlyMap<string, CandidatDTO>;
const clesDe = (s: Stockee) => (s.type === "oeuvre" || s.type === "vote" ? s.cles : []);
const dansLOrdre = (cles: readonly string[], parCle: ParCle) => cles.map((c) => parCle.get(c)).filter((c): c is CandidatDTO => c !== undefined);
const lireCandidats = async (cles: Iterable<string>): Promise<ParCle> => new Map((await candidatsParCles([...new Set(cles)])).map((c) => [c.cle, c]));

/** Met des réponses en forme pour l'écran, dans le même ordre : toutes leurs œuvres en une lecture, toutes leurs photos en une autre. */
export async function versValeurs(liste: readonly Stockee[], dejaLus?: ParCle): Promise<Valeur[]> {
  const fichiers = liste.flatMap((s) => (s.type === "moment" && s.fichierId ? [s.fichierId] : []));
  const [parCle, parFichier] = await Promise.all([dejaLus ?? lireCandidats(liste.flatMap(clesDe)), medias(fichiers)]);
  return liste.map((s): Valeur => {
    if (s.type === "oeuvre" || s.type === "vote") return { type: "oeuvre", candidats: dansLOrdre(s.cles, parCle) };
    if (s.type === "moment") {
      const media = s.fichierId ? parFichier.get(s.fichierId) : undefined;
      return { type: "moment", ...(s.texte ? { texte: s.texte } : {}), ...(media ? { media } : {}) };
    }
    return s;
  });
}

export const versValeur = async (s: Stockee): Promise<Valeur> => (await versValeurs([s]))[0];

// --- Lectures pour un compte ------------------------------------------------------------

export type MesDonnees = {
  propositions: Map<Id, string[]>;
  votes: Map<Id, string[]>;
  reponses: Map<Id, Stockee>;
};

export async function mesDonnees(e: LigneEdition, compteId: Id, questions: QuestionDTO[]): Promise<MesDonnees> {
  const ids = questions.map((q) => q.id);
  const donnees: MesDonnees = { propositions: new Map(), votes: new Map(), reponses: new Map() };
  if (!ids.length) return donnees;
  const [props, signees] = await Promise.all([
    db().select().from(proposition).where(and(inArray(proposition.questionId, ids), eq(proposition.compteId, compteId))).orderBy(asc(proposition.ordre)),
    db().select().from(reponseSignee).where(and(inArray(reponseSignee.questionId, ids), eq(reponseSignee.compteId, compteId))),
  ]);
  for (const p of props) donnees.propositions.set(p.questionId, [...(donnees.propositions.get(p.questionId) ?? []), p.candidatCle]);
  for (const r of signees) donnees.reponses.set(r.questionId, r.valeur as Stockee);
  // Les réponses secrètes n'existent que jusqu'à la fin du vote.
  const secretes = questions.filter((q) => q.secrete);
  if (secretes.length && phaseAtteinte(e.phase as Phase, "propositions") && !phaseAtteinte(e.phase as Phase, "ceremonie")) {
    const cles = clesVerifiees(e);
    const parCle = new Map(secretes.map((q) => [cleRangement(cles, compteId, q.id), q]));
    const lignes = await db().select().from(reponseSecrete).where(inArray(reponseSecrete.cle, [...parCle.keys()]));
    for (const l of lignes) {
      const q = parCle.get(l.cle)!;
      const v = dechiffrer<Stockee>(cles, l.cle, l.valeurChiffree);
      if (v.type === "vote") donnees.votes.set(q.id, v.cles);
      else donnees.reponses.set(q.id, v);
    }
  }
  return donnees;
}

/** À quelles questions quelqu'un a répondu, sans dire quoi. */
type Faites = Record<keyof MesDonnees, { has(questionId: Id): boolean }>;

/** Ce que la personne a à faire dans l'étape en cours, et ce qu'elle a fait. */
function progression(phase: Phase, questions: QuestionDTO[], d: Faites) {
  const aFaire =
    phase === "propositions"
      ? questions.filter((q) => q.etape === "propositions")
      : phase === "vote"
        ? questions.filter((q) => q.type === "categorie" || q.etape === "vote")
        : [];
  const faites = aFaire.filter((q) => (q.type === "categorie" ? (phase === "vote" ? d.votes : d.propositions).has(q.id) : d.reponses.has(q.id))).length;
  return { faites, total: aFaire.length };
}

export async function nommesEdition(questions: QuestionDTO[]): Promise<Map<Id, string[]>> {
  const ids = questions.filter((q) => q.type === "categorie").map((q) => q.id);
  const parQuestion = new Map<Id, string[]>();
  if (!ids.length) return parQuestion;
  const lignes = await db().select().from(nomme).where(inArray(nomme.questionId, ids)).orderBy(asc(nomme.ordre));
  for (const l of lignes) parQuestion.set(l.questionId, [...(parQuestion.get(l.questionId) ?? []), l.candidatCle]);
  return parQuestion;
}

const ranger = (parQuestion: Map<Id, string[]>, parCle: ParCle): Record<Id, CandidatDTO[]> =>
  Object.fromEntries([...parQuestion].map(([id, cles]) => [id, dansLOrdre(cles, parCle)]));

export async function enCandidats(parQuestion: Map<Id, string[]>): Promise<Record<Id, CandidatDTO[]>> {
  return ranger(parQuestion, await lireCandidats([...parQuestion.values()].flat()));
}

export async function editionPourCompte(e: LigneEdition, compte: CompteConnecte, groupeId: Id): Promise<EditionDTO> {
  const phase = e.phase as Phase;
  const [questions, participants] = await Promise.all([awards.questionsEdition(e), awards.participantsGroupe(groupeId)]);
  const [d, nommes] = await Promise.all([
    mesDonnees(e, compte.id, questions),
    phaseAtteinte(phase, "nominations") ? nommesEdition(questions) : Promise.resolve(new Map<Id, string[]>()),
  ]);
  const ids = [...d.reponses.keys()];
  const stockees = [...d.reponses.values()];
  // Tout ce que la page montre, lu en une fois : propositions, nommés, votes et réponses.
  const parCle = await lireCandidats([...[d.propositions, nommes, d.votes].flatMap((m) => [...m.values()].flat()), ...stockees.flatMap(clesDe)]);
  const valeurs = await versValeurs(stockees, parCle);
  return {
    ...awards.resumeEdition(e),
    themes: awards.enThemes(questions),
    participants,
    mesPropositions: ranger(d.propositions, parCle),
    nommes: ranger(nommes, parCle),
    mesVotes: ranger(d.votes, parCle),
    mesReponses: Object.fromEntries(ids.map((id, i) => [id, valeurs[i]])),
    progression: progression(phase, questions, d),
  };
}

/** Succès préparés, et ce que les autres ont proposé (sans les noms), le plus proposé d'abord. */
export async function propositionsPourCompte(compte: CompteConnecte, groupeId: Id, questionId: Id): Promise<PropositionsDTO> {
  if (!/^[0-9a-f-]{36}$/.test(questionId)) throw new ErreurAcces("INTROUVABLE", "Question introuvable.");
  const [ligne] = await db().select({ q: question, e: edition }).from(question).innerJoin(edition, eq(edition.id, question.editionId)).where(eq(question.id, questionId));
  if (!ligne || ligne.e.groupeId !== groupeId || (ligne.q.type !== "categorie" && ligne.q.type !== "oeuvre")) {
    throw new ErreurAcces("INTROUVABLE", "Question introuvable.");
  }
  const succes = (await awards.suggestionsQuestion(questionId)).map((oeuvre) => ({ genre: "oeuvre" as const, cle: oeuvre.cle, oeuvre }));
  if (ligne.q.type !== "categorie" || ligne.e.phase === "preparation") return { succes, proposees: [] };
  const lignes = await db().select().from(proposition).where(eq(proposition.questionId, questionId));
  const parCompte = new Map<Id, string[]>();
  for (const l of lignes) if (l.compteId !== compte.id) parCompte.set(l.compteId, [...(parCompte.get(l.compteId) ?? []), l.candidatCle]);
  const comptes = compterPropositions([...parCompte.values()]);
  const candidats = new Map((await candidatsParCles(comptes.map((c) => c.cle))).map((c) => [c.cle, c]));
  return {
    succes,
    proposees: comptes.flatMap(({ cle, nb }) => (candidats.has(cle) ? [{ candidat: candidats.get(cle)!, nb }] : [])),
  };
}

/** À quelles questions chaque membre a répondu, lu en trois requêtes pour tout le groupe. Une réponse secrète est comptée sans être déchiffrée. */
async function donneesMembres(e: LigneEdition, comptes: Id[], questions: QuestionDTO[]): Promise<Map<Id, Faites>> {
  const ids = questions.map((q) => q.id);
  const parCompte = new Map(comptes.map((id) => [id, { propositions: new Set<Id>(), votes: new Set<Id>(), reponses: new Set<Id>() }]));
  if (!ids.length || !comptes.length) return parCompte;
  const phase = e.phase as Phase;
  const secretes = phaseAtteinte(phase, "propositions") && !phaseAtteinte(phase, "ceremonie") ? questions.filter((q) => q.secrete) : [];
  const [props, signees, rangees] = await Promise.all([
    db().selectDistinct({ q: proposition.questionId, c: proposition.compteId }).from(proposition).where(inArray(proposition.questionId, ids)),
    db().select({ q: reponseSignee.questionId, c: reponseSignee.compteId }).from(reponseSignee).where(inArray(reponseSignee.questionId, ids)),
    secretes.length ? db().select({ cle: reponseSecrete.cle }).from(reponseSecrete).where(inArray(reponseSecrete.questionId, secretes.map((q) => q.id))) : [],
  ]);
  for (const p of props) parCompte.get(p.c)?.propositions.add(p.q);
  for (const r of signees) parCompte.get(r.c)?.reponses.add(r.q);
  if (secretes.length) {
    const cles = clesVerifiees(e);
    const connues = new Set(rangees.map((l) => l.cle));
    for (const [compteId, d] of parCompte)
      for (const q of secretes) if (connues.has(cleRangement(cles, compteId, q.id))) (q.type === "categorie" ? d.votes : d.reponses).add(q.id);
  }
  return parCompte;
}

/** Coulisses : combien chacun a fait dans l'étape en cours (jamais le contenu). */
export async function participationEdition(e: LigneEdition, groupeId: Id): Promise<ParticipationDTO> {
  const [questions, membres] = await Promise.all([awards.questionsEdition(e), awards.participantsGroupe(groupeId)]);
  const donnees = await donneesMembres(e, membres.map((m) => m.compteId), questions);
  const lignes = membres.map((membre) => ({ membre, faites: progression(e.phase as Phase, questions, donnees.get(membre.compteId)!).faites }));
  return { phase: e.phase as Phase, participants: lignes, total: progression(e.phase as Phase, questions, { propositions: new Map(), votes: new Map(), reponses: new Map() }).total };
}

// --- Changement d'étape et fin du vote ----------------------------------------------------

/** Administrateur seul (vérifié par l'appelant) : passe à l'étape suivante. */
export async function changerPhase(editionId: Id, groupeId: Id, cible: Phase): Promise<Resultat<EditionResumeDTO>> {
  return db().transaction(async (tx) => {
    const [e] = await tx.select().from(edition).where(eq(edition.id, editionId)).for("update");
    if (!e || e.groupeId !== groupeId || e.origine !== "site") return echec("INTROUVABLE", "Édition introuvable.");
    if (peutRevenirA(e.phase as Phase, cible)) {
      // Les nommés sont retirés : ils seront recalculés à la prochaine annonce.
      const ids = (await tx.select({ id: question.id }).from(question).where(eq(question.editionId, e.id))).map((q) => q.id);
      if (ids.length) await tx.delete(nomme).where(inArray(nomme.questionId, ids));
      const [apres] = await tx.update(edition).set({ phase: cible }).where(eq(edition.id, e.id)).returning();
      return ok(awards.resumeEdition(apres));
    }
    if (!peutPasserA(e.phase as Phase, cible)) return echec("MAUVAISE_PHASE", "On avance d'une étape à la fois.");
    const cles = clesVerifiees(e);
    const questions = await tx.select().from(question).where(eq(question.editionId, e.id));
    if (cible === "propositions" && !e.empreinteCle) {
      await tx.update(edition).set({ empreinteCle: cles.empreinte }).where(eq(edition.id, e.id));
    }
    if (cible === "nominations") await figerNommes(tx, questions);
    if (cible === "ceremonie") await cloturer(tx, e, cles, questions);
    const [apres] = await tx.update(edition).set({ phase: cible }).where(eq(edition.id, e.id)).returning();
    return ok(awards.resumeEdition(apres));
  });
}

/** Administrateur seul (vérifié par l'appelant) : les dates prévues et le lien de la cérémonie. */
export async function reglerCalendrier(editionId: Id, groupeId: Id, calendrier: CalendrierDTO): Promise<Resultat<EditionResumeDTO>> {
  const [apres] = await db()
    .update(edition)
    .set({ dates: calendrier.dates, lienCeremonie: calendrier.lienCeremonie })
    .where(and(eq(edition.id, editionId), eq(edition.groupeId, groupeId), eq(edition.origine, "site")))
    .returning();
  return apres ? ok(awards.resumeEdition(apres)) : echec("INTROUVABLE", "Édition introuvable.");
}

async function figerNommes(tx: Transaction, questions: LigneQuestion[]) {
  for (const q of questions.filter((x) => x.type === "categorie")) await figerNommesQuestion(tx, q.id);
}

async function figerNommesQuestion(tx: Transaction, questionId: Id) {
  const lignes = await tx.select().from(proposition).where(eq(proposition.questionId, questionId));
  const parCompte = new Map<Id, string[]>();
  for (const l of lignes) parCompte.set(l.compteId, [...(parCompte.get(l.compteId) ?? []), l.candidatCle]);
  const nommes = calculerNommes([...parCompte.values()], NB_NOMMES);
  await tx.delete(nomme).where(eq(nomme.questionId, questionId));
  if (nommes.length) {
    await tx.insert(nomme).values(nommes.map((n, ordre) => ({ questionId, candidatCle: n.cle, nbPropositions: n.nb, ordre })));
  }
}

// --- Propositions hors sujet (administrateur) ---------------------------------------------

const avantLeVote = (phase: string) => phase === "propositions" || phase === "nominations";

/** Administrateur seul (vérifié par l'appelant) : tout ce qui a été proposé, catégorie par catégorie. */
export async function propositionsAModerer(e: LigneEdition): Promise<PropositionsCategorieDTO[]> {
  if (!avantLeVote(e.phase)) return [];
  const categories = (await awards.questionsEdition(e)).filter((q) => q.type === "categorie");
  if (!categories.length) return [];
  const ids = categories.map((q) => q.id);
  const [lignes, nommes] = await Promise.all([
    db().select().from(proposition).where(inArray(proposition.questionId, ids)),
    db().select().from(nomme).where(inArray(nomme.questionId, ids)),
  ]);
  const estNomme = new Set(nommes.map((n) => `${n.questionId} ${n.candidatCle}`));
  const comptes = new Map(
    categories.map((q) => {
      const parCompte = new Map<Id, string[]>();
      for (const l of lignes) if (l.questionId === q.id) parCompte.set(l.compteId, [...(parCompte.get(l.compteId) ?? []), l.candidatCle]);
      return [q.id, compterPropositions([...parCompte.values()])];
    }),
  );
  const candidats = new Map((await candidatsParCles([...new Set(lignes.map((l) => l.candidatCle))])).map((c) => [c.cle, c]));
  return categories.map((q) => ({
    question: { id: q.id, titre: q.titre, theme: q.theme },
    proposees: (comptes.get(q.id) ?? []).flatMap(({ cle, nb }) => {
      const candidat = candidats.get(cle);
      return candidat ? [{ candidat, nb, nomme: estNomme.has(`${q.id} ${cle}`) }] : [];
    }),
  }));
}

/**
 * Administrateur seul (vérifié par l'appelant) : retire une proposition hors sujet pour tout le monde,
 * avant le vote. Pendant les nominations, les nommés de la catégorie sont recalculés.
 */
export async function retirerProposition(groupeId: Id, questionId: Id, cle: string): Promise<Resultat<null>> {
  return db().transaction(async (tx) => {
    const { q, e } = await questionVerrouillee(tx, questionId, groupeId);
    if (!avantLeVote(e.phase)) return echec("MAUVAISE_PHASE", "On ne retire une proposition qu'avant le vote.");
    if (q.type !== "categorie") return echec("INVALIDE", "Cette question n'est pas une catégorie.");
    const retirees = await tx
      .delete(proposition)
      .where(and(eq(proposition.questionId, q.id), eq(proposition.candidatCle, cle)))
      .returning({ cle: proposition.candidatCle });
    if (!retirees.length) return echec("INTROUVABLE", "Proposition introuvable.");
    if (e.phase === "nominations") await figerNommesQuestion(tx, q.id);
    return ok(null);
  });
}

type LigneResultat = typeof resultat.$inferInsert;

/** Fin du vote : déchiffre, calcule les totaux, puis efface toutes les réponses secrètes de l'édition. */
async function cloturer(tx: Transaction, e: LigneEdition, cles: ClesEdition, questions: LigneQuestion[]) {
  const ids = questions.map((q) => q.id);
  const secretes = ids.length ? await tx.select().from(reponseSecrete).where(inArray(reponseSecrete.questionId, ids)) : [];
  const signees = ids.length ? await tx.select().from(reponseSignee).where(inArray(reponseSignee.questionId, ids)) : [];
  const valeurs = new Map<Id, Stockee[]>();
  for (const l of secretes) valeurs.set(l.questionId, [...(valeurs.get(l.questionId) ?? []), dechiffrer<Stockee>(cles, l.cle, l.valeurChiffree)]);
  for (const l of signees) valeurs.set(l.questionId, [...(valeurs.get(l.questionId) ?? []), l.valeur as Stockee]);

  const lignes: LigneResultat[] = [];
  for (const q of questions) {
    const vs = valeurs.get(q.id) ?? [];
    if (q.type === "categorie") {
      const nommes = (await tx.select().from(nomme).where(eq(nomme.questionId, q.id)).orderBy(asc(nomme.ordre))).map((n) => n.candidatCle);
      const votes = vs.flatMap((v) => (v.type === "vote" ? [v.cles] : []));
      const libelles = new Map((await candidatsParCles(nommes)).map((c) => [c.cle, libelleCandidat(c)]));
      calculerClassement(nommes, votes, q.maxVote).forEach((l, ordre) =>
        lignes.push({
          questionId: q.id,
          rang: l.rang,
          ordre,
          candidatCle: l.cle,
          libelle: libelles.get(l.cle) ?? l.cle,
          points: l.points,
          premiers: l.premiers,
          nb: votes.filter((v) => v.includes(l.cle)).length,
          total: votes.length,
        }),
      );
      continue;
    }
    // Totaux (texte ou candidat), le plus fréquent d'abord, puis par ordre alphabétique (jamais l'ordre d'arrivée).
    const totaux = new Map<string, { libelle: string; candidatCle: string | null; nb: number }>();
    const ajouter = (libelle: string, candidatCle: string | null) => {
      const cle = candidatCle ?? `texte:${libelle}`;
      const t = totaux.get(cle) ?? { libelle, candidatCle, nb: 0 };
      t.nb += 1;
      totaux.set(cle, t);
    };
    const candidats = new Map(
      (await candidatsParCles([...new Set(vs.flatMap((v) => (v.type === "oeuvre" ? v.cles : v.type === "membre" ? [`membre:${v.compteId}`] : [])))])).map((c) => [c.cle, c]),
    );
    for (const v of vs) {
      if (v.type === "choix") ajouter(v.option, null);
      else if (v.type === "choix_multiple") v.options.forEach((o) => ajouter(o, null));
      else if (v.type === "note") ajouter(String(v.note), null);
      else if (v.type === "oeuvre") v.cles.forEach((c) => candidats.has(c) && ajouter(libelleCandidat(candidats.get(c)!), c));
      else if (v.type === "membre") {
        const c = candidats.get(`membre:${v.compteId}`);
        if (c) ajouter(libelleCandidat(c), c.cle);
      } else if (v.type === "mot" && q.secrete) ajouter(v.texte, null); // mot anonyme : seul le texte reste
      // mot ou moment signés : lus dans reponse_signee, avec les prénoms
    }
    [...totaux.values()]
      .sort((a, b) => b.nb - a.nb || a.libelle.localeCompare(b.libelle))
      .forEach((t, ordre) => lignes.push({ questionId: q.id, rang: ordre + 1, ordre, candidatCle: t.candidatCle, libelle: t.libelle, nb: t.nb, total: vs.length }));
  }
  if (ids.length) await tx.delete(resultat).where(inArray(resultat.questionId, ids));
  if (lignes.length) await tx.insert(resultat).values(lignes);
  // Chacun garde une copie de ses propres réponses secrètes (jamais ses votes), pour son récap.
  await garderRecapsPrives(tx, e, cles, questions, secretes);
  // Plus aucune trace de qui a voté quoi : seuls les totaux restent.
  if (ids.length) await tx.delete(reponseSecrete).where(inArray(reponseSecrete.questionId, ids));
}

// --- Palmarès ------------------------------------------------------------------------------

/** Résultats complets d'une édition du site, à partir des totaux et des réponses signées. */
export async function palmaresEdition(e: LigneEdition): Promise<PalmaresDTO> {
  const questions = await awards.questionsEdition(e);
  const ids = questions.map((q) => q.id);
  const [lignes, signees, participants] = await Promise.all([
    ids.length ? db().select().from(resultat).where(inArray(resultat.questionId, ids)).orderBy(asc(resultat.ordre)) : [],
    ids.length ? db().select().from(reponseSignee).where(inArray(reponseSignee.questionId, ids)) : [],
    awards.participantsGroupe(e.groupeId),
  ]);
  const membres = new Map(participants.map((m) => [m.compteId, m]));
  const montrees = signees.filter((s) => membres.has(s.compteId));
  const candidats = await lireCandidats([...lignes.flatMap((l) => (l.candidatCle ? [l.candidatCle] : [])), ...montrees.flatMap((s) => clesDe(s.valeur as Stockee))]);
  const valeurs = await versValeurs(montrees.map((s) => s.valeur as Stockee), candidats);
  const reponsesDe = new Map<Id, NonNullable<ResultatQuestionDTO["reponses"]>>();
  montrees.forEach((s, i) => reponsesDe.set(s.questionId, [...(reponsesDe.get(s.questionId) ?? []), { membre: membres.get(s.compteId)!, valeur: valeurs[i] }]));

  const resultats: ResultatQuestionDTO[] = [];
  for (const q of questions) {
    const ls = lignes.filter((l) => l.questionId === q.id);
    const ss = signees.filter((s) => s.questionId === q.id);
    const base: ResultatQuestionDTO = { question: q, nbReponses: ls[0]?.total ?? ss.length };
    if (q.type === "categorie") {
      resultats.push({
        ...base,
        classement: ls.flatMap((l) =>
          l.candidatCle && candidats.has(l.candidatCle)
            ? [{ candidat: candidats.get(l.candidatCle)!, points: l.points ?? 0, premiers: l.premiers ?? 0, rang: l.rang }]
            : [],
        ),
      });
      continue;
    }
    const r: ResultatQuestionDTO = { ...base };
    if (q.type === "note") {
      const total = ls.reduce((n, l) => n + (l.nb ?? 0), 0);
      r.moyenne = total ? Math.round((ls.reduce((n, l) => n + Number(l.libelle) * (l.nb ?? 0), 0) / total) * 10) / 10 : 0;
    } else if (q.type === "mot" && q.secrete) {
      r.reponses = ls.flatMap((l) => Array.from({ length: l.nb ?? 1 }, () => ({ membre: null, valeur: { type: "mot" as const, texte: l.libelle } })));
    } else if (q.type !== "mot" && q.type !== "moment") {
      r.totaux = ls.map((l) => ({ libelle: l.libelle, candidat: l.candidatCle ? candidats.get(l.candidatCle) : undefined, nb: l.nb ?? 0 }));
    }
    if (!q.secrete && ss.length) {
      r.reponses = reponsesDe.get(q.id) ?? [];
    }
    resultats.push(r);
  }
  // « Pire take » : les prédictions de l'an dernier sont déjà votées, inutile de les relister à la fin.
  const avecTake = questions.some((q) => q.code === "take");
  return { edition: awards.resumeEdition(e), resultats, predictionsPrecedentes: avecTake ? null : await predictionsPrecedentes(e) };
}

/** Les prédictions de l'édition précédente : résultats de « pred » (archive) ou réponses signées. */
async function predictionsPrecedentes(e: LigneEdition): Promise<string[] | null> {
  const precedentes = (await awards.editionsPubliees(e.groupeId)).filter((x) => x.numero < e.numero);
  const precedente = precedentes[0];
  if (!precedente) return null;
  const [q] = await db().select().from(question).where(and(eq(question.editionId, precedente.id), eq(question.code, "pred")));
  if (!q) return null;
  const lignes = await db().select({ libelle: resultat.libelle }).from(resultat).where(eq(resultat.questionId, q.id)).orderBy(asc(resultat.ordre));
  if (lignes.length) return lignes.map((l) => avecSurnoms(l.libelle));
  const signees = await db().select({ valeur: reponseSignee.valeur }).from(reponseSignee).where(eq(reponseSignee.questionId, q.id));
  const textes = signees.flatMap((s) => ((s.valeur as Stockee).type === "mot" ? [(s.valeur as { texte: string }).texte] : []));
  return textes.length ? textes : null;
}

// --- Compte désactivé ---------------------------------------------------------------------

/** Efface les propositions et réponses d'un compte dans les éditions en cours (y compris les secrètes). */
export async function effacerReponsesCompte(compteId: Id): Promise<void> {
  const ouvertes = await db()
    .select()
    .from(edition)
    .where(and(eq(edition.origine, "site"), inArray(edition.phase, ["propositions", "nominations", "vote"])));
  for (const e of ouvertes) {
    const questions = await db().select({ id: question.id }).from(question).where(eq(question.editionId, e.id));
    const ids = questions.map((q) => q.id);
    if (!ids.length) continue;
    const cles = clesVerifiees(e);
    await db().transaction(async (tx) => {
      if (e.phase === "propositions") {
        await tx.delete(proposition).where(and(eq(proposition.compteId, compteId), inArray(proposition.questionId, ids)));
      }
      await tx.delete(reponseSignee).where(and(eq(reponseSignee.compteId, compteId), inArray(reponseSignee.questionId, ids)));
      await tx.delete(reponseSecrete).where(inArray(reponseSecrete.cle, ids.map((id) => cleRangement(cles, compteId, id))));
    });
  }
}
