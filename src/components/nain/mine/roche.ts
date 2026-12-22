/** De quoi tailler la mine du Nain : la roche irrégulière, les dalles, les gemmes, et les objets des mineurs. */
import { melange, nuance, type Couleur, type Maille, type P3 } from "@/components/jeux/ville3d/briques";

/** La roche et la gemme de chaque galerie : le salon, les cinq questions, la fin. */
export const GALERIES = [
  { roche: "#6d4a38", gemme: "#ffc24a" },
  { roche: "#33606f", gemme: "#4fe0cf" },
  { roche: "#3a6a52", gemme: "#6fe887" },
  { roche: "#5a4a7c", gemme: "#cf9bff" },
  { roche: "#7c4350", gemme: "#ff8d9c" },
  { roche: "#7a5a2a", gemme: "#ffd23f" },
  { roche: "#6d4a38", gemme: "#ffc24a" },
] as const;

export const PIERRE = "#d9ccb4";
export const CAILLOU = "#a29c94";
export const BOIS = "#a8713f";
export const BLANC = "#ffffff";
const FER = "#7d8494";
const FER_SOMBRE = "#3b404d";
const TOUR = Math.PI * 2;

export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const borner = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

/** Un hasard qui ne change pas : la même roche à chaque fois. */
export const hasard = (x: number, y: number, z: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453;
  return s - Math.floor(s);
};
export function bruit(x: number, y: number, z: number) {
  const [i, j, k] = [Math.floor(x), Math.floor(y), Math.floor(z)];
  const doux = (t: number) => t * t * (3 - 2 * t);
  const [u, v, w] = [doux(x - i), doux(y - j), doux(z - k)];
  const q = (a: number, b: number, c: number) => hasard(i + a, j + b, k + c);
  const etage = (c: number) => mix(mix(q(0, 0, c), q(1, 0, c), u), mix(q(0, 1, c), q(1, 1, c), u), v);
  return mix(etage(0), etage(1), w);
}

type Matiere = { brille?: number; braise?: number };
/** Une surface en grille : `ou(i, j)` donne le point, `couleur(i, j, p)` sa couleur et son ombre de coin. Les normales suivent le relief. */
export function surface(m: Maille, nu: number, nv: number, matiere: Matiere, ou: (i: number, j: number) => P3, couleur: (i: number, j: number, p: P3) => [Couleur, number]) {
  const points: P3[] = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) points.push(ou(i, j));
  const la = (i: number, j: number) => points[borner(j, 0, nv) * (nu + 1) + borner(i, 0, nu)];
  const debut = m.n;
  for (let j = 0; j <= nv; j++)
    for (let i = 0; i <= nu; i++) {
      const p = la(i, j);
      const [a, c, d, e] = [la(i + 1, j), la(i - 1, j), la(i, j + 1), la(i, j - 1)];
      const A = [a[0] - c[0], a[1] - c[1], a[2] - c[2]];
      const B = [d[0] - e[0], d[1] - e[1], d[2] - e[2]];
      const n = [A[1] * B[2] - A[2] * B[1], A[2] * B[0] - A[0] * B[2], A[0] * B[1] - A[1] * B[0]];
      const l = Math.hypot(n[0], n[1], n[2]) || 1;
      const [teinte, ombre] = couleur(i, j, p);
      m.peindre(teinte, matiere).som(p[0], p[1], p[2], n[0] / l, n[1] / l, n[2] / l, ombre);
    }
  for (let j = 0; j < nv; j++)
    for (let i = 0; i < nu; i++) {
      const a = debut + j * (nu + 1) + i;
      m.quad(a, a + 1, a + nu + 2, a + nu + 1);
    }
}

/** Une gemme taillée, comme un gros bonbon. */
export function gemme(m: Maille, r: number, c: Couleur, braise = 0.3) {
  const COTES = 6;
  const anneaux = [
    [0, -r],
    [r, 0],
    [r * 0.72, r * 0.5],
    [0, r * 0.5],
  ];
  m.poser(0, -r * 0.1, 0, {}, () => {
    for (let k = 0; k < 3; k++)
      for (let i = 0; i < COTES; i++) {
        const a = (i / COTES) * TOUR;
        const b = ((i + 1) / COTES) * TOUR;
        const [r0, y0] = anneaux[k];
        const [r1, y1] = anneaux[k + 1];
        const l = Math.hypot(y1 - y0, r1 - r0) || 1;
        const milieu = (a + b) / 2;
        const n: P3 = [(Math.cos(milieu) * (y1 - y0)) / l, -(r1 - r0) / l, (Math.sin(milieu) * (y1 - y0)) / l];
        m.peindre(melange(nuance(c, 0.82 + ((i * 5 + k * 3) % 4) * 0.13), BLANC, k ? 0.3 : 0.05), { brille: 0.95, braise });
        const q = m.n;
        m.som(Math.cos(a) * r0, y0, Math.sin(a) * r0, ...n);
        m.som(Math.cos(b) * r0, y0, Math.sin(b) * r0, ...n);
        m.som(Math.cos(b) * r1, y1, Math.sin(b) * r1, ...n);
        m.som(Math.cos(a) * r1, y1, Math.sin(a) * r1, ...n);
        m.quad(q, q + 3, q + 2, q + 1);
      }
  });
}

/** Un caillou bosselé ; `g` change sa forme. */
export function caillou(m: Maille, r: number, g: number, c: Couleur) {
  surface(
    m,
    10,
    7,
    { brille: 0.12 },
    (i, j) => {
      const a = ((i % 10) / 10) * TOUR;
      const b = (j / 7) * Math.PI;
      const n = [Math.sin(b) * Math.cos(a), Math.cos(b), Math.sin(b) * Math.sin(a)];
      const k = r * (0.78 + 0.45 * bruit(n[0] * 1.6 + g * 7, n[1] * 1.6, n[2] * 1.6 + g));
      return [n[0] * k, n[1] * k, n[2] * k];
    },
    (i, j) => [nuance(c, 0.85 + 0.3 * hasard(i % 10, j, g)), 1],
  );
}

/** Une dalle taillée à la main, de l sur h et p d'épaisseur : une face presque plate, des bords ébréchés. */
export function dalle(m: Maille, l: number, h: number, p: number, g: number, c: Couleur) {
  const nu = borner(Math.round(l / 0.11), 10, 64);
  const nv = borner(Math.round(h / 0.11), 8, 28);
  const coin = Math.min(0.26, h * 0.3);
  surface(
    m,
    nu,
    nv,
    { brille: 0.14 },
    (i, j) => {
      const x = (i / nu - 0.5) * l * 1.06;
      const y = (j / nv - 0.5) * h * 1.06;
      const qx = Math.abs(x) - l / 2 + coin;
      const qy = Math.abs(y) - h / 2 + coin;
      const dehors = Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) + Math.min(Math.max(qx, qy), 0) - coin;
      if (dehors > 0) {
        const angle = qx > 0 && qy > 0;
        const long = angle ? Math.hypot(qx, qy) : 1;
        const nx = angle ? (Math.sign(x) * qx) / long : qx > qy ? Math.sign(x) : 0;
        const ny = angle ? (Math.sign(y) * qy) / long : qx > qy ? 0 : Math.sign(y);
        return [x - nx * dehors, y - ny * dehors, 0];
      }
      const bord = 0.11 * (0.7 + 0.9 * bruit(x * 2.2 + g * 9, y * 2.2, g));
      const t = Math.min(1, -dehors / bord);
      return [x, y, p - bord * (1 - Math.sqrt(1 - (1 - t) ** 2)) + (bruit(x * 3 + g, y * 3, 2) - 0.5) * 0.012];
    },
    (_i, _j, q) => [nuance(c, 0.9 + 0.13 * bruit(q[0] * 1.7 + g * 3, q[1] * 1.7, 5) + 0.07 * bruit(q[0] * 9, q[1] * 9, g)), q[2] < p * 0.5 ? 0.45 : 1],
  );
}

export function lanterne(m: Maille) {
  m.peindre(FER_SOMBRE, { brille: 0.7 });
  m.tour(0, -0.02, 0, [[0.02, 0.5], [0.05, 0.46], [0.2, 0.34], [0.21, 0.3]], 12);
  m.tour(0, -0.32, 0, [[0, 0], [0.18, 0], [0.2, 0.06], [0.16, 0.1]], 12);
  for (let i = 0; i < 4; i++) {
    const [x, z] = [Math.cos((i + 0.5) * (TOUR / 4)), Math.sin((i + 0.5) * (TOUR / 4))];
    m.tube([[x * 0.16, -0.25, z * 0.16], [x * 0.17, 0.3, z * 0.17]], 0.016, 5);
  }
  m.peindre("#ffd27a", { brille: 0.6, braise: 1 }).tour(0, -0.22, 0, [[0.09, 0], [0.13, 0.08], [0.13, 0.4], [0.1, 0.5]], 12);
  m.peindre(FER, { brille: 0.8 }).tube([[0, 0.46, 0], [0, 0.62, 0]], 0.02, 5);
}

/** La pioche d'un joueur : le bout du manche est à sa couleur. */
export function pioche(m: Maille, c: Couleur) {
  m.peindre(BOIS, { brille: 0.25 }).tube([[0, -0.75, 0], [0, 0.35, 0]], (t) => 0.05 + 0.012 * t, 8);
  m.boule(0, -0.75, 0, 0.06, 0.05, 0.06, 8);
  m.peindre(c, { brille: 0.4 }).tube([[0, -0.72, 0], [0, -0.36, 0]], 0.064, 8);
  m.peindre("#c9ced8", { brille: 0.9 }).tube([[-0.58, 0.12, 0], [-0.32, 0.28, 0], [0, 0.34, 0], [0.32, 0.28, 0], [0.58, 0.12, 0]], (t) => 0.02 + 0.075 * Math.sin(Math.PI * t), 8);
}

/** Deux bâtons au bout de la mèche. */
export function dynamite(m: Maille) {
  for (const i of [0, 1])
    m.poser((i - 0.5) * 0.23, 0, i ? 0.1 : 0.02, {}, () => {
      m.peindre(nuance("#d8392b", 0.92 + 0.12 * i), { brille: 0.45 }).tour(0, -0.32, 0, [[0, 0], [0.1, 0.01], [0.115, 0.04], [0.115, 0.6], [0.1, 0.63], [0, 0.64]], 12);
    });
  m.peindre("#33261d", { brille: 0.3 }).boite(0, 0.02, 0.09, 0.27, 0.07, 0.13, 0.05, "");
}
