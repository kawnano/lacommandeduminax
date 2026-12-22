/** Les volumes du grand huit, en matière de jouet comme les figurines : la voie, le parc, les wagons, le jeu de force. Sans navigateur. */
import { plus } from "@/components/jeux/plein-jour/matrices";
import { Maille, melange, nuance, type P3 } from "@/components/jeux/ville3d/briques";
import { BOUCLE, VOIE, type PointVoie } from "./voie";

const ROUGE = "#e8384f";
const CREME = "#fff3e0";
const OR = "#ffcf4a";
const CANARD = "#19a8a0";
export const COULEURS_WAGONS = ["#f2435a", "#ffb01f", CANARD, "#7a55d8", "#ff7a3d", "#2f86e0", "#e84f9c", "#58b84a", "#d9392c", "#3fb0c9", "#b05fd0", "#f08a2a"];

/** Un tirage au hasard qui redonne toujours la même suite. */
function tirage(graine: number) {
  let g = graine;
  return () => {
    g = (g + 0x6d2b79f5) | 0;
    let t = Math.imul(g ^ (g >>> 15), 1 | g);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const cercle = (rayon: number, z: number): P3[] =>
  Array.from({ length: 49 }, (_, i) => {
    const a = (i / 48) * Math.PI * 2;
    return [Math.cos(a) * rayon, Math.sin(a) * rayon, z];
  });

export function rails() {
  const m = new Maille();
  const points = VOIE.points;
  const n = points.length;
  const boucle = [...points, points[0]];
  const cote = (q: PointVoie, x: number, y: number) => plus(plus(q.p, q.r, x), q.h, y);
  m.peindre(CREME, { brille: 0.55 });
  for (const x of [-0.5, 0.5])
    m.tube(
      boucle.map((q) => cote(q, x, 0)),
      0.085,
      7,
    );
  m.peindre(ROUGE, { brille: 0.45 }).tube(
    boucle.map((q) => cote(q, 0, -0.52)),
    0.2,
    8,
  );
  for (let i = 0; i < n; i += 3) m.tube([cote(points[i], -0.5, 0), cote(points[i], 0, -0.42), cote(points[i], 0.5, 0)], 0.06, 5);
  // Les piliers, là où la voie est droite et assez haute.
  for (let i = 0; i < n; i += 9) {
    const b = cote(points[i], 0, -0.6);
    if (points[i].h[1] < 0.45 || b[1] < 0.6) continue;
    m.peindre(CREME, { brille: 0.3 }).tube([[b[0] - 0.02, -1.4, b[2]], b], 0.13, 7);
    m.peindre(CANARD, { brille: 0.4 });
    if (b[1] > 4)
      for (let y = 1.5; y < b[1] - 1.5; y += 4.2)
        m.tour(b[0], y, b[2], [[0.13, 0], [0.24, 0.05], [0.24, 0.3], [0.13, 0.35]], 10);
  }
  // La tour qui tient la boucle.
  const haut = BOUCLE.y + BOUCLE.r;
  m.peindre(CREME, { brille: 0.3 });
  for (const c of [-1, 1]) m.tube([[BOUCLE.x + c * 7.2, -1.4, 8.3], [BOUCLE.x + c * 1.2, haut + 0.7, 8.3]], 0.16, 7);
  return m.peindre(CANARD, { brille: 0.4 }).boite(BOUCLE.x, haut + 0.8, 8.3, 1.4, 0.14, 1.5, 0.06, "");
}

function chapiteau(m: Maille, x: number, z: number, e: number, couleur: string) {
  const rayon = 3.1 * e;
  const toit = 2.2 * e;
  const haut = 5.2 * e;
  const rayures = (u: number) => (Math.floor(u * 14 + 0.001) % 2 ? "#fff6e8" : couleur);
  m.peindre(couleur)
    .nappe((u, v) => [x + Math.cos(u * Math.PI * 2) * rayon, -1.5 + v * toit, z + Math.sin(u * Math.PI * 2) * rayon], 56, 1, rayures)
    .nappe(
      (u, v) => {
        const q = rayon * 1.12 * Math.pow(Math.max(0, 1 - v), 1.25);
        return [x + Math.cos(u * Math.PI * 2) * q, -1.5 + toit + v * (haut - toit), z + Math.sin(u * Math.PI * 2) * q];
      },
      56,
      7,
      rayures,
    );
  m.peindre(OR, { brille: 0.7 }).boule(x, -1.5 + haut + 0.2 * e, z, 0.25 * e);
  m.peindre("#ff4f5e").boite(x + 0.5 * e, -1.5 + haut + 0.9 * e, z, 0.5 * e, 0.22 * e, 0.03, 0, "");
  m.peindre(CREME).boite(x, -1.5 + haut + 0.6 * e, z, 0.04, 0.6 * e, 0.04, 0, "");
}

const CHAPITEAUX: [number, number, number, string][] = [
  [-7, -7, 1.15, ROUGE],
  [-14, -13, 1.5, "#2f86e0"],
  [7.5, -8, 1.2, "#7a55d8"],
  [13, -13, 1.4, "#ff8a2a"],
  [27, -5, 1.2, "#e84f9c"],
  [-22, -24, 1.7, CANARD],
  [24, -30, 1.7, ROUGE],
  [38, -18, 1.6, "#2f86e0"],
  [-9, 4.6, 0.8, "#ff8a2a"],
  [10.8, 3, 0.85, CANARD],
];

function guirlande(m: Maille, a: P3, b: P3, n: number, creux: number) {
  const fil: P3[] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    fil.push([a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - creux * 4 * u * (1 - u), a[2] + (b[2] - a[2]) * u]);
  }
  m.peindre("#5b3a55").tube(fil, 0.025, 4);
  for (let i = 1; i < fil.length; i += 2) m.peindre(["#ffe08a", "#ff9aa8", "#9fe8df"][i % 3], { braise: 1 }).boule(fil[i][0], fil[i][1] - 0.12, fil[i][2], 0.11, 0.13, 0.11, 7);
}

/** Le sol, les chapiteaux, les arbres, les guirlandes, et le quai au pied de la descente. */
export function parc() {
  const m = new Maille();
  const r = tirage(12);
  m.peindre("#4f9a5b", { brille: 0.02 }).boite(6, -1.9, -40, 130, 0.4, 72, 0, "y-");
  m.peindre("#e9b98c", { brille: 0.02 }).boite(6, -1.46, 9, 44, 0.06, 5.2, 0, "y-").boite(-9, -1.46, -20, 2.4, 0.055, 26, 0, "y-");
  for (const c of CHAPITEAUX) chapiteau(m, ...c);
  for (let i = 0; i < 46; i++) {
    const x = -50 + r() * 110;
    const z = -14 - r() * 60;
    const e = 0.8 + r() * 0.9;
    const c = ["#3f8f58", "#5aa860", "#2f7f63", "#e98a4a"][(r() * 4) | 0];
    if (Math.abs(x) < 3 && z > -31) continue;
    m.peindre("#8a5a3a").tour(x, -1.5, z, [[0.22 * e, 0], [0.18 * e, 1.5 * e]], 7);
    m.peindre(c, { brille: 0.05 }).boule(x, 0.9 * e, z, 1.3 * e, 1.4 * e, 1.3 * e, 10);
  }
  m.peindre(CREME, { brille: 0.4 });
  for (const [x, z, h] of [[-9, 6.6, 3.6], [-3.4, 4.2, 4.2], [5.2, 4.4, 4.2], [11.5, 5.4, 3.4]]) m.tube([[x, -1.5, z], [x, h, z]], 0.07, 6);
  guirlande(m, [-9, 3.6, 6.6], [-3.4, 4.2, 4.2], 16, 0.9);
  guirlande(m, [5.2, 4.2, 4.4], [11.5, 3.4, 5.4], 18, 0.9);
  m.peindre("#c9854f", { brille: 0.15 }).boite(3.6, -1, 1.6, 1.7, 0.5, 1.3, 0.05, "");
  for (let i = 0; i < 6; i++) m.peindre(i % 2 ? CREME : ROUGE, { brille: 0.3 }).boite(2.18 + i * 0.57, -0.7, 2.92, 0.285, 0.2, 0.05, 0, "z-");
  return m;
}

export const NACELLES = 14;
export const RAYON_ROUE = 7;
export function grandeRoue() {
  const m = new Maille();
  for (const z of [-0.5, 0.5]) m.peindre(CREME, { brille: 0.3 }).tube(cercle(RAYON_ROUE, z), 0.13, 6).tube(cercle(5.4, z), 0.07, 5);
  for (let i = 0; i < NACELLES; i++) {
    const a = (i / NACELLES) * Math.PI * 2;
    const x = Math.cos(a) * RAYON_ROUE;
    const y = Math.sin(a) * RAYON_ROUE;
    for (const z of [-0.5, 0.5]) m.peindre("#ff9aa8").tube([[0, 0, z], [x, y, z]], 0.06, 5);
    m.peindre("#ffe08a", { braise: 0.9 }).boule(x, y, 0.66, 0.2, 0.2, 0.2, 7);
  }
  return m.peindre(OR, { brille: 0.7 }).boule(0, 0, 0.5, 0.7, 0.7, 0.5, 12);
}
export const COULEURS_NACELLES = ["#f2435a", "#ffb01f", CANARD, "#7a55d8"];
export const nacelle = (couleur: string) =>
  new Maille()
    .peindre(couleur, { brille: 0.4 })
    .tour(0, -1.5, 0, [[0, 0], [0.7, 0.05], [0.85, 0.5], [0.8, 0.55], [0.75, 0.2]], 14)
    .peindre(CREME)
    .tour(0, -0.4, 0, [[0.95, 0], [0, 0.5]], 14)
    .tube([[0, -1, 0], [0, 0, 0]], 0.05, 5);

/** Un wagon ; celui de tête a des phares et un nez. */
export function wagon(couleur: string, tete: boolean) {
  const m = new Maille();
  m.peindre(couleur, { brille: 0.6 }).boite(0, 0.42, 0.7, 0.86, 0.42, 0.2, 0.18, "").boite(0, 0.5, -0.74, 0.86, 0.62, 0.14, 0.12, "");
  for (const c of [-1, 1]) m.boite(c * 0.78, 0.36, 0, 0.12, 0.36, 0.78, 0.1, "");
  m.peindre(nuance(couleur, 0.72), { brille: 0.3 }).boite(0, 0.04, 0, 0.8, 0.08, 0.76, 0.04, "");
  m.peindre("#3a2440", { brille: 0.1 }).boite(0, 0.12, 0, 0.68, 0.06, 0.66, 0, "");
  m.peindre(OR, { brille: 0.8 }).tube([[-0.8, 0.86, 0.72], [0.8, 0.86, 0.72]], 0.055, 7);
  for (const c of [-1, 1]) m.tube([[c * 0.8, 0.74, 0.7], [c * 0.8, 0.74, -0.7]], 0.05, 7);
  m.peindre("#3a3145", { brille: 0.7 });
  for (const c of [-1, 1])
    for (const z of [-0.5, 0.5]) m.poser(c * 0.62, -0.14, z, { rz: Math.PI / 2 }, () => m.tour(0, -0.08, 0, [[0, 0], [0.17, 0], [0.17, 0.16], [0, 0.16]], 12));
  if (!tete) return m;
  m.peindre("#fff2b8", { braise: 0.9 });
  for (const c of [-1, 1]) m.boule(c * 0.58, 0.32, 0.9, 0.15, 0.15, 0.08, 12);
  return m.peindre(OR, { brille: 0.8 }).tour(0, 0, 0.92, [[0, 0], [0.42, 0.02], [0.3, 0.1], [0, 0.12]], 14);
}

/** Le jeu de force : une échelle, un palet, une cloche. Il montre où tombe un ticket. */
export const COURSE_PALET = 6.95;
export function jeuDeForce() {
  const m = new Maille();
  m.peindre(ROUGE, { brille: 0.4 }).boite(0, 3.7, 0, 0.62, 3.9, 0.16, 0.1, "");
  m.peindre("#3a2a55", { brille: 0.2 }).boite(0, 3.65, 0.15, 0.15, 3.55, 0.04, 0, "z-");
  m.nappe((u, v) => [(u - 0.5) * 0.26 - 0.33, 0.1 + v * 7.1, 0.175], 1, 24, (_, v) => (v < 0.5 ? melange("#33b56a", OR, v * 2) : melange(OR, "#f2435a", v * 2 - 1)));
  m.peindre("#fff6e8", { brille: 0.3 });
  for (let i = 0; i <= 20; i++) m.boite(0.36, 0.12 + i * 0.353, 0.18, i % 5 ? 0.09 : 0.17, 0.022, 0.02, 0, "z-");
  m.peindre(OR, { brille: 0.9 }).tour(0, 7.72, 0, [[0.72, 0], [0.62, 0.12], [0.5, 0.5], [0.2, 0.72], [0, 0.76]], 20).boule(0, 7.72, 0, 0.16);
  m.peindre("#ffe08a", { braise: 0.9 });
  for (const c of [-1, 1]) for (let i = 0; i < 12; i++) m.boule(c * 0.62, 0.2 + i * 0.64, 0.12, 0.075, 0.075, 0.06, 7);
  m.peindre("#7a55d8", { brille: 0.4 }).boite(0, -0.5, 0.5, 1.5, 0.3, 1, 0.1, "");
  return m.peindre(OR, { brille: 0.6 }).tour(0.95, -0.2, 0.85, [[0.42, 0], [0.42, 0.14], [0.36, 0.2], [0, 0.2]], 18);
}
export const palet = () => new Maille().peindre("#ffffff", { brille: 0.8 }).boite(0, 0, 0, 0.3, 0.13, 0.13, 0.08, "").peindre(OR, { brille: 0.9 }).boite(0, 0, 0.1, 0.36, 0.05, 0.08, 0.03, "");

/** Une planche à écrire, de `l` sur `h`, avec son bord. */
export const planche = (l: number, h: number, couleur: string, bord: string) =>
  new Maille()
    .peindre(bord, { brille: 0.5 })
    .boite(0, 0, 0, l / 2 + 0.08, h / 2 + 0.08, 0.07, 0.07, "")
    .peindre(couleur, { brille: 0.2 })
    .boite(0, 0, 0.05, l / 2, h / 2, 0.05, 0.04, "z-");
/** Le dossier d'un joueur : sa couleur, derrière sa tête. */
export function dossier(couleur: string) {
  const m = new Maille().peindre(couleur, { brille: 0.4 });
  return m.poser(0, 0, 0, { rx: Math.PI / 2 }, () => m.tour(0, -0.06, 0, [[0, 0], [0.92, 0], [0.97, 0.03], [0.97, 0.09], [0.92, 0.12], [0, 0.12]], 40));
}
/** Un ticket, à deux faces. */
export const TICKET = { l: 1.02, h: 0.6 };
export const ticket = () => planche(TICKET.l, TICKET.h, "#ffe9a8", "#c9762a").peindre("#fffaf0", { brille: 0.2 }).boite(0, 0, -0.05, TICKET.l / 2, TICKET.h / 2, 0.05, 0.04, "z+");
export const bras = () => new Maille().peindre(OR, { brille: 0.7 }).boite(0, 0, 0, 0.5, 0.5, 0.5, 0, "");

export function ballons() {
  const m = new Maille();
  const places: [P3, string][] = [
    [[-0.5, 2, 0], "#f2435a"],
    [[0.5, 2.1, 0.1], "#ffb01f"],
    [[0, 2.6, -0.1], "#2f86e0"],
  ];
  for (const [[x, y, z], c] of places) {
    m.peindre(c, { brille: 0.9 }).boule(x, y, z, 0.52, 0.62, 0.52, 16).tour(x, y - 0.72, z, [[0.09, 0], [0.03, 0.12]], 8);
    m.peindre(CREME).tube([[x, y - 0.7, z], [0, 0, 0]], 0.014, 4);
  }
  return m;
}
export function nuage(graine: number) {
  const m = new Maille().peindre("#ffe3d6", { brille: 0.05, braise: 0.05 });
  const r = tirage(graine);
  for (let i = 0; i < 7; i++) {
    const u = i / 6 - 0.5;
    const e = 0.7 + r() * 0.7 + (0.5 - Math.abs(u)) * 1.2;
    m.boule(u * 6.4, e * 0.3 + r() * 0.3, (r() - 0.5) * 1.4, e * 1.2, e * 0.75, e, 14);
  }
  return m;
}
