import "server-only";
import { and, asc, count, desc, eq, gt, isNull, sql } from "drizzle-orm";
import { figurineActuelle, figurineDuNom } from "@/lib/bande";
import { lirePerso } from "@/lib/figurines";
import { TAILLE_CLASSEMENT, type ClassementNeufVies, type LigneNeufVies, type Montee } from "@/lib/neuf-vies/classement";
import { compte, scoreNeufVies } from "../../../db/schema";
import { prenomsBande } from "../bande";
import { db } from "../db";

/** La tête d'un compte : celle qu'il a choisie (ou faite dans l'atelier), sinon celle de son pseudo ; « base » et inconnu : pas de tête. */
function tete(choisie: string | null, identifiant: string): string | null {
  if (lirePerso(choisie)) return choisie;
  const p = prenomsBande();
  return figurineActuelle(p, choisie) ?? figurineDuNom(p, identifiant);
}

/** Garde la montée si elle bat le record du compte. Rend true quand c'est un nouveau record. */
export async function enregistrer(compteId: string, c: Montee): Promise<boolean> {
  const lignes = await db()
    .insert(scoreNeufVies)
    .values({ compteId, hauteur: c.hauteur, sardines: c.sardines, duree: c.duree })
    .onConflictDoUpdate({
      target: scoreNeufVies.compteId,
      set: { hauteur: c.hauteur, sardines: c.sardines, duree: c.duree, faitLe: new Date() },
      setWhere: sql`excluded.hauteur > ${scoreNeufVies.hauteur}`,
    })
    .returning({ hauteur: scoreNeufVies.hauteur });
  return lignes.length > 0;
}

/** Le classement : les plus hautes montées des comptes actifs, et ma ligne si j'ai joué. */
export async function classement(moiId: string | null): Promise<ClassementNeufVies> {
  const haut = await db()
    .select({ compteId: scoreNeufVies.compteId, hauteur: scoreNeufVies.hauteur, nom: compte.nomAffiche, figurine: compte.figurine, identifiant: compte.identifiant })
    .from(scoreNeufVies)
    .innerJoin(compte, eq(compte.id, scoreNeufVies.compteId))
    .where(isNull(compte.desactiveLe))
    .orderBy(desc(scoreNeufVies.hauteur), asc(scoreNeufVies.faitLe))
    .limit(TAILLE_CLASSEMENT);

  // À hauteur égale, même rang.
  const lignes: LigneNeufVies[] = [];
  haut.forEach((l, i) => {
    const avant = lignes[i - 1];
    const rang = avant && avant.hauteur === l.hauteur ? avant.rang : i + 1;
    lignes.push({ rang, nom: l.nom, figurine: tete(l.figurine, l.identifiant), hauteur: l.hauteur, toi: l.compteId === moiId });
  });

  let moi = lignes.find((l) => l.toi) ?? null;
  if (!moi && moiId) {
    const [m] = await db()
      .select({ hauteur: scoreNeufVies.hauteur, nom: compte.nomAffiche, figurine: compte.figurine, identifiant: compte.identifiant })
      .from(scoreNeufVies)
      .innerJoin(compte, eq(compte.id, scoreNeufVies.compteId))
      .where(eq(scoreNeufVies.compteId, moiId));
    if (m) {
      const [{ n }] = await db()
        .select({ n: count() })
        .from(scoreNeufVies)
        .innerJoin(compte, eq(compte.id, scoreNeufVies.compteId))
        .where(and(isNull(compte.desactiveLe), gt(scoreNeufVies.hauteur, m.hauteur)));
      moi = { rang: n + 1, nom: m.nom, figurine: tete(m.figurine, m.identifiant), hauteur: m.hauteur, toi: true };
    }
  }
  return { lignes, moi, connecte: moiId !== null };
}
