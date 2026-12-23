/** Les trois décors, en volumes : le salon, le kebab, l'appartement du voisin. Même plan : fond en z = -3,1, porte à droite, le public en +z. */
import { Maille, melange, nuance, type Couleur, type P3 } from "@/components/jeux/ville3d/briques";
import type { Decor } from "./episode";
import { mot } from "./lettres";

const TAU = Math.PI * 2;
const FOND = -3.1;
/** Le bord du plateau, côté public. */
const AVANT = 5.1;
export const PORTE = { x: 4.45, l: 2.1, h: 3.15, z: FOND };
export const FENETRE = { x: 0, l: 3, bas: 1.75, haut: 4.25 };
/** Hauteur où se pose une figurine assise, par décor. */
export const ASSISE: Record<Decor, number> = { salon: 0.44, voisin: 0.44, kebab: 0.47 };

type Teintes = { mur: string; raie: string; bas: string; bois: string; sol: string; canape: string; coussin: string; coussin2: string; rideau: string; porte: string; fauteuil: string; tapis: string; motif: readonly string[] };
const TEINTES: Record<"salon" | "voisin", Teintes> = {
  salon: { mur: "#3f9c97", raie: "#49a8a1", bas: "#f3ead6", bois: "#a5673a", sol: "#c98d54", canape: "#b8405e", coussin: "#f0b23e", coussin2: "#2f6f9e", rideau: "#f2b640", porte: "#f2c53d", fauteuil: "#e58a36", tapis: "#f6e8cd", motif: ["#e2572f", "#2f7f9e", "#f0b23e", "#7a4fa0"] },
  voisin: { mur: "#e79a6c", raie: "#efab7d", bas: "#fbeedb", bois: "#7a4a30", sol: "#a86f45", canape: "#3f8a5c", coussin: "#f6d06a", coussin2: "#d9573a", rideau: "#c9503f", porte: "#3f7fb8", fauteuil: "#6d4a9a", tapis: "#39507d", motif: ["#f6d06a", "#e98a6a", "#f3ead6", "#6fc0b0"] },
};

/** Le plateau : le sol, ses bords, et le mur du fond percé d'une fenêtre et d'une porte. */
function coque(m: Maille, mur: (x0: number, x1: number, y0: number, y1: number) => void, cadre: Couleur, fenetre = true) {
  const { x, l, h } = PORTE;
  const F = FENETRE;
  if (fenetre) {
    mur(-6.4, F.x - F.l / 2, 0, 5.1);
    mur(F.x - F.l / 2, F.x + F.l / 2, 0, F.bas);
    mur(F.x - F.l / 2, F.x + F.l / 2, F.haut, 5.1);
    mur(F.x + F.l / 2, x - l / 2, 0, 5.1);
  } else mur(-6.4, x - l / 2, 0, 5.1);
  mur(x - l / 2, x + l / 2, h, 5.1);
  mur(x + l / 2, 6.4, 0, 5.1);
  // Le cadre de la porte, le couloir derrière et sa lampe
  m.peindre(cadre, { brille: 0.5 });
  for (const s of [-1, 1]) m.boite(x + (s * (l + 0.18)) / 2, h / 2, FOND + 0.02, 0.1, h / 2 + 0.02, 0.2, 0.04, "");
  m.boite(x, h + 0.09, FOND + 0.02, l / 2 + 0.24, 0.1, 0.22, 0.04, "");
  m.peindre("#c98a5c", { brille: 0.1, braise: 0.16 }).boite(x, 1.7, FOND - 1.9, 2.2, 2, 0.1, 0, "z-");
  for (let i = -6; i < 7; i++) m.peindre("#b87848", { braise: 0.14 }).boite(x + i * 0.34, 1.7, FOND - 1.79, 0.06, 2, 0.01, 0, "z-");
  m.peindre("#6e4630", { brille: 0.3 }).boite(x, -0.04, FOND - 1, 2.2, 0.04, 1, 0, "y-");
  m.peindre("#ffe2a3", { braise: 1 }).boule(x + 0.55, 2.7, FOND - 1.65, 0.17, 0.2, 0.12, 14);
  m.peindre("#c9a24e", { brille: 0.8 }).boite(x + 0.55, 2.42, FOND - 1.72, 0.09, 0.08, 0.06, 0.03, "");
  // Le bord du plateau, en contreplaqué
  m.peindre("#d8b27c", { brille: 0.15 }).boite(0, -0.2, AVANT / 2 - 1.75, 6.75, 0.19, (AVANT + 3.5) / 2, 0.02, "y+y-");
}
function murLateral(m: Maille, cote: -1 | 1, couleur: Couleur, bas: Couleur, raie?: Couleur) {
  m.poser(cote * 6.4, 0, FOND, { ry: cote * -0.12 }, () => {
    m.peindre(couleur, { brille: 0.1 }).boite(cote * 0.12, 2.55, 2.2, 0.12, 2.55, 2.3, 0.02, "y-");
    if (raie) for (let i = 0; i < 9; i++) m.peindre(raie, { brille: 0.1 }).boite(-cote * 0.004, 2.55, 0.35 + i * 0.5, 0.006, 2.5, 0.12, 0, cote > 0 ? "x+" : "x-");
    m.peindre(bas, { brille: 0.4 }).boite(-cote * 0.03, 0.14, 2.2, 0.035, 0.14, 2.3, 0, "y-");
    // La tranche, brute : on voit que c'est un décor
    m.peindre("#c79d66", { brille: 0.1 }).boite(cote * 0.12, 2.55, 4.53, 0.125, 2.56, 0.03, 0, "z-");
  });
}
function parquet(m: Maille, c: string) {
  for (let i = 0; i < 22; i++) {
    const z = FOND + 0.2 + i * 0.37;
    let x = -6.7;
    let k = i * 7;
    while (x < 6.7) {
      const l = Math.min(1.5 + ((k * 37) % 11) * 0.13, 6.7 - x);
      m.peindre(nuance(c, 0.86 + ((k * 53) % 17) / 62), { brille: 0.5 }).boite(x + l / 2, -0.04, z, l / 2 - 0.008, 0.04, 0.178, 0, "y-x-x+z-");
      x += l;
      k++;
    }
  }
  m.peindre(nuance(c, 0.45)).boite(0, -0.06, 0.97, 6.7, 0.045, 4.1, 0, "y-z-");
}
function tapis(m: Maille, x: number, z: number, hx: number, hz: number, fond: string, motif: readonly string[]) {
  m.peindre(motif[0], { brille: 0.08 }).boite(x, 0.012, z, hx, 0.018, hz, 0, "y-");
  m.peindre(fond, { brille: 0.08 }).boite(x, 0.022, z, hx - 0.12, 0.018, hz - 0.12, 0, "y-");
  // Des virgules, des triangles, des ronds : un tapis de 1992
  for (let i = 0; i < 34; i++) {
    const u = ((i * 0.618) % 1) * 2 - 1;
    const v = ((i * 0.381 + 0.13) % 1) * 2 - 1;
    const [px, pz] = [x + u * (hx - 0.42), z + v * (hz - 0.4)];
    const a = i * 1.9;
    m.peindre(motif[i % motif.length], { brille: 0.08 });
    if (i % 3 === 0) m.tube(Array.from({ length: 13 }, (_, k) => [px + Math.cos(a) * (k - 6) * 0.045 - Math.sin(a) * Math.sin(k * 1.05) * 0.07, 0.03, pz + Math.sin(a) * (k - 6) * 0.045 + Math.cos(a) * Math.sin(k * 1.05) * 0.07]), 0.026, 6);
    else if (i % 3 === 1) {
      const b = m.n;
      for (let k = 0; k < 3; k++) m.som(px + Math.cos(a - (k * TAU) / 3) * 0.15, 0.046, pz + Math.sin(a - (k * TAU) / 3) * 0.15, 0, 1, 0);
      m.tri(b, b + 1, b + 2);
    } else m.tour(px, 0.03, pz, [[0.09, 0], [0.085, 0.014], [0, 0.014]], 14);
  }
}
/** Un gros coussin de canapé : une boîte très arrondie, un liseré. */
function mousse(m: Maille, x: number, y: number, z: number, hx: number, hy: number, hz: number, c: Couleur, r = 0.14) {
  m.peindre(c, { brille: 0.12 }).boite(x, y, z, hx, hy, hz, r, "");
  m.boule(x, y, z, hx * 0.99, hy * 1.12, hz * 0.99, 18);
}
function canape(m: Maille, c: string, a: string, b: string, plaid: boolean) {
  const f = nuance(c, 0.82);
  m.peindre("#5b3a26", { brille: 0.5 });
  for (const x of [-2.2, 2.2]) for (const z of [-1.35, -0.25]) m.tour(x, 0, z, [[0.05, 0], [0.09, 0.16]], 12);
  m.peindre(f, { brille: 0.12 }).boite(0, 0.32, -0.78, 2.42, 0.17, 0.72, 0.1, "");
  m.peindre(c, { brille: 0.12 }).boite(0, 0.85, -1.52, 2.42, 0.72, 0.2, 0.18, "");
  for (const s of [-1, 1]) {
    m.boite(s * 2.42, 0.6, -0.78, 0.2, 0.44, 0.74, 0.18, "");
    m.poser(s * 2.42, 1.0, -0.78, { rx: Math.PI / 2 }, () => void m.tour(0, -0.77, 0, [[0, 0], [0.18, 0.01], [0.24, 0.05], [0.25, 0.12], [0.25, 1.4], [0.24, 1.48], [0.18, 1.53], [0, 1.54]], 20));
    m.peindre(nuance(c, 1.15), { brille: 0.2 }).boule(s * 2.42, 1.0, 0, 0.07, 0.07, 0.03, 12).peindre(c, { brille: 0.12 });
  }
  for (const x of [-1.42, 0, 1.42]) {
    mousse(m, x, 0.54, -0.7, 0.695, 0.1, 0.66, nuance(c, 1.08), 0.1);
    mousse(m, x, 1.05, -1.27, 0.685, 0.42, 0.13, c, 0.13);
    m.peindre(nuance(c, 0.7)).boule(x, 1.05, -1.12, 0.045, 0.045, 0.02, 10);
  }
  const coussin = (x: number, z: number, rz: number, ry: number, q: string) =>
    m.poser(x, 0.95, z, { rz, ry, rx: -0.25 }, () => {
      m.peindre(q, { brille: 0.15 }).boite(0, 0, 0, 0.32, 0.32, 0.09, 0.09, "").boule(0, 0, 0, 0.31, 0.31, 0.16, 16);
      m.peindre(nuance(q, 0.7)).boule(0, 0, 0.16, 0.035, 0.035, 0.02, 8);
    });
  coussin(-2.0, -0.78, 0.2, 0.7, a);
  coussin(2.0, -0.78, -0.25, -0.7, b);
  // Le plaid au crochet, en carrés, jeté sur le dossier
  if (plaid)
    for (let i = 0; i < 7; i++)
      for (let j = 0; j < 7; j++) {
        const t = j / 6;
        const q = ["#f3ead6", "#e2572f", "#f0b23e", "#3f9c97", "#7a4fa0"][(i * 2 + j * 3) % 5];
        const [y, z, rx] = t < 0.45 ? [1.02 + t * 1.25, -1.1 - t * 0.12, 0.05] : t < 0.6 ? [1.6, -1.32, 1.4] : [1.62 - (t - 0.6) * 0.8, -1.75, 0];
        m.poser(-1.42 - 0.6 + i * 0.2, y, z, { rx: -rx }, () => {
          m.peindre("#f3ead6", { brille: 0.05 }).boite(0, 0, 0, 0.098, 0.098, 0.02, 0, "");
          m.peindre(q, { brille: 0.05 }).boite(0, 0, 0.012, 0.066, 0.066, 0.02, 0, "z-");
        });
      }
}
function fauteuil(m: Maille, c: string) {
  m.poser(-3.95, 0, 0.15, { ry: 0.85 }, () => {
    m.peindre("#5b3a26", { brille: 0.5 });
    for (const x of [-0.6, 0.6]) for (const z of [-0.5, 0.5]) m.tour(x, 0, z, [[0.04, 0], [0.07, 0.16]], 10);
    m.peindre(nuance(c, 0.82), { brille: 0.12 }).boite(0, 0.32, 0, 0.8, 0.17, 0.66, 0.1, "");
    m.peindre(c, { brille: 0.12 }).boite(0, 0.95, -0.62, 0.82, 0.75, 0.18, 0.17, "");
    for (const s of [-1, 1]) m.boite(s * 0.78, 0.62, 0, 0.16, 0.42, 0.68, 0.15, "");
    mousse(m, 0, 0.54, 0.05, 0.62, 0.1, 0.6, nuance(c, 1.1), 0.1);
  });
}
function plante(m: Maille, x: number, z: number, pot: string, haut = 1) {
  m.peindre(pot, { brille: 0.7 }).tour(x, 0, z, [[0.26, 0], [0.34, 0.3], [0.4, 0.56], [0.43, 0.6], [0.43, 0.68], [0.36, 0.68], [0.34, 0.58], [0, 0.57]], 26);
  m.peindre("#3a2a20").tour(x, 0.55, z, [[0.35, 0], [0, 0.04]], 16);
  for (let k = 0; k < 17; k++) {
    const a = k * 2.4;
    const l = (0.75 + (k % 5) * 0.2) * haut;
    const large = 0.16 + (k % 3) * 0.05;
    const pli = 1.4 + (k % 4) * 0.3;
    m.peindre("#2f7a45", { brille: 0.4 }).nappe(
      (u, v) => {
        const e = Math.sin(Math.min(1, u * 1.05) * Math.PI) ** 0.8 * large * (v - 0.5) * 2;
        const r = u * l * 0.68;
        return [x + Math.cos(a) * r - Math.sin(a) * e, 0.62 + Math.sin(u * pli) * l * 1.35 - Math.abs(v - 0.5) * 0.06, z + Math.sin(a) * r + Math.cos(a) * e];
      },
      9,
      4,
      (u, v) => nuance("#3b9455", (0.72 + (k % 3) * 0.16) * (Math.abs(v - 0.5) < 0.1 ? 1.25 : 1) * (0.7 + 0.3 * u)),
    );
  }
}
function lampadaire(m: Maille, x: number, z: number, abat: string) {
  m.peindre("#c9a24e", { brille: 0.85 }).tour(x, 0, z, [[0.3, 0], [0.3, 0.04], [0.06, 0.1], [0.035, 0.16], [0.035, 2.5], [0.05, 2.55]], 18);
  m.peindre(abat, { braise: 0.5, brille: 0.05 }).tour(x, 2.3, z, [[0.5, 0], [0.48, 0.03], [0.3, 0.62], [0.29, 0.6], [0.46, 0.02]], 26);
  m.peindre("#fff2c4", { braise: 1 }).boule(x, 2.5, z, 0.13, 0.16, 0.13, 12);
  m.peindre(nuance(abat, 0.6)).tour(x, 2.29, z, [[0.51, 0], [0.51, 0.05]], 26);
}
/** La ville le soir, loin derrière la fenêtre. */
function ville(m: Maille) {
  for (let i = 0; i < 15; i++) {
    const loin = i % 2;
    const x = -4.6 + i * 0.66 + Math.sin(i * 5) * 0.1;
    const h = 1.5 + ((i * 37) % 11) * 0.17 + loin * 0.6;
    const z = FOND - 2.3 - loin * 1.1;
    const c = loin ? "#55447f" : "#3a2f63";
    m.peindre(c, { brille: 0.1, braise: 0.28 }).boite(x, h / 2, z, 0.36, h / 2 + 0.4, 0.3, 0, "z-y-");
    if (i % 4 === 1) m.boite(x + 0.1, h + 0.6, z, 0.02, 0.3, 0.02, 0, "").boule(x + 0.1, h + 0.92, z, 0.035, 0.035, 0.035, 8);
    if (i % 5 === 2) m.poser(x, h + 0.4, z, {}, () => void m.tour(0, 0, 0, [[0.13, 0], [0.13, 0.26], [0, 0.36]], 10));
    for (let l = 0; l < 9; l++)
      for (let k = -1; k < 2; k++) {
        const y = h + 0.12 - l * 0.27;
        if (y < 0.4 || (i * 7 + l * 3 + k * 5) % 5 < 2) continue;
        m.peindre((i + l) % 4 ? "#ffd27a" : "#ffb35c", { braise: 0.9 }).boite(x + k * 0.21, y, z + 0.3, 0.05, 0.075, 0.01, 0, "z-");
      }
  }
  m.peindre("#fff1c9", { braise: 1 }).boule(1.05, 3.55, FOND - 4.4, 0.34, 0.34, 0.05, 26);
}
function fenetre(m: Maille, rideau: string, bois: Couleur) {
  const { x, l, bas, haut } = FENETRE;
  const [cy, h] = [(bas + haut) / 2, (haut - bas) / 2];
  m.peindre(bois, { brille: 0.45 });
  for (const s of [-1, 1]) m.boite(x + (s * l) / 2, cy, FOND, 0.09, h + 0.1, 0.18, 0.04, "");
  m.boite(x, haut, FOND, l / 2 + 0.1, 0.09, 0.18, 0.04, "").boite(x, bas, FOND + 0.08, l / 2 + 0.22, 0.07, 0.28, 0.04, "");
  for (const dx of [-l / 6, l / 6]) m.boite(x + dx, cy, FOND - 0.06, 0.04, h, 0.05, 0, "");
  m.boite(x, cy + h * 0.32, FOND - 0.06, l / 2, 0.04, 0.05, 0, "");
  // La tringle et les rideaux, retenus par un ruban
  m.peindre("#c9a24e", { brille: 0.85 }).tube([[x - l / 2 - 0.75, haut + 0.3, FOND + 0.3], [x + l / 2 + 0.75, haut + 0.3, FOND + 0.3]], 0.045, 10);
  for (const s of [-1, 1]) {
    m.boule(x + s * (l / 2 + 0.8), haut + 0.3, FOND + 0.3, 0.1, 0.1, 0.1, 12);
    m.peindre(rideau, { brille: 0.1 }).nappe(
      (u, v) => {
        const taille = 1 - 0.62 * Math.exp(-(((v - 0.62) / 0.2) ** 2)) * (v < 0.62 ? 1 : 1);
        const w = 0.92 * (v > 0.62 ? 0.38 + (taille - 0.38) * 0.6 : taille);
        return [x + s * (l / 2 + 0.68 - u * w), haut + 0.27 - v * (haut + 0.05 - 0.62), FOND + 0.28 + Math.sin(u * 26) * 0.07];
      },
      44,
      16,
      (u, v) => nuance(rideau, 0.82 + 0.24 * Math.sin(u * 26 + 0.8) - v * 0.12),
    );
    m.peindre(nuance(rideau, 0.6)).poser(x + s * (l / 2 + 0.5), haut + 0.27 - 0.62 * (haut - 0.57), FOND + 0.3, { rz: s * 0.25 }, () => void m.boite(0, 0, 0, 0.24, 0.055, 0.12, 0.05, ""));
  }
}
function tableBasse(m: Maille, bois: string) {
  const Z = 1.05;
  m.peindre(bois, { brille: 0.6 }).boite(0, 0.42, Z, 1.25, 0.055, 0.5, 0.055, "").boite(0, 0.16, Z, 1.1, 0.03, 0.4, 0, "");
  for (const x of [-1.08, 1.08]) for (const z of [-0.36, 0.36]) m.boite(x, 0.2, Z + z, 0.06, 0.2, 0.06, 0.03, "");
  // La pizza d'hier, et ce qu'il en reste
  m.poser(-0.42, 0.485, Z, { ry: 0.12 }, () => {
    const c = "#d9b080";
    m.peindre(c, { brille: 0.1 }).boite(0, 0.01, 0, 0.42, 0.012, 0.42, 0, "");
    for (const s of [-1, 1]) m.boite(s * 0.42, 0.05, 0, 0.01, 0.05, 0.42, 0, "").boite(0, 0.05, s * 0.42, 0.42, 0.05, 0.01, 0, "");
    m.poser(0, 0.09, -0.42, { rx: -1.32 }, () => void m.peindre(c).boite(0, 0.42, 0, 0.43, 0.42, 0.012, 0, "").peindre("#d8432c").tube(Array.from({ length: 21 }, (_, i) => [Math.cos((i / 20) * TAU) * 0.2, 0.44 + Math.sin((i / 20) * TAU) * 0.2, 0.02]), 0.02, 6));
    for (const k of [0, 1, 4]) {
      const a = (k / 6) * TAU;
      const b = m.n;
      m.peindre("#f3c04f", { brille: 0.5 });
      m.som(0, 0.05, 0, 0, 1, 0);
      for (let i = 0; i <= 5; i++) m.som(Math.cos(a - (i / 5) * 1.0) * 0.36, 0.05, Math.sin(a - (i / 5) * 1.0) * 0.36, 0, 1, 0);
      for (let i = 0; i < 5; i++) m.tri(b, b + 1 + i, b + 2 + i);
      m.peindre("#b8702f", { brille: 0.3 }).tube(Array.from({ length: 6 }, (_, i) => [Math.cos(a - (i / 5) * 1.0) * 0.36, 0.05, Math.sin(a - (i / 5) * 1.0) * 0.36]), 0.035, 7);
      m.peindre("#c8382a", { brille: 0.5 });
      for (const [r, d] of [[0.17, 0.5], [0.27, 0.25], [0.27, 0.75]]) m.tour(Math.cos(a - d) * r, 0.05, Math.sin(a - d) * r, [[0.05, 0], [0.048, 0.012], [0, 0.014]], 10);
    }
  });
  const canette = (x: number, z: number, c: string, couchee = false) =>
    m.poser(x, couchee ? 0.55 : 0.475, z, { rz: couchee ? Math.PI / 2 : 0, ry: couchee ? 0.7 : 0 }, () => {
      m.peindre("#d5d8dc", { brille: 0.95 }).tour(0, 0, 0, [[0.05, 0], [0.075, 0.02]], 16).tour(0, 0.24, 0, [[0.075, 0], [0.055, 0.025], [0, 0.02]], 16);
      m.peindre(c, { brille: 0.85 }).tour(0, 0, 0, [[0.075, 0.02], [0.075, 0.24]], 16).peindre("#fff4dc", { brille: 0.8 }).tour(0, 0, 0, [[0.077, 0.1], [0.077, 0.15]], 16);
    });
  canette(0.32, Z - 0.22, "#d8432c");
  canette(0.95, Z + 0.24, "#2f7f9e");
  canette(0.62, Z + 0.32, "#3f9c57", true);
  // Un saladier de chips, la télécommande
  m.peindre("#7a4fa0", { brille: 0.8 }).tour(0.72, 0.475, Z - 0.1, [[0.1, 0], [0.2, 0.06], [0.27, 0.16], [0.25, 0.16], [0.18, 0.08], [0, 0.07]], 24);
  for (let k = 0; k < 14; k++) {
    const a = k * 2.4;
    const r = 0.03 + (k % 5) * 0.038;
    m.poser(0.72 + Math.cos(a) * r, 0.61 + (k % 3) * 0.02, Z - 0.1 + Math.sin(a) * r, { rx: Math.sin(a) * 0.6, rz: Math.cos(a) * 0.6 }, () => void m.peindre(k % 2 ? "#f0b23e" : "#e59a2c", { brille: 0.3 }).boule(0, 0, 0, 0.062, 0.014, 0.05, 8));
  }
  m.poser(0.22, 0.49, Z + 0.26, { ry: 0.5 }, () => {
    m.peindre("#26232c", { brille: 0.6 }).boite(0, 0, 0, 0.18, 0.02, 0.06, 0, "");
    for (let i = 0; i < 5; i++) m.peindre(i ? "#cfd3d6" : "#e2572f").boite(-0.13 + i * 0.06, 0.024, 0, 0.016, 0.008, 0.02, 0, "");
  });
}
function porteManteau(m: Maille) {
  const [x, z] = [5.85, -1.55];
  m.peindre("#7a4a30", { brille: 0.6 }).tour(x, 0, z, [[0.3, 0], [0.28, 0.05], [0.05, 0.12], [0.045, 2.6], [0.09, 2.66], [0, 2.78]], 14);
  for (let k = 0; k < 4; k++) {
    const a = k * 1.57 + 0.4;
    m.peindre("#7a4a30", { brille: 0.6 }).tube([[x, 2.4, z], [x + Math.cos(a) * 0.22, 2.42, z + Math.sin(a) * 0.22], [x + Math.cos(a) * 0.3, 2.56, z + Math.sin(a) * 0.3]], 0.03, 7);
  }
  // Un ciré jaune et une écharpe
  m.peindre("#f0b23e", { brille: 0.5 }).nappe((u, v) => {
    const a = u * TAU;
    const r = 0.13 + v * 0.2 + 0.03 * Math.sin(a * 5) * v;
    return [x - 0.24 + Math.cos(a) * r, 2.42 - v * 1.3, z + 0.12 - Math.sin(a) * r * 0.7];
  }, 24, 6);
  for (let i = 0; i < 9; i++) m.peindre(i % 2 ? "#e2572f" : "#f3ead6", { brille: 0.1 }).boite(x + 0.16, 2.42 - i * 0.14, z + 0.3, 0.09, 0.071, 0.04, 0, "");
}
/** La cuisine ouverte, à gauche. */
function cuisine(m: Maille) {
  const Z = FOND;
  const cr = "#f7efdc";
  // Les carreaux, en damier de crème et de menthe
  for (let i = 0; i < 11; i++) for (let j = 0; j < 5; j++) m.peindre((i + j) % 2 ? "#fbf4e4" : "#f2a08a", { brille: 0.8 }).boite(-6.25 + i * 0.29 + 0.145, 1.27 + j * 0.29, Z + 0.02, 0.137, 0.137, 0.02, 0, "z-");
  // Les meubles du bas
  m.peindre("#e2725b", { brille: 0.35 }).boite(-4.35, 0.52, Z + 0.4, 1.1, 0.5, 0.4, 0.05, "");
  m.peindre(cr, { brille: 0.6 }).boite(-4.35, 1.07, Z + 0.44, 1.16, 0.06, 0.47, 0.055, "");
  for (const x of [-5.05, -3.65]) {
    m.peindre("#ee8a72", { brille: 0.35 }).boite(x, 0.55, Z + 0.8, 0.3, 0.38, 0.03, 0, "z-");
    m.peindre("#e2725b", { brille: 0.35 }).boite(x, 0.55, Z + 0.83, 0.2, 0.28, 0.012, 0, "z-");
    m.peindre("#c9a24e", { brille: 0.9 }).boule(x + 0.23, 0.62, Z + 0.86, 0.04, 0.04, 0.04, 10);
  }
  // Le four, sa vitre allumée
  m.peindre("#dfe3e4", { brille: 0.8 }).boite(-4.35, 0.55, Z + 0.82, 0.37, 0.44, 0.03, 0, "z-");
  m.peindre("#ffab4a", { braise: 0.75 }).boite(-4.35, 0.48, Z + 0.853, 0.26, 0.2, 0.008, 0, "z-");
  m.peindre("#26232c", { brille: 0.7 }).tube([[-4.63, 0.79, Z + 0.9], [-4.07, 0.79, Z + 0.9]], 0.025, 7);
  for (let i = 0; i < 4; i++) m.poser(-4.56 + i * 0.14, 0.9, Z + 0.86, { rx: Math.PI / 2 }, () => void m.peindre("#26232c", { brille: 0.7 }).tour(0, 0, 0, [[0.04, 0], [0.035, 0.03], [0, 0.03]], 10));
  // La casserole qui déborde, la bouilloire, le grille-pain
  m.peindre("#3a3742", { brille: 0.7 }).tour(-4.52, 1.13, Z + 0.42, [[0.2, 0], [0.2, 0.012], [0, 0.014]], 18);
  m.peindre("#d8432c", { brille: 0.85 }).tour(-4.52, 1.15, Z + 0.42, [[0, 0], [0.2, 0], [0.225, 0.04], [0.225, 0.25], [0.245, 0.27], [0.2, 0.27], [0.19, 0.2], [0, 0.2]], 24);
  m.peindre("#26232c", { brille: 0.6 }).tube([[-4.3, 1.36, Z + 0.44], [-3.95, 1.4, Z + 0.55]], 0.03, 8);
  for (let k = 0; k < 11; k++) m.peindre("#f6dc8c", { brille: 0.4 }).tube([[-4.52 + Math.cos(k * 2.1) * 0.1, 1.33, Z + 0.42 + Math.sin(k * 2.1) * 0.1], [-4.52 + Math.cos(k * 2.1) * 0.2, 1.52 + (k % 3) * 0.06, Z + 0.42 + Math.sin(k * 2.1) * 0.2]], 0.012, 5);
  m.peindre("#8fd0c4", { brille: 0.8 }).boite(-3.62, 1.27, Z + 0.4, 0.22, 0.14, 0.15, 0.08, "");
  m.peindre("#d99a4e", { brille: 0.2 }).boite(-3.62, 1.44, Z + 0.35, 0.13, 0.09, 0.025, 0, "").boite(-3.62, 1.42, Z + 0.45, 0.13, 0.08, 0.025, 0, "");
  // Les placards du haut, une étagère de bocaux
  m.peindre("#e2725b", { brille: 0.35 }).boite(-4.35, 3.45, Z + 0.28, 1.1, 0.5, 0.28, 0.05, "");
  for (const x of [-4.9, -3.8]) {
    m.peindre("#ee8a72", { brille: 0.35 }).boite(x, 3.45, Z + 0.575, 0.48, 0.42, 0.02, 0, "z-");
    m.peindre("#e2725b", { brille: 0.35 }).boite(x, 3.45, Z + 0.595, 0.37, 0.31, 0.012, 0, "z-");
    m.peindre("#c9a24e", { brille: 0.9 }).boule(x + (x < -4.35 ? 0.38 : -0.38), 3.16, Z + 0.63, 0.04, 0.04, 0.04, 10);
  }
  // Le frigo rond, menthe, avec ses aimants et ses mots
  m.peindre("#8fd0c4", { brille: 0.75 }).boite(-5.95, 1.55, Z + 0.5, 0.52, 1.52, 0.5, 0.2, "");
  m.peindre("#5fa79b", { brille: 0.5 }).boite(-5.95, 2.12, Z + 1.0, 0.5, 0.014, 0.012, 0, "");
  m.peindre("#eef1f0", { brille: 0.95 }).tube([[-5.56, 2.3, Z + 1.07], [-5.56, 2.75, Z + 1.07]], 0.035, 8).tube([[-5.56, 1.25, Z + 1.07], [-5.56, 1.95, Z + 1.07]], 0.035, 8);
  for (const [x, y, c, a] of [[-6.15, 2.6, "#fff4c4", 0.1], [-5.9, 1.75, "#ffffff", -0.12], [-6.2, 1.45, "#ffc9c0", 0.15]] as const) {
    m.peindre(c, { brille: 0.05 }).poser(x, y, Z + 1.01, { rz: a }, () => void m.boite(0, 0, 0, 0.13, 0.15, 0.006, 0, ""));
    m.peindre("#d8432c", { brille: 0.8 }).boule(x, y + 0.12, Z + 1.03, 0.032, 0.032, 0.025, 10);
  }
  // Une suspension au-dessus, et une petite cloison avec sa fougère
  m.peindre("#26232c").tube([[-4.35, 6.4, -1.7], [-4.35, 4.55, -1.7]], 0.015, 5);
  m.peindre("#f0b23e", { brille: 0.6, braise: 0.12 }).tour(-4.35, 4.1, -1.7, [[0.48, 0], [0.46, 0.03], [0.3, 0.27], [0.08, 0.42], [0.04, 0.5], [0, 0.5]], 26);
  m.peindre("#fff2c4", { braise: 1 }).boule(-4.35, 4.14, -1.7, 0.14, 0.14, 0.14, 12);
  m.peindre("#f7efdc", { brille: 0.4 }).boite(-3.02, 0.72, FOND + 0.55, 0.11, 0.72, 0.6, 0.05, "");
  m.peindre("#a5673a", { brille: 0.5 }).boite(-3.02, 1.48, FOND + 0.55, 0.17, 0.05, 0.66, 0, "");
  m.poser(-3.02, 1.52, FOND + 0.75, { e: 0.45 }, () => plante(m, 0, 0, "#f3ead6", 1));
}
/** Le coin du voisin : des vinyles, un aquarium, une enceinte énorme. */
function coinVoisin(m: Maille) {
  const Z = FOND;
  m.peindre("#8a5638", { brille: 0.45 }).boite(-4.75, 2.05, Z + 0.33, 1.45, 0.05, 0.34, 0, "").boite(-4.75, 0.05, Z + 0.33, 1.45, 0.05, 0.34, 0, "").boite(-4.75, 1.02, Z + 0.33, 1.45, 0.045, 0.34, 0, "").boite(-4.75, 3.05, Z + 0.33, 1.45, 0.05, 0.34, 0, "");
  for (const x of [-6.2, -5.23, -4.27, -3.3]) m.boite(x, 1.55, Z + 0.33, 0.05, 1.55, 0.34, 0, "");
  m.peindre("#5d3522").boite(-4.75, 1.55, Z + 0.03, 1.45, 1.5, 0.02, 0, "z-");
  const dos = ["#d8432c", "#f0b23e", "#2f7f9e", "#f3ead6", "#6d4a9a", "#3f9c57", "#26232c", "#ee8a72"];
  for (const [x0, y0, n, h] of [[-6.12, 0.1, 13, 0.42], [-5.15, 0.1, 13, 0.42], [-4.19, 0.1, 9, 0.42], [-6.12, 1.07, 12, 0.4], [-4.19, 1.07, 13, 0.41], [-6.12, 2.1, 10, 0.4], [-4.19, 2.1, 8, 0.42]] as const)
    for (let i = 0; i < n; i++) {
      const e = 0.022 + ((i * 7) % 4) * 0.004;
      m.peindre(dos[(i * 5 + n) % dos.length], { brille: 0.4 }).boite(x0 + 0.03 + i * 0.064, y0 + h - ((i * 3) % 4) * 0.012, Z + 0.4, e, h - 0.02, 0.24, 0, "z-");
    }
  // La platine
  m.peindre("#26232c", { brille: 0.7 }).boite(-4.75, 1.16, Z + 0.36, 0.42, 0.09, 0.28, 0.03, "").tour(-4.83, 1.26, Z + 0.36, [[0.24, 0], [0.24, 0.02], [0.09, 0.022]], 26);
  m.peindre("#e2572f").tour(-4.83, 1.283, Z + 0.36, [[0.09, 0], [0, 0.002]], 16);
  m.peindre("#dfe3e4", { brille: 0.9 }).tube([[-4.48, 1.32, Z + 0.22], [-4.52, 1.33, Z + 0.45], [-4.66, 1.3, Z + 0.5]], 0.015, 6);
  // Sur le meuble : l'aquarium allumé
  m.peindre("#4fd0e0", { braise: 0.55, brille: 0.9 }).boite(-5.35, 3.52, Z + 0.36, 0.72, 0.4, 0.26, 0.03, "");
  m.peindre("#26232c", { brille: 0.6 }).boite(-5.35, 3.95, Z + 0.36, 0.77, 0.07, 0.31, 0.03, "").boite(-5.35, 3.13, Z + 0.36, 0.77, 0.05, 0.31, 0, "");
  m.peindre("#f0d9a0", { braise: 0.4 }).boite(-5.35, 3.2, Z + 0.63, 0.7, 0.05, 0.01, 0, "z-");
  for (const [x, y, c, s] of [[-5.6, 3.62, "#ff8a2c", 1], [-5.15, 3.45, "#ffd23c", -1], [-4.95, 3.7, "#ff5a7a", 1]] as const) {
    m.peindre(c, { braise: 0.6 }).boule(x, y, Z + 0.64, 0.11, 0.07, 0.03, 12);
    const b = m.n;
    for (const [dx, dy] of s > 0 ? [[-0.09, 0], [-0.19, 0.07], [-0.19, -0.07]] : [[0.09, 0], [0.19, -0.07], [0.19, 0.07]]) m.som(x + dx, y + dy, Z + 0.645, 0, 0, 1);
    m.tri(b, b + 1, b + 2);
    m.peindre("#1a1420").boule(x + s * 0.06, y + 0.015, Z + 0.67, 0.014, 0.014, 0.01, 6);
  }
  m.peindre("#3f9c57", { braise: 0.35 });
  for (const x of [-5.95, -5.85, -4.8]) m.tube(Array.from({ length: 8 }, (_, i) => [x + Math.sin(i * 1.1) * 0.03, 3.22 + i * 0.065, Z + 0.63]), 0.018, 5);
  // Une lampe à lave et une coupe, gagnée ou volée
  m.peindre("#8d8794", { brille: 0.9 }).tour(-5.0, 2.1, Z + 0.4, [[0.12, 0], [0.05, 0.12], [0.1, 0.18]], 16).tour(-5.0, 2.68, Z + 0.4, [[0.07, 0], [0.03, 0.1], [0, 0.1]], 14);
  m.peindre("#ff6a8a", { braise: 0.7 }).tour(-5.0, 2.28, Z + 0.4, [[0.1, 0], [0.125, 0.1], [0.07, 0.4]], 16);
  m.peindre("#f0b23e", { brille: 0.95 }).tour(-4.55, 2.1, Z + 0.4, [[0.13, 0], [0.13, 0.05], [0.04, 0.09], [0.04, 0.2], [0.13, 0.28], [0.16, 0.48], [0.13, 0.48], [0, 0.35]], 18);
  // Un cactus, une boule à facettes éteinte
  m.peindre("#e2725b", { brille: 0.6 }).tour(-3.85, 3.1, Z + 0.35, [[0.13, 0], [0.18, 0.22], [0.15, 0.22], [0, 0.2]], 16);
  m.peindre("#3f8a5c", { brille: 0.3 }).tour(-3.85, 3.3, Z + 0.35, [[0.1, 0], [0.12, 0.2], [0.1, 0.42], [0, 0.5]], 12).tube([[-3.75, 3.5, Z + 0.35], [-3.6, 3.52, Z + 0.35], [-3.58, 3.68, Z + 0.35]], 0.05, 8);
  // L'enceinte, au bord
  m.peindre("#4a2f22", { brille: 0.5 }).boite(-5.85, 0.95, -0.95, 0.48, 0.95, 0.42, 0.05, "");
  for (const [y, r] of [[0.62, 0.34], [1.36, 0.24], [1.72, 0.09]]) m.poser(-5.85, y, -0.53, { rx: Math.PI / 2 }, () => void m.peindre("#26232c", { brille: 0.4 }).tour(0, 0, 0, [[r + 0.04, 0], [r + 0.04, 0.03], [r, 0.035], [r * 0.4, -0.03], [r * 0.3, 0.02], [0, 0.04]], 22));
}
function tableauMural(m: Maille, voisin: boolean) {
  // L'origine est au clou : tout penche autour de lui.
  m.peindre("#c9a24e", { brille: 0.8 });
  const [l, h] = [0.62, 0.5];
  for (const s of [-1, 1]) m.boite(s * l, -0.6, 0.05, 0.075, h + 0.07, 0.07, 0.05, "").boite(0, -0.6 + s * h, 0.05, l + 0.07, 0.075, 0.07, 0.05, "");
  m.peindre("#6b4a2a").tube([[-0.3, -0.1, 0.03], [0, 0.02, 0.03], [0.3, -0.1, 0.03]], 0.012, 5);
  if (!voisin) {
    // Une sardine, en majesté
    m.peindre("#24466b", { brille: 0.2 }).boite(0, -0.6, 0.01, l, h, 0.02, 0, "z-");
    m.peindre("#b9ccd8", { brille: 0.9 }).boule(0.05, -0.6, 0.06, 0.36, 0.13, 0.07, 22);
    m.peindre("#7f9db4", { brille: 0.8 }).boule(0.05, -0.55, 0.07, 0.33, 0.09, 0.055, 20);
    const b = m.n;
    m.peindre("#8fb0c6", { brille: 0.7 });
    for (const [dx, dy] of [[-0.26, 0], [-0.5, 0.15], [-0.42, 0], [-0.5, -0.15]]) m.som(dx, -0.6 + dy, 0.075, 0, 0, 1);
    m.quad(b, b + 1, b + 2, b + 3);
    m.peindre("#ffffff").boule(0.3, -0.57, 0.12, 0.035, 0.035, 0.02, 10).peindre("#1a1420").boule(0.305, -0.57, 0.138, 0.016, 0.016, 0.01, 8);
  } else {
    m.peindre("#f3ead6", { brille: 0.2 }).boite(0, -0.6, 0.01, l, h, 0.02, 0, "z-");
    m.peindre("#e2572f", { brille: 0.4 }).boule(0.18, -0.48, 0.03, 0.2, 0.2, 0.02, 22);
    m.peindre("#2f6f9e", { brille: 0.4 }).poser(-0.12, -0.86, 0.04, {}, () => {
      const b = m.n;
      for (const [dx, dy] of [[-0.38, 0], [0.42, 0], [0.05, 0.42]]) m.som(dx, dy, 0.01, 0, 0, 1);
      m.tri(b, b + 1, b + 2);
    });
  }
}

/** Ce qui traîne au bord du plateau : une console et sa manette, des baskets, un ballon ou une pile de cassettes. */
function trainerParTerre(m: Maille, voisin: boolean) {
  m.poser(-1.75, 0, 3.05, { ry: 0.35 }, () => {
    m.peindre("#d5d2cc", { brille: 0.4 }).boite(0, 0.09, 0, 0.42, 0.09, 0.3, 0.05, "");
    m.peindre("#8d8794", { brille: 0.4 }).boite(0, 0.185, -0.08, 0.26, 0.02, 0.1, 0, "").boite(0, 0.27, -0.08, 0.17, 0.09, 0.03, 0, "");
    m.peindre("#e2572f", { brille: 0.4 }).boite(0, 0.29, -0.047, 0.13, 0.05, 0.004, 0, "z-");
    for (const x of [-0.26, 0.26]) m.peindre("#7a4fa0", { brille: 0.5 }).boite(x, 0.19, 0.17, 0.07, 0.015, 0.04, 0, "");
  });
  m.peindre("#4a4656", { brille: 0.4 }).tube([[-1.65, 0.08, 3.35], [-1.4, 0.02, 3.75], [-0.9, 0.02, 3.5], [-0.75, 0.02, 3.9], [-0.42, 0.05, 3.72]], 0.02, 6);
  m.poser(-0.2, 0.05, 3.66, { ry: -0.35 }, () => {
    m.peindre("#d5d2cc", { brille: 0.4 }).boite(0, 0, 0, 0.27, 0.045, 0.12, 0, "");
    m.peindre("#3a3742").boite(-0.15, 0.05, 0, 0.06, 0.012, 0.02, 0, "").boite(-0.15, 0.05, 0, 0.02, 0.012, 0.06, 0, "");
    m.peindre("#d8432c", { brille: 0.8 }).boule(0.11, 0.05, 0.02, 0.032, 0.02, 0.032, 10).boule(0.19, 0.05, -0.02, 0.032, 0.02, 0.032, 10);
  });
  const basket = (x: number, z: number, ry: number, rz: number) =>
    m.poser(x, rz ? 0.15 : 0.03, z, { ry, rz }, () => {
      m.peindre("#ffffff", { brille: 0.5 }).boite(0, 0.02, 0, 0.13, 0.055, 0.3, 0.05, "");
      m.peindre(voisin ? "#2f7f9e" : "#d8432c", { brille: 0.4 }).boite(0, 0.15, -0.12, 0.115, 0.13, 0.16, 0.08, "").boule(0, 0.1, 0.12, 0.115, 0.1, 0.17, 14);
      m.peindre("#ffffff", { brille: 0.4 });
      for (let i = 0; i < 3; i++) m.boite(0, 0.2 - i * 0.02, 0.03 + i * 0.07, 0.08, 0.014, 0.018, 0, "");
    });
  basket(4.75, 2.05, -0.5, 0);
  basket(5.25, 2.35, 0.7, 1.45);
  if (voisin) for (let i = 0; i < 5; i++) m.poser(-3.5, 0.06 + i * 0.105, 2.5, { ry: Math.sin(i * 3) * 0.3 }, () => void m.peindre(["#d8432c", "#f0b23e", "#26232c", "#2f7f9e", "#f3ead6"][i], { brille: 0.4 }).boite(0, 0, 0, 0.3, 0.05, 0.18, 0, "").peindre("#ffffff").boite(0, 0, 0.181, 0.2, 0.03, 0.002, 0, "z-"));
  else {
    m.peindre("#f3ead6", { brille: 0.4 }).boule(-3.5, 0.29, 2.5, 0.29, 0.29, 0.29, 24);
    for (let i = 0; i < 9; i++) {
      const [a, b] = [i * 2.4, 1 - (i / 8) * 1.6];
      const r = Math.sqrt(Math.max(0, 1 - b * b));
      m.peindre("#26232c", { brille: 0.4 }).boule(-3.5 + Math.cos(a) * r * 0.27, 0.29 + b * 0.27, 2.5 + Math.sin(a) * r * 0.27, 0.075, 0.075, 0.075, 8);
    }
  }
}

export type Morceaux = { fixe: Maille; porte: Maille; cadre: Maille | null; tourne: Maille | null };
export function construireSalon(voisin: boolean): Morceaux {
  const T = TEINTES[voisin ? "voisin" : "salon"];
  const m = new Maille();
  parquet(m, T.sol);
  coque(
    m,
    (x0, x1, y0, y1) => {
      const cx = (x0 + x1) / 2;
      m.peindre(T.mur, { brille: 0.1 }).boite(cx, (y0 + y1) / 2, FOND - 0.13, (x1 - x0) / 2, (y1 - y0) / 2, 0.13, 0, "");
      const pas = voisin ? 0.9 : 0.46;
      for (let k = Math.ceil(x0 / pas); k * pas < x1; k++) {
        const x = k * pas;
        if (voisin) {
          // Des arches des années soixante-dix
          for (let j = 0; j < 6; j++) {
            const y = 0.55 + j * 0.9;
            if (y - 0.4 < y0 || y + 0.4 > y1 || x - 0.42 < x0 || x + 0.42 > x1) continue;
            for (const [r, c] of [[0.36, T.raie], [0.24, "#d9805a"], [0.12, "#fbd9a8"]] as const) m.peindre(c, { brille: 0.1 }).poser(x, y, FOND, { rx: Math.PI / 2 }, () => void m.tour(0, 0, 0, [[r, 0], [r, 0.004 + (0.36 - r) * 0.03], [0, 0.005 + (0.36 - r) * 0.03]], 24));
          }
        } else if (x - 0.1 > x0 && x + 0.1 < x1) m.peindre(T.raie, { brille: 0.1 }).boite(x, (y0 + y1) / 2, FOND + 0.002, 0.09, (y1 - y0) / 2, 0.004, 0, "z-");
      }
      if (y0 === 0) m.peindre(T.bas, { brille: 0.4 }).boite(cx, 0.15, FOND + 0.03, (x1 - x0) / 2, 0.15, 0.035, 0, "z-");
      if (y1 > 5) m.peindre(T.bas, { brille: 0.4 }).boite(cx, 5.02, FOND + 0.04, (x1 - x0) / 2, 0.1, 0.07, 0.05, "z-");
    },
    T.bas,
  );
  murLateral(m, -1, voisin ? T.mur : "#f4c9a8", T.bas, voisin ? undefined : "#f7d4b7");
  murLateral(m, 1, T.mur, T.bas, T.raie);
  if (voisin) coinVoisin(m);
  else cuisine(m);
  ville(m);
  fenetre(m, T.rideau, T.bas);
  tapis(m, 0, 0.85, 2.9, 1.35, T.tapis, T.motif);
  canape(m, T.canape, T.coussin, T.coussin2, !voisin);
  fauteuil(m, T.fauteuil);
  tableBasse(m, T.bois);
  plante(m, 2.72, -2.45, voisin ? "#f6d06a" : "#e2572f");
  lampadaire(m, -2.75, -1.75, voisin ? "#ff9d6c" : "#ffd58a");
  porteManteau(m);
  trainerParTerre(m, voisin);
  m.peindre("#8a5a3a", { brille: 0.05 }).boite(PORTE.x, 0.015, FOND + 0.75, 0.85, 0.02, 0.4, 0, "y-").peindre("#f3ead6").boite(PORTE.x, 0.03, FOND + 0.75, 0.7, 0.01, 0.27, 0, "y-").peindre("#8a5a3a").boite(PORTE.x, 0.035, FOND + 0.75, 0.66, 0.01, 0.23, 0, "y-");
  const cadre = new Maille();
  tableauMural(cadre, voisin);
  return { fixe: m, porte: battant(T.porte), cadre, tourne: null };
}
/** Le battant de la porte : l'origine est aux gonds, à droite ; il s'étend vers la gauche. */
function battant(c: string) {
  const { l, h } = PORTE;
  const m = new Maille();
  m.peindre(c, { brille: 0.5 }).boite(-l / 2, h / 2, 0, l / 2 - 0.02, h / 2 - 0.01, 0.055, 0.02, "");
  for (const z of [1, -1])
    for (const [y, dy] of [[0.72, 0.5], [2.1, 0.68]])
      for (const x of [-0.29, -0.71]) {
        m.peindre(nuance(c, 0.8), { brille: 0.4 }).boite(x * l, y, z * 0.058, l * 0.165, dy, 0.012, 0, "");
        m.peindre(nuance(c, 1.08), { brille: 0.5 }).boite(x * l, y, z * 0.066, l * 0.13, dy - 0.08, 0.016, 0, "");
      }
  for (const z of [1, -1]) {
    m.peindre("#c9a24e", { brille: 0.95 }).boule(-l + 0.2, 1.42, z * 0.15, 0.09, 0.09, 0.09, 14).tube([[-l + 0.2, 1.42, 0], [-l + 0.2, 1.42, z * 0.12]], 0.035, 8);
    m.poser(-l / 2, 2.35, z * 0.06, { rx: (z * Math.PI) / 2 }, () => void m.peindre("#c9a24e", { brille: 0.95 }).tour(0, 0, 0, [[0.09, 0], [0.09, 0.03], [0.05, 0.035]], 16).peindre("#26232c", { brille: 1 }).tour(0, 0, 0, [[0.05, 0.03], [0, 0.035]], 12));
  }
  return m;
}

/** Le kebab, après le repas : banquette, table, broche qui tourne, et l'addition au milieu. */
export function construireKebab(): Morceaux {
  const m = new Maille();
  // Le damier
  for (let i = 0; i < 20; i++) for (let j = 0; j < 12; j++) m.peindre((i + j) % 2 ? "#f3e8d3" : "#c9493a", { brille: 0.75 }).boite(-6.365 + i * 0.67, -0.04, FOND + 0.3 + j * 0.67, 0.327, 0.04, 0.327, 0, "y-");
  m.peindre("#6b3a30").boite(0, -0.06, 0.97, 6.7, 0.045, 4.1, 0, "y-z-");
  coque(
    m,
    (x0, x1, y0, y1) => {
      const cx = (x0 + x1) / 2;
      m.peindre("#fbd27a", { brille: 0.1 }).boite(cx, (y0 + y1) / 2, FOND - 0.13, (x1 - x0) / 2, (y1 - y0) / 2, 0.13, 0, "");
      // Des carreaux de métro verts en bas, un liseré rouge
      const pas = 0.44;
      if (y0 === 0)
        for (let j = 0; j < 9; j++)
          for (let x = x0; x < x1 - 0.02; x += pas) {
            const l = Math.min(pas, x1 - x) / 2;
            if (l > 0.05) m.peindre(nuance(j === 8 ? "#d8432c" : "#2f8a63", 0.94 + ((Math.round(x * 9) * 7 + j * 5) % 7) * 0.02), { brille: 0.9 }).boite(x + l, 0.11 + j * 0.215, FOND + 0.015, l - 0.008, 0.1, 0.02, 0, "z-");
          }
      if (y1 > 5) m.peindre("#d8432c", { brille: 0.4 }).boite(cx, 5.0, FOND + 0.04, (x1 - x0) / 2, 0.12, 0.07, 0.05, "z-");
    },
    "#dfe3e4",
    false,
  );
  murLateral(m, -1, "#fbd27a", "#2f8a63");
  murLateral(m, 1, "#fbd27a", "#2f8a63");
  // La niche de la broche, à gauche : inox et résistances rouges
  m.peindre("#cfd6d9", { brille: 0.95 });
  m.boite(-4.7, 1.0, -2.45, 1.05, 1.0, 0.6, 0.05, "").boite(-4.7, 4.35, -2.45, 1.1, 0.16, 0.66, 0.05, "").boite(-4.7, 2.05, -2.4, 1.15, 0.06, 0.68, 0.055, "");
  for (const x of [-5.72, -3.68]) m.boite(x, 3.1, -2.75, 0.06, 1.1, 0.3, 0.03, "");
  m.peindre("#8f9ca1", { brille: 0.9 }).boite(-4.7, 3.1, -3.05, 1.0, 1.1, 0.04, 0, "z-");
  m.peindre("#ff5a24", { braise: 1 });
  for (let i = 0; i < 6; i++) m.tube([[-5.45, 2.4 + i * 0.29, -2.98], [-3.95, 2.4 + i * 0.29, -2.98]], 0.035, 7);
  m.peindre("#8f9ca1", { brille: 0.95 }).tour(-4.7, 2.1, -2.35, [[0.62, 0], [0.64, 0.05], [0.56, 0.06], [0, 0.04]], 26);
  m.peindre("#e9edee", { brille: 0.9 });
  for (const x of [-5.2, -4.2]) m.boite(x, 1.15, -1.83, 0.38, 0.62, 0.02, 0, "z-").tube([[x - 0.25, 1.6, -1.76], [x + 0.25, 1.6, -1.76]], 0.03, 7);
  // Le frigo à boissons, vitré, allumé
  m.peindre("#d8432c", { brille: 0.6 }).boite(2.35, 1.75, -2.62, 0.72, 1.72, 0.46, 0.08, "");
  m.peindre("#8fd3dc", { braise: 0.4 }).boite(2.35, 1.62, -2.165, 0.6, 1.3, 0.01, 0, "z-");
  for (let l = 0; l < 4; l++) {
    m.peindre("#aeb9bd", { brille: 0.7 }).boite(2.35, 0.42 + l * 0.64, -2.12, 0.6, 0.02, 0.06, 0, "");
    for (let k = 0; k < 6; k++) {
      const c = ["#d8432c", "#f0b23e", "#2f7f9e", "#3f9c57"][(l + (k >> 1)) % 4];
      m.peindre(c, { brille: 0.7, braise: 0.25 }).tour(1.88 + k * 0.188, 0.44 + l * 0.64, -2.1, l % 2 ? [[0.07, 0], [0.075, 0.24], [0.03, 0.34], [0.03, 0.42], [0, 0.42]] : [[0.07, 0], [0.075, 0.02], [0.075, 0.27], [0.055, 0.3], [0, 0.3]], 12);
    }
  }
  m.peindre("#f0b23e", { braise: 0.4 }).boite(2.35, 3.22, -2.15, 0.62, 0.17, 0.02, 0, "z-");
  // La banquette
  const R = "#c0392f";
  m.peindre("#5b2a22", { brille: 0.4 }).boite(0, 0.2, -0.95, 2.75, 0.2, 0.6, 0.05, "");
  m.peindre(R, { brille: 0.7 }).boite(0, 0.5, -0.92, 2.75, 0.13, 0.66, 0.12, "");
  m.peindre(nuance(R, 0.9), { brille: 0.7 }).boite(0, 1.1, -1.62, 2.75, 0.72, 0.15, 0.13, "");
  for (let i = 0; i < 11; i++) m.peindre(nuance(R, 1.06), { brille: 0.75 }).boite(-2.5 + i * 0.5, 1.12, -1.48, 0.235, 0.62, 0.09, 0.08, "");
  m.peindre("#e9edee", { brille: 0.95 }).boite(0, 1.86, -1.6, 2.8, 0.05, 0.19, 0, "");
  // Un tabouret, au bout
  for (const x of [-3.6]) {
    m.peindre("#cfd6d9", { brille: 0.95 }).tour(x, 0, 0.35, [[0.32, 0], [0.3, 0.04], [0.05, 0.08], [0.05, 0.42]], 20);
    m.peindre(R, { brille: 0.7 }).tour(x, 0.4, 0.35, [[0, 0], [0.4, 0], [0.44, 0.06], [0.42, 0.13], [0.3, 0.16], [0, 0.17]], 24);
  }
  // La table et le champ de bataille
  const [Y, Z] = [0.78, 0.45];
  m.peindre("#f3ead6", { brille: 0.75 }).boite(0, Y - 0.06, Z, 2.35, 0.06, 0.55, 0.055, "");
  m.peindre("#cfd6d9", { brille: 0.95 }).boite(0, Y - 0.06, Z, 2.38, 0.035, 0.58, 0, "");
  for (const x of [-1.5, 1.5]) m.tour(x, 0, Z, [[0.34, 0], [0.32, 0.04], [0.06, 0.09], [0.06, 0.7]], 18);
  const plateau = (x: number, z: number, c: string, ry: number, quoi: number) =>
    m.poser(x, Y, z, { ry }, () => {
      m.peindre(c, { brille: 0.6 }).boite(0, 0.02, 0, 0.42, 0.02, 0.29, 0, "");
      for (const s of [-1, 1]) m.boite(s * 0.42, 0.045, 0, 0.016, 0.03, 0.3, 0, "").boite(0, 0.045, s * 0.29, 0.42, 0.03, 0.016, 0, "");
      m.peindre("#fdf6e6", { brille: 0.1 }).boite(0.02, 0.044, 0, 0.34, 0.004, 0.22, 0, "");
      // Le papier d'alu en boule, trois frites, une fourchette
      m.peindre("#dfe5e8", { brille: 1 });
      for (let k = 0; k < 7; k++) m.boule(-0.2 + Math.cos(k * 2) * 0.05, 0.1 + (k % 3) * 0.02, 0.05 + Math.sin(k * 2) * 0.05, 0.065, 0.05, 0.06, 5);
      m.peindre("#f3b93c", { brille: 0.3 });
      for (let k = 0; k < 4 + quoi * 5; k++) m.poser(0.16 + Math.cos(k * 2.4) * 0.1, 0.06 + (k % 4) * 0.022, Math.sin(k * 2.4) * 0.09, { ry: k * 1.3 }, () => void m.boite(0, 0, 0, 0.1, 0.016, 0.016, 0, ""));
      m.peindre("#ffffff", { brille: 0.4 }).tube([[-0.05, 0.06, 0.2], [0.3, 0.06, 0.18]], 0.012, 5);
    });
  plateau(-1.55, Z + 0.05, "#2f7f9e", 0.08, 1);
  plateau(-0.35, Z - 0.02, "#d8432c", -0.05, 0);
  plateau(1.5, Z + 0.06, "#3f9c57", 0.1, 1);
  // Les sauces, les canettes, les baklavas disparus
  for (const [x, z, c] of [[0.42, 0.22, "#d8432c"], [0.58, 0.16, "#fbf4e4"], [0.74, 0.24, "#f0b23e"]] as const) m.peindre(c, { brille: 0.7 }).tour(x, Y, z, [[0.075, 0], [0.085, 0.02], [0.085, 0.24], [0.05, 0.3], [0.045, 0.32], [0.012, 0.42], [0, 0.42]], 16);
  for (const [x, z, c] of [[-1.0, 0.2, "#d8432c"], [0.18, 0.72, "#2f7f9e"], [2.05, 0.3, "#f0b23e"], [-2.1, 0.32, "#3f9c57"]] as const) m.peindre(c, { brille: 0.85 }).tour(x, Y, z, [[0.055, 0], [0.075, 0.02], [0.075, 0.23]], 16).peindre("#d5d8dc", { brille: 0.95 }).tour(x, Y + 0.23, z, [[0.075, 0], [0.055, 0.025], [0, 0.02]], 16);
  m.peindre("#fbf4e4", { brille: 0.8 }).tour(0.95, Y, 0.72, [[0, 0.01], [0.16, 0.012], [0.22, 0.04], [0.225, 0.034], [0.15, 0]], 24);
  m.peindre("#c98a34", { brille: 0.6 }).boite(0.9, Y + 0.03, 0.7, 0.03, 0.012, 0.02, 0, "").boite(1.0, Y + 0.03, 0.76, 0.018, 0.01, 0.018, 0, "");
  // L'addition, longue, qui pend de la table
  m.peindre("#ffffff", { brille: 0.05 }).nappe((u, v) => {
    const s = v * 1.05;
    const e = 0.44;
    return [0.5 + (u - 0.5) * 0.24, s < e ? Y + 0.012 + Math.sin(s * 9) * 0.008 : Y - (s - e), s < e ? Z + 0.17 + s : Z + 0.62 + Math.sin((s - e) * 5) * 0.05];
  }, 4, 22, (_u, v) => (Math.floor(v * 34) % 3 === 0 ? "#8d8794" : "#fffdf6"));
  // Des guirlandes d'ampoules en travers
  for (const z of [-1.2, 0.8]) {
    const pts = Array.from({ length: 41 }, (_, i) => [-6.1 + i * 0.305, 5.05 - Math.abs(Math.sin((i / 40) * Math.PI * 4)) * 0.42, z]);
    m.peindre("#26232c").tube(pts, 0.012, 5);
    for (let i = 2; i < 40; i += 3) m.peindre(["#ffd27a", "#ff8a5c", "#8fe0b0", "#ff9fc0"][i % 4], { braise: 1 }).boule(pts[i][0], pts[i][1] - 0.09, z, 0.07, 0.09, 0.07, 10);
  }
  plante(m, 5.75, -1.7, "#2f7f9e", 0.8);
  // L'enseigne en néon, au-dessus de la banquette
  m.poser(-0.95, 4.1, FOND + 0.12, {}, () => {
    m.peindre("#8d2b22", { brille: 0.5 }).boite(0, 0, 0, 1.95, 0.52, 0.06, 0.05, "");
    mot(m, "KEBAB", { taille: 0.82, epais: 0.16, face: "#ffeeb8", cote: "#ff6a3c", matiere: { braise: 0.95 }, matiereCote: { braise: 0.75 } });
    for (let i = 0; i < 26; i++) {
      const u = i / 26;
      const p = u * 2 * (3.9 + 1.04);
      const [x, y] = p < 3.9 ? [-1.95 + p, 0.52] : p < 4.94 ? [1.95, 0.52 - (p - 3.9)] : p < 8.84 ? [1.95 - (p - 4.94), -0.52] : [-1.95, -0.52 + (p - 8.84)];
      m.peindre("#fff0b0", { braise: 1 }).boule(x, y, 0.08, 0.05, 0.05, 0.05, 8);
    }
  });
  return { fixe: m, porte: porteVitree(), cadre: ardoise(), tourne: broche() };
}
function porteVitree() {
  const { l, h } = PORTE;
  const m = new Maille();
  m.peindre("#2f6f9e", { brille: 0.7 });
  for (const x of [-0.12, -l + 0.12]) m.boite(x, h / 2, 0, 0.11, h / 2 - 0.01, 0.06, 0.03, "");
  for (const y of [0.35, h - 0.13]) m.boite(-l / 2, y, 0, l / 2 - 0.1, y < 1 ? 0.34 : 0.12, 0.06, 0.03, "");
  m.boite(-l / 2, 1.35, 0, l / 2 - 0.1, 0.05, 0.05, 0, "");
  m.peindre("#e9edee", { brille: 0.95 }).tube([[-l + 0.14, 1.15, 0.14], [-l + 0.14, 1.75, 0.14]], 0.04, 8).tube([[-l + 0.14, 1.15, -0.14], [-l + 0.14, 1.75, -0.14]], 0.04, 8);
  m.peindre("#f3ead6", { brille: 0.4 }).boite(-l / 2, 2.35, 0.03, 0.46, 0.17, 0.02, 0, "");
  m.peindre("#c9a24e", { brille: 0.95 }).tour(-0.35, h - 0.42, 0.14, [[0.1, 0], [0.09, 0.02], [0.05, 0.14], [0, 0.17]], 14);
  return m;
}
/** Le menu en ardoise, pendu à un clou. */
function ardoise() {
  const m = new Maille();
  m.peindre("#8a5638", { brille: 0.4 });
  const [l, h] = [0.72, 0.62];
  for (const s of [-1, 1]) m.boite(s * l, -0.72, 0.05, 0.06, h + 0.06, 0.06, 0.03, "").boite(0, -0.72 + s * h, 0.05, l + 0.06, 0.06, 0.06, 0.03, "");
  m.peindre("#26332f", { brille: 0.15 }).boite(0, -0.72, 0.01, l, h, 0.03, 0, "z-");
  m.peindre("#6b4a2a").tube([[-0.35, -0.1, 0.03], [0, 0.02, 0.03], [0.35, -0.1, 0.03]], 0.012, 5);
  return m;
}
/** La broche : l'origine en bas de l'axe. */
function broche() {
  const m = new Maille();
  const profil = Array.from({ length: 22 }, (_, j) => {
    const u = j / 21;
    return [0.17 + Math.sin(Math.min(1, u * 1.12) * Math.PI * 0.62) ** 0.9 * 0.42 - (u > 0.94 ? (u - 0.94) * 4 : 0), u * 1.75];
  });
  const debut = m.n;
  profil.forEach(([r, y], j) => {
    for (let i = 0; i <= 30; i++) {
      const a = (i / 30) * TAU;
      const b = r + Math.sin(a * 7 + j * 1.7) * 0.022 + Math.sin(a * 3 - j) * 0.02;
      const c = melange("#6e3215", "#b8692c", 0.5 + 0.5 * Math.sin(j * 2.1 + Math.sin(a * 3) * 1.4));
      m.peindre(c, { brille: 0.55 }).som(Math.cos(a) * b, y, Math.sin(a) * b, Math.cos(a), 0.12, Math.sin(a));
    }
  });
  for (let j = 0; j < 21; j++) for (let i = 0; i < 30; i++) {
    const a = debut + j * 31 + i;
    m.quad(a, a + 31, a + 32, a + 1);
  }
  m.peindre("#d8432c", { brille: 0.7 }).boule(0, 1.85, 0, 0.2, 0.16, 0.2, 16);
  m.peindre("#dfe5e8", { brille: 0.95 }).tour(0, -0.05, 0, [[0.03, 0], [0.03, 2.15], [0, 2.2]], 8);
  return m;
}
export const CLOU: Record<Decor, P3> = { salon: [2.74, 3.9, FOND + 0.02], voisin: [2.74, 3.9, FOND + 0.02], kebab: [-2.75, 3.6, FOND + 0.03] };
export const BROCHE: P3 = [-4.7, 2.15, -2.35];
