/** Le studio autour du décor : le plancher noir, les rampes de projecteurs, le panneau « APPLAUDISSEZ », la caméra, la perche, le public. */
import { Maille, nuance, type P3 } from "@/components/jeux/ville3d/briques";
import { mot } from "./lettres";

const TAU = Math.PI * 2;
const METAL = "#3a3742";
const NOIR = "#17131c";

/** Le sol du studio, les poutrelles, les projecteurs et leurs volets. */
export function studio() {
  const m = new Maille();
  m.peindre("#2a2230", { brille: 0.25 }).boite(0, -0.42, -3, 26, 0.1, 10.2, 0, "y-");
  // Un fond de rideau, très loin, pour que le noir ne soit pas vide
  m.peindre("#1d1626", { brille: 0.05 }).nappe((u, v) => [(u - 0.5) * 60, -0.4 + v * 24, -9.5 + Math.sin(u * 150) * 0.3], 150, 1, (u) => nuance("#33233f", 0.55 + 0.35 * Math.sin(u * 150)));
  const poutre = (y: number, z: number, l: number) => {
    m.peindre(METAL, { brille: 0.6 });
    for (const [dy, dz] of [[0, -0.16], [0, 0.16], [0.28, 0]]) m.tube([[-l, y + dy, z + dz], [l, y + dy, z + dz]], 0.045, 8);
    const n = Math.round(l * 2.2);
    for (let i = 0; i < n; i++) {
      const x = -l + (i / n) * l * 2;
      const p = (l * 2) / n;
      m.tube([[x, y, z - 0.16], [x + p / 2, y + 0.28, z], [x + p, y, z - 0.16]], 0.02, 5).tube([[x, y, z + 0.16], [x + p / 2, y + 0.28, z], [x + p, y, z + 0.16]], 0.02, 5);
    }
    for (const x of [-l * 0.7, 0, l * 0.7]) m.tube([[x, y + 0.28, z], [x, y + 9, z]], 0.02, 5);
  };
  poutre(6.5, 1.6, 8.5);
  poutre(7.3, -1.8, 8.5);
  const projecteur = (x: number, y: number, z: number, ry: number, rx: number, lentille: string) => {
    m.peindre(METAL, { brille: 0.6 }).tube([[x, y, z], [x, y - 0.3, z]], 0.03, 6);
    m.poser(x, y - 0.55, z, { rx, ry }, () => {
      m.peindre("#22202a", { brille: 0.55 });
      m.poser(0, 0, 0, { rx: Math.PI / 2 }, () => {
        m.tour(0, -0.34, 0, [[0, 0], [0.16, 0], [0.24, 0.07], [0.25, 0.5], [0.29, 0.54], [0.29, 0.66], [0.245, 0.66], [0.235, 0.6]], 20);
        m.peindre(lentille, { braise: 0.95 }).tour(0, 0.24, 0, [[0.24, 0], [0.12, 0.05], [0, 0.06]], 20);
      });
      m.peindre("#1a1822", { brille: 0.4 });
      for (let k = 0; k < 4; k++) m.poser(0, 0, 0.32, { rz: (k * Math.PI) / 2 }, () => void m.poser(0, 0.27, 0, { rx: -0.55 }, () => void m.boite(0, 0.14, 0, 0.21, 0.15, 0.012, 0, "")));
    });
  };
  for (const [x, ry, l] of [[-6.4, 0.3, "#ffd9a0"], [-4, 0.2, "#fff0cf"], [4, -0.2, "#fff0cf"], [6.4, -0.3, "#ffd9a0"]] as const) projecteur(x, 6.45, 1.6, Math.PI + ry, -0.7, l);
  for (const [x, ry, l] of [[-5, 0.15, "#ff9fc0"], [-2.2, 0, "#ffe6bd"], [2.2, 0, "#ffe6bd"], [5, -0.15, "#9fd8ff"]] as const) projecteur(x, 7.25, -1.8, ry, 0.8, l);
  return m;
}

/** Le panneau lumineux : `allume` pour ses lettres brillantes. */
export function applaudissez(allume: boolean) {
  const m = new Maille();
  const [L, H] = [3.05, 0.48];
  if (!allume) {
    m.peindre("#241d2b", { brille: 0.6 }).boite(0, 0, -0.1, L, H, 0.16, 0.1, "");
    m.peindre("#c9a24e", { brille: 0.8 });
    for (const y of [-1, 1]) m.boite(0, y * H, -0.06, L + 0.04, 0.045, 0.2, 0.03, "");
    for (const x of [-1, 1]) m.boite(x * L, 0, -0.06, 0.045, H + 0.04, 0.2, 0.03, "");
    m.peindre(METAL, { brille: 0.6 });
    for (const x of [-2, 2]) m.tube([[x, H, -0.1], [x, 1.25, -0.1]], 0.03, 6);
  }
  mot(m, "APPLAUDISSEZ", { taille: 0.6, epais: 0.09, biseau: 0.014, face: allume ? "#ff5a3c" : "#5d2323", cote: allume ? "#c5301c" : "#3a1618", matiere: allume ? { braise: 1, brille: 0.2 } : { brille: 0.7 }, matiereCote: allume ? { braise: 0.6 } : {} });
  // Des ampoules tout autour
  for (let i = 0; i < 40; i++) {
    const u = (i / 40) * 2 * (L * 2 + H * 2);
    const [x, y] = u < L * 2 ? [-L + u, H] : u < L * 2 + H * 2 ? [L, H - (u - L * 2)] : u < L * 4 + H * 2 ? [L - (u - L * 2 - H * 2), -H] : [-L, -H + (u - L * 4 - H * 2)];
    m.peindre(allume ? "#fff0b0" : "#8d7748", allume ? { braise: 1 } : { brille: 0.9 }).boule(x, y, 0.15, 0.05, 0.05, 0.05, 8);
  }
  return m;
}

/** La grosse caméra de plateau, sur son pied à roulettes, vue de dos. Elle regarde vers -z. */
export function camera() {
  const m = new Maille();
  m.peindre("#4a4656", { brille: 0.6 }).tour(0, 0.12, 0, [[0.16, 0], [0.16, 0.7], [0.11, 0.74], [0.11, 1.35], [0.2, 1.4]], 18);
  for (let k = 0; k < 3; k++) {
    const a = k * (TAU / 3) + 0.5;
    m.peindre("#4a4656", { brille: 0.6 }).tube([[0, 0.3, 0], [Math.cos(a) * 0.62, 0.12, Math.sin(a) * 0.62]], 0.07, 8);
    m.peindre(NOIR, { brille: 0.5 }).boule(Math.cos(a) * 0.64, 0.08, Math.sin(a) * 0.64, 0.11, 0.11, 0.07, 12);
  }
  m.peindre("#cfd3d6", { brille: 0.6 }).boite(0, 1.8, 0, 0.36, 0.36, 0.72, 0.1, "");
  m.peindre("#e2572f", { brille: 0.6 }).boite(0, 1.8, 0.02, 0.37, 0.07, 0.6, 0.02, "");
  m.peindre("#2b2833", { brille: 0.7 });
  m.poser(0, 1.82, -0.7, { rx: -Math.PI / 2 }, () => void m.tour(0, 0, 0, [[0.19, 0], [0.19, 0.24], [0.27, 0.32], [0.29, 0.6], [0.24, 0.6], [0.2, 0.5], [0, 0.48]], 20));
  // Le viseur, qui déborde, et les poignées
  m.boite(0.12, 2.3, 0.42, 0.24, 0.17, 0.26, 0.05, "");
  m.peindre("#7fd4ff", { braise: 0.8 }).boite(0.12, 2.3, 0.69, 0.18, 0.12, 0.01, 0, "z-");
  m.peindre("#2b2833", { brille: 0.7 }).tube([[-0.2, 1.7, 0.7], [-0.42, 1.55, 1.15]], 0.035, 8).tube([[0.2, 1.7, 0.7], [0.42, 1.55, 1.15]], 0.035, 8);
  m.peindre("#ff2d20", { braise: 1 }).boule(-0.2, 2.24, 0.5, 0.075, 0.075, 0.075, 12);
  m.peindre("#4a4656").tube([[-0.2, 2.1, 0.5], [-0.2, 2.2, 0.5]], 0.03, 6);
  return m;
}

/** La perche du preneur de son : elle entre parfois dans le champ. L'origine est au bout du micro. */
export function perche() {
  const m = new Maille();
  m.peindre("#8d8794", { brille: 0.35 }).poser(0, 0.2, 0, { rz: 0.12 }, () => void m.tour(0, -0.2, 0, [[0, 0], [0.09, 0.02], [0.135, 0.09], [0.14, 0.42], [0.1, 0.5], [0.03, 0.53]], 18));
  m.peindre("#26232c", { brille: 0.5 }).tube([[0, 0.7, 0], [0.4, 1.5, 0.3], [3.2, 5.2, 2.4]], 0.028, 7);
  return m;
}

/** Une tête du public, vue de dos, à contre-jour. L'origine est à la base du cou. */
export function spectateur(n: number) {
  const m = new Maille();
  const c = ["#2b1f38", "#35233f", "#271d33", "#3a2438"][n % 4];
  m.peindre(c, { brille: 0.12 });
  m.tour(0, -1.4, 0, [[0.62, 0], [0.62, 0.7], [0.52, 1.02], [0.28, 1.2], [0.2, 1.3], [0.2, 1.5]], 20);
  m.boule(0, 0.5, 0, 0.47, 0.46, 0.45, 20);
  if (n % 6 === 0) for (const s of [-1, 1]) m.boule(s * 0.36, 0.9, 0, 0.17, 0.17, 0.08, 12);
  if (n % 6 === 1) m.boule(0, 1.0, -0.05, 0.2, 0.2, 0.2, 12);
  if (n % 6 === 2) m.tour(0, 0.75, 0, [[0.6, 0], [0.6, 0.04], [0.36, 0.06], [0.33, 0.32], [0, 0.34]], 20);
  if (n % 6 === 3) for (let k = 0; k < 14; k++) m.boule(Math.cos(k * 2.4) * 0.36, 0.72 + (k % 4) * 0.08, Math.sin(k * 2.4) * 0.36, 0.17, 0.17, 0.17, 8);
  if (n % 6 === 4) for (let k = 0; k < 5; k++) m.poser(0, 0.8, 0, { rz: (k - 2) * 0.4 }, () => void m.tour(0, 0, 0, [[0.09, 0], [0.07, 0.25], [0, 0.45]], 8));
  if (n % 6 === 5) for (const s of [-1, 1]) m.poser(s * 0.44, 0.52, 0, { rz: -s * 0.5 }, () => void m.boule(0, 0.1, 0, 0.13, 0.2, 0.06, 12));
  return m;
}
/** Deux mains qui se lèvent pour applaudir. */
export function main() {
  return new Maille().peindre("#3a2740", { brille: 0.12 }).tube([[0, -0.9, 0], [0, -0.1, 0]], 0.09, 8).boule(0, 0.06, 0, 0.13, 0.17, 0.08, 12);
}
/** Où sont assis les spectateurs. */
export const SIEGES: readonly P3[] = Array.from({ length: 40 }, (_, i) => {
  const rang = Math.floor(i / 8);
  const k = (i % 8) - 3.5 + (rang % 2) * 0.5;
  return [k * 1.55 + Math.sin(i * 7) * 0.12, 0.2 - rang * 0.95 + Math.sin(i * 5) * 0.09, 8.4 + rang * 1.3] as P3;
});

/** Le clap : la planche (l'origine), et sa règle du haut, à part, qui tourne à gauche. */
export function clap() {
  const m = new Maille();
  m.peindre("#26222c", { brille: 0.5 }).boite(0, 0, 0, 1, 0.68, 0.04, 0.03, "");
  m.peindre("#f4efe2", { brille: 0.3 });
  return m;
}
export function regle(bas: boolean) {
  const m = new Maille();
  const y = bas ? 0 : 0.1;
  m.peindre("#f4efe2", { brille: 0.4 }).boite(1, y, 0, 1, 0.09, 0.05, 0, "");
  m.peindre("#26222c", { brille: 0.4 });
  for (let i = 0; i < 5; i++) {
    const x = 0.12 + i * 0.4;
    const d = bas ? -0.09 : 0.09;
    for (const z of [0.052]) {
      const b = m.n;
      for (const [a, c] of [[x, y - 0.09], [x + 0.2, y - 0.09], [x + 0.2 + d, y + 0.09], [x + d, y + 0.09]]) m.som(Math.min(2, Math.max(0, a)), c, z, 0, 0, 1);
      m.quad(b, b + 1, b + 2, b + 3);
    }
  }
  return m;
}
