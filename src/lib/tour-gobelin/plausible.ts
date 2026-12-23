import { AMELIORATIONS, CROIT, couronnesADepenser, couronnesTotales, DECRETS, METIERS, R, type Etat } from "./regles";

/**
 * Une partie que le jeu peut vraiment produire. Les limites viennent des règles (regles.ts), pas de scores observés :
 * elles sont au-dessus de ce qu'atteindrait un joueur parfait qui ne dort jamais, pour ne jamais refuser une vraie partie.
 */

/** Le jeu est en ligne depuis le 22/12/2026 au soir ; trois jours de marge (absences, horloges décalées). */
export const SORTIE_MS = Date.UTC(2026, 11, 19);

/**
 * Ce que la production peut gagner au mieux, en moyenne : la frénésie sans arrêt (×7), les tas d'or des pépites
 * (900 s de production, au plus une fois par minute et deux fois sur cinq : ×6), et vingt touchers par seconde qui en rapportent 3 % (×4).
 */
const AU_MIEUX = 7 + 6 + 4;
const TOUCHERS = 20 * 8 * 3 * R.frenMult;
/** Les recrues que ce décret offre à chaque tour neuve. */
const OFFERTES = 10;

/** Combien de recrues d'un métier on peut avoir payées avec cet or, au prix le plus bas. */
const recruesMax = (or: number, cout: number) => Math.floor(Math.log1p((or * (CROIT - 1)) / (cout * 0.9)) / Math.log(CROIT) + 1e-9);

/** L'or gagné par seconde, au plus, quand on en a gagné `vie` depuis le début : tout l'or dans chaque métier à la fois. */
function gainMax(vie: number): number {
  const couronnes = couronnesTotales(vie);
  const lourde = DECRETS.find((d) => d.id === "d8")!.cout;
  let s = 0;
  METIERS.forEach((m, k) => {
    if (m.tour > couronnes) return;
    const n = recruesMax(vie, m.cout) + (k === 0 && couronnes ? OFFERTES : 0);
    if (n) s += m.prod * n * 2 ** AMELIORATIONS.filter((u) => u.k === k && u.cout <= vie).length;
  });
  return s * (1 + couronnes * (couronnes >= lourde ? 0.02 : 0.01)) * AU_MIEUX + TOUCHERS;
}

/** L'or le plus haut qu'on puisse avoir gagné en `secondes` de jeu. */
export function vieMax(secondes: number): number {
  let vie = 100;
  for (let t = 0; t < secondes; ) {
    // Pour passer de `vie` à `suivante`, il faut au moins le temps qu'on y mettrait au rythme de l'arrivée.
    const suivante = vie * 1.05;
    t += (suivante - vie) / gainMax(suivante);
    vie = suivante;
  }
  return vie;
}

/** L'or dépensé dans cette tour, au moins : les recrues au prix le plus bas (sans celles offertes) et les améliorations. */
export function depense(e: Etat): number {
  const remise = e.decrets.includes("d5") ? 0.9 : 1;
  const recrues = METIERS.reduce((s, m, k) => {
    const offertes = k === 0 && e.decrets.includes("d2") ? Math.min(OFFERTES, e.b[0]) : 0;
    return s + (m.cout * remise * (CROIT ** e.b[k] - CROIT ** offertes)) / (CROIT - 1);
  }, 0);
  return recrues + AMELIORATIONS.reduce((s, u) => s + (e.up.includes(u.id) ? u.cout : 0), 0);
}

export function partiePlausible(e: Etat, maintenant = Date.now()): boolean {
  // Les gains s'additionnent par millions : un milliardième d'écart d'arrondi est normal.
  const marge = e.total * 1e-6 + 1;
  return (
    e.vie <= vieMax(Math.max(0, maintenant - SORTIE_MS) / 1000) &&
    e.total <= e.vie &&
    e.couronnes <= couronnesTotales(e.vie) &&
    couronnesADepenser(e) >= 0 &&
    // Une tour neuve rapporte au moins une couronne.
    e.tours <= e.couronnes &&
    e.b.every((n) => n < 5000) &&
    depense(e) + e.or <= e.total + marge
  );
}
