/** Les volumes du poste de police, en matière de jouet comme les figurines : la salle, le détecteur et son aiguille, la pancarte. Sans navigateur. */
import { Maille, type P3 } from "@/components/jeux/ville3d/briques";
import { CENTRE_Y, JETON, PANCARTE } from "./cadran";

const BLEU = "#27406b";
const NUIT = "#1c2f50";
const OR = "#f1c04a";
const ROUGE = "#e2342b";
const VERT = "#23443f";
const SOMBRE = "#1d2b2a";
const PAPIER = "#fdf6e3";

/** Le mur en deux couleurs, le bureau et ses tiroirs, la tasse, les dossiers. */
export function salle() {
  const m = new Maille();
  m.peindre("#84ae9f", { brille: 0.04 }).boite(0, 11, -4.4, 60, 9.6, 0.3, 0, "");
  m.peindre("#2d6158", { brille: 0.08 }).boite(0, -4.6, -4.36, 60, 6, 0.32, 0, "");
  m.peindre(VERT, { brille: 0.2 }).boite(0, 1.5, -4.05, 60, 0.13, 0.08, 0.03, "");
  m.peindre("#8a5a3a", { brille: 0.1 }).boite(0, -9.4, 4, 60, 0.4, 12, 0, "");
  m.peindre("#b8713d", { brille: 0.25 }).boite(0, -1.2, 0.6, 34, 0.24, 2.9, 0.1, "");
  m.peindre("#8f4f29", { brille: 0.15 }).boite(0, -4, 0.2, 33.4, 2.7, 2.2, 0.08, "");
  for (let x = -30.95; x < 32; x += 3.87) {
    m.peindre("#a5612f", { brille: 0.2 }).boite(x, -2.9, 2.42, 1.6, 1.1, 0.08, 0.05, "");
    m.peindre("#e6b84a", { brille: 0.8 }).boite(x, -2.6, 2.56, 0.4, 0.08, 0.07, 0.04, "");
  }
  m.peindre("#f4f0e4", { brille: 0.6 }).tour(7.2, -0.96, 1.1, [[0, 0], [0.5, 0], [0.56, 0.95], [0.48, 0.95], [0.44, 0.7], [0, 0.7]], 20);
  m.tube([[7.72, -0.2, 1.1], [8.1, -0.3, 1.1], [8.05, -0.75, 1.1], [7.7, -0.75, 1.1]], 0.08, 6);
  m.peindre("#4a2a18", { brille: 0.5 }).tour(7.2, -0.3, 1.1, [[0.45, 0], [0, 0.01]], 20);
  ["#e8c27a", "#d9a857", "#e8c27a", "#f0d79c"].forEach((c, i) => m.poser(9.7, -0.86 + i * 0.17, 0.2, { ry: 0.2 - i * 0.13 }, () => m.peindre(c, { brille: 0.05 }).boite(0, 0, 0, 1.4, 0.07, 1, 0.02, "")));
  return m;
}

/** Le classeur, au fond à gauche. */
export function classeur() {
  const m = new Maille();
  m.peindre("#6d8791", { brille: 0.35 }).boite(-17, 3.4, -2.4, 2, 4.4, 1.6, 0.1, "");
  for (const y of [5.9, 3.1, 0.6]) {
    m.peindre("#5b7480", { brille: 0.35 }).boite(-17, y, -0.76, 1.7, 1.2, 0.08, 0.05, "");
    m.peindre("#e6b84a", { brille: 0.8 }).boite(-17, y + 0.5, -0.62, 0.45, 0.09, 0.08, 0.04, "");
  }
  return m;
}

/** La toise peinte au mur : un trait par rang, un long tous les cinq. */
export function toise() {
  const m = new Maille();
  for (let i = 0; i < 15; i++) m.peindre(VERT, { brille: 0.02 }).boite(0, 2.2 + i, -4.07, i % 5 ? 4.1 : 4.6, i % 5 ? 0.03 : 0.065, 0.02, 0, "");
  return m;
}

/** Le boîtier du détecteur : un demi-disque épais, cerclé d'or, sur un socle. */
export function boitier() {
  const m = new Maille();
  const N = 56;
  const arc = (u: number, r: number, z: number): P3 => [Math.cos(Math.PI * (1 - u)) * r, CENTRE_Y + Math.sin(Math.PI * (1 - u)) * r, z];
  const bande = (r0: number, z0: number, r1: number, z1: number, c: string, brille = 0.5) => m.peindre(c, { brille }).nappe((u, v) => arc(u, r0 + (r1 - r0) * v, z0 + (z1 - z0) * v), N, 1);
  bande(4.5, -0.7, 4.5, 0.42, BLEU);
  bande(4.5, 0.42, 4.38, 0.54, BLEU, 0.6);
  bande(4.38, 0.54, 4.12, 0.54, BLEU);
  bande(4.05, 0.5, 4.05, 0.24, NUIT, 0.3);
  bande(4.5, -0.7, 0, -0.7, BLEU);
  m.peindre(OR, { brille: 0.9 }).nappe((u, v) => arc(u, 4.08 + Math.cos(v * Math.PI * 2) * 0.1, 0.5 + Math.sin(v * Math.PI * 2) * 0.1), N, 8);
  m.peindre(PAPIER, { brille: 0.25 }).nappe((u, v) => arc(u, 4.08 * v, 0.24), N, 1);
  m.peindre(BLEU, { brille: 0.5 }).boite(0, -0.02, 0.05, 4.62, 0.94, 0.86, 0.2, "");
  m.peindre(NUIT, { brille: 0.4 }).boite(0, -0.86, 0.1, 4.9, 0.12, 1.05, 0.08, "");
  m.peindre(OR, { brille: 0.9 });
  for (const s of [-1, 1]) for (const y of [0.62, -0.62]) m.boule(s * 4.36, y, 0.92, 0.09, 0.09, 0.05, 10);
  return m;
}

export function aiguille() {
  const m = new Maille();
  m.peindre(ROUGE, { brille: 0.7 }).nappe(
    (u, v) => {
      const l = 0.17 * (1 - v) + 0.035 * v;
      const a = u * Math.PI * 2;
      return [Math.cos(a) * l, -0.75 + v * 3.6, Math.sin(a) * l * 0.7];
    },
    10,
    1,
  );
  m.boule(0, 2.85, 0, 0.045).boule(0, -0.75, 0, 0.17, 0.17, 0.12);
  m.peindre(NUIT, { brille: 0.7 }).poser(0, 0, 0, { rx: Math.PI / 2 }, () => m.tour(0, -0.12, 0, [[0.52, 0], [0.52, 0.3], [0.42, 0.4], [0, 0.42]], 28));
  return m.peindre(OR, { brille: 0.9 }).boule(0, 0, 0.3, 0.2, 0.2, 0.1, 14);
}

/** Le jeton d'un joueur, au bord du cadran : son portrait est posé dessus. */
export function jeton(couleur: string) {
  const m = new Maille();
  const r = JETON;
  return m.peindre(couleur, { brille: 0.6 }).poser(0, 0, 0, { rx: Math.PI / 2 }, () => m.tour(0, -0.1, 0, [[0, 0], [r - 0.04, 0], [r, 0.05], [r, 0.16], [r - 0.08, 0.2], [0, 0.2]], 32));
}
/** Haute de 1 : on l'étire du cadran jusqu'au jeton. */
export const tige = () => new Maille().peindre(NUIT, { brille: 0.6 }).boite(0, 0.5, 0, 0.05, 0.5, 0.05, 0, "");

export function pancarte() {
  const m = new Maille();
  const [x, y] = [PANCARTE.l / 2 + 0.1, PANCARTE.h / 2 + 0.05];
  m.peindre(SOMBRE, { brille: 0.15 }).boite(0, 0, 0, x + 0.05, y + 0.05, 0.09, 0.1, "");
  m.peindre(OR, { brille: 0.8 });
  for (const s of [-1, 1]) m.boite(0, s * y, 0.08, x + 0.05, 0.055, 0.055, 0.03, "").boite(s * x, 0, 0.08, 0.055, y, 0.055, 0.03, "");
  return m;
}

export function lampe() {
  const m = new Maille();
  m.peindre(SOMBRE, { brille: 0.3 }).tube([[0, 0.8, 0], [0, 14, 0]], 0.05, 6);
  m.peindre(ROUGE, { brille: 0.6 }).tour(0, -0.2, 0, [[1.5, 0], [1.42, 0.12], [0.5, 0.95], [0.3, 1.25], [0, 1.3]], 30);
  m.peindre("#fff1c4", { braise: 1 }).boule(0, -0.05, 0, 0.62, 0.4, 0.62, 16);
  return m.peindre("#fff6dd", { braise: 0.6 }).tour(0, -0.12, 0, [[1.36, 0], [0.4, 0.7]], 30);
}

export const gyrophare = () => new Maille().peindre(SOMBRE, { brille: 0.4 }).tour(0, 0, 0, [[0, 0], [0.62, 0], [0.62, 0.22], [0.5, 0.28]], 22);
export const verre = (allume: boolean) =>
  new Maille().peindre(allume ? "#a9c4ff" : "#2f6bff", { brille: 0.9, braise: allume ? 1 : 0.35 }).tour(0, 0.26, 0, [[0.48, 0], [0.48, 0.55], [0.34, 0.82], [0, 0.9]], 22);

/** Un bloc posé par le bas : le socle derrière le détecteur, les marches du podium. */
export const bloc = (couleur: string, h: number) => new Maille().peindre(couleur, { brille: 0.3 }).boite(0, h / 2, 0, 1.3, h / 2, 1.05, 0.12, "");
