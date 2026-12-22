import "server-only";
import { and, asc, count, desc, eq, gt, isNull, sql } from "drizzle-orm";
import { figurineActuelle, figurineDuNom } from "@/lib/bande";
import { lirePerso } from "@/lib/figurines";
import { compter, COMPTEURS_VIDES, type Compteurs, type MatchCompte } from "@/lib/lucarne/objectifs";
import { NB_TOURS, TAILLE_CLASSEMENT, type ClassementLucarne, type LigneLucarne, type TourGagne } from "@/lib/lucarne/tournoi";
import { compte, progresLucarne, scoreLucarne } from "../../../db/schema";
import { prenomsBande } from "../bande";
import { db } from "../db";
import { modeSimulation } from "../mode";

/** La tête d'un compte : celle qu'il a choisie (ou faite dans l'atelier), sinon celle de son pseudo ; « base » et inconnu : pas de tête. */
function tete(choisie: string | null, identifiant: string): string | null {
  if (lirePerso(choisie)) return choisie;
  const p = prenomsBande();
  return figurineActuelle(p, choisie) ?? figurineDuNom(p, identifiant);
}

/**
 * Un tour du tournoi gagné : les points du tournoi en cours sont gardés s'ils battent le meilleur du compte,
 * et une finale gagnée ajoute une coupe. Rend true quand c'est un nouveau record.
 */
export async function enregistrer(compteId: string, t: TourGagne): Promise<boolean> {
  const coupe = t.tour === NB_TOURS - 1 ? 1 : 0;
  const [l] = await db()
    .insert(scoreLucarne)
    .values({ compteId, points: t.points, tour: t.tour, figurine: t.figurine, coupes: coupe })
    .onConflictDoUpdate({
      target: scoreLucarne.compteId,
      set: {
        points: sql`greatest(${scoreLucarne.points}, excluded.points)`,
        tour: sql`case when excluded.points > ${scoreLucarne.points} then excluded.tour else ${scoreLucarne.tour} end`,
        figurine: sql`case when excluded.points > ${scoreLucarne.points} then excluded.figurine else ${scoreLucarne.figurine} end`,
        faitLe: sql`case when excluded.points > ${scoreLucarne.points} then now() else ${scoreLucarne.faitLe} end`,
        coupes: sql`${scoreLucarne.coupes} + ${coupe}`,
      },
    })
    .returning({ points: scoreLucarne.points });
  return l?.points === t.points;
}

/** Le classement : les meilleurs tournois des comptes actifs, et ma ligne si j'ai joué. */
export async function classement(moiId: string | null): Promise<ClassementLucarne> {
  const champs = { compteId: scoreLucarne.compteId, points: scoreLucarne.points, coupes: scoreLucarne.coupes, nom: compte.nomAffiche, figurine: compte.figurine, identifiant: compte.identifiant };
  const haut = await db()
    .select(champs)
    .from(scoreLucarne)
    .innerJoin(compte, eq(compte.id, scoreLucarne.compteId))
    .where(isNull(compte.desactiveLe))
    .orderBy(desc(scoreLucarne.points), asc(scoreLucarne.faitLe))
    .limit(TAILLE_CLASSEMENT);

  // À points égaux, même rang.
  const lignes: LigneLucarne[] = [];
  haut.forEach((l, i) => {
    const avant = lignes[i - 1];
    const rang = avant && avant.points === l.points ? avant.rang : i + 1;
    lignes.push({ rang, nom: l.nom, figurine: tete(l.figurine, l.identifiant), points: l.points, coupes: l.coupes, toi: l.compteId === moiId });
  });

  let moi = lignes.find((l) => l.toi) ?? null;
  if (!moi && moiId) {
    const [m] = await db().select(champs).from(scoreLucarne).innerJoin(compte, eq(compte.id, scoreLucarne.compteId)).where(eq(scoreLucarne.compteId, moiId));
    if (m) {
      const [{ n }] = await db()
        .select({ n: count() })
        .from(scoreLucarne)
        .innerJoin(compte, eq(compte.id, scoreLucarne.compteId))
        .where(and(isNull(compte.desactiveLe), gt(scoreLucarne.points, m.points)));
      moi = { rang: n + 1, nom: m.nom, figurine: tete(m.figurine, m.identifiant), points: m.points, coupes: m.coupes, toi: true };
    }
  }
  return { lignes, moi, connecte: moiId !== null };
}

// --- Les objectifs (personnages à gagner) -----------------------------------------------------------

/** Les compteurs des objectifs d'un compte, coupes comprises (zéro avant le premier match). */
export async function lireCompteurs(compteId: string): Promise<Compteurs> {
  const [[p], [c]] = await Promise.all([
    db()
      .select({ tetes: progresLucarne.tetes, propres: progresLucarne.propres, victoires: progresLucarne.victoires, duels: progresLucarne.duels, noel: progresLucarne.noel })
      .from(progresLucarne)
      .where(eq(progresLucarne.compteId, compteId)),
    db().select({ coupes: scoreLucarne.coupes }).from(scoreLucarne).where(eq(scoreLucarne.compteId, compteId)),
  ]);
  return { ...COMPTEURS_VIDES, ...p, coupes: c?.coupes ?? 0 };
}

/** Ajoute aux compteurs du compte ce que vaut ce match (`duel` : un duel gagné contre un ami). Rend les compteurs à jour. */
export async function compterMatch(compteId: string, m: MatchCompte | null, duel = false): Promise<Compteurs> {
  if (!m && !duel) return lireCompteurs(compteId);
  const ajout = compter(COMPTEURS_VIDES, m ?? { gagne: false, encaisses: 0, tetes: 0 });
  const d = duel ? 1 : 0;
  await db()
    .insert(progresLucarne)
    .values({ compteId, tetes: ajout.tetes, propres: ajout.propres, victoires: ajout.victoires, duels: d, noel: ajout.noel })
    .onConflictDoUpdate({
      target: progresLucarne.compteId,
      set: {
        tetes: sql`${progresLucarne.tetes} + ${ajout.tetes}`,
        propres: sql`${progresLucarne.propres} + ${ajout.propres}`,
        victoires: sql`${progresLucarne.victoires} + ${ajout.victoires}`,
        duels: sql`${progresLucarne.duels} + ${d}`,
        noel: sql`${progresLucarne.noel} + ${ajout.noel}`,
        changeLe: sql`now()`,
      },
    });
  return lireCompteurs(compteId);
}

/** Un duel gagné contre quelqu'un d'autre (objectif de la Livreuse), compté sans faire attendre le salon. */
export function noterDuelGagne(compteId: string, encaisses: number): void {
  if (modeSimulation()) return;
  compterMatch(compteId, { gagne: true, encaisses, tetes: 0 }, true).catch((e) => console.error("[lucarne] duel gagné non compté", e));
}
