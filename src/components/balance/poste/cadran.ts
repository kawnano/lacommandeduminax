/** Le cadran du poste, sans dessin : où tombe une valeur de 0 à 100 sur le demi-cercle, et comment les têtes s'écartent quand elles se gênent. */

/** Le centre du cadran, et la distance où se tiennent les têtes. */
export const CENTRE_Y = 0.9;
export const RAYON_TETES = 4.92;
/** Le rayon d'un jeton. */
export const JETON = 0.64;
/** La pancarte de l'indice : la place où on écrit. */
export const PANCARTE = { l: 4.8, h: 1.44 };
/** L'écart le plus petit entre deux têtes, en unités du cadran (0 à 100) : un peu plus qu'un jeton. */
export const SERRE = 8.6;

/** Une tête plus loin que ça de sa position n'a plus de tige : elle traverserait le cadran. */
export const TIGE_MAX = 14;

const borner = (v: number) => Math.max(0, Math.min(100, v));
export const angleDe = (v: number) => Math.PI * (1 - v / 100);
export const pointCadran = (rayon: number, v: number): [number, number] => [Math.cos(angleDe(v)) * rayon, CENTRE_Y + Math.sin(angleDe(v)) * rayon];
/** La valeur visée par un point, d'après son écart au centre (vers la droite, vers le haut). Sous le cadran, on reste au bord. */
export const valeurDe = (droite: number, haut: number) => borner(Math.round((1 - Math.atan2(Math.max(0, haut), droite) / Math.PI) * 1000) / 10);

/**
 * Les places des têtes, dans l'ordre des positions données : celles qui se couvriraient s'écartent, sans changer d'ordre ; leur tige
 * montre alors leur vraie position. À beaucoup, l'écart se resserre pour que tout le monde tienne sur le demi-cercle.
 */
export function ecarter(positions: readonly number[]): number[] {
  const n = positions.length;
  const ordre = positions.map((_, i) => i).sort((a, b) => positions[a] - positions[b] || a - b);
  const place = [...positions];
  const ecart = Math.min(SERRE, n > 1 ? 106 / (n - 1) : SERRE);
  for (let tour = 0; tour < 60; tour++)
    for (let k = 1; k < n; k++) {
      const [a, b] = [ordre[k - 1], ordre[k]];
      const manque = ecart - (place[b] - place[a]);
      if (manque <= 0.01) continue;
      place[b] += manque / 2;
      place[a] -= manque / 2;
    }
  if (!n) return place;
  const bas = place[ordre[0]];
  const haut = place[ordre[n - 1]];
  const decale = bas < -3 ? -3 - bas : haut > 103 ? 103 - haut : 0;
  return place.map((p) => p + decale);
}
