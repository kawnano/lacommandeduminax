import "server-only";
import { and, asc, desc, eq, inArray, isNull, lt } from "drizzle-orm";
import { cache } from "react";
import { ETAPES_DATEES, type CalendrierDTO, type EditionResumeDTO, type Id, type MembreDTO, type OeuvreDTO, type Phase, type QuestionDTO, type ResultatQuestionDTO, type SourceQuestion, type ThemeDTO, type TypeOeuvre } from "@/lib/types";
import { compte, edition, membre, oeuvre, question, resultat, suggestion, theme } from "../../../db/schema";
import { avecSurnoms } from "@/lib/bande";
import { db } from "../db";
import { imageCatalogue } from "../catalogue/adresses";
import { completerImages } from "../catalogue/service";
import { avecFigurine, colonnesFigurine } from "../figurine";

/** Lecture des éditions, de leurs thèmes et questions (B3). */

type LigneEdition = typeof edition.$inferSelect;

export function calendrierEdition(e: LigneEdition): CalendrierDTO {
  const dates: CalendrierDTO["dates"] = {};
  for (const etape of ETAPES_DATEES) {
    const d = e.dates?.[etape];
    if (typeof d === "string") dates[etape] = d;
  }
  return { dates, lienCeremonie: e.lienCeremonie ?? null };
}

export function resumeEdition(e: LigneEdition): EditionResumeDTO {
  return { id: e.id, nom: e.nom, numero: e.numero, annee: e.annee, origine: e.origine, phase: e.phase as Phase, calendrier: calendrierEdition(e) };
}

/** L'édition du site la plus récente du groupe (l'édition en cours), ou null. Lue une fois par affichage de page. */
export const editionCourante = cache(async (groupeId: Id): Promise<LigneEdition | null> => {
  const [e] = await db()
    .select()
    .from(edition)
    .where(and(eq(edition.groupeId, groupeId), eq(edition.origine, "site")))
    .orderBy(desc(edition.numero))
    .limit(1);
  return e ?? null;
});

export async function lireEdition(editionId: Id): Promise<LigneEdition | null> {
  if (!/^[0-9a-f-]{36}$/.test(editionId)) return null;
  const [e] = await db().select().from(edition).where(eq(edition.id, editionId));
  return e ?? null;
}

/** Les éditions publiées du groupe, la plus récente d'abord (archives comprises). */
export async function editionsPubliees(groupeId: Id): Promise<EditionResumeDTO[]> {
  const lignes = await db()
    .select()
    .from(edition)
    .where(and(eq(edition.groupeId, groupeId), eq(edition.phase, "publiee")))
    .orderBy(desc(edition.numero));
  return lignes.map(resumeEdition);
}

/** Les premiers résultats de la même question (même code) à l'édition précédente du groupe. */
async function lAnDernier(e: LigneEdition): Promise<Map<string, string[]>> {
  const [precedente] = await db()
    .select({ id: edition.id })
    .from(edition)
    .where(and(eq(edition.groupeId, e.groupeId), lt(edition.numero, e.numero), eq(edition.phase, "publiee")))
    .orderBy(desc(edition.numero))
    .limit(1);
  const parCode = new Map<string, string[]>();
  if (!precedente) return parCode;
  const lignes = await db()
    .select({ code: question.code, libelle: resultat.libelle })
    .from(resultat)
    .innerJoin(question, eq(question.id, resultat.questionId))
    .where(eq(question.editionId, precedente.id))
    .orderBy(asc(question.code), asc(resultat.ordre));
  for (const l of lignes) {
    const liste = parCode.get(l.code) ?? [];
    if (liste.length < 4) liste.push(avecSurnoms(l.libelle));
    parCode.set(l.code, liste);
  }
  return parCode;
}

/** Thèmes et questions d'une édition, dans l'ordre, avec « l'an dernier ». */
export async function questionsEdition(e: LigneEdition): Promise<QuestionDTO[]> {
  const [lignes, precedents] = await Promise.all([
    db()
      .select({ q: question, theme: theme.nom })
      .from(question)
      .innerJoin(theme, eq(theme.id, question.themeId))
      .where(eq(question.editionId, e.id))
      .orderBy(asc(theme.ordre), asc(question.ordre)),
    lAnDernier(e),
  ]);
  return lignes.map(({ q, theme: nomTheme }) => ({
    id: q.id,
    code: q.code,
    theme: nomTheme,
    titre: q.titre,
    aide: q.aide,
    type: q.type,
    source: q.source as SourceQuestion | null,
    etape: q.etape,
    maxChoix: q.maxChoix,
    maxVote: q.maxVote,
    // Une option peut citer un membre (« Le mariage de {gobelin} ») : il devient son surnom.
    options: q.options?.map((o) => avecSurnoms(o)) ?? null,
    secrete: q.secrete,
    lAnDernier: precedents.get(q.code) ?? null,
  }));
}

export function enThemes(questions: QuestionDTO[]): ThemeDTO[] {
  const themes: ThemeDTO[] = [];
  for (const q of questions) {
    const dernier = themes.at(-1);
    if (dernier?.nom === q.theme) dernier.questions.push(q);
    else themes.push({ nom: q.theme, questions: [q] });
  }
  return themes;
}

export function oeuvreDTO(o: typeof oeuvre.$inferSelect): OeuvreDTO {
  // L'image vient d'un catalogue externe et passe toujours par notre serveur (catalogue/adresses.ts, catalogue/images.ts).
  return { cle: o.cle, type: o.type as TypeOeuvre, titre: o.titre, sousTitre: o.sousTitre, annee: o.annee, affiche: imageCatalogue(o.image), aUnExtrait: o.aUnExtrait || /^deezer:(album|artiste):/.test(o.cle), url: o.url };
}

/** Les plus gros succès préparés pour une question (leur image est cherchée dans les catalogues la première fois). */
export async function suggestionsQuestion(questionId: Id): Promise<OeuvreDTO[]> {
  const lignes = await db()
    .select({ o: oeuvre })
    .from(suggestion)
    .innerJoin(oeuvre, eq(oeuvre.id, suggestion.oeuvreId))
    .where(eq(suggestion.questionId, questionId))
    .orderBy(asc(suggestion.ordre));
  await completerImages(lignes.map((l) => l.o));
  return lignes.map((l) => oeuvreDTO(l.o));
}

/** Les comptes actifs du groupe, par nom. */
export async function participantsGroupe(groupeId: Id): Promise<MembreDTO[]> {
  const lignes = await db()
    .select({ compteId: compte.id, nomAffiche: compte.nomAffiche, ...colonnesFigurine })
    .from(membre)
    .innerJoin(compte, eq(compte.id, membre.compteId))
    .where(and(eq(membre.groupeId, groupeId), isNull(compte.desactiveLe)))
    .orderBy(asc(compte.nomAffiche));
  return lignes.map(avecFigurine);
}

/** Résultats enregistrés (archive ou édition close), en totaux texte : une ligne par résultat. */
export async function resultatsTexte(questions: QuestionDTO[]): Promise<ResultatQuestionDTO[]> {
  if (!questions.length) return [];
  const lignes = await db()
    .select()
    .from(resultat)
    .where(inArray(resultat.questionId, questions.map((q) => q.id)))
    .orderBy(asc(resultat.ordre));
  // Les résultats reliés à une œuvre (archive importée) portent son affiche, cherchée une fois dans le catalogue.
  const cles = [...new Set(lignes.flatMap((l) => (l.candidatCle && !l.candidatCle.startsWith("membre:") ? [l.candidatCle] : [])))];
  const oeuvres = cles.length ? await db().select().from(oeuvre).where(inArray(oeuvre.cle, cles)) : [];
  await completerImages(oeuvres);
  const parCle = new Map(oeuvres.map((o) => [o.cle, { genre: "oeuvre" as const, cle: o.cle, oeuvre: oeuvreDTO(o) }]));
  return questions
    .map((q) => ({ question: q, lignes: lignes.filter((l) => l.questionId === q.id) }))
    .filter((x) => x.lignes.length)
    .map(({ question: q, lignes: ls }) => ({
      question: q,
      nbReponses: 0,
      // archive : chiffres inconnus (0)
      totaux: ls.map((l) => ({ libelle: avecSurnoms(l.libelle), nb: l.nb ?? 0, ...(l.candidatCle && parCle.has(l.candidatCle) ? { candidat: parCle.get(l.candidatCle) } : {}) })),
    }));
}
