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

/** Le mur en deux couleurs et le bureau, unis : le cadran, la balance et les têtes sont seuls à se voir (le PO, 22/12 : « sobre mais habillé »). */
export function salle() {
  const m = new Maille();
  m.peindre("#94bbab", { brille: 0.03 }).boite(0, 11, -4.4, 60, 9.6, 0.3, 0, "");
  m.peindre("#4f8a7c", { brille: 0.05 }).boite(0, -4.6, -4.36, 60, 6, 0.32, 0, "");
  m.peindre("#c98a55", { brille: 0.2 }).boite(0, -1.2, 0.6, 34, 0.24, 2.9, 0.1, "");
  m.peindre("#a9683a", { brille: 0.1 }).boite(0, -7, 0.2, 33.4, 5.7, 2.2, 0.08, "");
  return m;
}

/** La toise peinte au mur : un trait par rang, un long tous les cinq. */
export function toise() {
  const m = new Maille();
  for (let i = 0; i < 15; i++) m.peindre(i % 5 ? "#83ab9b" : "#5f9182", { brille: 0.02 }).boite(0, 2.2 + i, -4.07, i % 5 ? 4.1 : 4.6, i % 5 ? 0.025 : 0.05, 0.02, 0, "");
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
export const tige = (couleur: string) => new Maille().peindre(couleur, { brille: 0.6 }).boite(0, 0.5, 0, 0.05, 0.5, 0.05, 0, "");

export function pancarte() {
  const m = new Maille();
  const [x, y] = [PANCARTE.l / 2 + 0.1, PANCARTE.h / 2 + 0.05];
  m.peindre(SOMBRE, { brille: 0.15 }).boite(0, 0, 0, x + 0.05, y + 0.05, 0.09, 0.1, "");
  m.peindre(OR, { brille: 0.8 });
  for (const s of [-1, 1]) m.boite(0, s * y, 0.08, x + 0.05, 0.055, 0.055, 0.03, "").boite(s * x, 0, 0.08, 0.055, y, 0.055, 0.03, "");
  return m;
}

/** Un bloc posé par le bas : le socle derrière le détecteur, les marches du podium. */
export const bloc = (couleur: string, h: number) => new Maille().peindre(couleur, { brille: 0.3 }).boite(0, h / 2, 0, 1.3, h / 2, 1.05, 0.12, "");
