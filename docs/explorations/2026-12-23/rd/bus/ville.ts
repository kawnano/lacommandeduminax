/**
 * La ville derrière la vitre : une rue qui se répète, des voitures, la pluie, et un décor par arrêt (les jeux du site). Après le dernier
 * arrêt, la ville s'arrête et la route longe la mer : c'est là que le jour se lève.
 */
import { ecrire } from "@/components/jeux/plein-jour/panneaux";
import { echelle, mul, suite, translation, tourY } from "@/components/jeux/plein-jour/matrices";
import { Maille, melange, nuance, type P3 } from "@/components/jeux/ville3d/briques";
import type { Halo, Objet, Panneau, Pose, Rendu } from "./rendu";

const SOL = 1.3;
/** Un réverbère tous les PAS ; la rue se répète tous les TOUR. */
export const PAS = 26;
const TOUR = PAS * 4;
export const ARRETS = ["La Mine", "Le Ring", "Vieille Ville", "Le Grand Huit", "Le Stade"] as const;
export type Arret = (typeof ARRETS)[number] | "Terminus";

let graine = 11;
const h = () => ((graine = (graine * 16807) % 2147483647) / 2147483647);
const parmi = <T,>(l: readonly T[]) => l[Math.floor(h() * l.length)];

const FACADES = ["#5b4a6e", "#7a4b45", "#3f5670", "#6d5a45", "#4c6a62", "#7b5a6c", "#54506a"];
const LUEURS = ["#ffb65c", "#ff9f45", "#ffcb7d", "#ffa850", "#7dbdff", "#ff8f7a"];
const ENSEIGNES = [
  { texte: "HÔTEL DU RETARD", c: "#ff5f8f" },
  { texte: "KEBAB LE 5-0", c: "#59ff9a" },
  { texte: "KARAOKÉ DES PERDANTS", c: "#ffb13c" },
  { texte: "LAVERIE À SECRETS", c: "#5fd8ff" },
  { texte: "MAUVAISE FOI & FILS", c: "#ff6b4a" },
  { texte: "PHARMACIE", c: "#4dff8c" },
  { texte: "NON-STOP PIZZA", c: "#ff4f6b" },
];

function fenetre(m: Maille, x: number, y: number, z: number, l: number, H: number) {
  const allumee = h() < 0.42;
  const c = parmi(LUEURS);
  m.peindre("#241f33", { ao: 0.7 }).boite(x, y, z, l + 0.09, H + 0.09, 0.05, 0, "z-");
  m.peindre(allumee ? c : "#2b3148", { brille: 0.8, braise: allumee ? 0.16 + h() * 0.34 : 0.012 }).boite(x, y, z + 0.03, l, H, 0.05, 0, "z-");
  m.peindre("#241f33").boite(x, y, z + 0.07, 0.035, H, 0.03, 0, "z-");
  // Quelqu'un qui ne dort pas non plus.
  if (allumee && h() < 0.22) m.peindre("#1b1526", { ao: 0.4 }).boule(x + l * 0.45, y + H * 0.1, z + 0.07, 0.17, 0.2, 0.05, 8).boite(x + l * 0.45, y - H * 0.6, z + 0.07, 0.25, H * 0.42, 0.04, 0, "z-");
}
function immeuble(m: Maille, x: number, l: number, H: number, z: number) {
  const c = parmi(FACADES);
  const y = SOL;
  m.peindre(c, { brille: 0.15 }).boite(x, y + H / 2, z - 2, l / 2, H / 2, 2, 0.12, "z-y-");
  m.peindre(nuance(c, 1.35), { brille: 0.2 }).boite(x, y + H + 0.08, z - 1.9, l / 2 + 0.15, 0.16, 2.1, 0.05, "z-");
  m.peindre(nuance(c, 1.25), { brille: 0.2 }).boite(x, y + 2.75, z + 0.06, l / 2 + 0.05, 0.1, 0.12, 0.03, "z-");
  const nx = Math.max(2, Math.floor(l / 1.55)), ny = Math.floor((H - 3.6) / 1.9) + 1;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) fenetre(m, x + (i - (nx - 1) / 2) * (l / nx), y + 4.1 + j * 1.9, z, 0.36, 0.56);
  // Le rez-de-chaussée : une vitrine, ou un rideau de fer.
  const ouverte = h() < 0.6;
  const teinte = parmi(["#ffcf8a", "#ff9fb0", "#a8ecff", "#ffe2a8"]);
  m.peindre("#1c1826").boite(x - l * 0.12, y + 1.15, z + 0.02, l * 0.3, 1.0, 0.08, 0.03, "z-");
  m.peindre(ouverte ? teinte : "#5d6070", { brille: 0.6, braise: ouverte ? 0.2 : 0.01 }).boite(x - l * 0.12, y + 1.15, z + 0.08, l * 0.28, 0.9, 0.05, 0, "z-");
  // Ce qu'il y a en vitrine, à contre-jour.
  if (ouverte) for (let i = 0; i < 5; i++) m.peindre("#3a2230", { ao: 0.6 }).boite(x - l * 0.12 + (i - 2) * l * 0.105, y + 0.42 + h() * 0.2, z + 0.14, 0.13 + h() * 0.1, 0.2 + h() * 0.25, 0.04, 0, "z-");
  if (ouverte) for (let i = 0; i < 6; i++) m.peindre(i % 2 ? "#f2e6cc" : parmi(["#c23b33", "#2c7a70", "#c98a2a"]), { braise: 0.03 }).boite(x - l * 0.12 + (i - 2.5) * l * 0.1, y + 2.3, z + 0.42, l * 0.05, 0.12, 0.42, 0.04, "z-");
  else for (let i = 0; i < 5; i++) m.peindre("#3f4250").boite(x - l * 0.12, y + 0.4 + i * 0.36, z + 0.13, l * 0.28, 0.02, 0.02, 0, "z-");
  m.peindre("#3a2c33", { brille: 0.4 }).boite(x + l * 0.33, y + 1.05, z + 0.04, 0.42, 1.05, 0.08, 0.04, "z-");
  m.peindre("#ffdd9e", { braise: 0.7 }).boule(x + l * 0.33, y + 2.4, z + 0.16, 0.1, 0.1, 0.1, 8);
  // Sur le toit : antennes, cheminées, une citerne.
  const sur = h();
  if (sur < 0.4) m.peindre("#6b4a3d").tour(x + l * 0.2, y + H + 0.1, z - 1.6, [[0.6, 0], [0.62, 1.2], [0.05, 1.75]], 10);
  else if (sur < 0.75) for (const k of [-0.25, -0.1]) m.peindre("#8a5a4a").boite(x + l * k, y + H + 0.5, z - 1.5, 0.22, 0.5, 0.22, 0.03, "z-");
  else m.peindre("#4d5063").tube([[x, y + H, z - 1], [x, y + H + 1.8, z - 1]], 0.04, 5).tube([[x - 0.5, y + H + 1.4, z - 1], [x + 0.5, y + H + 1.4, z - 1]], 0.03, 5);
}

function rue() {
  const m = new Maille();
  const places: { x: number; y: number; z: number }[] = [];
  for (let x = -TOUR / 2; x < TOUR / 2 - 3; ) {
    const l = Math.min(5.5 + h() * 3.6, TOUR / 2 - x);
    const H = 7 + h() * 6.5;
    immeuble(m, x + l / 2, l - 0.25, H, -21);
    places.push({ x: x + l / 2, y: SOL + 3.28, z: -20.72 });
    x += l + (h() < 0.2 ? 2.6 : 0);
  }
  for (let i = 0; i < 4; i++) {
    // Un réverbère courbé, un banc, un arbre dans sa grille.
    const x = i * PAS - TOUR / 2;
    m.peindre("#39424d", { brille: 0.6 }).tube([[x, SOL, -7.6], [x, 5.9, -7.6], [x, 6.6, -7.75], [x, 6.85, -8.2]], (u) => 0.13 - u * 0.06, 7);
    m.peindre("#ffd9a0", { braise: 1 }).boule(x, 6.72, -8.3, 0.3, 0.16, 0.3, 10);
    const a = x + 11;
    m.peindre("#4a3328").tube([[a, SOL, -17], [a + 0.1, SOL + 1.6, -17], [a, SOL + 2.6, -17]], 0.16, 7);
    for (const [bx, by, r] of [[0, 3.5, 1.05], [-0.8, 3.0, 0.75], [0.8, 3.1, 0.8], [0.2, 4.4, 0.7]]) m.peindre(melange("#2f5a48", "#3f7a55", h()), { brille: 0.1 }).boule(a + bx, SOL + by, -17, r, r * 0.9, r, 10);
    const b = x + 5;
    m.peindre("#7a3f2c", { brille: 0.4 }).boite(b, SOL + 0.55, -17, 1, 0.07, 0.3, 0.02, "").boite(b, SOL + 1.0, -17.3, 1, 0.22, 0.06, 0.02, "");
    for (const k of [-0.8, 0.8]) m.peindre("#2a2d35").boite(b + k, SOL + 0.27, -17, 0.06, 0.27, 0.26, 0, "");
  }
  return { maille: m, places };
}
function lointain() {
  const m = new Maille();
  for (let x = -TOUR / 2; x < TOUR / 2; x += 5.2) {
    const H = 9 + h() * 13, l = 2 + h() * 1.6, z = -46 - h() * 14;
    m.peindre("#2a2b4a", { brille: 0 }).boite(x + 2, SOL + H / 2, z, l, H / 2, 1.5, 0, "z-y-");
    if (h() < 0.4) m.peindre("#2a2b4a").boite(x + 2, SOL + H + 1, z, l * 0.5, 1, 1, 0, "z-y-");
    if (h() < 0.35) m.peindre("#ff3b30", { braise: 1 }).boule(x + 2, SOL + H + 2.2, z + 1.4, 0.16, 0.16, 0.16, 6);
    for (let i = 0; i < 12; i++) m.peindre(parmi(LUEURS), { braise: 0.2 + h() * 0.3 }).boite(x + 2 + (h() - 0.5) * l * 1.6, SOL + 2 + h() * (H - 3), z + 1.52, 0.16, 0.22, 0.02, 0, "z-");
  }
  return m;
}
function voiture(c: string, taxi = false) {
  const m = new Maille();
  m.peindre(c, { brille: 0.9 }).boite(0, 0.62, 0, 1.75, 0.34, 0.78, 0.2, "z-").boite(-0.15, 1.12, 0, 0.95, 0.34, 0.68, 0.22, "z-");
  m.peindre("#ffe6b8", { brille: 1, braise: 0.12 }).boite(-0.58, 1.14, 0.62, 0.38, 0.2, 0.08, 0.03, "z-").boite(0.3, 1.14, 0.62, 0.38, 0.2, 0.08, 0.03, "z-");
  if (taxi) m.peindre("#fff2c0", { braise: 1 }).boite(-0.1, 1.56, 0, 0.3, 0.11, 0.16, 0.04, "z-");
  for (const x of [-1.05, 1.05]) m.poser(x, 0.34, 0.72, { rx: Math.PI / 2 }, () => m.peindre("#17181c", { brille: 0.3 }).tour(0, -0.1, 0, [[0.34, 0], [0.34, 0.2], [0.2, 0.22]], 14).peindre("#b9bec6", { brille: 1 }).tour(0, 0.1, 0, [[0.2, 0.02], [0, 0.03]], 12));
  m.peindre("#fff4d2", { braise: 1 }).boite(1.72, 0.66, 0.42, 0.07, 0.1, 0.2, 0.03, "");
  m.peindre("#ff2a1f", { braise: 0.8 }).boite(-1.72, 0.68, 0.42, 0.06, 0.09, 0.2, 0.03, "");
  return m;
}

/* Les décors d'arrêt : centrés en 0, posés au sol, sur le trottoir d'en face. */
const guirlande = (m: Maille, a: P3, b: P3, creux: number, n: number, couleurs: string[], r = 0.11) => {
  const p = (u: number): P3 => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - Math.sin(u * Math.PI) * creux, a[2] + (b[2] - a[2]) * u];
  m.peindre("#20202a").tube(Array.from({ length: 12 }, (_, i) => p(i / 11)), 0.03, 4);
  for (let i = 0; i < n; i++) m.peindre(couleurs[i % couleurs.length], { braise: 0.85 }).boule(...p((i + 0.5) / n), r, r, r, 7);
};
function mine() {
  const m = new Maille();
  const roche = (x: number, y: number, z: number, r: number, k: number) => m.peindre(nuance("#9a82a0", k), { brille: 0.12 }).boule(x, y, z, r, r * 0.85, r * 0.8, 7);
  for (const [x, y, r, k] of [[-3.6, 1.6, 2.2, 0.8], [3.7, 1.7, 2.3, 0.85], [-1.9, 3.9, 2.4, 0.95], [2, 4.1, 2.4, 0.9], [0, 5.7, 2.4, 1.05], [-4.7, 0.7, 1.4, 0.7], [4.9, 0.7, 1.5, 0.72]]) roche(x, y, -1.4, r, k);
  m.peindre("#0b0910", { brille: 0, ao: 0.2 }).boite(0, 1.7, 0.75, 1.5, 1.7, 0.1, 0.06, "z-");
  for (const s of [-1, 1]) m.peindre("#8a5a34", { brille: 0.2 }).boite(s * 1.6, 1.8, 1, 0.24, 1.8, 0.24, 0.05, "z-");
  m.peindre("#a06a3c").boite(0, 3.75, 1, 2.15, 0.26, 0.28, 0.06, "z-");
  for (const s of [-1, 1]) {
    m.peindre("#ffb648", { braise: 1 }).boule(s * 1.6, 3.1, 1.5, 0.22, 0.28, 0.22, 8);
    m.peindre("#8d8f98", { brille: 0.8 }).tube([[s * 0.55, 0.08, 0.6], [s * 0.9, 0.08, 4]], 0.06, 5);
  }
  // Le wagonnet, plein de pierres qui luisent.
  m.peindre("#5b6573", { brille: 0.8 }).boite(2.7, 0.85, 2.2, 0.95, 0.5, 0.6, 0.12, "z-");
  for (const x of [2.1, 3.3]) m.peindre("#23252c").boule(x, 0.28, 2.7, 0.28, 0.28, 0.1, 10);
  for (const [x, y, c] of [[2.1, 1.5, "#5fe9ff"], [2.7, 1.75, "#ff6bd0"], [3.25, 1.5, "#8dff8a"], [2.5, 1.45, "#ffd75a"]] as const) m.peindre(c, { brille: 1, braise: 0.75 }).tour(x, y - 0.25, 2.2, [[0, 0], [0.3, 0.25], [0.18, 0.52], [0, 0.6]], 6);
  for (const [x, y, c] of [[-3.1, 2.8, "#5fe9ff"], [-2.6, 4.9, "#ff6bd0"], [3.4, 3.2, "#8dff8a"], [1.2, 6.4, "#5fe9ff"]] as const) m.peindre(c, { braise: 0.8 }).tour(x, y, 0.3, [[0, 0], [0.24, 0.22], [0, 0.6]], 5);
  return m;
}
function ring() {
  const m = new Maille();
  m.peindre("#2c3f7d", { brille: 0.4 }).boite(0, 0.75, 0, 4.4, 0.75, 2, 0.08, "z-");
  for (let i = 0; i < 9; i++) m.peindre(i % 2 ? "#f4e8cf" : "#cf3a2c", { braise: 0.05 }).boite((i - 4) * 0.97, 0.75, 2.02, 0.48, 0.62, 0.04, 0, "z-");
  m.peindre("#efe6d2", { brille: 0.2, braise: 0.08 }).boite(0, 1.55, 0, 4.4, 0.08, 2, 0.03, "z-");
  for (const x of [-4.1, 4.1]) for (const z of [-1.7, 1.8]) {
    m.peindre(x < 0 ? "#e23a2c" : "#2f6fe0", { brille: 0.7, braise: 0.06 }).boite(x, 3.1, z, 0.24, 1.55, 0.24, 0.08, "z-");
    m.peindre("#ffd45e", { braise: 0.5 }).boule(x, 4.8, z, 0.24, 0.24, 0.24, 8);
  }
  [["#ff4a3a", 2.3], ["#fff3dc", 3.05], ["#4a8dff", 3.8]].forEach(([c, y]) => {
    for (const z of [-1.7, 1.8]) m.peindre(c as string, { braise: 0.35 }).tube([[-4.1, y as number, z], [0, (y as number) - 0.1, z], [4.1, y as number, z]], 0.07, 6);
  });
  // Deux gants géants, en l'air.
  for (const s of [-1, 1]) m.poser(s * 1.35, 6.3, 0.4, { rz: s * 0.5 }, () => {
    m.peindre(s < 0 ? "#ff3f33" : "#3f86ff", { brille: 0.9, braise: 0.32 }).boule(0, 0.3, 0, 0.95, 1.05, 0.7, 14).boule(-s * 0.85, -0.05, 0.2, 0.38, 0.55, 0.36, 10);
    m.peindre("#fff4dc", { braise: 0.25 }).boite(0, -0.95, 0, 0.62, 0.28, 0.45, 0.1, "z-");
  });
  return m;
}
function vieille() {
  const m = new Maille();
  const maison = (x: number, l: number, H: number, c: string, t: string, z: number, r: number) => m.poser(x, 0, z, { rz: r }, () => {
    m.peindre(c, { brille: 0.15 }).boite(0, H / 2, 0, l, H / 2, 1.2, 0.08, "z-");
    m.peindre(t, { brille: 0.3 }).nappe((u, v) => [(-1 + 2 * u) * (l + 0.3) * (1 - v), H + v * l * 1.5, 1.35 * (1 - v)], 6, 5);
    for (const [a, b] of [[-0.45, 0.45], [0.45, 0.45], [-0.45, 0.75], [0.45, 0.75]]) {
      m.peindre("#ffc56b", { braise: h() < 0.7 ? 0.5 : 0.04 }).boite(a * l, b * H, 1.22, 0.26, 0.4, 0.05, 0, "z-");
      m.peindre("#3d5a4a").boite(a * l - 0.36, b * H, 1.24, 0.1, 0.42, 0.04, 0, "z-").boite(a * l + 0.36, b * H, 1.24, 0.1, 0.42, 0.04, 0, "z-");
    }
    m.peindre("#4a2f28").boite(0, 0.8, 1.22, 0.4, 0.8, 0.06, 0.03, "z-");
  });
  maison(-3.9, 1.5, 4, "#d79a62", "#9c3d2e", 0, 0.03);
  maison(-0.9, 1.4, 5.2, "#c9776a", "#6e4a86", -0.3, -0.035);
  maison(2.0, 1.4, 4.3, "#d8b678", "#3f6d73", 0, 0.03);
  m.peindre("#8c8296", { brille: 0.1 }).tour(4.6, 0, -0.3, [[1.1, 0], [1.0, 6.4], [1.3, 6.5], [1.3, 7.1], [0, 7.1]], 14);
  m.peindre("#b0483a").tour(4.6, 7.1, -0.3, [[1.35, 0], [0, 2.4]], 14);
  m.peindre("#ffd98a", { braise: 0.7 }).boite(4.6, 5.2, 0.75, 0.22, 0.42, 0.08, 0.04, "z-");
  // Le chat sur le toit, sa queue, et le linge qui n'est pas rentré.
  m.peindre("#1a1620", { brille: 0.4 }).boule(-0.9, 7.55, 0.2, 0.34, 0.45, 0.26, 9).boule(-0.9, 8.15, 0.25, 0.3, 0.26, 0.26, 9);
  for (const s of [-1, 1]) m.tour(-0.9 + s * 0.18, 8.3, 0.25, [[0.1, 0], [0, 0.24]], 5);
  m.tube([[-0.65, 7.25, 0.2], [-0.2, 7.2, 0.2], [0.05, 7.6, 0.2], [-0.05, 7.95, 0.2]], 0.07, 6);
  for (const s of [-1, 1]) m.peindre("#d8ff6a", { braise: 1 }).boule(-0.9 + s * 0.12, 8.17, 0.5, 0.055, 0.07, 0.03, 6);
  m.peindre("#e9dfc6").tube([[-2.4, 3.6, 1.4], [-1, 3.35, 1.4], [0.6, 3.6, 1.4]], 0.025, 4);
  for (const [x, c] of [[-1.7, "#f5efe0"], [-1.0, "#e2584a"], [-0.3, "#5cb8c9"]] as const) m.peindre(c, { braise: 0.05 }).boite(x, 3.0, 1.42, 0.27, 0.38, 0.03, 0, "z-");
  return m;
}
function grandHuit() {
  const m = new Maille();
  const boucle = (a: number): number[] => [Math.sin(a) * 2.5 - 1.6 + a * 0.12, 3.6 - Math.cos(a) * 3, 0.5 + a * 0.12];
  const pts = [[-7, 0.6, 0.5], [-4, 0.5, 0.5], ...Array.from({ length: 29 }, (_, i) => boucle((i / 28) * Math.PI * 2)), [1.4, 0.7, 1.3], [3.4, 1.6, 1.3], [5.2, 3.6, 1.3], [7, 4.4, 1.3]];
  for (const z of [-0.3, 0.3]) m.peindre("#ff4d6d", { brille: 0.8, braise: 0.18 }).tube(pts.map(([x, y, q]) => [x, y, q + z]), 0.1, 6);
  pts.forEach(([x, y, z], i) => i % 2 && m.peindre("#ffe07a", { braise: 0.9 }).boule(x, y, z + 0.45, 0.12, 0.12, 0.12, 7));
  for (const [x, H] of [[3.4, 1.5], [5.2, 3.5], [-3.6, 0.6]]) m.peindre("#f4ead2", { braise: 0.04 }).tube([[x, 0, 1.2], [x, H, 1.2]], 0.1, 6);
  // La grande roue, derrière.
  const c: P3 = [3.3, 4.7, -2.2];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2, b = ((i + 1) / 12) * Math.PI * 2, R = 3.3;
    const p = [c[0] + Math.cos(a) * R, c[1] + Math.sin(a) * R, c[2]];
    m.peindre("#e9e2f5", { braise: 0.1 }).tube([c, p], 0.05, 5).tube([p, [c[0] + Math.cos(b) * R, c[1] + Math.sin(b) * R, c[2]]], 0.07, 5);
    m.peindre(["#ff5f8f", "#59e0ff", "#ffd35a"][i % 3], { braise: 0.7 }).boite(p[0], p[1] - 0.4, p[2] + 0.2, 0.32, 0.28, 0.3, 0.1, "z-");
  }
  // Le train, à l'arrêt en haut de la boucle : il attend le matin.
  for (let i = 0; i < 3; i++) {
    const [x, y, z] = boucle(Math.PI * 0.5 + i * 0.36);
    m.peindre(["#ffcf4a", "#3fc7b8", "#ffcf4a"][i], { braise: 0.2 }).boite(x - 0.35, y, z + 0.2, 0.4, 0.4, 0.42, 0.14, "z-");
  }
  guirlande(m, [-6.5, 6.4, 1.5], [6.5, 6.8, 1.5], 0.9, 18, ["#ff5f6d", "#ffd35a", "#5fe0ff", "#7dff9a"]);
  return m;
}
function stade() {
  const m = new Maille();
  m.peindre("#51607a", { brille: 0.2 }).boite(0, 1.6, -1, 6, 1.6, 1.4, 0.3, "z-");
  m.peindre("#6b7c9a", { brille: 0.3 }).boite(0, 3.5, -1.5, 6.3, 0.5, 1.3, 0.2, "z-");
  // Les gradins : quelques têtes restées après la défaite.
  for (let i = 0; i < 46; i++) m.peindre(parmi(["#d8483a", "#efe2c4", "#3a6fc4", "#e9b23c"]), { braise: 0.04 }).boule(-5.4 + h() * 10.8, 4.1 + h() * 0.45, -1.1 + h() * 0.6, 0.16, 0.18, 0.16, 6);
  for (const x of [-4.2, -1.4, 1.4, 4.2]) m.peindre("#ffe1a0", { braise: 0.5 }).boite(x, 0.95, 0.42, 0.62, 0.8, 0.06, 0.04, "z-");
  for (const x of [-5.6, 5.6]) {
    m.peindre("#8792a6", { brille: 0.6 }).tube([[x, 0, -0.4], [x * 0.97, 7.2, -0.4]], 0.14, 7);
    m.peindre("#39424f").boite(x * 0.97, 7.5, -0.3, 1.0, 0.62, 0.15, 0.05, "z-");
    for (let i = 0; i < 8; i++) m.peindre("#f3fbff", { braise: 1 }).boule(x * 0.97 + ((i % 4) - 1.5) * 0.46, 7.25 + Math.floor(i / 4) * 0.52, -0.1, 0.18, 0.18, 0.1, 8);
  }
  m.peindre("#14161d", { brille: 0.5 }).boite(0, 5.6, -1, 2.1, 1.0, 0.2, 0.08, "z-");
  for (const x of [-1.6, 1.6]) m.peindre("#39424f").tube([[x, 3.6, -1], [x, 4.8, -1]], 0.1, 6);
  return m;
}
/** Le bout de la ligne : un phare, une cabane de plage, trois palmiers fatigués. */
function terminus() {
  const m = new Maille();
  m.peindre("#f4ead6", { brille: 0.4 }).tour(-6.8, 0, -6, [[1.1, 0], [0.75, 6], [1, 6.1], [1, 6.35]], 16);
  for (const y of [1.2, 3.4]) m.peindre("#d8402f", { brille: 0.4 }).tour(-6.8, y, -6, [[1.12 - y * 0.058, 0], [1.12 - (y + 1.1) * 0.058, 1.1]], 16);
  m.peindre("#fff1b8", { braise: 0.8 }).tour(-6.8, 6.35, -6, [[0.6, 0], [0.6, 1]], 12);
  m.peindre("#d8402f").tour(-6.8, 7.35, -6, [[0.85, 0], [0, 0.8]], 14);
  m.peindre("#3f9aa0", { brille: 0.3 }).boite(6.4, 1.2, -1, 1.5, 1.2, 1, 0.08, "z-");
  for (let i = 0; i < 7; i++) m.peindre(i % 2 ? "#fff3dc" : "#e8563f").boite(6.4 + (i - 3) * 0.47, 2.55, 0, 0.24, 0.1, 0.6, 0.03, "z-");
  for (const [x, H, r] of [[-3.8, 4.4, 0.12], [4, 5, -0.1], [9.2, 4.2, 0.08]]) m.poser(x, 0, 0, { rz: r }, () => {
    m.peindre("#7d5a3d").tube([[0, 0, 0], [0.15, H * 0.5, 0], [0, H, 0]], (u) => 0.2 - u * 0.08, 7);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      m.peindre("#2f6a4c").nappe((u, v) => [Math.cos(a) * u * 1.9 - Math.sin(a) * (v - 0.5) * 0.5 * (1 - u), H + Math.sin(u * 2.6) * 0.6 - u * 0.7, Math.sin(a) * u * 1.9 + Math.cos(a) * (v - 0.5) * 0.5 * (1 - u)], 5, 1);
    }
  });
  return m;
}

/** Le premier bus : le même que le nôtre, vu de dehors, allumé, avec les mêmes places. Centré en 0, posé sur la route de notre côté. */
export const JUMEAU = { z: -5.9, vitre: -4.72, ecart: 1.95, demi: 11.7, bas: 3.17, haut: 5.54, pieds: 2.57, taille: 1.12 };
function jumeau() {
  const m = new Maille();
  const { demi, bas, haut, ecart } = JUMEAU;
  m.peindre("#d8482f", { brille: 0.7, braise: 0.06 }).boite(0, (SOL + 0.35 + bas) / 2, -6.2, demi, (bas - SOL - 0.35) / 2, 1.5, 0.16, "z-");
  m.peindre("#f3e3bd", { brille: 0.5, braise: 0.12 }).boite(0, bas - 0.12, -4.72, demi, 0.12, 0.09, 0.04, "z-");
  m.peindre("#c9a873", { brille: 0.5, braise: 0.02 }).boite(0, haut + 0.62, -6.2, demi, 0.62, 1.5, 0.2, "z-");
  // Dedans : une paroi chaude, le tube, les dossiers.
  m.peindre("#c98f4e", { braise: 0.16 }).boite(0, 4.7, -7.75, demi - 0.1, 1.5, 0.05, 0, "z-");
  for (let x = -demi + 1.6; x < demi - 1; x += 3.4) m.peindre("#fff0cf", { braise: 1 }).boite(x, haut - 0.16, -6.4, 1.3, 0.09, 0.12, 0.04, "z-");
  m.peindre("#f5b21a", { brille: 0.8, braise: 0.12 }).tube([[-demi, haut - 0.42, -5.1], [demi, haut - 0.42, -5.1]], 0.06, 6);
  for (let i = -5; i <= 5; i++) m.peindre("#2f3a78", { braise: 0.1 }).boite(i * ecart, bas + 0.45, -6.75, ecart / 2 - 0.08, 0.95, 0.1, 0.1, "z-");
  for (let i = -5; i <= 4; i += 3) m.peindre("#23242b", { brille: 0.6 }).boite((i + 0.5) * ecart, (bas + haut) / 2, -4.74, 0.1, (haut - bas) / 2, 0.08, 0.03, "z-");
  for (const x of [-7.6, 7.2]) m.poser(x, SOL + 0.62, -4.62, { rx: Math.PI / 2 }, () => m.peindre("#17181c", { brille: 0.3 }).tour(0, -0.2, 0, [[0.62, 0], [0.62, 0.26], [0.36, 0.3]], 18).peindre("#c4c8cf", { brille: 1 }).tour(0, 0.1, 0, [[0.34, 0], [0.3, 0.05], [0, 0.07]], 14));
  m.peindre("#fff4d2", { braise: 1 }).boite(demi, SOL + 1.1, -4.95, 0.06, 0.2, 0.24, 0.05, "");
  m.peindre("#ff2a1f", { braise: 0.8 }).boite(-demi, SOL + 1.2, -4.95, 0.06, 0.24, 0.16, 0.05, "");
  return m;
}

/** Où le nom s'allume dans chaque décor ; au terminus, l'afficheur du bus le dit déjà. */
const ENSEIGNE: Partial<Record<Arret, [number, number]>> = { "La Mine": [0, 5], "Le Ring": [0, 4.62], "Vieille Ville": [2.4, 2.7], "Le Grand Huit": [-0.4, 7.75], "Le Stade": [0, 5.6] };
export type Decor = { nom: Arret; x: number };
/** Le bus d'à côté : où il en est, qui est dedans, et jusqu'où ils ont essuyé leur vitre (0 à 1). */
export type Jumeau = { x: number; poses: Pose[]; places: number[]; essuye: number; /** Où il s'arrête à côté de nous. */ la: number };
type Voiture = { modele: number; z: number; v: number; x: number };

export function creerVille(r: Rendu) {
  const { maille, places } = rue();
  const M = {
    rue: r.mailler(maille),
    loin: r.mailler(lointain()),
    voitures: [["#d8402f"], ["#f0c23a", true], ["#3f86a8"], ["#e9e2d0"]].map(([c, t]) => r.mailler(voiture(c as string, !!t))),
    arrets: { "La Mine": mine(), "Le Ring": ring(), "Vieille Ville": vieille(), "Le Grand Huit": grandHuit(), "Le Stade": stade(), Terminus: terminus() },
  };
  const arrets = Object.fromEntries(Object.entries(M.arrets).map(([k, m]) => [k, r.mailler(m)])) as Record<Arret, ReturnType<Rendu["mailler"]>>;
  const pancarte = r.mailler(new Maille().peindre("#1b1a26", { brille: 0.5 }).boite(0, 0, -0.1, 0.5, 0.5, 0.08, 0.05, "z-"));
  const mat = r.mailler(new Maille().peindre("#39424d", { brille: 0.6 }).tube([[0, 0, 0], [0, 1, 0]], 0.09, 6));

  const neon = (texte: string, c: string, l: number) => {
    const p = r.image(l, 128);
    const f = () => {
      const { g } = p;
      g.clearRect(0, 0, l, 128);
      ecrire(g, texte, { x: 16, y: 4, l: l - 32, h: 120, police: "400 $ Bungee, sans-serif", max: 98, min: 30, couleur: c });
      p.maj();
    };
    f();
    void document.fonts.load('400 40px "Bungee"').then(f, () => {});
    return p;
  };
  const enseignes = ENSEIGNES.map((e) => ({ ...e, image: neon(e.texte, e.c, 640), rgb: [1, 3, 5].map((i) => (parseInt(e.c.slice(i, i + 2), 16) / 255) ** 2.2) as P3 }));
  const NOMS: Record<Arret, string> = { "La Mine": "#ffc257", "Le Ring": "#ff5a4a", "Vieille Ville": "#c89bff", "Le Grand Huit": "#ff6fa8", "Le Stade": "#8dffb0", Terminus: "#ffd9a0" };
  const noms = Object.fromEntries(Object.entries(NOMS).map(([k, c]) => [k, neon(k.toUpperCase(), c, 768)])) as Record<Arret, ReturnType<typeof neon>>;
  const autre = r.mailler(jumeau());
  const nomAutre = neon("LE PREMIER BUS", "#ff3205", 768);
  // Sa vitre : la buée, et un rond essuyé devant chaque tête.
  const vitre = r.image(1024, 124);
  let vitreFaite = "";
  function embuer(j: Jumeau) {
    const cle = `${j.places.join()}:${Math.round(j.essuye * 14)}`;
    if (cle === vitreFaite) return;
    vitreFaite = cle;
    const { g, l, h: H } = vitre;
    const u = l / (2 * JUMEAU.demi);
    g.globalCompositeOperation = "source-over";
    g.clearRect(0, 0, l, H);
    g.fillStyle = "rgb(70 52 44 / .62)";
    g.fillRect(0, 0, l, H);
    g.globalCompositeOperation = "destination-out";
    g.lineCap = g.lineJoin = "round";
    g.lineWidth = 0.62 * u;
    j.places.forEach((p, i) => {
      const cx = (p + JUMEAU.demi) * u, n = Math.round(26 * Math.min(1, j.essuye * 1.25 - (i % 3) * 0.1));
      if (n < 2) return;
      g.beginPath();
      for (let k = 0; k <= n; k++) {
        const a = k * 0.62 + i, R = (0.12 + 0.44 * (k / 26)) * u;
        g.lineTo(cx + Math.cos(a) * R * 1.1, H * 0.47 + Math.sin(a) * R);
      }
      g.stroke();
    });
    vitre.maj();
  }
  const voitures: Voiture[] = [
    { modele: 0, z: -11, v: -8, x: 10 },
    { modele: 1, z: -14, v: 10, x: -20 },
    { modele: 2, z: -11, v: -9.5, x: 58 },
    { modele: 3, z: -14, v: 8.6, x: 34 },
  ];
  const SPAN = 120;
  const pluie = Array.from({ length: 150 }, () => ({ x: h(), y: h(), z: -3 - h() * 13, v: 0.8 + h() * 0.5 }));

  return {
    voitures,
    /** Tout ce qu'on voit dehors. `mer` : où la ville s'arrête. `coureurs` : ceux qui courent après le bus. */
    image({ avance, t, nuit, pluie: force, decors, mer, regard, coureurs, vite, jumeau: j }: { avance: number; t: number; nuit: number; pluie: number; decors: Decor[]; mer: number; regard: number; coureurs: Pose[]; vite: number; jumeau: Jumeau | null }) {
      const objets: Objet[] = [];
      const panneaux: Panneau[] = [];
      const halos: Halo[] = [];
      const k0 = Math.floor((avance - 75) / TOUR + 0.5);
      for (let k = k0; k * TOUR - avance < 75 + TOUR / 2; k++) {
        const x = k * TOUR - avance;
        if (k * TOUR + TOUR / 2 > mer + 1) continue;
        if (avance < mer) objets.push({ maille: M.loin, M: translation(x, 0, 0) });
        if (Math.abs(x) > 95) continue;
        objets.push({ maille: M.rue, M: translation(x, 0, 0) });
        places.forEach((p, i) => {
          if (i % 2) return;
          const X = x + p.x;
          if (Math.abs(X - regard) > 34) return;
          const e = enseignes[(i / 2 + 7 * (k & 3)) % enseignes.length];
          const cligne = (i / 2) % 4 === 1 && Math.sin(t * 9 + i) > 0.82 ? 0.25 : 1;
          objets.push({ maille: pancarte, M: suite(translation(X, p.y, p.z), echelle(4.9, 1.05, 1)) });
          panneaux.push({ image: e.image, M: suite(translation(X, p.y, p.z + 0.05), echelle(4.6, 0.92, 1)), lueur: 0.25 + 0.75 * nuit * cligne });
          halos.push({ x: X, y: p.y, z: p.z + 0.3, rx: 3.8, ry: 2.3, c: e.rgb.map((q) => q * 0.4 * nuit * cligne) as P3 });
        });
      }
      for (let k = Math.ceil((avance - 50) / PAS); k * PAS - avance < 50; k++) {
        if (k * PAS > mer - 6) break;
        const c: P3 = [[1, 0.42, 0.12], [1, 0.5, 0.2], [1, 0.36, 0.3]][((k % 3) + 3) % 3] as P3;
        halos.push({ x: k * PAS - avance, y: 6.7, z: -8, rx: 2.1, ry: 2.1, c: c.map((q) => q * 1.7 * nuit) as P3 });
      }
      for (const d of decors) {
        const x = d.x - avance;
        if (Math.abs(x) > 60) continue;
        // Un peu tiré vers celui qui regarde : au téléphone, on ne voit qu'un bout du bus.
        const X = x + regard * 0.62;
        const z = -17.2;
        objets.push({ maille: arrets[d.nom], M: translation(X, SOL, z) });
        const ou = ENSEIGNE[d.nom];
        if (!ou) continue;
        const [px, py] = ou;
        const L = d.nom === "Le Stade" ? 3.8 : 4.6;
        objets.push({ maille: pancarte, M: suite(translation(X + px, SOL + py, z + 2.6), echelle(L + 0.3, L * 0.2, 1)) });
        if (py < 3) for (const s of [-1, 1]) objets.push({ maille: mat, M: suite(translation(X + px + s * L * 0.42, SOL, z + 2.5), echelle(1, py, 1)) });
        panneaux.push({ image: noms[d.nom], M: suite(translation(X + px, SOL + py, z + 2.66), echelle(L, L / 6, 1)), lueur: 1 });
        halos.push({ x: X + px, y: SOL + py, z: z + 2.8, rx: 3.6, ry: 1.8, c: [0.5 * nuit, 0.26 * nuit, 0.16 * nuit] });
        if (d.nom === "Le Stade") for (const s of [-1, 1]) halos.push({ x: X + s * 5.4, y: SOL + 7.5, z: z + 0.6, rx: 4.6, ry: 3.4, c: [0.75, 0.9, 1.05] });
        if (d.nom === "La Mine") for (const s of [-1, 1]) halos.push({ x: X + s * 1.6, y: SOL + 3.1, z: z + 2, rx: 1.7, ry: 1.7, c: [1.1, 0.55, 0.15] });
        if (d.nom === "Le Ring") halos.push({ x: X, y: SOL + 6.3, z: z + 1.5, rx: 3.4, ry: 2.4, c: [0.5, 0.18, 0.3] });
      }
      // Au bord de la mer, il n'y a plus que nous.
      for (const v of avance > mer - 30 ? [] : voitures) {
        const x = ((((v.x + v.v * t - avance * 0.55) % SPAN) + SPAN) % SPAN) - SPAN / 2;
        const sens = v.v > 0 ? 1 : -1;
        const M1 = mul(translation(x, SOL, v.z), tourY(0));
        objets.push({ maille: M.voitures[v.modele], M: sens > 0 ? M1 : mul(M1, echelle(-1, 1, 1)) });
        halos.push({ x: x + sens * 2, y: SOL + 0.66, z: v.z + 0.9, rx: 1.5, ry: 1.1, c: [1.1 * nuit, 0.95 * nuit, 0.7 * nuit] });
        halos.push({ x: x - sens * 1.8, y: SOL + 0.68, z: v.z + 0.9, rx: 0.75, ry: 0.6, c: [1.1 * nuit, 0.1, 0.06] });
      }
      if (force > 0.02) for (const p of pluie) {
        const y = 9 - ((p.y * 9 + t * 11 * p.v) % 9);
        halos.push({ x: regard + (p.x - 0.5) * 34, y, z: p.z, rx: 0.014, ry: 0.34, c: [0.16 * force, 0.19 * force, 0.27 * force].map((q) => q * (0.5 + 0.5 * nuit)) as P3, trait: true });
      }
      void vite;
      if (j) {
        embuer(j);
        // Pas de reflet pour lui : il est trop près, on ne voit pas la route entre nous.
        objets.push({ maille: autre, M: translation(j.x, 0, 0), sansOmbre: true });
        // Son nom tombe entre deux de nos barres.
        const baie = (Math.floor(j.la / 3.24) + 0.5) * 3.24;
        const nom = regard + (baie - regard) * 1.42 - j.la;
        for (const s of [nom - 7.8, nom, nom + 7.8]) {
          if (Math.abs(s) > JUMEAU.demi - 2.3) continue;
          objets.push({ maille: pancarte, M: suite(translation(j.x + s, JUMEAU.haut + 0.4, -4.62), echelle(3.6, 0.6, 1)), sansOmbre: true });
          panneaux.push({ image: nomAutre, M: suite(translation(j.x + s, JUMEAU.haut + 0.4, -4.55), echelle(3.3, 0.55, 1)), lueur: 1 });
        }
        panneaux.push({ image: vitre, M: suite(translation(j.x, (JUMEAU.bas + JUMEAU.haut) / 2, JUMEAU.vitre), echelle(2 * JUMEAU.demi, JUMEAU.haut - JUMEAU.bas, 1)), lueur: 0.6 });
        halos.push({ x: j.x + JUMEAU.demi + 0.6, y: SOL + 1.1, z: -4.6, rx: 2.4, ry: 1.7, c: [1.2, 1, 0.7] });
        return { objets, panneaux, halos: halos.filter((q) => !q.trait || q.z > -4.5), figurines: [...coureurs, ...j.poses] };
      }
      return { objets, panneaux, halos, figurines: coureurs };
    },
  };
}
export const SOL_VILLE = SOL;
