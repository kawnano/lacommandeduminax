/** L'intérieur du bus : la caisse, les sièges, les barres, les poignées, les portes, le bouton d'arrêt, et ce qui traîne par terre. */
import { Maille } from "@/components/jeux/ville3d/briques";
import type { Image2D } from "./rendu";

/** Les places : `PLACES` sièges, un tous les `ECART`. Les portes sont au bout, à droite. */
export const PLACES = 8;
export const ECART = 1.62;
export const siege = (i: number) => (i - (PLACES - 1) / 2) * ECART;
/** Le dessus du coussin, et où l'on pose les hanches. */
export const ASSISE = 1.06;
export const Z_ASSIS = -0.2;
export const PORTE = { x: 7.95, demi: 0.98, haut: 6.2 };
export const BARRES = [-3.24, 0, 3.24];
/** La hauteur du bouton d'arrêt sur chaque barre. */
export const Y_BOUTON = 4;
/** Les barres montent derrière les dossiers, contre la vitre : devant personne, et elles s'arrêtent sous les affiches. */
export const Z_BARRE = -0.74;
/** La barre où pendent les poignées. */
export const RAIL = { y: 6.72, z: 1.15 };
/** Les affiches au-dessus de la vitre : leur centre, leur taille. */
export const AFFICHES = { y: 7.28, z: -0.5, l: 2.5, h: 0.86, pente: 0.3, x: [-4.39, -1.79, 0.81, 3.41, 6.01] };
export const AFFICHEUR = { l: 3.8, h: 0.58, points: [132, 20] as [number, number] };

const CREME = "#d6c096", PETROLE = "#1d5a5c", JAUNE = "#f5b21a", CAOUTCHOUC = "#26272d", CORAIL = "#d8482f";

export function caisse() {
  const m = new Maille();
  // Le sol de caoutchouc, strié, et la ligne jaune de l'allée.
  m.peindre("#4b4a52", { brille: 0.75 }).boite(1, -0.1, 3, 12, 0.1, 4.2, 0.02, "z-y-");
  for (let z = 0.9; z < 7; z += 0.42) m.peindre("#3e3d45", { brille: 0.8 }).boite(1, 0.006, z, 12, 0.012, 0.05, 0, "z-y-");
  m.peindre(JAUNE, { brille: 0.4 }).boite(1, 0.012, 1.62, 12, 0.014, 0.07, 0, "z-y-");
  // Le bas de la paroi, sous la vitre : pétrole, crème, une moulure.
  m.peindre(PETROLE, { brille: 0.5, ao: 0.55 }).boite(-1.4, 0.85, -1.15, 8.2, 0.85, 0.25, 0.03, "z-");
  m.peindre(CREME, { brille: 0.4, ao: 0.85 }).boite(-1.4, 2.12, -1.15, 8.2, 0.5, 0.25, 0.03, "z-");
  m.peindre(JAUNE, { brille: 0.6 }).boite(-1.4, 1.68, -0.89, 8.2, 0.035, 0.03, 0, "z-");
  // Le chauffage qui court au pied des sièges.
  m.peindre("#143b3d", { brille: 0.3, ao: 0.6 }).boite(-0.2, 0.32, -0.78, 6.4, 0.22, 0.14, 0.05, "z-");
  for (let x = -6.4; x < 6.2; x += 0.2) m.peindre("#0c2324", { ao: 0.5 }).boite(x, 0.34, -0.63, 0.05, 0.13, 0.01, 0, "z-");
  // L'appui de la vitre et son cadre de caoutchouc, puis les montants.
  m.peindre(CREME, { brille: 0.6 }).boite(0, 2.62, -0.78, 6.62, 0.1, 0.24, 0.07, "z-");
  m.peindre(CAOUTCHOUC, { brille: 0.6 }).boite(0, 2.73, -0.9, 6.55, 0.05, 0.1, 0.03, "z-");
  m.peindre(CAOUTCHOUC, { brille: 0.6 }).boite(0, 6.5, -0.86, 6.55, 0.06, 0.1, 0.03, "z-");
  for (const s of [-1, 1]) m.peindre(CAOUTCHOUC, { brille: 0.6 }).boite(s * 6.53, 4.6, -0.88, 0.06, 1.95, 0.1, 0.03, "z-");
  m.peindre(CREME, { brille: 0.5, ao: 0.95 }).boite(6.75, 4, -1.0, 0.18, 4.2, 0.3, 0.06, "z-");
  // Le bout du bus, à gauche : une cloison, une vitre fumée de séparation.
  m.peindre(CREME, { brille: 0.5, ao: 0.9 }).boite(-7.9, 4, -1.0, 1.32, 4.4, 0.3, 0.06, "z-");
  m.peindre(PETROLE, { brille: 0.5, ao: 0.7 }).boite(-7.9, 0.85, -0.72, 1.32, 0.85, 0.05, 0.03, "z-");
  // Le plafond : une voussure crème, la rampe des affiches, le tube allumé.
  m.peindre("#a58c68", { brille: 0.35 });
  m.nappe((u, v) => { const a = v * 1.45; return [-10 + u * 21, 6.56 + Math.sin(a) * 1.75, -0.84 + (1 - Math.cos(a)) * 1.75]; }, 1, 9);
  m.peindre("#8f7a5c", { brille: 0.3 }).boite(1, 8.62, 3, 12, 0.1, 3, 0.02, "z-");
  // La cloison du chauffeur, à droite des portes.
  m.peindre(PETROLE, { brille: 0.5, ao: 0.8 }).boite(10.1, 1.4, -0.7, 1, 1.5, 0.4, 0.1, "z-");
  m.peindre(CREME, { brille: 0.5 }).boite(10.1, 5.4, -1, 1, 3.2, 0.3, 0.06, "z-");
  // Le chambranle des portes.
  m.peindre(CAOUTCHOUC, { brille: 0.5 }).boite(PORTE.x, PORTE.haut + 0.12, -0.85, 1.12, 0.12, 0.16, 0.04, "z-");
  m.peindre(CREME, { brille: 0.4 }).boite(PORTE.x, 7, -1.0, 1.3, 0.72, 0.3, 0.06, "z-");
  for (const s of [-1, 1]) m.peindre(JAUNE, { brille: 0.7 }).tube([[PORTE.x + s * 1.16, 1.1, -0.5], [PORTE.x + s * 1.16, 1.2, -0.32], [PORTE.x + s * 1.16, 3.6, -0.32], [PORTE.x + s * 1.16, 3.7, -0.5]], 0.06, 8);
  m.peindre(JAUNE, { brille: 0.4 }).boite(PORTE.x, 0.02, -0.55, 1.05, 0.02, 0.3, 0, "z-y-");
  // Les barres, le long rail, leurs attaches.
  m.peindre(JAUNE, { brille: 0.9 });
  for (const x of BARRES) {
    m.tube([[x, 0, Z_BARRE], [x, 6.5, Z_BARRE]], 0.066, 10);
    m.boule(x, 6.5, Z_BARRE, 0.13, 0.09, 0.13, 10);
    m.boule(x, 2.74, Z_BARRE, 0.13, 0.08, 0.13, 10);
  }
  m.tube([[-10, RAIL.y, RAIL.z], [11, RAIL.y, RAIL.z]], 0.06, 10);
  return m;
}

/** Le tube du plafond : une longue lumière coupée de petits embouts. */
export function tube() {
  const m = new Maille();
  for (let x = -8.4; x < 10; x += 3.24) {
    m.peindre("#fff0cf", { braise: 0.9 }).tube([[x - 1.42, 8.16, 0.72], [x + 1.42, 8.16, 0.72]], 0.085, 8);
    for (const s of [-1, 1]) m.peindre("#8d8a80", { brille: 0.8 }).boite(x + s * 1.5, 8.18, 0.7, 0.09, 0.12, 0.12, 0.03, "z-");
  }
  return m;
}

/** Un siège à la moquette de bus : le tissu est marqué par la souplesse (voir FS_DECOR). */
export function assise() {
  const m = new Maille();
  const w = ECART / 2 - 0.05;
  m.peindre("#c9422c", { brille: 0.7, ao: 0.75 });
  m.boite(0, 0.72, -0.12, w, 0.1, 0.56, 0.08, "");
  m.poser(0, 1.55, -0.68, { rx: -0.1 }, () => m.boite(0, 0, 0, w, 0.92, 0.11, 0.1, "z-"));
  m.peindre("#ffffff", { brille: 0.12, souple: 1, ao: 0.95 });
  m.boite(0, 0.9, -0.08, w - 0.06, 0.15, 0.55, 0.13, "z-");
  m.poser(0, 1.55, -0.56, { rx: -0.1 }, () => m.boite(0, 0.06, 0, w - 0.09, 0.78, 0.1, 0.1, "z-"));
  // Le pied et la poignée du dossier.
  m.peindre("#8b8f96", { brille: 0.9, ao: 0.6 }).boite(0, 0.3, -0.2, 0.09, 0.32, 0.12, 0.04, "");
  m.peindre("#6d7076", { brille: 0.8, ao: 0.7 }).boite(0, 0.03, -0.1, 0.4, 0.03, 0.3, 0.02, "y-");
  m.peindre(JAUNE, { brille: 0.9 }).tube([[-0.34, 2.4, -0.7], [-0.34, 2.56, -0.68], [-0.26, 2.62, -0.68], [0.26, 2.62, -0.68], [0.34, 2.56, -0.68], [0.34, 2.4, -0.7]], 0.045, 7);
  return m;
}

/** Une poignée, pendue à l'origine. */
export function poignee() {
  const m = new Maille();
  m.peindre("#33343b", { brille: 0.3 }).boite(0, -0.22, 0, 0.055, 0.26, 0.06, 0.02, "");
  m.peindre(JAUNE, { brille: 0.8 }).boite(0, 0, 0, 0.1, 0.09, 0.1, 0.04, "");
  // L'anneau, un triangle très rond, fermé sans couture.
  m.peindre("#f2efe6", { brille: 0.8 });
  const [A, B] = [30, 9];
  const b = m.n;
  for (let i = 0; i <= A; i++) {
    const a = (i / A) * Math.PI * 2;
    const R = 0.21 * (1 + 0.1 * Math.cos(3 * (a - Math.PI / 2)));
    for (let j = 0; j <= B; j++) {
      const o = (j / B) * Math.PI * 2;
      const k = R + Math.cos(o) * 0.048;
      m.som(Math.cos(a) * k, -0.66 + Math.sin(a) * k, Math.sin(o) * 0.048, Math.cos(a) * Math.cos(o), Math.sin(a) * Math.cos(o), Math.sin(o));
    }
  }
  for (let i = 0; i < A; i++) for (let j = 0; j < B; j++) m.quad(b + i * (B + 1) + j, b + (i + 1) * (B + 1) + j, b + (i + 1) * (B + 1) + j + 1, b + i * (B + 1) + j + 1);
  return m;
}

/** Une porte coulissante, son verre à part, son caoutchouc du côté `sens`. Centre en bas, demi-largeur 0,49. */
export function battant(sens: 1 | -1) {
  const m = new Maille();
  m.peindre(CORAIL, { brille: 0.7 });
  m.boite(0, 0.75, 0, 0.49, 0.75, 0.07, 0.05, "z-");
  for (const s of [-1, 1]) m.boite(s * 0.44, 3.4, 0, 0.055, 2.8, 0.07, 0.03, "z-");
  m.boite(0, 6.0, 0, 0.49, 0.2, 0.07, 0.05, "z-");
  m.boite(0, 1.55, 0, 0.49, 0.09, 0.08, 0.03, "z-");
  return m.peindre(CAOUTCHOUC, { brille: 0.5 }).boite(sens * 0.47, 3.1, 0.03, 0.03, 3.05, 0.07, 0, "z-");
}

/** Le boîtier du bouton d'arrêt, accroché à la barre, et le bouton lui-même (il s'enfonce et s'allume). */
export function boitier() {
  const m = new Maille();
  m.peindre("#f3efe4", { brille: 0.7 }).boite(0, 0, 0.06, 0.27, 0.36, 0.12, 0.09, "z-");
  m.peindre("#c8c2b2", { brille: 0.6 }).tour(0, 0, 0, [[0, 0]], 3);
  m.poser(0, 0.07, 0.17, { rx: Math.PI / 2 }, () => m.peindre("#2b2c33", { brille: 0.6 }).tour(0, 0, 0, [[0.215, 0], [0.215, 0.035], [0.17, 0.045]], 22));
  // « Arrêt » : trois petits points en relief pour les doigts.
  for (const x of [-0.09, 0, 0.09]) m.peindre("#2b2c33", { brille: 0.5 }).boule(x, -0.23, 0.18, 0.024, 0.024, 0.016, 8);
  return m;
}
export function champignon() {
  const m = new Maille();
  m.poser(0, 0, 0, { rx: Math.PI / 2 }, () => m.peindre("#e01f16", { brille: 1, braise: 0.35 }).tour(0, 0, 0, [[0.165, 0], [0.17, 0.05], [0.15, 0.1], [0.1, 0.132], [0, 0.145]], 22));
  return m;
}
/** L'afficheur : une caisse noire pendue au plafond par deux tiges. */
export function boiteAfficheur() {
  const m = new Maille();
  m.peindre("#17181d", { brille: 0.6 }).boite(0, 0, -0.1, AFFICHEUR.l / 2 + 0.1, AFFICHEUR.h / 2 + 0.1, 0.12, 0.07, "z-");
  for (const s of [-1, 1]) m.peindre("#8d9096", { brille: 0.9 }).tube([[s * 1.4, 0.35, -0.1], [s * 1.4, 2.4, -0.1]], 0.035, 7);
  return m;
}
export function cadreAffiche() {
  const { l, h } = AFFICHES;
  return new Maille().peindre("#c9ccd0", { brille: 0.9 }).boite(0, 0, -0.04, l / 2 + 0.05, h / 2 + 0.05, 0.04, 0, "z-");
}
/** La canette qui roule d'un bout à l'autre au gré des coups de frein ; couchée dans l'axe de la profondeur. */
export function canette() {
  const m = new Maille();
  m.poser(0, 0, -0.24, { rx: Math.PI / 2 }, () => {
    m.peindre("#c9ccd2", { brille: 1 }).tour(0, 0, 0, [[0.09, 0], [0.13, 0.03]], 14);
    m.peindre("#1c9a6c", { brille: 0.9 }).tour(0, 0, 0, [[0.13, 0.03], [0.13, 0.42]], 14);
    m.peindre("#c9ccd2", { brille: 1 }).tour(0, 0, 0, [[0.13, 0.42], [0.09, 0.47], [0, 0.46]], 14);
  });
  return m.peindre("#fff3d0", { brille: 0.6 }).boite(0.1, 0.05, 0, 0.05, 0.05, 0.13, 0, "");
}
/** Le parapluie oublié, appuyé contre le bout de la rangée. */
export function parapluie() {
  const m = new Maille();
  m.poser(-6.95, 0.05, 0.1, { rz: 0.13, rx: -0.22 }, () => {
    m.peindre("#8a4bb0", { brille: 0.5 }).tour(0, 0, 0, [[0.02, 0.1], [0.1, 0.35], [0.15, 1.1], [0.11, 1.5], [0.04, 1.62]], 9);
    m.peindre("#d9b25a", { brille: 0.8 }).tube([[0, 0, 0], [0, 1.95, 0], [0.05, 2.08, 0], [0.15, 2.1, 0], [0.2, 2.0, 0]], 0.035, 7);
  });
  return m;
}

/** La moquette de bus : indigo, virgules corail, zigzags turquoise, confettis jaunes. Elle se répète. */
export function peindreTissu({ g, l, maj }: Image2D) {
  g.fillStyle = "#22265c";
  g.fillRect(0, 0, l, l);
  g.lineCap = g.lineJoin = "round";
  const partout = (f: (x: number, y: number) => void, x: number, y: number) => {
    for (const a of [-1, 0, 1]) for (const b of [-1, 0, 1]) f(x * l + a * l, y * l + b * l);
  };
  let n = 5;
  const h = () => ((n = (n * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 420; i++) {
    g.fillStyle = h() > 0.5 ? "#2b3070" : "#1b1e4d";
    g.fillRect(h() * l, h() * l, 3, 2);
  }
  const zig = (couleur: string, x: number, y: number, a: number, k: number) => partout((X, Y) => {
    g.save();
    g.translate(X, Y);
    g.rotate(a);
    g.strokeStyle = couleur;
    g.lineWidth = l * 0.026;
    g.beginPath();
    for (let i = 0; i <= 4; i++) g.lineTo((i - 2) * l * k, (i % 2 ? 1 : -1) * l * k * 0.55);
    g.stroke();
    g.restore();
  }, x, y);
  const virgule = (x: number, y: number, a: number) => partout((X, Y) => {
    g.save();
    g.translate(X, Y);
    g.rotate(a);
    g.strokeStyle = "#ff6a4a";
    g.lineWidth = l * 0.05;
    g.beginPath();
    g.moveTo(-l * 0.1, 0);
    g.bezierCurveTo(-l * 0.05, -l * 0.12, l * 0.05, l * 0.12, l * 0.11, -l * 0.02);
    g.stroke();
    g.restore();
  }, x, y);
  const triangle = (couleur: string, x: number, y: number, a: number, r: number) => partout((X, Y) => {
    g.fillStyle = couleur;
    g.beginPath();
    for (let i = 0; i < 3; i++) g.lineTo(X + Math.cos(a + i * 2.094) * l * r, Y + Math.sin(a + i * 2.094) * l * r);
    g.fill();
  }, x, y);
  zig("#2fc4b2", 0.27, 0.2, 0.4, 0.05);
  zig("#2fc4b2", 0.78, 0.68, -0.5, 0.05);
  virgule(0.68, 0.22, 0.6);
  virgule(0.2, 0.62, -0.8);
  virgule(0.52, 0.93, 2.2);
  triangle("#ffd23c", 0.48, 0.44, 0.3, 0.05);
  triangle("#ffd23c", 0.95, 0.4, 1.4, 0.04);
  triangle("#ffd23c", 0.08, 0.93, 0.9, 0.045);
  triangle("#f7f1de", 0.47, 0.7, 2, 0.022);
  triangle("#f7f1de", 0.02, 0.1, 1, 0.022);
  triangle("#f7f1de", 0.88, 0.92, 0.2, 0.022);
  maj();
}
