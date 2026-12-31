import "server-only";
import type { Vues } from "./tirage";

/**
 * Ce que chacun a déjà vu dans les quiz, en mémoire : un membre par son compte, un visiteur par son appareil.
 * Ni base ni requête ici. Pour les membres, base.ts relit la mémoire à l'arrivée dans un salon et garde chaque question vue ;
 * un visiteur la perd au redémarrage du site.
 */
export type QuiVoit = { compteId: string | null; jeton: string };
type Ecrire = (comptes: string[], question: string, le: Date) => void;

/** Au-delà, on oublie ceux qui ont joué il y a le plus longtemps (les membres restent en base). */
export const MAX_JOUEURS_RETENUS = 500;

const CLE = Symbol.for("minax.quiz.vues");
type Etat = { joueurs: Map<string, Map<string, number>>; /** Les membres dont la base a été relue. */ repris: Set<string>; ecrire: Ecrire | null };
type AvecEtat = typeof globalThis & { [CLE]?: Etat };

function etat(): Etat {
  const g = globalThis as AvecEtat;
  g[CLE] ??= { joueurs: new Map(), repris: new Set(), ecrire: null };
  return g[CLE];
}

const cleDe = (q: QuiVoit) => (q.compteId ? `c:${q.compteId}` : `a:${q.jeton}`);

/** La mémoire d'un joueur, remise en tête de liste (la plus ancienne part la première). */
function memoireDe(cle: string): Map<string, number> {
  const { joueurs, repris } = etat();
  const m = joueurs.get(cle) ?? new Map<string, number>();
  joueurs.delete(cle);
  joueurs.set(cle, m);
  while (joueurs.size > MAX_JOUEURS_RETENUS) {
    const ancien = joueurs.keys().next().value!;
    joueurs.delete(ancien);
    repris.delete(ancien);
  }
  return m;
}

export const vuesDe = (q: QuiVoit): Vues => memoireDe(cleDe(q));

/** Une question vient d'être posée à ces joueurs. */
export function noterVue(qui: readonly QuiVoit[], question: string, maintenant = Date.now()) {
  for (const q of qui) memoireDe(cleDe(q)).set(question, maintenant);
  const comptes = [...new Set(qui.flatMap((q) => (q.compteId ? [q.compteId] : [])))];
  if (comptes.length) etat().ecrire?.(comptes, question, new Date(maintenant));
}

/** Ce que la base retient d'un membre, ajouté à ce qu'on sait déjà. */
export function reprendre(compteId: string, lignes: readonly { question: string; vueLe: Date }[]) {
  const m = memoireDe(`c:${compteId}`);
  for (const { question, vueLe } of lignes) m.set(question, Math.max(m.get(question) ?? 0, vueLe.getTime()));
  etat().repris.add(`c:${compteId}`);
}

export const dejaRepris = (compteId: string): boolean => etat().repris.has(`c:${compteId}`);

export function brancherEcriture(ecrire: Ecrire) {
  etat().ecrire = ecrire;
}

/** Pour les tests : tout oublier. */
export function _oublier() {
  etat().joueurs.clear();
  etat().repris.clear();
  etat().ecrire = null;
}
