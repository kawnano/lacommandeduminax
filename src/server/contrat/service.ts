import "server-only";
import { and, count, desc, eq, gt, inArray, isNull, lt, ne, notExists, or, sql } from "drizzle-orm";
import { z } from "zod";
import {
  HEURES_DE_VOTE,
  HEURES_POUR_REPONDRE,
  JOURS_DE_TAMPON,
  DELAIS,
  JOURS_POUR_REMPLIR,
  LONGUEUR_MISSION,
  LONGUEUR_PREUVE,
  type AffaireDTO,
  type FilDTO,
  type MissionPileDTO,
  type MonContratDTO,
  type PageContratDTO,
  type PersonneContrat,
  type SurMoiDTO,
  type TableauDTO,
  type WidgetContratDTO,
} from "@/lib/contrat";
import { sansAccents, surnomDansPhrase } from "@/lib/bande";
import { FIGURINES, figurineDuCompte } from "@/lib/figurines";
import type { Id } from "@/lib/types";
import { compte, contrat, fichier, missionContrat, session, voteContrat, type RegleContrat } from "../../../db/schema";
import { ErreurAcces } from "../acces";
import { prenomsBande } from "../bande";
import { db } from "../db";
import { fichierDe, medias } from "../fichiers/service";
import { supprimer } from "../fichiers/stockage";

/**
 * Le contrat (brief docs/briefs/contrat.md) : demander, accepter, prouver, avouer ou nier, voter, et la pile du parrain.
 * Tout se vérifie ici, côté serveur : un contrat en cours n'est lu que par son tueur ; l'auteur d'une mission jamais.
 * Les délais (celui de l'auteur, 24 h pour répondre, 24 h de vote) avancent à chaque lecture (`avancer`), sans tâche planifiée.
 * `maintenant` est passé partout pour que les tests puissent avancer l'horloge.
 */

const H = 3_600_000;
const J = 24 * H;
const OUVERTS = ["propose", "en_cours", "preuve", "vote"] as const;
type LigneContrat = typeof contrat.$inferSelect;
type Hasard = () => number;

const auHasard = <T>(liste: readonly T[], hasard: Hasard): T => liste[Math.min(liste.length - 1, Math.floor(hasard() * liste.length))];

// --- Entrées ------------------------------------------------------------------------------

const texteLibre = (max: number) =>
  z
    .string()
    .transform((t) => t.normalize("NFC").replace(/[\p{Cc}\p{Cf}]/gu, "").replace(/\s+/g, " ").trim())
    .pipe(z.string().max(max));

export const schemaMission = z.object({
  texte: texteLibre(LONGUEUR_MISSION.max).pipe(z.string().min(LONGUEUR_MISSION.min)),
  cibleId: z.uuid().nullable(),
  jours: z
    .number()
    .int()
    .refine((d) => (DELAIS as readonly number[]).includes(d))
    .default(JOURS_POUR_REMPLIR),
});

export const schemaPreuve = z.object({ texte: texteLibre(LONGUEUR_PREUVE), fichierId: z.uuid().nullable() });

// --- Pile du parrain ----------------------------------------------------------------------

/** Glisse une mission dans la pile. Son auteur reste secret. */
export async function ecrire(moiId: Id, m: z.infer<typeof schemaMission>, maintenant = new Date()): Promise<{ nbMissions: number }> {
  if (m.cibleId && !(await ciblesPossibles(moiId, maintenant)).some((c) => c.id === m.cibleId)) {
    throw new ErreurAcces("INVALIDE", "Ce membre ne peut pas être visé.");
  }
  await db().insert(missionContrat).values({ texte: m.texte, sorte: "vraie_vie", regle: null, cibleId: m.cibleId, jours: m.jours, auteurId: moiId });
  return { nbMissions: await nbMissionsPour(moiId) };
}

/** Le nombre montré à celui qui vient d'écrire : la pile, sans ce qui le vise. */
async function nbMissionsPour(moiId: Id): Promise<number> {
  const [l] = await db()
    .select({ n: count() })
    .from(missionContrat)
    .where(and(isNull(missionContrat.retireeLe), or(isNull(missionContrat.cibleId), ne(missionContrat.cibleId, moiId))));
  return l.n;
}

/** Les membres qu'on peut viser en écrivant un contrat. */
export async function membresAViser(moiId: Id, maintenant = new Date()): Promise<PersonneContrat[]> {
  const ids = (await ciblesPossibles(moiId, maintenant)).map((c) => c.id);
  const p = await personnes(ids);
  return ids.flatMap((id) => p.get(id) ?? []).sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
}

/** Les contrats de la pile ; pour un membre, seulement ceux qu'il peut tirer (ni écrits par lui, ni visant lui). */
export async function nbMissions(pour?: Id): Promise<number> {
  const [l] = await db()
    .select({ n: count() })
    .from(missionContrat)
    .where(
      and(
        isNull(missionContrat.retireeLe),
        pour ? or(isNull(missionContrat.auteurId), ne(missionContrat.auteurId, pour)) : undefined,
        pour ? or(isNull(missionContrat.cibleId), ne(missionContrat.cibleId, pour)) : undefined,
      ),
    );
  return l.n;
}

/** La pile, pour l'admin : les textes seulement, jamais les auteurs ni les contrats en cours. */
export async function pile(): Promise<MissionPileDTO[]> {
  const lignes = await db()
    .select({ id: missionContrat.id, texte: missionContrat.texte, sorte: missionContrat.sorte, code: missionContrat.code, cibleId: missionContrat.cibleId, jours: missionContrat.jours, tirages: count(contrat.id) })
    .from(missionContrat)
    .leftJoin(contrat, eq(contrat.missionId, missionContrat.id))
    .where(isNull(missionContrat.retireeLe))
    .groupBy(missionContrat.id)
    .orderBy(desc(missionContrat.creeLe), missionContrat.code);
  const visees = await personnes(lignes.flatMap((l) => l.cibleId ?? []));
  return lignes.map((l) => ({
    id: l.id,
    texte: l.texte.replace("{membre}", "un membre"),
    sorte: l.sorte,
    depart: l.code !== null,
    tirages: l.tirages,
    pour: l.cibleId ? (visees.get(l.cibleId)?.nom ?? null) : null,
    jours: l.jours,
  }));
}

/** L'admin retire une mission : plus jamais tirée ; les contrats pas encore remplis qui l'utilisent sont annulés. */
export async function retirerMission(id: Id, maintenant = new Date()): Promise<void> {
  const [m] = await db().update(missionContrat).set({ retireeLe: maintenant }).where(and(eq(missionContrat.id, id), isNull(missionContrat.retireeLe))).returning({ id: missionContrat.id });
  if (!m) throw new ErreurAcces("INTROUVABLE", "Mission introuvable.");
  const annules = await db()
    .update(contrat)
    .set({ etat: "annule", resoluLe: maintenant })
    .where(and(eq(contrat.missionId, id), inArray(contrat.etat, [...OUVERTS])))
    .returning({ preuve: contrat.preuveFichierId });
  for (const a of annules) await effacerPreuve(a.preuve);
}

// --- Personnes ----------------------------------------------------------------------------

async function personnes(ids: Id[]): Promise<Map<Id, PersonneContrat>> {
  const uniques = [...new Set(ids)];
  if (!uniques.length) return new Map();
  const prenoms = prenomsBande();
  const lignes = await db().select({ id: compte.id, nom: compte.nomAffiche, figurine: compte.figurine, identifiant: compte.identifiant }).from(compte).where(inArray(compte.id, uniques));
  return new Map(lignes.map((l) => [l.id, { id: l.id, nom: l.nom, figurine: figurineDuCompte(prenoms, l.figurine, l.identifiant) }]));
}

/** Les cibles possibles : les comptes actifs, venus sur le site depuis moins de 30 jours (une session encore ouverte). */
async function ciblesPossibles(sauf: Id, maintenant: Date): Promise<{ id: Id; figurine: string }[]> {
  const prenoms = prenomsBande();
  const lignes = await db()
    .selectDistinct({ id: compte.id, figurine: compte.figurine, identifiant: compte.identifiant })
    .from(compte)
    .innerJoin(session, eq(session.compteId, compte.id))
    .where(and(ne(compte.id, sauf), isNull(compte.desactiveLe), gt(session.expireLe, maintenant)));
  return lignes.map((l) => ({ id: l.id, figurine: figurineDuCompte(prenoms, l.figurine, l.identifiant) }));
}

/** La mission telle que le tueur la lit : « {membre} » devient le surnom du membre (« le Roi gobelin »). */
function rediger(texte: string, regle: RegleContrat | null): string {
  if (regle?.type !== "tierlist_place") return texte;
  return texte.replace(/(?:\b([Dd]e ))?\{membre\}/, (_, de: "de " | "De " | undefined, position: number) => surnomDansPhrase(regle.figurine, { de, debut: position === 0 }));
}

// --- Le temps qui passe -------------------------------------------------------------------

async function effacerPreuve(fichierId: Id | null) {
  if (!fichierId) return;
  const [f] = await db().delete(fichier).where(eq(fichier.id, fichierId)).returning({ chemin: fichier.chemin, vignette: fichier.cheminVignette });
  if (f) await supprimer(f.chemin, f.vignette).catch(() => undefined);
}

/** Fin d'un vote : validé à la majorité des votants ; sinon le contrat reprend s'il reste du temps, ou il est raté. */
async function resoudreVote(c: Pick<LigneContrat, "id" | "echeance" | "preuveFichierId">, maintenant: Date) {
  const [v] = await db()
    .select({ oui: sql<number>`count(*) filter (where ${voteContrat.valide})`.mapWith(Number), non: sql<number>`count(*) filter (where not ${voteContrat.valide})`.mapWith(Number) })
    .from(voteContrat)
    .where(eq(voteContrat.contratId, c.id));
  const valide = v.oui > v.non;
  const reprend = !valide && c.echeance !== null && c.echeance > maintenant;
  const fait = await db()
    .update(contrat)
    .set(
      valide
        ? { etat: "rempli", resoluLe: maintenant }
        : reprend
          ? { etat: "en_cours", preuveTexte: null, preuveFichierId: null, preuveLe: null, voteFinLe: null }
          : { etat: "rate", resoluLe: maintenant },
    )
    .where(and(eq(contrat.id, c.id), eq(contrat.etat, "vote")))
    .returning({ id: contrat.id });
  if (!fait.length) return;
  if (reprend) await db().delete(voteContrat).where(eq(voteContrat.contratId, c.id));
  await effacerPreuve(c.preuveFichierId);
}

/** Fait avancer les délais : contrats ratés au bout de leur délai, vote ouvert si la cible ne répond pas, votes finis. */
export async function avancer(maintenant = new Date()): Promise<void> {
  const rate = and(eq(contrat.etat, "en_cours"), lt(contrat.echeance, maintenant));
  const sansReponse = and(eq(contrat.etat, "preuve"), lt(contrat.preuveLe, new Date(maintenant.getTime() - HEURES_POUR_REPONDRE * H)));
  const voteFini = and(eq(contrat.etat, "vote"), lt(contrat.voteFinLe, maintenant));
  // Presque toujours, aucun délai n'est passé : une lecture le dit, et rien n'est écrit.
  const [du] = await db().select({ id: contrat.id }).from(contrat).where(or(rate, sansReponse, voteFini)).limit(1);
  if (!du) return;
  await db().update(contrat).set({ etat: "rate", resoluLe: maintenant }).where(rate);
  // La cible n'a ni avoué ni nié en 24 h : la bande tranche.
  await db()
    .update(contrat)
    .set({ etat: "vote", voteFinLe: sql`${contrat.preuveLe} + make_interval(hours => ${HEURES_POUR_REPONDRE + HEURES_DE_VOTE})` })
    .where(sansReponse);
  const finis = await db()
    .select({ id: contrat.id, echeance: contrat.echeance, preuveFichierId: contrat.preuveFichierId })
    .from(contrat)
    .where(voteFini);
  for (const c of finis) await resoudreVote(c, maintenant);
}

// --- Le tueur -----------------------------------------------------------------------------

/** Le parrain tire une mission dans sa pile (une visée d'abord, sinon la moins servie, jamais une des siennes) et sa cible : celle visée, sinon au hasard (jamais soi). */
export async function demander(moiId: Id, maintenant = new Date(), hasard: Hasard = Math.random, remplaceId: Id | null = null): Promise<void> {
  await avancer(maintenant);
  const [ouvert] = await db()
    .select({ id: contrat.id })
    .from(contrat)
    .where(and(eq(contrat.tueurId, moiId), inArray(contrat.etat, [...OUVERTS])));
  if (ouvert) throw new ErreurAcces("INVALIDE", "Tu as déjà un contrat.");
  const cibles = await ciblesPossibles(moiId, maintenant);
  if (!cibles.length) throw new ErreurAcces("INVALIDE", "Personne à viser pour l'instant.");
  const tirages = db().select({ n: count() }).from(contrat).where(eq(contrat.missionId, missionContrat.id));
  let missions = await db()
    .select({ id: missionContrat.id, texte: missionContrat.texte, sorte: missionContrat.sorte, regle: missionContrat.regle, cibleId: missionContrat.cibleId, jours: missionContrat.jours, tirages: sql<number>`(${tirages})`.mapWith(Number) })
    .from(missionContrat)
    .where(and(isNull(missionContrat.retireeLe), or(isNull(missionContrat.auteurId), ne(missionContrat.auteurId, moiId))))
    // Une mission visée ne part que si sa cible peut l'être (jamais soi-même).
    .then((ms) => ms.filter((m) => m.cibleId === null || cibles.some((c) => c.id === m.cibleId)));
  if (!missions.length) throw new ErreurAcces("INVALIDE", "La pile est vide. Écris un contrat.");
  // Un contrat rendu ou refusé ne revient pas, sauf s'il n'y a rien d'autre dans la pile.
  if (remplaceId && missions.length > 1) {
    const [rendu] = await db().select({ missionId: contrat.missionId }).from(contrat).where(eq(contrat.id, remplaceId));
    missions = missions.filter((m) => m.id !== rendu?.missionId);
  }
  // Une mission visée qui n'est jamais partie passe en premier ; sinon, la moins servie.
  const visees = missions.filter((m) => m.cibleId !== null && m.tirages === 0);
  const moins = Math.min(...missions.map((m) => m.tirages));
  const mission = auHasard(visees.length ? visees : missions.filter((m) => m.tirages === moins), hasard);
  const cible = cibles.find((c) => c.id === mission.cibleId) ?? auHasard(cibles, hasard);
  let regle = mission.regle;
  if (regle?.type === "tierlist_place" && regle.figurine === "*") {
    regle = { ...regle, figurine: auHasard(FIGURINES.filter((f) => f !== cible.figurine), hasard) };
  }
  try {
    await db().insert(contrat).values({ tueurId: moiId, cibleId: cible.id, missionId: mission.id, texte: mission.texte, sorte: mission.sorte, regle, jours: mission.jours, remplaceId, creeLe: maintenant });
  } catch (e) {
    // Deux demandes en même temps : l'index « un à la fois » garde la première.
    if ((e as { cause?: { code?: string } }).cause?.code === "23505" || (e as { code?: string }).code === "23505") throw new ErreurAcces("INVALIDE", "Tu as déjà un contrat.");
    throw e;
  }
}

async function siensOuvert(moiId: Id, id: Id, etat: LigneContrat["etat"]): Promise<LigneContrat> {
  const [c] = await db()
    .select()
    .from(contrat)
    .where(and(eq(contrat.id, id), eq(contrat.tueurId, moiId), eq(contrat.etat, etat)));
  if (!c) throw new ErreurAcces("INTROUVABLE", "Ce contrat n'est plus là.");
  return c;
}

/** Accepter : le délai choisi par l'auteur commence. */
export async function accepter(moiId: Id, id: Id, maintenant = new Date()): Promise<void> {
  await avancer(maintenant);
  const c = await siensOuvert(moiId, id, "propose");
  await db()
    .update(contrat)
    .set({ etat: "en_cours", accepteLe: maintenant, echeance: new Date(maintenant.getTime() + c.jours * J) })
    .where(eq(contrat.id, id));
}

/**
 * Rendre un contrat qu'on ne veut pas faire : il est annulé, sans que la cible le sache, et le parrain en tire un autre.
 * Une seule fois : celui qu'on reçoit à la place ne se rend pas.
 */
export async function rendre(moiId: Id, id: Id, maintenant = new Date(), hasard: Hasard = Math.random): Promise<void> {
  await avancer(maintenant);
  const [c] = await db()
    .update(contrat)
    .set({ etat: "annule", resoluLe: maintenant })
    .where(and(eq(contrat.id, id), eq(contrat.tueurId, moiId), inArray(contrat.etat, ["propose", "en_cours"]), isNull(contrat.remplaceId)))
    .returning({ id: contrat.id });
  if (!c) throw new ErreurAcces("INVALIDE", "Celui-ci ne se rend pas.");
  await demander(moiId, maintenant, hasard, c.id).catch(() => undefined);
}

/** Vraie vie : le tueur dit avoir rempli son contrat, avec une phrase, une photo ou une vidéo (facultatives). */
export async function envoyerPreuve(moiId: Id, id: Id, preuve: z.infer<typeof schemaPreuve>, maintenant = new Date()): Promise<void> {
  await avancer(maintenant);
  const c = await siensOuvert(moiId, id, "en_cours");
  if (c.sorte !== "vraie_vie") throw new ErreurAcces("INVALIDE", "Celui-ci se vérifie tout seul.");
  if (preuve.fichierId && !(await fichierDe(preuve.fichierId, moiId))) throw new ErreurAcces("FICHIER_REFUSE", "Cette photo n'est plus là. Renvoie-la.");
  await db()
    .update(contrat)
    .set({ etat: "preuve", preuveTexte: preuve.texte || null, preuveFichierId: preuve.fichierId, preuveLe: maintenant })
    .where(and(eq(contrat.id, id), eq(contrat.etat, "en_cours")));
}

// --- La cible -----------------------------------------------------------------------------

async function surMoiEnAttente(moiId: Id, id: Id): Promise<LigneContrat> {
  const [c] = await db()
    .select()
    .from(contrat)
    .where(and(eq(contrat.id, id), eq(contrat.cibleId, moiId), eq(contrat.etat, "preuve")));
  if (!c) throw new ErreurAcces("INTROUVABLE", "C'est déjà tranché.");
  return c;
}

/** « J'avoue » : le contrat est rempli tout de suite. « Je nie » : la bande vote 24 h. */
export async function reconnaitre(moiId: Id, id: Id, avoue: boolean, maintenant = new Date()): Promise<void> {
  await avancer(maintenant);
  const c = await surMoiEnAttente(moiId, id);
  if (avoue) {
    await db().update(contrat).set({ etat: "rempli", aveu: true, resoluLe: maintenant }).where(eq(contrat.id, id));
    await effacerPreuve(c.preuveFichierId);
  } else {
    await db()
      .update(contrat)
      .set({ etat: "vote", voteFinLe: new Date(maintenant.getTime() + HEURES_DE_VOTE * H) })
      .where(eq(contrat.id, id));
  }
}

/** La mission gêne vraiment la cible : le contrat est annulé, le tueur en reçoit un autre, sans être révélé. */
export async function refuser(moiId: Id, id: Id, maintenant = new Date(), hasard: Hasard = Math.random): Promise<void> {
  await avancer(maintenant);
  const c = await surMoiEnAttente(moiId, id);
  await db().update(contrat).set({ etat: "annule", resoluLe: maintenant }).where(eq(contrat.id, id));
  await effacerPreuve(c.preuveFichierId);
  await demander(c.tueurId, maintenant, hasard, c.id).catch(() => undefined);
}

// --- La bande -----------------------------------------------------------------------------

/** Validé ou pas validé, modifiable jusqu'à la fin. Ni le tueur ni la cible ne votent. Tout le monde a voté : c'est fini. */
export async function voter(moiId: Id, id: Id, valide: boolean, maintenant = new Date()): Promise<void> {
  await avancer(maintenant);
  const [c] = await db().select().from(contrat).where(and(eq(contrat.id, id), eq(contrat.etat, "vote")));
  if (!c) throw new ErreurAcces("INTROUVABLE", "Le vote est fini.");
  if (c.tueurId === moiId || c.cibleId === moiId) throw new ErreurAcces("INTERDIT", "Tu ne votes pas sur ton propre contrat.");
  await db()
    .insert(voteContrat)
    .values({ contratId: id, compteId: moiId, valide })
    .onConflictDoUpdate({ target: [voteContrat.contratId, voteContrat.compteId], set: { valide, creeLe: maintenant } });
  const [[votants], electeurs] = await Promise.all([
    db().select({ n: count() }).from(voteContrat).where(eq(voteContrat.contratId, id)),
    ciblesPossibles(c.tueurId, maintenant),
  ]);
  if (votants.n >= electeurs.filter((e) => e.id !== c.cibleId).length) await resoudreVote(c, maintenant);
}

// --- Sur le site : détecté tout seul ------------------------------------------------------

async function contratsSiteSur(cibleId: Id, maintenant: Date, type: RegleContrat["type"]) {
  await avancer(maintenant);
  const lignes = await db()
    .select({ id: contrat.id, regle: contrat.regle })
    .from(contrat)
    .where(and(eq(contrat.cibleId, cibleId), eq(contrat.etat, "en_cours"), eq(contrat.sorte, "site")));
  return lignes.filter((l) => l.regle?.type === type);
}

async function remplir(ids: Id[], maintenant: Date) {
  if (ids.length) await db().update(contrat).set({ etat: "rempli", resoluLe: maintenant }).where(and(inArray(contrat.id, ids), eq(contrat.etat, "en_cours")));
}

/** Après un classement de tierlist : la carte d'un membre est-elle tout en haut (ou tout en bas) ? */
export async function surClassement(
  cibleId: Id,
  t: { lignes: string[]; cartes: { id: string; genre: string; figurine: string | null }[] },
  places: Record<string, number>,
  maintenant = new Date(),
): Promise<void> {
  const ouverts = await contratsSiteSur(cibleId, maintenant, "tierlist_place");
  const remplis = ouverts.filter(({ regle }) => {
    if (regle?.type !== "tierlist_place") return false;
    const carte = t.cartes.find((c) => c.genre === "bande" && c.figurine === regle.figurine);
    return carte !== undefined && places[carte.id] === (regle.ligne === "haut" ? 0 : t.lignes.length - 1);
  });
  await remplir(
    remplis.map((r) => r.id),
    maintenant,
  );
}

/** Après la création d'une tierlist : son titre contient-il le mot du contrat ? */
export async function surCreation(cibleId: Id, titre: string, maintenant = new Date()): Promise<void> {
  const ouverts = await contratsSiteSur(cibleId, maintenant, "tierlist_creer");
  const t = sansAccents(titre);
  await remplir(
    ouverts.filter(({ regle }) => regle?.type === "tierlist_creer" && t.includes(sansAccents(regle.mot))).map((r) => r.id),
    maintenant,
  );
}

// --- Lire ---------------------------------------------------------------------------------

const iso = (d: Date | null) => (d ? d.toISOString() : null);

function monContrat(c: LigneContrat, gens: Map<Id, PersonneContrat>): MonContratDTO {
  return {
    id: c.id,
    etat: c.etat,
    sorte: c.sorte,
    mission: rediger(c.texte, c.regle),
    cible: gens.get(c.cibleId)!,
    jours: c.jours,
    echeance: iso(c.echeance),
    reponseAvant: c.preuveLe ? iso(new Date(c.preuveLe.getTime() + HEURES_POUR_REPONDRE * H)) : null,
    voteFinLe: iso(c.voteFinLe),
    remplace: c.remplaceId !== null,
    resoluLe: iso(c.resoluLe),
  };
}

/** Mon contrat ouvert ; sinon le dernier terminé depuis moins de 7 jours (pour voir le résultat). */
async function lireMonContrat(moiId: Id, maintenant: Date): Promise<LigneContrat | null> {
  const [c] = await db()
    .select()
    .from(contrat)
    .where(and(eq(contrat.tueurId, moiId), or(inArray(contrat.etat, [...OUVERTS]), and(inArray(contrat.etat, ["rempli", "rate"]), gt(contrat.resoluLe, new Date(maintenant.getTime() - JOURS_DE_TAMPON * J))))))
    .orderBy(desc(contrat.creeLe))
    .limit(1);
  return c ?? null;
}

async function affaires(lignes: LigneContrat[], moiId: Id, montrerTueur: boolean): Promise<AffaireDTO[]> {
  if (!lignes.length) return [];
  const ids = lignes.map((l) => l.id);
  const [gens, fichiers, votes] = await Promise.all([
    personnes(lignes.flatMap((l) => [l.cibleId, l.tueurId])),
    medias(lignes.flatMap((l) => (l.preuveFichierId ? [l.preuveFichierId] : []))),
    db().select().from(voteContrat).where(inArray(voteContrat.contratId, ids)),
  ]);
  return lignes.map((l) => {
    const siens = votes.filter((v) => v.contratId === l.id);
    return {
      id: l.id,
      mission: rediger(l.texte, l.regle),
      tueur: montrerTueur ? (gens.get(l.tueurId) ?? null) : null,
      cible: gens.get(l.cibleId)!,
      preuveTexte: l.preuveTexte,
      preuve: l.preuveFichierId ? (fichiers.get(l.preuveFichierId) ?? null) : null,
      reponseAvant: l.preuveLe ? iso(new Date(l.preuveLe.getTime() + HEURES_POUR_REPONDRE * H)) : null,
      voteFinLe: iso(l.voteFinLe),
      monVote: siens.find((v) => v.compteId === moiId)?.valide ?? null,
      votes: { valide: siens.filter((v) => v.valide).length, pasValide: siens.filter((v) => !v.valide).length },
    };
  });
}

/** Les contrats sur moi qui attendent ma réponse (ou que la bande tranche) : le tueur reste caché. */
async function surMoiOuverts(moiId: Id): Promise<AffaireDTO[]> {
  const lignes = await db()
    .select()
    .from(contrat)
    .where(and(eq(contrat.cibleId, moiId), inArray(contrat.etat, ["preuve", "vote"])))
    .orderBy(contrat.preuveLe);
  return affaires(lignes, moiId, false);
}

/** Les votes ouverts où j'ai mon mot à dire. */
async function votesOuverts(moiId: Id): Promise<AffaireDTO[]> {
  const lignes = await db()
    .select()
    .from(contrat)
    .where(and(eq(contrat.etat, "vote"), ne(contrat.tueurId, moiId), ne(contrat.cibleId, moiId)))
    .orderBy(contrat.voteFinLe);
  return affaires(lignes, moiId, true);
}

/** Ce qui m'est arrivé depuis 7 jours : eu (tueur révélé) ou raté (tueur caché). */
async function surMoiFinis(moiId: Id, maintenant: Date): Promise<SurMoiDTO[]> {
  const lignes = await db()
    .select()
    .from(contrat)
    .where(and(eq(contrat.cibleId, moiId), inArray(contrat.etat, ["rempli", "rate"]), gt(contrat.resoluLe, new Date(maintenant.getTime() - JOURS_DE_TAMPON * J))))
    .orderBy(desc(contrat.resoluLe));
  const gens = await personnes(lignes.map((l) => l.tueurId));
  return lignes.map((l) => ({
    id: l.id,
    etat: l.etat as "rempli" | "rate",
    mission: rediger(l.texte, l.regle),
    tueur: l.etat === "rempli" ? (gens.get(l.tueurId) ?? null) : null,
    le: l.resoluLe!.toISOString(),
  }));
}

/** Les comptes qui portent le tampon « Contrat rempli » (eus depuis moins de 7 jours). */
export async function tamponnes(maintenant = new Date()): Promise<Id[]> {
  const lignes = await db()
    .selectDistinct({ id: contrat.cibleId })
    .from(contrat)
    .where(and(eq(contrat.etat, "rempli"), gt(contrat.resoluLe, new Date(maintenant.getTime() - JOURS_DE_TAMPON * J))));
  return lignes.map((l) => l.id);
}

export async function porteLeTampon(compteId: Id, maintenant = new Date()): Promise<boolean> {
  const [l] = await db()
    .select({ id: contrat.id })
    .from(contrat)
    .where(and(eq(contrat.cibleId, compteId), eq(contrat.etat, "rempli"), gt(contrat.resoluLe, new Date(maintenant.getTime() - JOURS_DE_TAMPON * J))))
    .limit(1);
  return Boolean(l);
}

async function fil(): Promise<FilDTO[]> {
  const lignes = await db().select().from(contrat).where(eq(contrat.etat, "rempli")).orderBy(desc(contrat.resoluLe)).limit(8);
  const gens = await personnes(lignes.flatMap((l) => [l.tueurId, l.cibleId]));
  return lignes.map((l) => ({ id: l.id, tueur: gens.get(l.tueurId)!, cible: gens.get(l.cibleId)!, mission: rediger(l.texte, l.regle), le: l.resoluLe!.toISOString(), aveu: l.aveu }));
}

async function tableau(): Promise<TableauDTO> {
  const [tueurs, cibles] = await Promise.all([
    db().select({ id: contrat.tueurId, n: count() }).from(contrat).where(eq(contrat.etat, "rempli")).groupBy(contrat.tueurId).orderBy(desc(count())).limit(5),
    db().select({ id: contrat.cibleId, n: count() }).from(contrat).where(eq(contrat.etat, "rempli")).groupBy(contrat.cibleId).orderBy(desc(count())).limit(5),
  ]);
  const gens = await personnes([...tueurs, ...cibles].map((l) => l.id));
  const enListe = (l: { id: Id; n: number }[]) => l.flatMap((x) => (gens.has(x.id) ? [{ personne: gens.get(x.id)!, n: x.n }] : []));
  return { tueurs: enListe(tueurs), cibles: enListe(cibles) };
}

export async function page(moiId: Id, admin: boolean, maintenant = new Date()): Promise<PageContratDTO> {
  await avancer(maintenant);
  const [c, aReconnaitre, aTrancher, surMoi, f, t, tampons, n] = await Promise.all([
    lireMonContrat(moiId, maintenant),
    surMoiOuverts(moiId),
    votesOuverts(moiId),
    surMoiFinis(moiId, maintenant),
    fil(),
    tableau(),
    tamponnes(maintenant),
    nbMissions(moiId),
  ]);
  const gens = await personnes(c ? [moiId, c.cibleId] : [moiId]);
  return {
    moi: gens.get(moiId)!,
    admin,
    contrat: c ? monContrat(c, gens) : null,
    aReconnaitre,
    aTrancher,
    surMoi,
    fil: f,
    tableau: t,
    tamponnes: tampons,
    nbMissions: n,
  };
}

/** Quelque chose attend ma réponse : on dit m'avoir eu, ou un vote où je n'ai rien dit. Pour la pastille du menu, sur toutes les pages. */
export async function appelle(moiId: Id): Promise<boolean> {
  const monVote = db().select({ n: sql`1` }).from(voteContrat).where(and(eq(voteContrat.contratId, contrat.id), eq(voteContrat.compteId, moiId)));
  const [l] = await db()
    .select({ id: contrat.id })
    .from(contrat)
    .where(or(and(eq(contrat.etat, "preuve"), eq(contrat.cibleId, moiId)), and(eq(contrat.etat, "vote"), ne(contrat.tueurId, moiId), ne(contrat.cibleId, moiId), notExists(monVote))))
    .limit(1);
  return Boolean(l);
}

/** Le widget de l'accueil : ce qui presse (répondre, voter), mon contrat, ou ce qui m'est arrivé. */
export async function widget(moiId: Id, maintenant = new Date()): Promise<WidgetContratDTO> {
  await avancer(maintenant);
  const [c, aReconnaitre, aTrancher, surMoi, n] = await Promise.all([
    lireMonContrat(moiId, maintenant),
    surMoiOuverts(moiId),
    votesOuverts(moiId),
    surMoiFinis(moiId, maintenant),
    nbMissions(moiId),
  ]);
  const cible = c ? await personnes([c.cibleId]) : new Map();
  return {
    contrat: c ? monContrat(c, cible) : null,
    aReconnaitre: aReconnaitre.find((a) => a.voteFinLe === null) ?? null,
    aTrancher: aTrancher.find((a) => a.monVote === null) ?? null,
    eu: surMoi.find((s) => s.etat === "rempli" && Date.parse(s.le) > maintenant.getTime() - 2 * J) ?? null,
    nbMissions: n,
  };
}
