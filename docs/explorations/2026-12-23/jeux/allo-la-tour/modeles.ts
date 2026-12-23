/** L'avion-baignoire, les nuages, la foudre, les pistes et la meule de foin : tout en volumes. */
import { Maille, melange, type Couleur, type P3 } from "@/components/jeux/ville3d/briques";

const ROUGE = "#e8432f";
const CREME = "#fff1da";
const LAITON = "#f0b03a";
const NOIR = "#1a1c33";

/** La coque : large au milieu, ronde aux deux bouts. `v` de 0 (le nez) à 1 (la queue). */
const LONG = 6.6;
const AVANT = -3.7;
const large = (v: number) => 2.12 * Math.pow(Math.max(0, 1 - Math.abs(v * 2 - 1) ** 2.6), 0.5) * (v < 0.4 ? 0.8 + v * 0.5 : 1);
const creux = (v: number) => 1.5 * Math.pow(Math.max(0, 1 - Math.abs(v * 2 - 1.02) ** 2.4), 0.5);
export const BORD = 0.42;

export function avion() {
  const m = new Maille();
  const coque = (r: number, y0: number, y1: number, c: Couleur, brille: number) =>
    m.peindre(c, { brille }).nappe(
      (u, v) => {
        const a = (y0 + (y1 - y0) * u) * Math.PI;
        const q = 0.004 + v * 0.992;
        return [Math.cos(a) * large(q) * r, BORD - Math.sin(a) * creux(q) * r, AVANT + q * LONG];
      },
      14,
      30,
    );
  // Le ventre crème, les flancs rouges, un filet de laiton entre les deux.
  coque(1, 0, 0.17, ROUGE, 0.8);
  coque(1.004, 0.165, 0.185, LAITON, 0.9);
  coque(1, 0.18, 0.82, CREME, 0.6);
  coque(1.004, 0.815, 0.835, LAITON, 0.9);
  coque(1, 0.83, 1, ROUGE, 0.8);
  coque(0.93, 0, 1, "#7a3b2a", 0.2);
  // Le bourrelet de cuir tout autour, et le plancher.
  const tour: number[][] = [];
  for (let i = 0; i <= 60; i++) {
    const a = (i / 60) * 2;
    const v = a <= 1 ? a : 2 - a;
    const q = 0.004 + v * 0.992;
    tour.push([(a <= 1 ? 1 : -1) * large(q) * 0.97, BORD + 0.03, AVANT + q * LONG]);
  }
  m.peindre("#c97a3a", { brille: 0.7 }).tube(tour, 0.14, 8);
  m.peindre("#4b2632").boite(0, -0.42, -0.3, 1.5, 0.05, 2.3, 0.05, "");
  // Les ailes, leurs bouts, leurs moteurs.
  m.peindre(ROUGE, { brille: 0.8 }).boite(0, -0.1, -0.7, 5.6, 0.13, 0.95, 0.12, "");
  for (const s of [-1, 1]) {
    m.peindre(CREME, { brille: 0.7 }).boite(s * 4.6, -0.09, -0.7, 0.36, 0.145, 0.97, 0.1, "");
    m.peindre(ROUGE, { brille: 0.8 }).boule(s * 5.6, -0.1, -0.7, 0.5, 0.14, 0.95, 14);
    m.peindre(s < 0 ? "#ff4040" : "#46ff7a", { braise: 1 }).boule(s * 6.05, -0.05, -0.7, 0.13, 0.13, 0.13, 10);
    m.poser(s * 2.95, 0.05, -1.7, { rx: Math.PI / 2 }, () => {
      m.peindre(CREME, { brille: 0.7 }).tour(0, -0.2, 0, [[0.02, -1.7], [0.26, -1.4], [0.46, -0.7], [0.5, 0], [0.5, 0.4]].map(([r, h]) => [r, h]), 20);
      m.peindre(LAITON, { brille: 1 }).tour(0, 0.2, 0, [[0.5, -0.02], [0.56, 0.03], [0.5, 0.14], [0.3, 0.16], [0.02, 0.16]], 20);
      m.peindre(NOIR, { brille: 0.3 }).tour(0, 0.36, 0, [[0.36, 0], [0.02, 0.02]], 20);
    });
  }
  // La queue : une planche basse et deux petites dérives, pour ne rien cacher.
  m.peindre(ROUGE, { brille: 0.8 }).boite(0, 0.12, 3.05, 1.65, 0.09, 0.45, 0.08, "");
  for (const s of [-1, 1]) {
    m.peindre(ROUGE, { brille: 0.8 }).boite(s * 1.62, 0.42, 3.12, 0.08, 0.46, 0.4, 0.08, "");
    m.peindre(CREME, { brille: 0.7 }).boite(s * 1.62, 0.66, 3.12, 0.085, 0.12, 0.41, 0.06, "");
  }
  // Le tableau et le pare-brise du pilote, le nez, le phare.
  m.peindre("#8a4a26", { brille: 0.6 }).boite(0, 0.36, -2.55, 1.15, 0.3, 0.16, 0.08, "");
  for (const x of [-0.6, 0, 0.6]) m.peindre(LAITON, { brille: 1 }).boule(x, 0.5, -2.38, 0.15, 0.15, 0.05, 12);
  m.peindre(LAITON, { brille: 1 }).boule(0, 0.0, -3.75, 0.3, 0.3, 0.2, 14);
  m.peindre("#fff2c0", { braise: 1 }).boule(0, 0.0, -3.88, 0.2, 0.2, 0.12, 12);
  // Les bancs.
  m.peindre("#b8482f", { brille: 0.5 }).boite(0, 0.12, 1.55, 1.7, 0.55, 0.14, 0.12, "").boite(0, -0.05, 1.05, 1.7, 0.16, 0.42, 0.1, "");
  return m;
}
export const helice = () => {
  const m = new Maille().peindre("#ffcf5a", { brille: 0.9 });
  for (const a of [0, Math.PI / 2]) m.poser(0, 0, 0, { rz: a }, () => m.boite(0, 0, 0, 0.95, 0.1, 0.035, 0.03, ""));
  return m.peindre(ROUGE, { brille: 0.9 }).boule(0, 0, -0.06, 0.17, 0.17, 0.24, 12);
};
/** Un nuage d'orage : plat et sombre dessous, une crête de bosses que la lune accroche dessus. */
export function nuage(n: number, sombre: Couleur, clair: Couleur) {
  const m = new Maille();
  const h = (k: number) => Math.abs(Math.sin(k * 127.1 + n * 311.7) * 43758.5) % 1;
  for (let i = 0; i < 22; i++) {
    const u = (i / 21) * 2 - 1;
    const haut = (1 - u * u) * (0.7 + h(i + 60) * 0.9);
    const r = 0.45 + (1 - u * u) * 0.55 + h(i + 40) * 0.35;
    const y = i % 3 ? haut : -0.1;
    m.peindre(melange(sombre, clair, Math.min(1, Math.max(0, y * 0.62))), { brille: 0.03 }).boule(u * 3.1 + (h(i) - 0.5) * 0.7, y, (h(i + 20) - 0.5) * 1.9, r * 1.15, r * (i % 3 ? 0.85 : 0.5), r, 10);
  }
  return m;
}
export const lune = () => {
  const m = new Maille().peindre("#ffe9b0", { braise: 0.55 }).boule(0, 0, 0, 1, 1, 1, 28);
  for (const [x, y, r] of [[-0.35, 0.3, 0.2], [0.3, 0.42, 0.12], [0.25, -0.25, 0.26], [-0.4, -0.35, 0.13], [0.62, 0.05, 0.1]] as const) m.peindre("#e9c37a", { braise: 0.42 }).boule(x, y, Math.sqrt(1 - x * x - y * y) - 0.02, r, r, 0.04, 12);
  return m;
};
/** La ville, tout au fond : des toits, et des fenêtres encore allumées. */
export function ville() {
  const m = new Maille().peindre("#141a48", { brille: 0.05 }).boite(0, -12, 30, 150, 0.2, 50, 0.1, "");
  const h = (k: number) => Math.abs(Math.sin(k * 91.7) * 43758.5) % 1;
  for (let i = 0; i < 46; i++) {
    const x = (i - 22.5) * 3.7 + (h(i) - 0.5) * 2;
    const l = 1.3 + h(i + 50) * 1.1;
    const t = 5 + h(i + 100) * 9 * (1 - Math.abs(i - 22) / 40);
    const z = -(i % 3) * 5;
    m.peindre(i % 2 ? "#1b2052" : "#232a66", { brille: 0.1 }).boite(x, t / 2 - 6, z, l, t / 2 + 6, 1.4, 0.1, "");
    if (i % 4 === 0) m.peindre("#1b2052").boite(x, t + 1.1, z, 0.08, 1.2, 0.08, 0.02, "").peindre("#ff4a4a", { braise: 1 }).boule(x, t + 2.4, z, 0.22, 0.22, 0.22, 8);
    for (let k = 0; k < 14; k++) if (h(i * 17 + k) > 0.45) m.peindre(h(k + i) > 0.25 ? "#ffcf6b" : "#8fd8ff", { braise: 0.8 }).boite(x + ((k % 3) - 1) * l * 0.55, t - 1 - Math.floor(k / 3) * 1.5, z + 1.42, 0.24, 0.36, 0.03, 0.02, "");
  }
  return m;
}
/** Un carré de ville vu d'en haut, entre les nuages : des lampes en rangées. */
export function rues() {
  const m = new Maille();
  const h = (k: number) => Math.abs(Math.sin(k * 57.3) * 43758.5) % 1;
  for (let i = 0; i < 130; i++) {
    const sens = i % 2;
    const a = Math.floor(h(i) * 13 - 6) * 7;
    const b = (h(i + 300) - 0.5) * (sens ? 90 : 40);
    m.peindre(h(i + 9) > 0.3 ? "#ffb74a" : "#ff7a4a", { braise: 0.9 }).boite(sens ? b : a, 0, sens ? Math.floor(h(i) * 6 - 3) * 7 : b, 0.17, 0.05, 0.17, 0.02, "");
  }
  return m;
}
/** Un éclair : une ligne brisée qui brille. */
export function eclair(n: number) {
  const pts: P3[] = [];
  for (let i = 0; i <= 8; i++) pts.push([Math.sin(i * 2.4 + n * 3) * (i && i < 8 ? 1.5 : 0.3) + i * 0.15, 14 - i * 2.9, Math.cos(i * 1.7 + n) * 0.6]);
  const m = new Maille().peindre("#fff7b8", { braise: 1 }).tube(pts, (u) => 0.2 - u * 0.1, 6);
  const q = pts[3];
  return m.tube([q, [q[0] + 1.6, q[1] - 1.8, 0], [q[0] + 1.2, q[1] - 3.2, 0], [q[0] + 2.8, q[1] - 5, 0]], (u) => 0.11 - u * 0.07, 6);
}
/** La pluie : une nappe de traits, qu'on fait défiler. */
export function pluie() {
  const m = new Maille().peindre("#a9c3ff", { braise: 0.35 });
  for (let i = 0; i < 90; i++) {
    const x = ((i * 0.618) % 1) * 26 - 13;
    const y = ((i * 0.381 + 0.13) % 1) * 20 - 8;
    const z = ((i * 0.271 + 0.4) % 1) * 24 - 20;
    m.boite(x, y, z, 0.012, 0.3, 0.05, 0.005, "");
  }
  return m;
}
/** Le cadre de l'enseigne : un ballon la porte. */
export function porteur() {
  const m = new Maille();
  m.peindre("#24305e", { brille: 0.4 }).boite(0, 0, -0.2, 3.3, 3.3, 0.12, 0.5, "");
  const bord: P3[] = [];
  for (let i = 0; i <= 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    const k = 3.25 / Math.max(Math.abs(Math.cos(a)), Math.abs(Math.sin(a)), 0.79);
    bord.push([Math.cos(a) * k, Math.sin(a) * k, -0.1]);
  }
  m.peindre("#8b93d6", { brille: 0.9 }).tube(bord, 0.11, 8);
  for (const s of [-1, 1]) m.peindre("#8b93d6").tube([[s * 2.4, 3.2, -0.15], [s * 0.9, 5.2, -0.15]], 0.05, 5);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    m.peindre(i % 2 ? "#ff7a4a" : "#ffe3b0", { brille: 0.6 }).nappe((u, v) => {
      const o = a + (u * Math.PI) / 4;
      const p = v * Math.PI;
      const r = Math.sin(p) * 2.3 * (1 - 0.12 * v);
      return [Math.cos(o) * r, 7.2 + Math.cos(p) * 2.4, -0.15 + Math.sin(o) * r];
    }, 4, 12);
  }
  return m;
}
/** Une bouffée de fumée : quelques bosses, pas une bille. */
export const bouffee = (c: Couleur) => {
  const m = new Maille().peindre(c, { brille: 0.05, braise: 0.14 }).boule(0, 0, 0, 0.8, 0.8, 0.8, 12);
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4;
    const y = (i / 6) * 1.4 - 0.7;
    m.boule(Math.cos(a) * 0.62, y * 0.8, Math.sin(a) * 0.62, 0.42 + (i % 3) * 0.08, 0.42, 0.42 + (i % 2) * 0.1, 10);
  }
  return m;
};

export const COULEURS_PISTE = { rouge: "#ff1c1c", verte: "#12e02e", bleue: "#1f62ff" } as const;
/** Une piste et ses deux rangées de lampes. */
export function piste(c: Couleur) {
  const m = new Maille().peindre("#2c3152", { brille: 0.5 }).boite(0, -0.1, -62, 2.5, 0.1, 80, 0.05, "");
  for (let z = 16; z > -140; z -= 4) {
    m.peindre("#dfe4ff", { brille: 0.4 }).boite(0, 0.01, z, 0.12, 0.012, 0.9, 0.01, "");
    for (const s of [-1, 1]) m.peindre(c, { braise: 1 }).boule(s * 2.7, 0.16, z, 0.24, 0.24, 0.24, 10);
  }
  return m;
}
export function sol() {
  const m = new Maille().peindre("#1f4a3c", { brille: 0.05 }).boite(0, -0.6, -90, 90, 0.4, 130, 0.1, "");
  // La tour de contrôle, au bout, avec sa lampe.
  for (const [x, z] of [[-15, -46]] as const) {
    m.peindre("#fff1da", { brille: 0.4 }).tour(x, 0, z, [[2.2, -0.2], [1.5, 1], [1.2, 9], [1.9, 10]], 20);
    m.peindre("#ffe08a", { braise: 0.9 }).tour(x, 10, z, [[2.4, 0], [2.9, 1.9]], 20);
    m.peindre("#e8432f", { brille: 0.7 }).tour(x, 11.9, z, [[3.2, 0], [3.1, 0.4], [0.3, 1.6], [0.05, 3.4]], 20);
  }
  for (let i = 0; i < 26; i++) {
    const x = (i % 2 ? 1 : -1) * (15 + ((i * 7.3) % 26));
    const z = -8 - ((i * 17.7) % 120);
    m.peindre("#173a35", { brille: 0.1 }).boule(x, 1.1, z, 1.5, 2.1, 1.5, 9);
  }
  return m;
}
/** La meule de foin, là où finissent les vols ratés. */
export function meule() {
  const m = new Maille();
  const h = (k: number) => (Math.abs(Math.sin(k * 91.7) * 43758.5) % 1) - 0.5;
  m.peindre("#d99c2e", { brille: 0.1 }).tour(0, 0, 0, [[4.6, -0.4], [4.5, 0.8], [3.7, 2], [2.2, 3], [0.05, 3.5]], 24);
  for (let i = 0; i < 420; i++) {
    const a = h(i) * 12.6;
    const v = Math.abs(h(i + 500)) * 2;
    const r = 4.65 - v * v * 4.3;
    const y = v * 3.4;
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    m.peindre(i % 3 ? "#f2c14a" : "#ffdf85", { brille: 0.15 }).tube([[x, y, z], [x * 1.1 + h(i + 9) * 0.9, y + h(i + 3) * 0.7, z * 1.1 + h(i + 7) * 0.9]], 0.045, 4);
  }
  return m;
}
