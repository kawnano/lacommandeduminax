/** Le campement des fouilles et le désert de l'an 3026 : outils, seaux, tente, cordes, et ce qui dépasse encore de notre époque. */
import { Maille, melange, nuance, type P3 } from "@/components/jeux/ville3d/briques";
import { courbe, coussin, TAU, type P2 } from "./formes";
import { bruit, DEMI, SABLE, type Rectangle } from "./terrain";

const BOIS = "#a8683a";
const FER = "#aeb8c0";
const TOILE = "#efe2c4";
const ROUGE = "#d0382a";

/** Le désert autour du carré : des dunes qui montent au loin. Il s'arrête net au bord de la terre qu'on creuse. */
export const dune = (x: number, z: number) => {
  const d = Math.max(0, Math.max(Math.abs(x), Math.abs(z)) - DEMI);
  const loin = Math.min(1, d / 26);
  const creux = Math.min(1, d / 3);
  return creux * (bruit(x * 0.35 + 7, z * 0.35) - 0.5) * 0.35 + loin * loin * (bruit(x * 0.055 + 2, z * 0.05 + 5) * 9 + bruit(x * 0.13, z * 0.11) * 2.2 - 2.4);
};
export function desert() {
  const m = new Maille().peindre(SABLE, { brille: 0.02 });
  const c: number[] = [];
  for (let i = 0; i <= 8; i++) c.push(-DEMI + (2 * DEMI * i) / 8);
  for (let d = 0.7, x = DEMI; x < 100; d *= 1.19) {
    x += d;
    c.push(x);
    c.unshift(-x);
  }
  const n = c.length;
  const debut = m.n;
  for (const z of c)
    for (const x of c) {
      const e = 0.2;
      const N = [dune(x - e, z) - dune(x + e, z), 2 * e, dune(x, z - e) - dune(x, z + e)];
      const l = Math.hypot(...N);
      const bord = Math.max(Math.abs(x), Math.abs(z)) <= DEMI + 0.01;
      m.peindre(bord ? SABLE : melange(SABLE, "#b87545", bruit(x * 0.2, z * 0.2) * 0.5), { brille: 0.02 }).som(x, dune(x, z), z, N[0] / l, N[1] / l, N[2] / l);
    }
  for (let j = 0; j < n - 1; j++)
    for (let i = 0; i < n - 1; i++) {
      const dans = (k: number) => c[k] > -DEMI - 0.01 && c[k + 1] < DEMI + 0.01;
      if (dans(i) && dans(j)) continue;
      const a = debut + j * n + i;
      m.quad(a, a + n, a + n + 1, a + 1);
    }
  return m;
}

/** Les piquets et la corde autour du carré. */
export function cordage({ a, b }: Rectangle) {
  const m = new Maille();
  const coins: [number, number][] = [[-a, -b], [0, -b], [a, -b], [a, 0], [a, b], [0, b], [-a, b], [-a, 0]];
  const H = 0.46;
  for (const [x, z] of coins) {
    m.poser(x * 1.02, 0, z * 1.02, { rx: Math.sin(x * 3 + z) * 0.08, rz: Math.cos(x + z * 2) * 0.08 }, () => {
      m.peindre(BOIS, { brille: 0.25 }).tour(0, 0, 0, [[0.07, -0.3], [0.075, H - 0.02], [0.095, H], [0.095, H + 0.05], [0.06, H + 0.09], [0, H + 0.09]], 10);
      m.peindre("#f3ead2", { brille: 0.2 }).tour(0, H - 0.14, 0, [[0.08, 0], [0.1, 0.02], [0.1, 0.08], [0.08, 0.1]], 10);
    });
  }
  coins.forEach(([x, z], i) => {
    const [u, v] = coins[(i + 1) % coins.length];
    m.peindre("#f6ecd3", { brille: 0.15 }).tube(Array.from({ length: 11 }, (_, k) => {
      const t = k / 10;
      return [(x + (u - x) * t) * 1.02, H - 0.09 - Math.sin(t * Math.PI) * 0.11, (z + (v - z) * t) * 1.02];
    }), 0.028, 6);
  });
  return m;
}

/** Un chevalet de repérage : son numéro est écrit dessus. */
export function chevalet() {
  const m = new Maille().peindre("#f0b429", { brille: 0.5 });
  m.poser(0, 0, 0, { rx: -0.35 }, () => m.boite(0, 0.22, 0.05, 0.2, 0.24, 0.02, 0, ""));
  m.poser(0, 0, -0.2, { rx: 0.35 }, () => m.boite(0, 0.22, 0, 0.2, 0.24, 0.02, 0, ""));
  return m;
}

export function truelle() {
  const f = new Maille();
  f.poser(0, 0.55, 0, {}, () => coussin(f.peindre("#c3ccd3", { brille: 1 }), courbe([[0, 0], [0.2, 0.34], [0.3, 0.72], [0.22, 0.9], [0, 0.94], [-0.22, 0.9], [-0.3, 0.72], [-0.2, 0.34]], 4, true).map(([x, y]): P2 => [x, y - 0.55]), 0.035, { plat: 0.4, anneaux: 5 }));
  f.peindre(FER, { brille: 1 }).tube(courbe([[0, 0.86, 0.02], [0, 1.0, 0.1], [0, 1.12, 0.17], [0, 1.28, 0.17]], 4), 0.045, 8);
  f.poser(0, 1.24, 0.17, {}, () => {
    f.peindre("#e0b04a", { brille: 0.9 }).tour(0, 0, 0, [[0.05, 0], [0.095, 0.01], [0.095, 0.09], [0.08, 0.1]], 14);
    f.peindre(ROUGE, { brille: 0.7 }).tour(0, 0.08, 0, [[0.075, 0], [0.1, 0.08], [0.115, 0.3], [0.1, 0.5], [0.11, 0.62], [0.09, 0.7], [0, 0.73]], 16);
  });
  return f;
}

export function pinceau() {
  const m = new Maille();
  const poils = (u: number, v: number): P3 => {
    const a = -u * TAU;
    const l = 0.3 - v * 0.07 + 0.05 * Math.sin(v * Math.PI);
    return [Math.cos(a) * l, v * 0.6, Math.sin(a) * l * 0.42];
  };
  m.peindre("#e9cf9a", { brille: 0.05 }).nappe(poils, 40, 5, (u, v) => nuance("#e6c68a", 0.72 + 0.28 * v + 0.14 * Math.sin(u * TAU * 16) - (v < 0.15 ? 0.12 : 0)));
  m.peindre("#a9814a", { brille: 0 }).boule(0, 0.02, 0, 0.28, 0.05, 0.115, 16);
  m.peindre("#d5a540", { brille: 1 }).nappe((u, v) => [Math.cos(-u * TAU) * (0.25 - v * 0.02), 0.56 + v * 0.2, Math.sin(-u * TAU) * (0.115 + v * 0.01)], 28, 2);
  m.peindre(ROUGE, { brille: 0.7 }).nappe((u, v) => {
    const k = [0.23, 0.2, 0.12, 0.09, 0.1, 0.115, 0.09, 0.001][Math.round(v * 7)] ?? 0.001;
    return [Math.cos(-u * TAU) * k, 0.76 + v * 1.05, Math.sin(-u * TAU) * Math.min(k, 0.105)];
  }, 20, 7);
  return m;
}

/** Un seau de chantier, plein de terre. */
export function seau(couleur: string) {
  const m = new Maille();
  m.peindre(couleur, { brille: 0.6 }).tour(0, 0, 0, [[0, 0], [0.34, 0], [0.37, 0.03], [0.47, 0.72], [0.53, 0.74], [0.54, 0.8], [0.5, 0.82], [0.46, 0.78], [0.44, 0.66]], 28);
  m.peindre(nuance(couleur, 0.75), { brille: 0.5 }).tour(0, 0.3, 0, [[0.4, 0], [0.425, 0.02], [0.43, 0.07], [0.415, 0.09]], 28);
  m.peindre("#b0703a", { brille: 0 }).tour(0, 0.6, 0, [[0.46, 0.05], [0.36, 0.13], [0.2, 0.22], [0.06, 0.26], [0, 0.26]], 18);
  m.peindre(FER, { brille: 1 }).tube(Array.from({ length: 13 }, (_, i) => {
    const a = (i / 12) * Math.PI;
    return [Math.cos(a) * 0.52, 0.76 - Math.sin(a) * 0.2, Math.sin(a) * 0.5];
  }), 0.024, 6);
  return m;
}
export function tamis() {
  const m = new Maille();
  m.peindre(BOIS, { brille: 0.3 }).tour(0, 0, 0, [[0.72, 0], [0.78, 0.01], [0.8, 0.26], [0.72, 0.28], [0.7, 0.26], [0.7, 0.02]], 30);
  m.peindre("#8a939a", { brille: 0.6 });
  for (let i = -5; i <= 5; i++) {
    const l = Math.sqrt(0.7 ** 2 - (i * 0.12) ** 2);
    m.boite(i * 0.12, 0.08, 0, 0.012, 0.012, l, 0, "").boite(0, 0.08, i * 0.12, l, 0.012, 0.012, 0, "");
  }
  m.peindre("#a2632f", { brille: 0 }).boule(0.2, 0.12, 0.1, 0.26, 0.1, 0.22, 10).boule(-0.2, 0.1, -0.16, 0.16, 0.07, 0.14, 8);
  return m;
}
export function caisse() {
  const m = new Maille();
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) m.peindre(nuance("#c28a50", 0.92 + ((i * 7) % 3) * 0.06), { brille: 0.2 }).boite(0, 0.14 + i * 0.22, s * 0.5, 0.72, 0.1, 0.055, 0.03, "").boite(s * 0.72, 0.14 + i * 0.22, 0, 0.055, 0.1, 0.5, 0.03, "");
  m.peindre("#8d5a2e", { brille: 0.25 });
  for (const x of [-1, 1]) for (const z of [-1, 1]) m.boite(x * 0.7, 0.45, z * 0.48, 0.1, 0.47, 0.1, 0.03, "");
  m.peindre("#e5c069", { brille: 0.05 });
  for (let i = 0; i < 16; i++) m.poser(Math.sin(i * 4.1) * 0.5, 0.86, Math.cos(i * 2.7) * 0.32, { rz: Math.sin(i * 3) * 0.6, ry: i }, () => m.tube([[-0.24, 0, 0], [0, 0.06, 0], [0.24, 0, 0]], 0.02, 4));
  m.peindre("#8d5a2e", { brille: 0.05 }).boite(0, 0.74, 0, 0.64, 0.03, 0.42, 0, "");
  return m;
}
/** La tente de toile, ouverte devant. */
export function tente() {
  const m = new Maille();
  const [L, H, P] = [2.1, 2.7, 2.2];
  const pan = (s: number, dos: number) => (u: number, v: number): P3 => {
    const x = s * (L * (1 - v) + 0.02);
    return [x + s * dos, v * H - Math.sin(v * Math.PI) * 0.16 * (0.5 + 0.5 * Math.sin(u * Math.PI)), (s * dos >= 0 ? 0.5 - u : u - 0.5) * 2 * P * s];
  };
  for (const s of [-1, 1]) {
    const c = (u: number) => (Math.floor(u * 7) % 2 ? "#cf5a3a" : TOILE);
    m.peindre(TOILE, { brille: 0.05 }).nappe(pan(s, 0.03), 28, 6, c);
    m.peindre("#b99f72", { brille: 0.02, ao: 0.7 }).nappe(pan(s, -0.03), 14, 6);
  }
  // Le fond, et les deux rabats de l'entrée.
  m.peindre("#c9ae7e", { brille: 0.03, ao: 0.6 }).nappe((u, v) => [(u - 0.5) * 2 * L * (1 - v), v * H, -P + 0.05], 8, 6);
  for (const s of [-1, 1]) m.peindre(TOILE, { brille: 0.05 }).nappe((u, v) => {
    const large = 0.62 * (1 - v) + 0.02;
    const x = s * (L * (1 - v) - large * (s > 0 ? 1 - u : u));
    return [x, v * H, P + 0.04 + (s > 0 ? 1 - u : u) * 0.3 * (1 - v)];
  }, 6, 6);
  m.peindre(BOIS, { brille: 0.3 });
  for (const z of [-P, P]) m.tube([[0, 0, z], [0, H + 0.25, z]], 0.06, 8).boule(0, H + 0.28, z, 0.1);
  m.tube([[0, H, -P - 0.2], [0, H, P + 0.2]], 0.05, 8);
  m.peindre(ROUGE, { brille: 0.3 }).nappe((u, v) => [u * 0.62, H + 0.28 + 0.5 - v * 0.34 * (1 - u) - u * 0.17 + 0.0, P + Math.sin(u * 4) * 0.07], 8, 2).nappe((u, v) => [(1 - u) * 0.62, H + 0.28 + 0.5 - v * 0.34 * u - (1 - u) * 0.17, P + Math.sin((1 - u) * 4) * 0.07 - 0.01], 8, 2);
  m.peindre(BOIS, { brille: 0.3 }).tube([[0, H + 0.2, P], [0, H + 0.85, P]], 0.035, 6);
  return m;
}
export function pancarte() {
  const m = new Maille();
  m.peindre("#8d5a2e", { brille: 0.2 });
  for (const x of [-0.95, 0.95]) m.boite(x, 0.7, -0.08, 0.075, 1.0, 0.06, 0.03, "");
  for (let i = 0; i < 3; i++) m.peindre(nuance("#c9914f", [1, 0.94, 1.04][i]), { brille: 0.2 }).poser(0, 1.05 + i * 0.36, 0, { rz: [0.01, -0.012, 0.006][i] }, () => m.boite(0, 0, 0, 1.42 - (i % 2) * 0.07, 0.17, 0.05, 0.03, ""));
  return m;
}
/** Une pierre, prise dans la terre. */
export function caillou(k: number) {
  const m = new Maille().peindre(["#a08a72", "#b79a78", "#8a7664"][k % 3], { brille: 0.1 });
  const [a, b, c] = [0.17 + (k % 3) * 0.03, 0.12, 0.14 + (k % 2) * 0.04];
  return m.nappe((u, v) => {
    const o = -u * TAU;
    const h = (0.001 + v * 0.998 - 0.5) * Math.PI;
    const r = 0.85 + bruit(Math.cos(o) * 1.6 + k * 5, Math.sin(o) * 1.6 + Math.sin(h) * 1.4) * 0.4;
    return [Math.cos(o) * Math.cos(h) * a * r, Math.sin(h) * b * r, Math.sin(o) * Math.cos(h) * c * r];
  }, 12, 8);
}

// --- Ce qui dépasse encore de notre époque ---
export function vieuxBus() {
  const m = new Maille();
  const C = "#c8513a";
  m.peindre(C, { brille: 0.3 }).boite(0, 1.6, 0, 4.6, 1.5, 1.35, 0.35, "");
  m.peindre("#efdfba", { brille: 0.2 }).boite(0, 2.95, 0, 4.5, 0.3, 1.28, 0.28, "").boite(0, 0.85, 0, 4.64, 0.12, 1.38, 0.05, "");
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) m.peindre("#2b2a33", { brille: 0.8 }).boite(-3.7 + i * 1.45, 2.05, s * 1.34, 0.58, 0.5, 0.04, 0, "");
  m.peindre("#2b2a33", { brille: 0.8 }).boite(4.58, 2.05, 0, 0.05, 0.6, 1.05, 0, "");
  m.peindre("#f4d774", { brille: 0.9 }).boule(4.62, 1.1, 0.85, 0.12, 0.2, 0.2).boule(4.62, 1.1, -0.85, 0.12, 0.2, 0.2);
  return m;
}
export function lampadaire() {
  const m = new Maille().peindre("#4d5a55", { brille: 0.4 });
  m.tube(courbe([[0, -1, 0], [0, 3, 0], [0, 5.4, 0], [0.4, 6.4, 0], [1.4, 6.7, 0]], 5), 0.13, 8).boite(1.9, 6.62, 0, 0.6, 0.12, 0.22, 0.08, "");
  return m.peindre("#fff0b8", { brille: 0.5 }).boite(1.95, 6.48, 0, 0.45, 0.05, 0.16, 0, "");
}
export function but() {
  const m = new Maille().peindre("#f4efe2", { brille: 0.4 });
  m.tube([[-3, -1, 0], [-3, 2.4, 0], [3, 2.4, 0], [3, -1, 0]], 0.13, 8);
  m.peindre("#e6dcc4", { brille: 0 });
  for (let i = 1; i < 12; i++) m.tube([[-3 + i * 0.5, 2.4, 0], [-3 + i * 0.5, 0.4, -1.4]], 0.022, 4);
  for (let i = 1; i < 6; i++) m.tube([[-3, 2.4 - i * 0.36, -i * 0.25], [3, 2.4 - i * 0.36, -i * 0.25]], 0.022, 4);
  return m;
}
/** Un téléphone géant, planté comme un monolithe. Personne ne sait. */
export function monolithe() {
  const m = new Maille();
  m.peindre("#26262e", { brille: 0.8 }).boite(0, 4, 0, 2.1, 4.4, 0.3, 0.3, "");
  m.peindre("#4b566b", { brille: 1 }).boite(0, 4, 0.3, 1.9, 4.1, 0.03, 0, "");
  m.peindre("#c9d3e2", { brille: 0.4 }).tube([[-1.7, 6.9, 0.35], [-0.6, 5.9, 0.35], [-0.9, 5.2, 0.35], [0.5, 4.3, 0.35], [0.3, 3.4, 0.35], [1.7, 2.6, 0.35]], 0.035, 4).tube([[-0.6, 5.9, 0.35], [1.2, 6.6, 0.35]], 0.03, 4).tube([[0.5, 4.3, 0.35], [-1.6, 3.4, 0.35]], 0.03, 4);
  return m;
}
