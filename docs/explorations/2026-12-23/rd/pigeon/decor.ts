/** Le toit où travaille le pigeon : la corniche, le muret de briques, l'enseigne, le pigeonnier, les toits au loin, les nuages. */
import { Maille, melange, nuance, type P3 } from "@/components/jeux/ville3d/briques";
import type { Ambiance } from "@/components/jeux/plein-jour/moteur";

/** Un tirage qui rend toujours la même suite : le décor est le même à chaque visite. */
const tirage = (g: number) => () => {
  g = (g * 16807) % 2147483647;
  return g / 2147483647;
};

export type Heure = "matin" | "soir" | "nuit";
export const HEURES: Record<Heure, Ambiance> = {
  matin: { soleil: [-0.5, 0.62, 0.72], cSoleil: [1.85, 1.58, 1.18], ciel: [0.36, 0.46, 0.66], sol: [0.36, 0.27, 0.24], brume: [0.42, 0.66, 0.86], densite: 0.017, haut: [0.03, 0.26, 0.68], bas: [0.36, 0.7, 0.94], montee: 3 },
  soir: { soleil: [-0.62, 0.42, 0.66], cSoleil: [2.1, 1.22, 0.72], ciel: [0.32, 0.27, 0.55], sol: [0.36, 0.18, 0.22], brume: [0.62, 0.16, 0.2], densite: 0.02, haut: [0.13, 0.04, 0.34], bas: [1.0, 0.28, 0.1], montee: 2.6 },
  nuit: { soleil: [-0.4, 0.66, 0.7], cSoleil: [0.6, 0.68, 1.05], ciel: [0.17, 0.19, 0.44], sol: [0.16, 0.11, 0.2], brume: [0.05, 0.05, 0.2], densite: 0.022, haut: [0.006, 0.01, 0.07], bas: [0.1, 0.07, 0.3], montee: 2.4 },
};

/** Le premier plan : la corniche, le muret, l'enseigne sans son texte, les cheminées, le pigeonnier. */
export function toit() {
  const m = new Maille();
  const r = tirage(41);
  // La corniche de zinc et sa pierre
  m.peindre("#7ea6ab", { brille: 0.55 }).boite(0, -0.09, 0.02, 16, 0.09, 1.16, 0.05);
  for (let x = -15.4; x < 16; x += 2.2) m.boite(x, 0.012, 0, 0.045, 0.03, 1.12, 0.02);
  m.peindre("#f0dfbd", { brille: 0.15 }).boite(0, -0.36, 0, 16, 0.18, 1.08, 0.06);
  m.peindre("#e2cb9f", { brille: 0.12 }).boite(0, -0.68, -0.1, 16, 0.16, 1.0, 0.05);
  for (let x = -15.6; x < 16; x += 0.62) m.peindre("#f0dfbd", { brille: 0.12 }).boite(x, -0.62, 0.92, 0.16, 0.13, 0.12, 0.04);
  // La façade dessous
  m.peindre("#e7a47c", { brille: 0.08 }).boite(0, -6, -0.3, 16, 5.2, 0.9, 0.02);
  for (let k = 0; k < 12; k++) m.peindre(k % 2 ? "#e9ab84" : "#dd946b", { brille: 0.08 }).boite(0, -1.42 - k * 0.72, 0.62, 16, 0.33, 0.03, 0.02);
  // Le muret : de vraies briques, chacune avec sa teinte
  m.peindre("#8f4a3d", { brille: 0.05 }).boite(0, 0.6, -1.5, 16, 0.62, 0.16, 0.02);
  for (let j = 0; j < 5; j++)
    for (let x = -11.8 + (j % 2) * 0.31; x < 12; x += 0.62) m.peindre(nuance(melange("#cf6e4e", "#b4553f", r()), 0.9 + r() * 0.22), { brille: 0.14 }).boite(x, 0.13 + j * 0.235, -1.36, 0.285, 0.098, 0.07, 0.035);
  m.peindre("#f0dfbd", { brille: 0.2 }).boite(0, 1.29, -1.48, 16, 0.085, 0.3, 0.05);
  // L'enseigne sur ses jambes de fer
  m.peindre("#2b3566", { brille: 0.5 }).boite(0, 3.72, -3.6, 2.35, 0.86, 0.12, 0.1);
  m.peindre("#ffcf5a", { brille: 0.6 }).boite(0, 3.72, -3.56, 2.24, 0.75, 0.1, 0.08);
  m.peindre("#c63a2c", { brille: 0.35 }).boite(0, 3.72, -3.52, 2.13, 0.64, 0.1, 0.07);
  m.peindre("#39406b", { brille: 0.5 });
  for (const x of [-1.9, -0.65, 0.65, 1.9]) m.tube([[x, 2.95, -3.7], [x, -1, -3.7]], 0.055, 6).tube([[x, 2.95, -3.7], [x + (x > 0 ? -1.1 : 1.1), 0.4, -3.75]], 0.035, 6).tube([[x, 3.3, -3.7], [x, 0, -5.2]], 0.04, 6);
  // La cheminée et ses pots
  const cheminee = (x: number, z: number, h: number, l: number) => {
    m.peindre("#c25f47", { brille: 0.1 }).boite(x, h / 2 - 1, z, l, h / 2 + 1, 0.42, 0.04);
    for (let j = 0; j < h / 0.24; j++) for (let k = 0; k < Math.round(l / 0.26); k++) if (r() < 0.55) m.peindre(nuance("#cc6a4d", 0.86 + r() * 0.3), { brille: 0.12 }).boite(x - l + 0.27 + k * 0.52 + (j % 2) * 0.12, 0.2 + j * 0.24, z + 0.42, 0.22, 0.09, 0.04, 0.02);
    m.peindre("#f0dfbd").boite(x, h + 0.06, z, l + 0.12, 0.1, 0.54, 0.05);
    for (let k = 0; k < Math.round(l * 2.4); k++) m.peindre(k % 2 ? "#e08a55" : "#d9774a", { brille: 0.25 }).tour(x - l + 0.3 + k * 0.46, h + 0.12, z, [[0.17, 0], [0.13, 0.12], [0.13, 0.5], [0.18, 0.56], [0.18, 0.66], [0.1, 0.68], [0.08, 0.4]], 14);
  };
  cheminee(-4.7, -3.2, 3.1, 0.85);
  cheminee(9.6, -4.4, 2.7, 1.1);
  // L'antenne, avec un nid : quelqu'un vole, au moins
  m.peindre("#565d86", { brille: 0.6 }).tube([[-6.9, -1, -3.4], [-6.9, 4.9, -3.4]], 0.05, 6);
  for (const [y, l] of [[4.7, 0.9], [4.35, 0.75], [4.0, 0.6]]) m.tube([[-6.9 - l, y, -3.4], [-6.9 + l, y, -3.4]], 0.032, 6);
  // Le pigeonnier : une cabane de bois sur pilotis, trois trous, un toit rouge
  m.peindre("#8a5a3a", { brille: 0.15 });
  for (const x of [4.25, 6.15]) m.boite(x, 0.5, -3.1, 0.1, 1.6, 0.1, 0.03);
  for (let k = 0; k < 7; k++) m.peindre(nuance("#4aa08a", 0.92 + (k % 3) * 0.07), { brille: 0.2 }).boite(5.2, 1.9 + k * 0.3, -3.1, 1.22, 0.145, 0.7, 0.04);
  m.peindre("#3a7f70").boite(5.2, 1.66, -3.0, 1.34, 0.09, 0.9, 0.04);
  for (const [x, y] of [[4.55, 3.15], [5.2, 3.15], [5.85, 3.15], [4.55, 2.4], [5.2, 2.4], [5.85, 2.4]]) {
    m.poser(x, y, -2.42, { rx: Math.PI / 2 }, () => m.peindre("#fbeccb", { brille: 0.3 }).tour(0, 0, 0, [[0.2, 0], [0.27, 0.01], [0.27, 0.07], [0.2, 0.08]], 20));
    m.peindre("#1b1a33", { brille: 0.05 }).boule(x, y, -2.42, 0.21, 0.21, 0.03, 18);
    m.peindre("#c98f5d").boite(x, y - 0.3, -2.3, 0.2, 0.025, 0.16, 0.01, "");
  }
  for (const c of [-1, 1]) m.poser(5.2, 4.28, -3.1, { rz: c * -0.55 }, () => { for (let k = 0; k < 4; k++) m.peindre(k % 2 ? "#d8463a" : "#c23a30", { brille: 0.25 }).boite(c * (0.22 + k * 0.38), 0.06 - k * 0.02, 0, 0.22, 0.07, 0.95, 0.04); });
  m.peindre("#4aa08a", { brille: 0.2 }).boite(5.2, 4.0, -3.0, 0.72, 0.2, 0.55, 0.03);
  // La boîte aux lettres rouge
  m.peindre("#39406b", { brille: 0.4 }).boite(3.15, 0.35, -0.62, 0.07, 0.36, 0.07, 0.03, "");
  m.peindre("#d8392b", { brille: 0.55 }).boite(3.15, 1.02, -0.62, 0.42, 0.46, 0.3, 0.12, "").boite(3.15, 1.5, -0.6, 0.47, 0.07, 0.36, 0.05, "");
  m.peindre("#3a0f12", { brille: 0.2 }).boite(3.15, 1.24, -0.32, 0.26, 0.035, 0.02, 0.01);
  m.peindre("#ffe9bd", { brille: 0.3 }).boite(3.15, 0.92, -0.31, 0.2, 0.13, 0.02, 0.01);
  m.peindre("#c63a2c").tube([[2.98, 1.02, -0.285], [3.15, 0.92, -0.28], [3.32, 1.02, -0.285]], 0.012, 5);
  // Un pot de fleurs, un arrosoir oublié
  m.peindre("#d9774a", { brille: 0.2 }).tour(-3.05, 0, -0.55, [[0.24, 0], [0.33, 0.42], [0.37, 0.42], [0.37, 0.52], [0.3, 0.52], [0.28, 0.44]], 20);
  for (let k = 0; k < 11; k++) {
    const a = k * 2.4;
    const d = 0.05 + (k % 4) * 0.055;
    const h = 0.75 + (k % 3) * 0.16;
    m.peindre("#4f9a58", { brille: 0.2 }).tube([[-3.05, 0.45, -0.55], [-3.05 + Math.cos(a) * d * 2.2, h, -0.55 + Math.sin(a) * d * 1.6]], 0.022, 5);
    m.peindre(["#f2557a", "#ffc23d", "#fff2e2"][k % 3], { brille: 0.3 }).boule(-3.05 + Math.cos(a) * d * 2.2, h, -0.55 + Math.sin(a) * d * 1.6, 0.095, 0.08, 0.095, 10);
  }
  return m;
}

/** Les ampoules autour de l'enseigne : elles s'allument la nuit. */
export function ampoules(paire: number, feu: number) {
  const m = new Maille().peindre("#ffe9a8", { braise: feu, brille: 0.8 });
  const n = 18;
  for (let i = 0; i < n; i++) if (i % 2 === paire) for (const y of [4.42, 3.02]) m.boule(-2.18 + (i / (n - 1)) * 4.36, y, -3.42, 0.055, 0.055, 0.055, 8);
  for (let i = 0; i < 5; i++) if (i % 2 === paire) for (const x of [-2.18, 2.18]) m.boule(x, 3.25 + i * 0.235, -3.42, 0.055, 0.055, 0.055, 8);
  return m;
}

/** Les toits au loin, en trois rangs ; `feu` : les fenêtres allumées. */
export function ville(feu: number) {
  const m = new Maille();
  const r = tirage(977);
  const murs = ["#e8a77e", "#e6c08c", "#c98088", "#8fa5cf", "#dcb1a0", "#a9b98f"];
  const toits = ["#6d8fa3", "#b9543f", "#7c6a9b", "#4f7f86"];
  for (const [z, bas, pas] of [[-13, -0.6, 3.6], [-22, 0.4, 4.6], [-36, 1.6, 6.4]])
    for (let x = -Math.abs(z) * 1.15 - 6; x < Math.abs(z) * 1.15 + 6; x += pas * (0.85 + r() * 0.4)) {
      const l = pas * (0.42 + r() * 0.12);
      const h = bas + r() * 2.6;
      m.peindre(murs[Math.floor(r() * murs.length)], { brille: 0.06 }).boite(x, h - 6, z, l, 6, 1.6, 0.08);
      const t = toits[Math.floor(r() * toits.length)];
      const pointu = r() < 0.6;
      if (pointu)
        for (const c of [-1, 1]) {
          const k = 0.75;
          m.peindre(nuance(t, c < 0 ? 1.08 : 0.9), { brille: 0.2 }).poser(x, h + l * 0.62, z, { rz: c * -0.55 }, () => m.boite(c * l * 0.58, -0.08, 0, l * k * 0.86, 0.1, 1.75, 0.04, ""));
        }
      if (pointu) m.peindre(murs[Math.floor(r() * murs.length)]).boite(x, h + l * 0.2, z - 0.1, l * 0.55, l * 0.26, 1.5, 0.04);
      else m.peindre(t, { brille: 0.4 }).boite(x, h + 0.35, z, l * 0.94, 0.4, 1.5, 0.16);
      if (r() < 0.7) m.peindre("#c25f47").boite(x + l * (r() - 0.5), h + l * 0.75, z - 0.4, 0.24, 0.8, 0.24, 0.05);
      for (let j = 0; j < 3; j++)
        for (let i = -1; i <= 1; i++) {
          const oui = r() < 0.5;
          m.peindre(oui ? "#ffd27a" : "#33406f", { braise: oui ? feu : 0, brille: 0.7 }).boite(x + i * l * 0.56, h - 0.75 - j * 1.25, z + 1.6, l * 0.13, 0.36, 0.04, 0.02);
        }
    }
  return m;
}

/** Un nuage de coton. */
export function nuage(graine: number) {
  const m = new Maille().peindre("#fff6ee", { brille: 0.05, braise: 0.12 });
  const r = tirage(graine);
  for (let i = 0; i < 7; i++) {
    const x = (i - 3) * 0.85;
    const t = 1.05 - Math.abs(i - 3) * 0.2 + r() * 0.3;
    m.boule(x, t * 0.35 + r() * 0.2, (r() - 0.5) * 0.8, t * 1.05, t * 0.8, t * 0.8, 16);
  }
  return m;
}
export const NUAGES: { x: number; y: number; z: number; g: number }[] = [
  { x: -14, y: 9.5, z: -34, g: 5 },
  { x: 3, y: 12.5, z: -42, g: 91 },
  { x: 17, y: 8.5, z: -32, g: 33 },
];
export const ENSEIGNE: { centre: P3; l: number; h: number } = { centre: [0, 3.72, -3.405], l: 4.1, h: 1.2 };
