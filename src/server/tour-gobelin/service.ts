import "server-only";
import { and, asc, count, desc, eq, gt, isNull, or, sql } from "drizzle-orm";
import { figurineActuelle, figurineDuNom } from "@/lib/bande";
import { lirePerso } from "@/lib/figurines";
import { TAILLE_CLASSEMENT, type ClassementTour, type LigneTour } from "@/lib/tour-gobelin/classement";
import { lireEtat, type Etat } from "@/lib/tour-gobelin/regles";
import { compte, tourGobelin } from "../../../db/schema";
import { prenomsBande } from "../bande";
import { db } from "../db";

/** La tête d'un compte : celle qu'il a choisie (ou faite dans l'atelier), sinon celle de son pseudo. */
function tete(choisie: string | null, identifiant: string): string | null {
  if (lirePerso(choisie)) return choisie;
  const p = prenomsBande();
  return figurineActuelle(p, choisie) ?? figurineDuNom(p, identifiant);
}

/** La partie gardée pour ce compte, ou null. */
export async function lire(compteId: string): Promise<Etat | null> {
  const [l] = await db().select({ etat: tourGobelin.etat }).from(tourGobelin).where(eq(tourGobelin.compteId, compteId));
  return l ? lireEtat(l.etat) : null;
}

/**
 * Garde la partie si elle est au moins aussi avancée que celle du compte (or gagné depuis le début).
 * Rend aussi la partie d'avant (tours bâties, début de sa tour), pour noter une tour neuve dans l'historique.
 */
export async function garder(compteId: string, e: Etat): Promise<{ garde: boolean; avant: { tours: number; debut: number } | null }> {
  const [l] = await db().select({ tours: tourGobelin.tours, etat: tourGobelin.etat }).from(tourGobelin).where(eq(tourGobelin.compteId, compteId));
  const avant = l ? { tours: l.tours, debut: lireEtat(l.etat)?.debut ?? Date.now() } : null;
  const lignes = await db()
    .insert(tourGobelin)
    .values({ compteId, etat: e, couronnes: e.couronnes, vie: e.vie, tours: e.tours })
    .onConflictDoUpdate({
      target: tourGobelin.compteId,
      set: { etat: e, couronnes: e.couronnes, vie: e.vie, tours: e.tours, majLe: new Date() },
      setWhere: sql`excluded.vie >= ${tourGobelin.vie}`,
    })
    .returning({ vie: tourGobelin.vie });
  return { garde: lignes.length > 0, avant };
}

/** Le classement : le plus de couronnes, puis le plus d'or gagné depuis le début ; et ma ligne si j'ai joué. */
export async function classement(moiId: string | null): Promise<ClassementTour> {
  const choix = { compteId: tourGobelin.compteId, couronnes: tourGobelin.couronnes, vie: tourGobelin.vie, nom: compte.nomAffiche, figurine: compte.figurine, identifiant: compte.identifiant };
  const haut = await db()
    .select(choix)
    .from(tourGobelin)
    .innerJoin(compte, eq(compte.id, tourGobelin.compteId))
    .where(isNull(compte.desactiveLe))
    .orderBy(desc(tourGobelin.couronnes), desc(tourGobelin.vie), asc(tourGobelin.majLe))
    .limit(TAILLE_CLASSEMENT);
  const ligne = (l: (typeof haut)[number], rang: number): LigneTour => ({
    rang, nom: l.nom, figurine: tete(l.figurine, l.identifiant), couronnes: l.couronnes, vie: l.vie, toi: l.compteId === moiId,
  });
  const lignes = haut.map((l, i) => ligne(l, i + 1));
  let moi = lignes.find((l) => l.toi) ?? null;
  if (!moi && moiId) {
    const [m] = await db().select(choix).from(tourGobelin).innerJoin(compte, eq(compte.id, tourGobelin.compteId)).where(eq(tourGobelin.compteId, moiId));
    if (m) {
      const [{ n }] = await db()
        .select({ n: count() })
        .from(tourGobelin)
        .innerJoin(compte, eq(compte.id, tourGobelin.compteId))
        .where(and(isNull(compte.desactiveLe), or(gt(tourGobelin.couronnes, m.couronnes), and(eq(tourGobelin.couronnes, m.couronnes), gt(tourGobelin.vie, m.vie)))));
      moi = ligne(m, n + 1);
    }
  }
  return { lignes, moi, connecte: moiId !== null };
}
