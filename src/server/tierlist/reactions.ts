import "server-only";
import { and, asc, desc, eq, isNull, ne } from "drizzle-orm";
import type { EchangeDTO, ReactionTierlist } from "@/lib/tierlist";
import type { Id } from "@/lib/types";
import { classementImporte, classementTierlist, compte, motTierlist, reactionTierlist } from "../../../db/schema";
import { ErreurAcces } from "../acces";
import { db } from "../db";
import type { CompteConnecte } from "../session";
import { lire, personne } from "./service";

/**
 * Réagir à la tierlist d'un ami, comme dans Recos : « J'aime », la tomate, un mot. Réservé aux comptes.
 * Une réaction vise un classement : celui d'un compte, ou celui, importé, d'un ami d'alors (`cible_id` vide, un seul par tierlist).
 */
export { schemaMot } from "../recos/service";

const auteur = { id: compte.id, nom: compte.nomAffiche, figurine: compte.figurine, identifiant: compte.identifiant };

/** Les réactions et les mots de chaque classement d'une tierlist, par `personne.id`. */
export async function lireEchanges(id: Id): Promise<Record<string, EchangeDTO>> {
  const [importes, reactions, mots] = await Promise.all([
    db().select({ id: classementImporte.id }).from(classementImporte).where(eq(classementImporte.tierlistId, id)),
    db()
      .select({ cible: reactionTierlist.cibleId, valeur: reactionTierlist.valeur, de: auteur })
      .from(reactionTierlist)
      .innerJoin(compte, eq(compte.id, reactionTierlist.compteId))
      .where(and(eq(reactionTierlist.tierlistId, id), isNull(compte.desactiveLe)))
      .orderBy(desc(reactionTierlist.creeLe)),
    db()
      .select({ id: motTierlist.id, cible: motTierlist.cibleId, texte: motTierlist.texte, de: auteur })
      .from(motTierlist)
      .innerJoin(compte, eq(compte.id, motTierlist.compteId))
      .where(and(eq(motTierlist.tierlistId, id), isNull(compte.desactiveLe)))
      .orderBy(asc(motTierlist.creeLe)),
  ]);
  const echanges: Record<string, EchangeDTO> = {};
  const de = (cible: Id | null) => (echanges[cible ?? importes[0]?.id ?? ""] ??= { reactions: [], mots: [] });
  for (const r of reactions) de(r.cible).reactions.push({ de: personne(r.de), valeur: r.valeur });
  for (const m of mots) de(m.cible).mots.push({ id: m.id, de: personne(m.de), texte: m.texte });
  return echanges;
}

/** Le classement visé, s'il existe encore : l'id de son compte, ou null pour celui importé. */
async function cibleDe(id: Id, cible: Id): Promise<Id | null> {
  await lire(id, true);
  const [[c], [i]] = await Promise.all([
    db().select({ id: classementTierlist.compteId }).from(classementTierlist).where(and(eq(classementTierlist.tierlistId, id), eq(classementTierlist.compteId, cible))),
    db().select({ id: classementImporte.id }).from(classementImporte).where(and(eq(classementImporte.tierlistId, id), eq(classementImporte.id, cible))),
  ]);
  if (c) return c.id;
  if (i) return null;
  throw new ErreurAcces("INTROUVABLE", "Cette tierlist n'est plus là.");
}

/** Pose, change ou enlève (`null`) sa réaction. On ne réagit pas à sa propre tierlist. */
export async function reagir(id: Id, cible: Id, valeur: ReactionTierlist | null, moiId: Id): Promise<void> {
  const cibleId = await cibleDe(id, cible);
  if (cibleId === moiId) throw new ErreurAcces("INTERDIT", "C'est ta tierlist.");
  if (!valeur) {
    await db()
      .delete(reactionTierlist)
      .where(and(eq(reactionTierlist.tierlistId, id), cibleId ? eq(reactionTierlist.cibleId, cibleId) : isNull(reactionTierlist.cibleId), eq(reactionTierlist.compteId, moiId)));
    return;
  }
  const maj = { valeur, creeLe: new Date() };
  await db()
    .insert(reactionTierlist)
    .values({ tierlistId: id, cibleId, compteId: moiId, ...maj })
    .onConflictDoUpdate({ target: [reactionTierlist.tierlistId, reactionTierlist.cibleId, reactionTierlist.compteId], set: maj, setWhere: ne(reactionTierlist.valeur, valeur) });
}

export async function ecrire(id: Id, cible: Id, texte: string, moiId: Id): Promise<Id> {
  const cibleId = await cibleDe(id, cible);
  const [m] = await db().insert(motTierlist).values({ tierlistId: id, cibleId, compteId: moiId, texte }).returning({ id: motTierlist.id });
  return m.id;
}

export async function effacer(motId: Id, moi: CompteConnecte): Promise<void> {
  await db().delete(motTierlist).where(moi.adminSite ? eq(motTierlist.id, motId) : and(eq(motTierlist.id, motId), eq(motTierlist.compteId, moi.id)));
}
