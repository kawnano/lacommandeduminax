/** Le déroulé de la révélation, en secondes depuis que le serveur l'annonce : les têtes tombent, l'aiguille s'affole, puis s'arrête sur la cible. */

const DEBUT_S = 0.1;
const TETE_S = 0.16;
/** À beaucoup, les têtes tombent plus vite : on n'attend jamais l'aiguille plus longtemps que ça. */
const TETES_S = 1;
const AFFOLE_S = 1.7;

export type Deroule = {
  /** Quand tombe la tête du i-ème joueur. */
  tete: (i: number) => number;
  /** L'aiguille part dans tous les sens (null : pas de suspense), va vers la cible, s'arrête et montre les zones. */
  affole: number | null;
  vise: number;
  arret: number;
  /** Les points au-dessus des têtes, puis l'action pour la suite. */
  points: number;
  fini: number;
};

/** `n` : combien de têtes à montrer. `passee` : personne n'a donné d'indice, la cible se montre tout de suite. */
export function deroule(n: number, passee: boolean): Deroule {
  if (passee || !n) return { tete: () => 0, affole: null, vise: 0, arret: 0.6, points: 0.8, fini: 1 };
  const pas = Math.min(TETE_S, TETES_S / n);
  const affole = DEBUT_S + n * pas + 0.35;
  return { tete: (i) => DEBUT_S + i * pas, affole, vise: affole + AFFOLE_S - 0.6, arret: affole + AFFOLE_S, points: affole + AFFOLE_S + 0.5, fini: affole + AFFOLE_S + 1.3 };
}
