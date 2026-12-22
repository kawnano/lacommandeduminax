/**
 * Dessine le portrait d'une tête en volume avec le seul processeur : la même lumière et la même matière que dans les jeux
 * (src/components/jeux/figurines3d.ts), le même cadrage que les portraits du site (docs/design/comptoir/figurines/portraits.mjs).
 * Une tête, une image fixe : quelques dizaines de millisecondes, sans carte graphique.
 */
import { CADRAGE_CORPS, type Maillage } from "@/components/figurines/visage3d";
import { lumiere, tourner } from "@/components/jeux/figurines3d";

type V3 = [number, number, number];
const { abs, cos, hypot, max, min, sin, sqrt } = Math;
const borne = (x: number) => min(1, max(0, x));
const pente = (a: number, b: number, x: number) => {
  const t = borne((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const norme = ([x, y, z]: V3): V3 => {
  const l = hypot(x, y, z) || 1;
  return [x / l, y / l, z / l];
};
const croix = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** De trois quarts, vue d'un peu au-dessus (`CADRAGES.portrait` de l'atelier). */
const ANGLE = -0.28;
const CIBLE: V3 = [0, 1.42, 0];
const OEIL: V3 = [0, 1.97, 7.5];
/** Le côté du carré pour un zoom de 4 : 0,78 du rendu ; et la place gardée autour d'une tête plus grande. */
const COTE = 0.78 / 4;
const PLEIN = 0.94;

/** Les trois lampes du studio : direction, largeur, hauteur, couleur. */
const LAMPES = ([[[-0.75, 0.85, 0.7], 0.55, 0.5, [5.2, 4.94, 4.576]], [[1, 0.35, 0.25], 0.3, 0.8, [1.28, 1.44, 1.6]], [[0.5, 0.7, -1], 0.7, 0.35, [2.6, 2.6, 2.6]]] as [V3, number, number, V3][]).map(([d, l, h, c]) => {
  const n = norme(d);
  const x = norme(croix([0, 1, 0], n));
  return { n, x, y: norme(croix(n, x)), l, h, c };
});
/** Le reflet du studio dans la direction `d`, d'autant plus doux que `f` est grand. */
function reflet(dx: number, dy: number, dz: number, f: number, sortie: Float64Array) {
  const w = 0.15 + f * 1.5;
  const t = pente(-0.2, 0.9, dy);
  let r = 0.5 + 0.36 * t, v = 0.52 + 0.36 * t, b = 0.55 + 0.37 * t;
  for (const { n, x, y, l, h, c } of LAMPES) {
    const k = dx * n[0] + dy * n[1] + dz * n[2];
    if (k <= 0) continue;
    const qx = dx / k - n[0], qy = dy / k - n[1], qz = dz / k - n[2];
    const e = pente(1 + w, 1 - w, max(abs(qx * x[0] + qy * x[1] + qz * x[2]) / l, abs(qx * y[0] + qy * y[1] + qz * y[2]) / h)) / (1 + w * w * 0.6);
    r += c[0] * e;
    v += c[1] * e;
    b += c[2] * e;
  }
  const s = pente(-0.35, 0.1, dy);
  sortie[0] = 0.55 + (r - 0.55) * s;
  sortie[1] = 0.55 + (v - 0.55) * s;
  sortie[2] = 0.55 + (b - 0.55) * s;
}
/** La courbe des écrans, calculée une fois : elle sert à chaque point de chaque image. */
const FINESSE = 8192;
const ECRAN = Uint8Array.from({ length: FINESSE + 1 }, (_, i) => {
  const x = i / FINESSE;
  return Math.round(255 * (x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055));
});
const ton = (c: number) => ECRAN[Math.round(borne((c * (2.51 * c + 0.03)) / (c * (2.43 * c + 0.59) + 0.14)) * FINESSE)];

let studio: Float32Array | null = null;

/** Une image carrée, en couleurs et transparence (4 octets par point), la tête centrée. */
export function dessinerPortrait(m: Maillage, cote: number): Uint8Array {
  const { n } = m;
  const pas = (m.echelle / 2047) * CADRAGE_CORPS.k;
  const ca = cos(ANGLE), sa = sin(ANGLE);
  const w = norme([CIBLE[0] - OEIL[0], CIBLE[1] - OEIL[1], CIBLE[2] - OEIL[2]]);
  const x = norme(croix(w, [0, 1, 0]));
  const y = croix(x, w);
  const L = (studio ??= tourner(lumiere([0.6, 0.6, 0.6]), ANGLE, new Float32Array(27)));
  const portee = (m.portee * 127) / 63;

  // Chaque point : sa place sur l'image, sa distance, son regard, sa normale, la lumière reçue, son ombre.
  const PAR = 13;
  const S = new Float64Array(n * PAR);
  let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
  for (let i = 0; i < n; i++) {
    const o = i * PAR;
    const a = m.points[i * 4] * pas, b = m.points[i * 4 + 1] * pas + CADRAGE_CORPS.centre, c = m.points[i * 4 + 2] * pas;
    const vx = a * ca + c * sa - OEIL[0], vy = b - OEIL[1], vz = c * ca - a * sa - OEIL[2];
    const loin = vx * w[0] + vy * w[1] + vz * w[2];
    const px = (vx * x[0] + vy * x[1] + vz * x[2]) / loin, py = (vx * y[0] + vy * y[1] + vz * y[2]) / loin;
    let nx = m.reste[i * 12] / 127, ny = m.reste[i * 12 + 1] / 127;
    const nz = 1 - abs(nx) - abs(ny);
    if (nz < 0) [nx, ny] = [(1 - abs(ny)) * (nx < 0 ? -1 : 1), (1 - abs(nx)) * (ny < 0 ? -1 : 1)];
    S.set([px, py, 1 / loin, vx, vy, vz, nx * ca + nz * sa, ny, nz * ca - nx * sa], o);
    for (let k = 0; k < 3; k++) {
      let d = 0;
      for (let j = 0; j < 9; j++) d += (m.reste[i * 12 + 2 + j] / 127) * portee * L[j * 3 + k];
      S[o + 9 + k] = d;
    }
    S[o + 12] = borne((m.reste[i * 12 + 2] / 127) * portee * 3.5449);
    if (m.reste[i * 12 + 11] >= 0) {
      x0 = min(x0, px);
      x1 = max(x1, px);
      y0 = min(y0, py);
      y1 = max(y1, py);
    }
  }
  const k = cote / max(COTE, max(x1 - x0, y1 - y0) / PLEIN);
  for (let i = 0; i < n; i++) {
    S[i * PAR] = cote / 2 + (S[i * PAR] - (x0 + x1) / 2) * k;
    S[i * PAR + 1] = cote / 2 - (S[i * PAR + 1] - (y0 + y1) / 2) * k;
  }

  // Le triangle le plus proche en chaque point de l'image, puis sa couleur.
  const proche = new Float32Array(cote * cote);
  const quel = new Int32Array(cote * cote).fill(-1);
  for (let f = 0; f < m.indices.length; f += 3) {
    const a = m.indices[f], b = m.indices[f + 1], c = m.indices[f + 2];
    if (m.reste[a * 12 + 11] < 0 && m.reste[b * 12 + 11] < 0 && m.reste[c * 12 + 11] < 0) continue;
    const A = a * PAR, B = b * PAR, C = c * PAR;
    const ax = S[A], ay = S[A + 1], bx = S[B], by = S[B + 1], cx = S[C], cy = S[C + 1];
    const aire = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    if (!aire) continue;
    const gauche = max(0, Math.ceil(min(ax, bx, cx) - 0.5)), droite = min(cote - 1, Math.floor(max(ax, bx, cx) - 0.5));
    const haut = max(0, Math.ceil(min(ay, by, cy) - 0.5)), bas = min(cote - 1, Math.floor(max(ay, by, cy) - 0.5));
    for (let j = haut; j <= bas; j++)
      for (let i = gauche; i <= droite; i++) {
        const qx = i + 0.5, qy = j + 0.5;
        const v = ((qx - ax) * (cy - ay) - (qy - ay) * (cx - ax)) / aire, t = ((bx - ax) * (qy - ay) - (by - ay) * (qx - ax)) / aire, u = 1 - v - t;
        if (u < 0 || v < 0 || t < 0) continue;
        const z = u * S[A + 2] + v * S[B + 2] + t * S[C + 2];
        if (z <= proche[j * cote + i]) continue;
        proche[j * cote + i] = z;
        quel[j * cote + i] = f;
      }
  }
  const image = new Uint8Array(cote * cote * 4);
  const E = new Float64Array(3);
  const M = new Float64Array(PAR);
  const T = new Float64Array(5);
  for (let q = 0; q < quel.length; q++) {
    const f = quel[q];
    if (f < 0) continue;
    const a = m.indices[f], b = m.indices[f + 1], c = m.indices[f + 2];
    const A = a * PAR, B = b * PAR, C = c * PAR;
    const ax = S[A], ay = S[A + 1], bx = S[B], by = S[B + 1], cx = S[C], cy = S[C + 1];
    const qx = (q % cote) + 0.5, qy = Math.floor(q / cote) + 0.5;
    const aire = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    const v = ((qx - ax) * (cy - ay) - (qy - ay) * (cx - ax)) / aire, t = ((bx - ax) * (qy - ay) - (by - ay) * (qx - ax)) / aire, u = 1 - v - t;
    for (let i = 3; i < PAR; i++) M[i] = u * S[A + i] + v * S[B + i] + t * S[C + i];
    for (let i = 0; i < 4; i++) T[i] = (u * m.couleurs[a * 4 + i] + v * m.couleurs[b * 4 + i] + t * m.couleurs[c * 4 + i]) / 255;
    const rv = sqrt(M[3] ** 2 + M[4] ** 2 + M[5] ** 2);
    const vx = M[3] / rv, vy = M[4] / rv, vz = M[5] / rv;
    let rn = sqrt(M[6] ** 2 + M[7] ** 2 + M[8] ** 2) || 1;
    if (M[6] * vx + M[7] * vy + M[8] * vz > 0 && aire > 0) rn = -rn; // l'envers d'une nappe
    const nx = M[6] / rn, ny = M[7] / rn, nz = M[8] / rn;
    const d = vx * nx + vy * ny + vz * nz;
    const g = T[3] * 2;
    const bord = (0.04 + 0.96 * borne(1 + d) ** 5) * (0.35 + 0.65 * min(1, g));
    reflet(vx - 2 * d * nx, vy - 2 * d * ny, vz - 2 * d * nz, max(0, 1 - g) * 0.55, E);
    for (let i = 0; i < 3; i++) image[q * 4 + i] = ton(0.56 * (T[i] ** 2 * max(M[9 + i], 0) * (1 - bord) + bord * E[i] * M[12]));
    image[q * 4 + 3] = 255;
  }
  return image;
}
