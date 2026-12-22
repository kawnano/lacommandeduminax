import "server-only";
import { and, asc, count, desc, eq, gt, isNull, sql } from "drizzle-orm";
import { figurineActuelle, figurineDuNom } from "@/lib/bande";
import { lirePerso } from "@/lib/figurines";
import { TAILLE_CLASSEMENT, type ClassementPlus, type IdSujet, type LignePlus } from "@/lib/plus-ou-moins";
import { compte, scorePlus } from "../../../db/schema";
import { prenomsBande } from "../bande";
import { db } from "../db";

/** La meilleure barre de chaque compte : la garder, la classer (même forme que La course du rat). */

function tete(choisie: string | null, identifiant: string): string | null {
  if (lirePerso(choisie)) return choisie;
  const p = prenomsBande();
  return figurineActuelle(p, choisie) ?? figurineDuNom(p, identifiant);
}

/** Garde la partie si elle bat le record du compte. Rend true quand c'est un nouveau record. */
export async function enregistrer(compteId: string, p: { kilos: number; bonnes: number; sujet: IdSujet }): Promise<boolean> {
  const lignes = await db()
    .insert(scorePlus)
    .values({ compteId, ...p })
    .onConflictDoUpdate({ target: scorePlus.compteId, set: { ...p, faitLe: new Date() }, setWhere: sql`excluded.kilos > ${scorePlus.kilos}` })
    .returning({ kilos: scorePlus.kilos });
  return lignes.length > 0;
}

/** Le classement : les barres les plus lourdes des comptes actifs, et ma ligne si j'ai joué. À poids égal, même rang. */
export async function classement(moiId: string | null): Promise<ClassementPlus> {
  const lire = () =>
    db()
      .select({ compteId: scorePlus.compteId, kilos: scorePlus.kilos, nom: compte.nomAffiche, figurine: compte.figurine, identifiant: compte.identifiant })
      .from(scorePlus)
      .innerJoin(compte, eq(compte.id, scorePlus.compteId));
  const haut = await lire().where(isNull(compte.desactiveLe)).orderBy(desc(scorePlus.kilos), asc(scorePlus.faitLe)).limit(TAILLE_CLASSEMENT);
  const ligne = (l: (typeof haut)[number], rang: number): LignePlus => ({ rang, nom: l.nom, figurine: tete(l.figurine, l.identifiant), kilos: l.kilos, toi: l.compteId === moiId });
  const lignes = haut.map((l) => ligne(l, 1 + haut.filter((x) => x.kilos > l.kilos).length));

  let moi = lignes.find((l) => l.toi) ?? null;
  if (!moi && moiId) {
    const [m] = await lire().where(eq(scorePlus.compteId, moiId));
    if (m) {
      const [{ n }] = await db()
        .select({ n: count() })
        .from(scorePlus)
        .innerJoin(compte, eq(compte.id, scorePlus.compteId))
        .where(and(isNull(compte.desactiveLe), gt(scorePlus.kilos, m.kilos)));
      moi = ligne(m, n + 1);
    }
  }
  return { lignes, moi, connecte: moiId !== null };
}
