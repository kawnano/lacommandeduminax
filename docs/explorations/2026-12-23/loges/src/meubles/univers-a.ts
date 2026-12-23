/** Les loges venues des jeux : la mine, les toits, la rue, le ring et le stade. */
import type { Meuble } from "../format";
import { hasard, nuance, type Couleur, type P3, type Volume } from "../volume";

const TAU = Math.PI * 2;
const OR = "#f0b63a";
const RUBIS = "#e8274b";
const EMERAUDE = "#1fc46a";
const SAPHIR = "#2f74f0";
const AMETHYSTE = "#9a45e6";

/** Une courbe lissée qui passe par des points, avec des sections qui ne se vrillent jamais (même quand elle monte puis tourne). */
function lien(m: Volume, pts: P3[], r: number | ((u: number) => number), seg = 8, pas = 4): Volume {
  const L: P3[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b, c, d] = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]];
    for (let j = 0; j < pas; j++) {
      const t = j / pas;
      L.push([0, 1, 2].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)) as P3);
    }
  }
  L.push(pts[pts.length - 1]);
  const vec = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const un = (a: number[]) => a.map((q) => q / (Math.hypot(...a) || 1));
  const base = m.n;
  let u: number[] = [];
  L.forEach((p, k) => {
    const [q0, q1] = [L[Math.max(0, k - 1)], L[Math.min(L.length - 1, k + 1)]];
    const d = un([0, 1, 2].map((i) => q1[i] - q0[i]));
    if (!k) u = un(vec(Math.abs(d[1]) > 0.8 ? [1, 0, 0] : [0, 1, 0], d));
    else {
      const e = u[0] * d[0] + u[1] * d[1] + u[2] * d[2];
      u = un(u.map((q, i) => q - e * d[i]));
    }
    const v = vec(d, u);
    const R = typeof r === "function" ? r(k / (L.length - 1)) : r;
    for (let i = 0; i <= seg; i++) {
      const [c, s] = [Math.cos((i / seg) * TAU), Math.sin((i / seg) * TAU)];
      const n = [0, 1, 2].map((j) => u[j] * c + v[j] * s);
      m.som(p[0] + n[0] * R, p[1] + n[1] * R, p[2] + n[2] * R, n[0], n[1], n[2]);
    }
  });
  for (let k = 0; k < L.length - 1; k++)
    for (let i = 0; i < seg; i++) {
      const a = base + k * (seg + 1) + i;
      m.quad(a, a + 1, a + seg + 2, a + seg + 1);
    }
  return m;
}

/** Une face plate (gemme, cristal) : elle se tourne toute seule vers l'extérieur de `centre`. */
function facette(m: Volume, pts: P3[], centre: P3) {
  const [a, b, c] = pts;
  const u = [0, 1, 2].map((i) => b[i] - a[i]);
  const v = [0, 1, 2].map((i) => c[i] - a[i]);
  let n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
  const l = Math.hypot(...n) || 1;
  n = n.map((q) => q / l);
  if (n.reduce((s, q, i) => s + q * (a[i] - centre[i]), 0) < 0) {
    n = n.map((q) => -q);
    pts = [...pts].reverse();
  }
  const s = pts.map((p) => m.som(p[0], p[1], p[2], n[0], n[1], n[2]));
  for (let i = 1; i < s.length - 1; i++) m.tri(s[0], s[i], s[i + 1]);
}

/** Une pierre taillée, table vers le haut : rayon r. */
function gemme(m: Volume, x: number, y: number, z: number, r: number, c: Couleur, { rx = 0, ry = 0, rz = 0, braise = 0.12, n = 8 } = {}) {
  m.poser(x, y, z, { rx, ry, rz }, () => {
    const rond = (R: number, h: number, d: number): P3[] => Array.from({ length: n }, (_, i) => [Math.cos(((i + d) / n) * TAU) * R, h, Math.sin(((i + d) / n) * TAU) * R]);
    const [table, tour] = [rond(r * 0.58, r * 0.42, 0.5), rond(r, 0, 0)];
    const o: P3 = [0, 0, 0];
    m.peindre(nuance(c, 1.25), { brille: 0.95, braise });
    facette(m, table, o);
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      m.peindre(nuance(c, i % 2 ? 1.05 : 1.2), { brille: 0.95, braise });
      facette(m, [table[i], tour[i], tour[j]], o);
      m.peindre(nuance(c, i % 2 ? 0.92 : 0.8), { brille: 0.95, braise });
      facette(m, [table[i], tour[j], table[j]], o);
      m.peindre(nuance(c, i % 2 ? 0.7 : 0.85), { brille: 0.95, braise });
      facette(m, [tour[i], [0, -r * 0.7, 0], tour[j]], o);
    }
  });
}

/** Une pièce d'or posée à plat, penchée comme on veut. */
function piece(m: Volume, x: number, y: number, z: number, r: number, { rx = 0, ry = 0, rz = 0 } = {}, c: Couleur = OR) {
  m.or(c).poser(x, y, z, { rx, ry, rz }, () => {
    m.tour(0, 0, 0, [[r, -r * 0.12], [r, r * 0.12], [r * 0.8, r * 0.16], [r * 0.7, r * 0.06]], 9);
    m.disque(0, r * 0.06, 0, r * 0.71, 1, 9);
  });
}

/** Un tas de pièces : un dôme couvert de pièces penchées dans la pente. */
function tas(m: Volume, x: number, y: number, z: number, R: number, H: number, nb: number, r: number, graine: number, pz = 1) {
  const g = hasard(graine);
  const haut = (q: number) => H * Math.pow(Math.cos((Math.min(1, q) * Math.PI) / 2), 1.15);
  m.or("#d9942a").nappe((u, v) => {
    const q = 1 - v;
    return [x + Math.cos(u * TAU) * q * R, y + haut(q), z - Math.sin(u * TAU) * q * R * pz];
  }, 24, 6);
  for (let i = 0; i < nb; i++) {
    const q = Math.sqrt((i + 0.4) / nb);
    const a = i * 2.39996 + g() * 0.4;
    const pente = Math.atan2(haut(q - 0.08) - haut(Math.min(1, q + 0.08)), 0.16 * R);
    piece(m, x + Math.sin(a) * q * R, y + haut(q) + r * 0.12, z + Math.cos(a) * q * R * pz, r * (0.85 + g() * 0.3), { rx: pente * 0.85 + (g() - 0.5) * 0.7, ry: a + (g() - 0.5) * 0.8 }, nuance(OR, 0.92 + g() * 0.2));
  }
}

/** Une couronne ronde, à pointes perlées. */
function couronne(m: Volume, r: number, h: number, n: number, or: Couleur = OR, pierres: readonly string[] = [RUBIS, SAPHIR, EMERAUDE]) {
  const bord = (u: number) => h * (0.45 + 0.55 * Math.pow(Math.abs(((u * n) % 1) - 0.5) * 2, 1.15));
  const paroi = (R: number, s: number) => (u: number, v: number): P3 => {
    const q = R * (1 + 0.16 * v);
    return [Math.cos(u * TAU) * q, v * bord(u), -s * Math.sin(u * TAU) * q];
  };
  m.or(or).nappe(paroi(r, 1), n * 8, 4);
  m.or(nuance(or, 0.86)).nappe(paroi(r * 0.92, -1), n * 8, 4);
  const crete: P3[] = [];
  for (let i = 0; i <= n * 8; i++) crete.push(paroi(r * 0.96, 1)(i / (n * 8), 1));
  m.or(or).tube(crete, r * 0.055, 6).anneau(0, 0.02, 0, r * 0.98, r * 0.09, { seg: 28, coupe: 8 });
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    m.or(or).boule(Math.cos(a) * r * 1.13, h * 1.04, Math.sin(a) * r * 1.13, r * 0.13, r * 0.13, r * 0.13, 8);
    const b = a + Math.PI / n;
    m.poser(Math.cos(b) * r * 1.02, h * 0.28, Math.sin(b) * r * 1.02, { rx: Math.PI / 2, ry: Math.PI / 2 - b }, () => gemme(m, 0, 0, 0, r * 0.15, pierres[i % pierres.length], { n: 6 }));
  }
}

/** Une tête de gobelin hilare, de 1 de large environ sans les oreilles, face à +z. Toute en `peau` (or, pierre ou vert). */
function gobelin(m: Volume, peau: () => void, dents: Couleur = "#fff3dc") {
  peau();
  m.boule(0, 0, 0, 0.5, 0.42, 0.4, 14);
  for (const s of [-1, 1]) {
    lien(m, [[s * 0.4, 0, -0.02], [s * 0.68, 0.12, -0.04], [s * 0.98, 0.3, -0.06]], (u) => 0.15 * (1 - u * 0.86), 8, 3);
    m.boule(s * 0.24, -0.1, 0.27, 0.16, 0.12, 0.13, 10);
    lien(m, [[s * 0.07, 0.1, 0.4], [s * 0.2, 0.19, 0.36], [s * 0.36, 0.24, 0.27]], 0.05, 6, 3);
  }
  lien(m, [[0, 0.08, 0.36], [0, 0.0, 0.5], [0, -0.09, 0.56]], (u) => 0.07 + 0.045 * u, 8, 3).boule(0, -0.1, 0.55, 0.115, 0.1, 0.1, 10);
  m.laque("#241a14");
  for (const s of [-1, 1]) m.boule(s * 0.19, 0.08, 0.355, 0.06, 0.06, 0.04, 8);
  lien(m, [[-0.27, -0.16, 0.34], [-0.12, -0.25, 0.36], [0.12, -0.25, 0.36], [0.27, -0.16, 0.34]], 0.038, 6, 3);
  m.laque(dents);
  for (const s of [-1, 1]) m.boule(s * 0.16, -0.19, 0.375, 0.035, 0.065, 0.03, 6);
}

/** Une pierre brute : un bloc très rond, tourné de travers. */
function caillou(m: Volume, x: number, y: number, z: number, r: number, c: Couleur, tour = 0, plat = 0.75) {
  m.peindre(c, { brille: 0.22 }).poser(x, y, z, { rx: 0.2 * Math.sin(tour * 3), ry: tour, rz: 0.25 * Math.cos(tour * 2) }, () => void m.bloc(0, 0, 0, r, r * plat, r * 0.86, r * 0.5, { seg: 2 }));
}

/** Un cristal à six pans, taillé en pointe : son pied, sa direction, son rayon, sa longueur. */
function cristal(m: Volume, x: number, y: number, z: number, { rx = 0, ry = 0, rz = 0 }: { rx?: number; ry?: number; rz?: number }, r: number, h: number, c: Couleur, braise = 0.4) {
  m.poser(x, y, z, { rx, ry, rz }, () => {
    const rond = (R: number, k: number): P3[] => Array.from({ length: 6 }, (_, i) => [Math.cos((i / 6) * TAU) * R, k, Math.sin((i / 6) * TAU) * R]);
    const [A, B, C] = [rond(r * 0.72, 0), rond(r, h * 0.68), rond(r * 0.14, h)];
    const o: P3 = [0, h * 0.4, 0];
    for (let i = 0; i < 6; i++) {
      const j = (i + 1) % 6;
      m.peindre(nuance(c, [0.72, 1.12, 0.88, 1.22, 0.8, 1][i]), { brille: 0.95, braise });
      facette(m, [A[i], B[i], B[j], A[j]], o);
      m.peindre(nuance(c, [1.3, 1, 1.45, 0.95, 1.2, 1.1][i]), { brille: 0.95, braise });
      facette(m, [B[i], C[i], C[j], B[j]], o);
    }
    m.peindre(nuance(c, 1.5), { brille: 0.95, braise });
    facette(m, C, o);
  });
}

/** Une ouverture qui dépasse un peu puis se pose. */
const ressort = (t: number) => 1 - Math.exp(-5 * t) * Math.cos(8 * t);

/** Une pioche debout, centrée : le fer en haut. */
function pioche(m: Volume, bois: Couleur, poignee: Couleur, fer: Couleur) {
  m.bois(bois).baton([0, -0.46, 0], [0, 0.42, 0], 0.036, 10, 0.03);
  m.peindre(poignee, { brille: 0.5 }).fut(0, -0.5, 0, 0.05, 0.27, 0.02, 14, 0.046);
  for (const y of [-0.43, -0.37, -0.31]) m.peindre(nuance(poignee, 0.75), { brille: 0.5 }).anneau(0, y, 0, 0.047, 0.01, { seg: 14, coupe: 5 });
  lien(m.acier(fer), [[-0.4, 0.2, 0], [-0.24, 0.34, 0], [0, 0.4, 0], [0.24, 0.34, 0], [0.4, 0.2, 0]], (u) => 0.012 + 0.052 * Math.pow(Math.sin(u * Math.PI), 0.7), 10, 5);
  m.acier(nuance(fer, 0.75)).bloc(0, 0.4, 0, 0.075, 0.075, 0.07, 0.03);
  m.or().boule(0, 0.4, 0.072, 0.024, 0.024, 0.016, 8);
}

const MINE: readonly Meuble[] = [
  {
    id: "wagonnet",
    nom: "Wagonnet",
    rayon: "assises",
    univers: "mine",
    pose: "sol",
    l: 1.25,
    p: 1.5,
    h: 0.95,
    geste: "asseoir",
    places: [{ x: 0, y: 0.5, z: 0.08 }],
    couleurs: [["#b06a35", "#5d6b7c", "#d8343f", "#f0b63a"], ["#3f8f8a", "#4b4f5e", "#f3b13c", "#f0b63a"], ["#7a55b0", "#5d6b7c", "#4fc27a", "#f0b63a"], ["#c8443a", "#454a58", "#f2e2c0", "#f0b63a"]],
    corps(m, [a, fer, tissu, or]) {
      // les traverses et les rails
      for (const [i, z] of [-0.57, -0.19, 0.19, 0.57].entries()) m.bois(nuance("#7a4a2a", 0.9 + (i % 2) * 0.22)).poser(0, 0.04, z, { ry: (i % 2 ? 1 : -1) * 0.04 }, () => void m.bloc(0, 0, 0, 0.6, 0.04, 0.085, 0.03, { seg: 1 }));
      for (const s of [-1, 1]) {
        m.acier("#aab4c0").bloc(s * 0.44, 0.135, 0, 0.032, 0.022, 0.74, 0.015, { seg: 1 });
        m.acier("#7f8a98").bloc(s * 0.44, 0.095, 0, 0.018, 0.03, 0.73, 0.01, { seg: 1 });
      }
      // les roues, à boudin, moyeu doré
      for (const z of [-0.29, 0.29]) {
        m.acier(nuance(fer, 0.7)).baton([-0.44, 0.3, z], [0.44, 0.3, z], 0.035, 8);
        for (const s of [-1, 1])
          m.poser(s * 0.44, 0.3, z, { rz: (-s * Math.PI) / 2 }, () => {
            m.acier(fer).tour(0, 0, 0, [[0.15, -0.04], [0.15, 0.025], [0.135, 0.042], [0.115, 0.04], [0.112, 0.02]], 18);
            m.acier(nuance(fer, 0.8)).tour(0, 0, 0, [[0.17, -0.06], [0.182, -0.045], [0.18, -0.03], [0.15, -0.022]], 18).disque(0, -0.06, 0, 0.17, -1, 16);
            m.acier(nuance(fer, 0.55)).disque(0, 0.02, 0, 0.115, 1, 16);
            m.acier(nuance(fer, 1.2));
            for (let i = 0; i < 5; i++) m.tube([[0, 0.03, 0], [Math.cos((i / 5) * TAU) * 0.12, 0.03, Math.sin((i / 5) * TAU) * 0.12]], 0.018, 6);
            m.or(or).boule(0, 0.045, 0, 0.045, 0.03, 0.045, 10);
          });
      }
      // la caisse évasée, en grosses planches
      m.acier(nuance(fer, 0.8)).bloc(0, 0.33, 0, 0.33, 0.045, 0.46, 0.03);
      const [bx, bz, dx, dz, H] = [0.34, 0.44, 0.13, 0.13, 0.5];
      for (let i = 0; i < 3; i++) {
        const t = (i + 0.5) / 3;
        const y = 0.36 + H * t;
        for (const s of [-1, 1]) {
          m.bois(nuance(a, [0.84, 1.06, 0.95][i])).poser(s * (bx + dx * t), y, 0, { rz: -s * Math.atan(dx / H) }, () => void m.bloc(0, 0, 0, 0.038, 0.088, bz + dz * t, 0.026, { seg: 1 }));
          m.bois(nuance(a, [0.9, 0.82, 1.04][(i + (s > 0 ? 1 : 0)) % 3])).poser(0, y, s * (bz + dz * t), { rx: s * Math.atan(dz / H) }, () => void m.bloc(0, 0, 0, bx + dx * t + 0.03, 0.088, 0.038, 0.026, { seg: 1 }));
        }
      }
      const coin = (t: number, x: number, z: number, e = 0): P3 => [x * (bx + dx * t + e), 0.36 + H * t, z * (bz + dz * t + e)];
      m.acier(fer);
      for (const x of [-1, 1]) for (const z of [-1, 1]) m.baton(coin(-0.02, x, z), coin(1, x, z), 0.055, 8);
for (const [x, z, X, Z] of [[-1, -1, 1, -1], [1, -1, 1, 1], [1, 1, -1, 1], [-1, 1, -1, -1]]) m.tube([coin(1, x, z), coin(1, X, Z)], 0.047, 10);
      m.or(or);
      for (const x of [-1, 1]) for (const z of [-1, 1]) for (const t of [0.2, 0.55, 0.86]) m.boule(...coin(t, x, z, 0.038), 0.022, 0.022, 0.022, 6);
      // l'assise, et le butin du fond
      m.tissu(tissu).coussin(0, 0.43, 0.07, 0.34, 0.1, 0.36, 0.04);
      m.or(or).boule(0, 0.555, 0.07, 0.03, 0.015, 0.03, 8);
      tas(m, 0, 0.44, -0.33, 0.33, 0.3, 26, 0.062, 5, 0.4);
      gemme(m, -0.2, 0.7, -0.33, 0.085, RUBIS, { rz: 0.5, rx: 0.5 });
      gemme(m, 0.17, 0.71, -0.35, 0.07, EMERAUDE, { rz: -0.4, rx: 0.6 });
      // le phare, à l'avant, et le frein à main
      m.poser(0, 0.62, 0.55, { rx: Math.PI / 2 - 0.02 }, () => {
        m.or(or).tour(0, 0, 0, [[0.08, -0.03], [0.09, 0.05], [0.125, 0.085], [0.128, 0.1], [0.105, 0.105], [0.1, 0.09]], 20);
        m.lueur("#ffe6a0", 0.8).boule(0, 0.08, 0, 0.1, 0.04, 0.1, 14);
      });
      m.acier(nuance(fer, 1.1)).baton([0.53, 0.36, 0.0], [0.6, 0.86, -0.13], 0.02, 8);
      m.laque("#e23a34").boule(0.604, 0.89, -0.137, 0.052, 0.058, 0.052, 12);
    },
  },
  {
    id: "coffre",
    nom: "Coffre au trésor",
    rayon: "deco",
    univers: "mine",
    pose: "sol",
    l: 1.15,
    p: 0.85,
    h: 0.8,
    geste: "fouiller",
    places: [{ x: 0, y: 0, z: 0.8, ry: Math.PI }],
    couleurs: [["#a4582c", "#f0b63a", "#b3203c"], ["#2f8078", "#f0b63a", "#e8a23a"], ["#6b4bb0", "#f6cf6a", "#2fa36a"], ["#454f66", "#d9e0e6", "#d8343f"]],
    corps(m, [a, or]) {
      for (let i = 0; i < 3; i++) m.bois(nuance(a, [0.82, 1.05, 0.93][i])).bloc(0, 0.115 + i * 0.13, 0, 0.5, 0.067, 0.32, 0.03, { seg: 1 });
      m.or(or);
      for (const s of [-1, 1]) {
        m.bloc(s * 0.33, 0.25, 0, 0.055, 0.215, 0.345, 0.025, { seg: 1 });
        for (const z of [-1, 1]) {
          m.baton([s * 0.5, 0.07, z * 0.32], [s * 0.5, 0.43, z * 0.32], 0.045, 10);
          m.boule(s * 0.5, 0.05, z * 0.32, 0.075, 0.05, 0.075, 12);
          for (const y of [0.12, 0.25, 0.38]) m.boule(s * 0.33, y, z * 0.35, 0.022, 0.022, 0.014, 6);
        }
        // les poignées des côtés
        lien(m, [[s * 0.52, 0.32, -0.12], [s * 0.6, 0.26, -0.1], [s * 0.615, 0.22, 0], [s * 0.6, 0.26, 0.1], [s * 0.52, 0.32, 0.12]], 0.024, 8, 4);
      }
      for (const z of [-1, 1]) m.bloc(0, 0.445, z * 0.305, 0.51, 0.03, 0.04, 0.02, { seg: 1 });
      for (const s of [-1, 1]) m.bloc(s * 0.485, 0.445, 0, 0.04, 0.03, 0.3, 0.02, { seg: 1 });
      // le butin
      m.or("#d9942a").bloc(0, 0.43, 0, 0.46, 0.03, 0.28, 0.02, { seg: 1 });
      tas(m, 0, 0.43, 0, 0.45, 0.19, 34, 0.068, 8, 0.58);
      for (const [x, z] of [[-0.4, 0.21], [0.4, 0.2], [0.39, -0.2], [-0.39, -0.21], [-0.27, 0.23], [0.27, 0.22]]) piece(m, x, 0.475, z, 0.066, { rx: 0.18, ry: x * 9 + z });
      gemme(m, -0.18, 0.6, 0.1, 0.085, RUBIS, { rx: 0.5, rz: 0.3 });
      gemme(m, 0.2, 0.58, 0.12, 0.08, SAPHIR, { rx: 0.6, rz: -0.4 });
      gemme(m, 0.02, 0.6, -0.06, 0.07, EMERAUDE, { rx: 0.2 });
      // la serrure : un gobelin qui garde l'or, la bouche en trou de serrure
      m.poser(0, 0.3, 0.33, { e: 0.27 }, () => gobelin(m, () => void m.or(nuance(or, 1.08))));
    },
    parties: [
      {
        id: "couvercle",
        pivot: [0, 0.475, -0.32],
        faire(m, [a, or, doublure]) {
          const D = (r: number): [number, number][] => {
            const c: [number, number][] = [[-0.3 - r, 0], [0.3 + r, 0]];
            for (let i = 0; i <= 14; i++) c.push([Math.cos((i / 14) * Math.PI) * (0.3 + r), 0.03 + Math.sin((i / 14) * Math.PI) * (0.23 + r)]);
            return c;
          };
          for (let i = 0; i < 6; i++) {
            const t = ((i + 0.5) / 6) * Math.PI;
            m.bois(nuance(a, [0.84, 1.04, 0.92][i % 3])).poser(0, 0.03 + Math.sin(t) * 0.225, 0.32 - Math.cos(t) * 0.295, { rx: Math.atan2(-Math.cos(t) * 0.8, Math.sin(t)) }, () => void m.bloc(0, 0, 0, 0.48, 0.035, 0.083, 0.028, { seg: 1 }));
          }
          for (const s of [-1, 1]) {
            m.bois(nuance(a, 0.9)).poser(s * 0.46, 0, 0.32, { ry: Math.PI / 2 }, () => void m.plaque(D(0), 0, 0, 0, 0.06, 0.015));
            m.or(or).poser(s * 0.33, 0, 0.32, { ry: Math.PI / 2 }, () => void m.plaque(D(0.045), 0, 0, 0, 0.11, 0.025));
            const arc: P3[] = [];
            for (let i = 0; i <= 14; i++) arc.push([s * 0.49, 0.03 + Math.sin((i / 14) * Math.PI) * 0.245, 0.32 + Math.cos((i / 14) * Math.PI) * 0.315]);
            m.tube(arc, 0.04, 8);
          }
          m.or(or).bloc(0, 0.02, 0.63, 0.51, 0.03, 0.03, 0.02, { seg: 1 }).bloc(0, 0.02, 0.02, 0.51, 0.03, 0.03, 0.02, { seg: 1 });
          m.bloc(0, 0.0, 0.665, 0.07, 0.075, 0.025, 0.02);
          // la doublure capitonnée, avec ses clous
          m.tissu(doublure).bloc(0, 0.03, 0.32, 0.46, 0.035, 0.28, 0.03, { seg: 1, gonfle: -0.03, coupe: 4 });
          m.or(or);
          for (const x of [-0.18, 0, 0.18]) for (const z of [0.2, 0.44]) m.boule(x, -0.002, z, 0.02, 0.014, 0.02, 6);
        },
        bouger: (e) => ({ rx: e.occupe ? -1.9 * ressort(e.depuis) : 0 }),
      },
    ],
  },
  {
    id: "lanterne-mine",
    nom: "Lanterne de mineur",
    rayon: "lumieres",
    univers: "mine",
    pose: "objet",
    l: 0.34,
    p: 0.34,
    h: 0.62,
    allume: true,
    lampe: { x: 0, y: 0.26, z: 0, c: [1.0, 0.6, 0.24], portee: 3.4, force: 1.3 },
    couleurs: [["#e0a032", "#7a4526"], ["#d8443a", "#4a3a36"], ["#3f9088", "#c98a3a"], ["#5a6676", "#e0a032"]],
    corps(m, [a, b]) {
      m.or(b).fut(0, 0, 0, 0.165, 0.05, 0.02, 24);
      m.or(a).tour(0, 0.045, 0, [[0.15, 0], [0.15, 0.05], [0.12, 0.075], [0.11, 0.085]], 24);
      m.or(a).disque(0, 0.125, 0, 0.12, 1, 20);
      // la molette de la mèche
      m.or(b).baton([0.14, 0.075, 0], [0.18, 0.075, 0], 0.014, 6);
      m.poser(0.185, 0.075, 0, { rz: -Math.PI / 2 }, () => void m.fut(0, -0.012, 0, 0.032, 0.024, 0.006, 10));
      // la flamme, joufflue
      m.lueur("#ff7a14", 0.6).tour(0, 0.13, 0, [[0.02, 0], [0.062, 0.045], [0.066, 0.075], [0.04, 0.135], [0.014, 0.185], [0.002, 0.205]], 14);
      m.lueur("#ffd05a", 0.8).boule(0, 0.19, 0, 0.069, 0.04, 0.069, 12);
      for (let i = 0; i < 4; i++) {
        const t = ((i + 0.5) / 4) * TAU;
        const [c, s] = [Math.cos(t), Math.sin(t)];
        lien(m.or(a), [[c * 0.135, 0.11, s * 0.135], [c * 0.155, 0.24, s * 0.155], [c * 0.13, 0.37, s * 0.13]], 0.014, 8, 5);
      }
      m.or(a).anneau(0, 0.245, 0, 0.152, 0.01, { seg: 24, coupe: 6 });
      // le chapeau, façon casque de mineur
      m.or(a).tour(0, 0.36, 0, [[0.11, 0], [0.17, 0], [0.175, 0.015], [0.14, 0.035], [0.12, 0.07], [0.075, 0.1], [0.055, 0.11], [0.055, 0.13], [0.03, 0.145], [0, 0.148]], 24);
      m.or(b).anneau(0, 0.4, 0, 0.138, 0.012, { seg: 24, coupe: 6 });
      lien(m.or(b), [[-0.15, 0.38, 0], [-0.15, 0.5, 0], [-0.07, 0.59, 0], [0.07, 0.59, 0], [0.15, 0.5, 0], [0.15, 0.38, 0]], 0.012, 8, 5);
      m.bois("#8a4f2c").baton([-0.05, 0.598, 0], [0.05, 0.598, 0], 0.024, 10);
    },
    verre(m) {
      m.peindre("#ffe0a0", { braise: 0.12, ao: 0.6 }).tour(0, 0.12, 0, [[0.115, 0], [0.14, 0.06], [0.14, 0.18], [0.112, 0.245]], 24);
    },
  },
  {
    id: "tas-or",
    nom: "Tas d'or du roi",
    rayon: "deco",
    univers: "mine",
    pose: "sol",
    l: 1.35,
    p: 1.25,
    h: 0.95,
    couleurs: [["#f0b63a", "#c22338"], ["#f6c84a", "#7a45c0"], ["#eaa62c", "#1f8f6a"]],
    corps(m, [or, velours]) {
      tas(m, 0, 0, 0, 0.62, 0.48, 88, 0.088, 3, 0.94);
      const g = hasard(21);
      for (let i = 0; i < 7; i++) {
        const a = i * 0.95 + g();
        const q = 0.3 + (i % 3) * 0.12;
        gemme(m, Math.sin(a) * q, 0.48 * Math.cos((q / 0.62) * 1.57) + 0.05, Math.cos(a) * q, 0.07 + 0.02 * (i % 2), [RUBIS, SAPHIR, EMERAUDE, AMETHYSTE][i % 4], { rx: 0.6, ry: a });
      }
      // la couronne, de travers, avec son bonnet de velours
      m.poser(-0.04, 0.47, 0.02, { rx: 0.18, rz: 0.26 }, () => {
        m.tissu(velours).boule(0, 0.12, 0, 0.2, 0.15, 0.2, 16);
        m.or(or).boule(0, 0.28, 0, 0.04, 0.04, 0.04, 10);
        couronne(m, 0.22, 0.24, 6, or);
      });
      // le sceptre planté
      m.poser(0.32, 0.2, 0.0, { rx: -0.15, rz: -0.42 }, () => {
        m.or(or).baton([0, 0, 0], [0, 0.52, 0], 0.026, 10);
        for (const y of [0.3, 0.42, 0.52]) m.boule(0, y, 0, 0.045, 0.03, 0.045, 12);
        for (let i = 0; i < 4; i++) lien(m, [[0, 0.52, 0], [Math.cos(i * 1.571) * 0.075, 0.58, Math.sin(i * 1.571) * 0.075], [Math.cos(i * 1.571) * 0.06, 0.66, Math.sin(i * 1.571) * 0.06]], (u) => 0.018 - 0.008 * u, 6, 3);
        cristal(m, 0, 0.55, 0, {}, 0.065, 0.19, RUBIS, 0.15);
      });
      // le sac d'un gobelin, à moitié avalé
      m.tissu("#c79a5c").poser(-0.36, 0.17, 0.26, { rx: 0.35, rz: 0.4 }, () => {
        m.tour(0, -0.14, 0, [[0.02, 0], [0.15, 0.03], [0.185, 0.12], [0.15, 0.22], [0.06, 0.29], [0.055, 0.31], [0.1, 0.37], [0.06, 0.36], [0, 0.32]], 18);
        m.tissu(velours).anneau(0, 0.16, 0, 0.062, 0.018, { seg: 14, coupe: 6 });
      });
    },
  },
  {
    id: "tonneau",
    nom: "Tonneau",
    rayon: "tables",
    univers: "mine",
    pose: "sol",
    l: 0.8,
    p: 0.9,
    h: 0.86,
    dessus: [{ y: 0.855, l: 0.5, p: 0.5 }],
    couleurs: [["#b8733a", "#5b6675", "#f0b63a"], ["#8a4a34", "#d9a23a", "#e6eaee"], ["#4f8f86", "#5a4030", "#f0b63a"], ["#c9503c", "#45505e", "#f0b63a"]],
    corps(m, [a, fer, or]) {
      const N = 14;
      const ray = (v: number) => 0.3 + 0.085 * Math.sin(Math.PI * v);
      m.bois(a).nappe((u, v) => {
        const creux = Math.pow(Math.abs(Math.cos(u * N * Math.PI)), 14) * 0.016;
        const r = ray(v) - creux;
        return [Math.cos(u * TAU) * r, 0.01 + v * 0.83, -Math.sin(u * TAU) * r];
      }, N * 6, 12, (u) => nuance(a, [0.78, 1.08, 0.92, 1.16, 0.86][Math.floor(u * N) % 5]));
      // les cercles de fer et leurs rivets
      for (const [v, h] of [[0.09, 0.075], [0.3, 0.055], [0.7, 0.055], [0.91, 0.075]]) {
        const [r0, r1] = [ray(v - h / 2), ray(v + h / 2)];
        const y = 0.01 + v * 0.83;
        m.acier(fer).tour(0, y, 0, [[r0 - 0.005, -h / 2], [r0 + 0.014, -h / 2 + 0.008], [r1 + 0.014, h / 2 - 0.008], [r1 - 0.005, h / 2]], 32);
        for (const t of [0.75, 2.6, 4.7]) m.acier(nuance(fer, 1.3)).boule(Math.cos(t) * (ray(v) + 0.014), y, Math.sin(t) * (ray(v) + 0.014), 0.018, 0.018, 0.018, 6);
      }
      // le fond du dessus, en planches, et son rebord
      m.bois(nuance(a, 0.9)).tour(0, 0.8, 0, [[0.3, 0], [0.31, 0.04], [0.305, 0.055], [0.285, 0.06], [0.272, 0.05], [0.27, 0.03]], 32);
      m.peindre(nuance(a, 1.05), { brille: 0.12 }).disque(0, 0.845, 0, 0.275, 1, 28);
      m.bois(nuance(a, 0.55));
      for (const x of [-0.16, -0.055, 0.055, 0.16]) m.bloc(x, 0.843, 0, 0.005, 0.004, Math.sqrt(0.0745 - x * x), 0.002, { seg: 1 });
      // le robinet et sa goutte
      m.or(or).poser(0, 0.3, 0.36, { rx: Math.PI / 2 }, () => void m.fut(0, -0.03, 0, 0.055, 0.05, 0.015, 16).fut(0, 0, 0, 0.032, 0.1, 0.008, 12));
      lien(m, [[0, 0.3, 0.43], [0, 0.3, 0.49], [0, 0.23, 0.505]], (u) => 0.036 - 0.008 * u, 10, 4);
      m.baton([0, 0.31, 0.44], [0, 0.375, 0.44], 0.016, 8).baton([-0.06, 0.38, 0.44], [0.06, 0.38, 0.44], 0.022, 8);
      m.laque("#8c2440").boule(0, 0.175, 0.507, 0.017, 0.025, 0.017, 8);
      // la chope accrochée au flanc
      m.poser(0.335, 0.47, 0.26, { ry: 0.65, rx: 0.1, rz: 0.12 }, () => {
        m.bois(nuance(a, 1.2)).tour(0, -0.08, 0, [[0.06, 0], [0.068, 0.01], [0.06, 0.15], [0.05, 0.15], [0.05, 0.05]], 14).disque(0, -0.03, 0, 0.055, 1, 12);
        m.acier(fer).anneau(0, -0.05, 0, 0.066, 0.01, { seg: 14, coupe: 6 }).anneau(0, 0.04, 0, 0.063, 0.01, { seg: 14, coupe: 6 });
        lien(m.bois(nuance(a, 1.2)), [[0.06, 0.045, 0], [0.115, 0.03, 0], [0.115, -0.03, 0], [0.062, -0.05, 0]], 0.014, 6, 4);
      });
    },
  },
  {
    id: "pioche-murale",
    nom: "Pioches croisées",
    rayon: "murs",
    univers: "mine",
    pose: "mur",
    l: 1.25,
    p: 0.36,
    h: 1.1,
    couleurs: [["#b8733a", "#2f74d8", "#8d9aa8", "#f3a52c"], ["#8a4a34", "#d8343f", "#8d9aa8", "#e8e2d4"], ["#c08a52", "#2fa36a", "#6b7686", "#d8443a"]],
    corps(m, [bois, poignee, fer, casque]) {
      // l'écusson de bois
      m.bois(nuance(bois, 0.62)).plaque([[-0.3, 0.3], [0, 0.36], [0.3, 0.3], [0.33, 0], [0.22, -0.24], [0, -0.38], [-0.22, -0.24], [-0.33, 0]], 0, 0, 0.04, 0.08, 0.025);
      m.bois(nuance(bois, 0.95)).plaque([[-0.25, 0.25], [0, 0.3], [0.25, 0.25], [0.275, 0], [0.18, -0.2], [0, -0.32], [-0.18, -0.2], [-0.275, 0]], 0, 0, 0.075, 0.06, 0.02);
      m.poser(-0.02, 0, 0.15, { rz: 0.8, e: 1.16 }, () => pioche(m, bois, poignee, fer));
      m.poser(0.02, 0, 0.23, { rz: -0.8, e: 1.16 }, () => pioche(m, nuance(bois, 0.85), nuance(poignee, 0.9), fer));
      // le casque et sa lampe, au milieu
      m.poser(0, 0.0, 0.25, { rx: 0.35, e: 0.8 }, () => {
        m.laque(casque).boule(0, 0, 0, 0.225, 0.2, 0.24, 24);
        m.laque(nuance(casque, 0.85)).tour(0, -0.02, 0, [[0.2, -0.03], [0.285, -0.035], [0.3, -0.02], [0.285, -0.005], [0.225, 0.02]], 28);
        lien(m.laque(nuance(casque, 1.15)), [[0, 0.02, -0.24], [0, 0.17, -0.14], [0, 0.21, 0], [0, 0.17, 0.14], [0, 0.04, 0.24]], 0.035, 8, 5);
        m.poser(0, 0.075, 0.235, { rx: Math.PI / 2 - 0.35 }, () => {
          m.or().tour(0, 0, 0, [[0.06, -0.05], [0.065, 0.02], [0.088, 0.045], [0.09, 0.06], [0.07, 0.064]], 18);
          m.lueur("#fff0b8", 0.9).boule(0, 0.045, 0, 0.074, 0.03, 0.074, 14);
        });
      });
    },
  },
  {
    id: "trone-gobelin",
    nom: "Trône du Roi gobelin",
    rayon: "assises",
    univers: "mine",
    pose: "sol",
    l: 1.75,
    p: 1.3,
    h: 2.2,
    geste: "asseoir",
    places: [{ x: 0, y: 0.55, z: 0.12 }],
    couleurs: [["#7f8fa0", "#f0b63a", "#c22338", "#1fc46a"], ["#4f8a86", "#f0b63a", "#7a2fa0", "#ff5a4a"], ["#6a5a86", "#f6cf6a", "#1f8f6a", "#ffb02e"], ["#5a5f6b", "#d9e0e6", "#c22338", "#3fa0ff"]],
    corps(m, [pierre, or, velours, oeil]) {
      const P = (k: number) => m.peindre(nuance(pierre, k), { brille: 0.24 });
      // la marche et le socle, en gros blocs
      P(0.8).bloc(0, 0.07, 0.03, 0.66, 0.07, 0.6, 0.05, { seg: 2 });
      for (const s of [-1, 1]) P(s > 0 ? 1.02 : 0.92).bloc(s * 0.27, 0.27, 0, 0.27, 0.15, 0.48, 0.06, { seg: 2 });
      m.or(or).bloc(0, 0.41, 0.03, 0.44, 0.03, 0.47, 0.025);
      m.tissu(velours).coussin(0, 0.475, 0.06, 0.37, 0.085, 0.41, 0.03);
      // les accoudoirs, gardés par deux gobelins en or
      for (const s of [-1, 1]) {
        P(0.95).bloc(s * 0.5, 0.36, 0.0, 0.14, 0.24, 0.47, 0.06);
        P(1.08).bloc(s * 0.5, 0.68, -0.03, 0.155, 0.1, 0.46, 0.07, { seg: 3 });
        P(0.85).bloc(s * 0.52, 0.16, 0.46, 0.15, 0.1, 0.11, 0.05, { seg: 1 });
        m.poser(s * 0.5, 0.7, 0.45, { e: 0.3 }, () => gobelin(m, () => void m.or(or)));
      }
      // le dossier : la tête du roi, gueule ouverte sur le velours
      const dos: [number, number][] = [[-0.5, 0.3], [0.5, 0.3], [0.55, 0.8], [0.6, 1.25], [0.56, 1.55], [0.42, 1.74], [0.2, 1.8], [-0.2, 1.8], [-0.42, 1.74], [-0.56, 1.55], [-0.6, 1.25], [-0.55, 0.8]];
      P(1).plaque(dos, 0, 0, -0.42, 0.26, 0.07);
      const arche = (r: number): [number, number][] => {
        const c: [number, number][] = [[-0.36 - r, 0.5], [0.36 + r, 0.5]];
        for (let i = 0; i <= 14; i++) c.push([Math.cos((i / 14) * Math.PI) * (0.38 + r), 1.03 + Math.sin((i / 14) * Math.PI) * (0.25 + r)]);
        return c;
      };
      m.or(or).plaque(arche(0.055), 0, 0, -0.28, 0.07, 0.03);
      m.tissu(velours).plaque(arche(-0.005), 0, 0, -0.25, 0.08, 0.035);
      m.or(or);
      for (const [x, y] of [[-0.18, 0.78], [0.18, 0.78], [0, 0.93], [-0.18, 1.08], [0.18, 1.08]]) m.boule(x, y, -0.205, 0.028, 0.028, 0.016, 8);
      m.laque("#fff3dc");
      for (const s of [-1, 1]) m.poser(s * 0.23, 1.25, -0.2, { rx: Math.PI, rz: s * 0.08 }, () => void m.tour(0, 0, 0, [[0.06, 0], [0.058, 0.04], [0.035, 0.12], [0.004, 0.18]], 12).disque(0, 0.002, 0, 0.06, -1, 12));
      for (const s of [-1, 1]) {
        // oreilles, joues, sourcils froncés, yeux en gemme
        lien(P(1.04), [[s * 0.5, 1.36, -0.42], [s * 0.7, 1.47, -0.42], [s * 0.86, 1.7, -0.43]], (u) => 0.17 * (1 - u * 0.8), 12, 5);
        m.or(or).poser(s * 0.74, 1.4, -0.4, { rx: Math.PI / 2 }, () => void m.anneau(0, 0, 0, 0.08, 0.022, { seg: 16, coupe: 6 }));
        lien(P(1.1), [[s * 0.1, 1.52, -0.25], [s * 0.26, 1.63, -0.26], [s * 0.45, 1.66, -0.3]], (u) => 0.065 - 0.02 * u, 8, 4);
        P(0.7).boule(s * 0.26, 1.53, -0.29, 0.115, 0.09, 0.05, 12);
        gemme(m, s * 0.26, 1.52, -0.245, 0.075, oeil, { rx: Math.PI / 2, braise: 0.5 });
      }
      lien(P(1.08), [[0, 1.55, -0.28], [0, 1.45, -0.2], [0, 1.36, -0.13]], (u) => 0.07 + 0.05 * u, 10, 4).boule(0, 1.35, -0.13, 0.13, 0.11, 0.11, 14);
      // la couronne
      const pics: [number, number][] = [[-0.38, 0], [0.38, 0], [0.47, 0.33], [0.25, 0.17], [0.0, 0.42], [-0.25, 0.17], [-0.47, 0.33]];
      m.or(or).plaque(pics, 0, 1.75, -0.42, 0.17, 0.045);
      m.or(nuance(or, 0.88)).bloc(0, 1.77, -0.42, 0.42, 0.055, 0.12, 0.05);
      for (const [x, y] of [[-0.47, 2.1], [0, 2.19], [0.47, 2.1]]) m.or(or).boule(x, y, -0.42, 0.06, 0.06, 0.06, 12);
      gemme(m, 0, 1.92, -0.33, 0.08, RUBIS, { rx: Math.PI / 2 });
      for (const s of [-1, 1]) gemme(m, s * 0.31, 1.9, -0.33, 0.055, SAPHIR, { rx: Math.PI / 2 });
      for (const x of [-0.24, 0, 0.24]) m.or(or).boule(x, 1.77, -0.535, 0.03, 0.03, 0.02, 8);
      // le dos : deux grosses pierres et leur mousse
      P(0.9).bloc(-0.2, 0.75, -0.55, 0.25, 0.2, 0.04, 0.035).bloc(0.24, 1.2, -0.55, 0.22, 0.19, 0.04, 0.035);
      // quelques pièces oubliées au pied
      for (const [x, z, t] of [[-0.3, 0.56, 0.2], [-0.21, 0.5, 1.1], [0.27, 0.54, 2.2]]) piece(m, x, 0.155, z, 0.07, { rx: 0.1, ry: t });
    },
  },
  {
    id: "cristaux",
    nom: "Cristaux de la mine",
    rayon: "lumieres",
    univers: "mine",
    pose: "sol",
    l: 0.95,
    p: 0.85,
    h: 0.95,
    allume: true,
    lampe: { x: 0, y: 0.6, z: 0.15, c: [0.45, 1.0, 0.62], portee: 3.4, force: 1.0 },
    couleurs: [["#25d07a", "#a24cf0", "#ff9a3c", "#6d5a5a"], ["#35b8ff", "#ff4f9a", "#ffd24a", "#4f5a70"], ["#b45cff", "#35d6c8", "#ff6f91", "#5d5468"], ["#ff8a2e", "#ff4260", "#ffd24a", "#54484a"]],
    corps(m, [a, b, c, roche]) {
      caillou(m, 0, 0.1, 0, 0.3, roche, 0.4, 0.55);
      caillou(m, -0.27, 0.08, 0.1, 0.17, nuance(roche, 0.85), 1.2, 0.7);
      caillou(m, 0.26, 0.08, 0.12, 0.18, nuance(roche, 1.15), 2.4, 0.7);
      caillou(m, 0.12, 0.07, -0.24, 0.17, nuance(roche, 0.9), 0.9, 0.7);
      caillou(m, 0.02, 0.05, 0.32, 0.1, nuance(roche, 1.2), 2.9, 0.7);
      cristal(m, -0.02, 0.12, -0.05, { rz: 0.05 }, 0.14, 0.83, a, 0.45);
      cristal(m, 0.13, 0.12, 0.02, { rz: -0.42, rx: 0.1 }, 0.105, 0.6, a, 0.45);
      cristal(m, -0.16, 0.12, 0.02, { rz: 0.5, rx: 0.1 }, 0.1, 0.56, b, 0.45);
      cristal(m, 0.0, 0.12, 0.15, { rx: 0.55, rz: 0.15 }, 0.085, 0.42, b, 0.45);
      cristal(m, 0.1, 0.1, -0.16, { rx: -0.5, rz: -0.25 }, 0.09, 0.48, b, 0.45);
      cristal(m, 0.25, 0.12, 0.13, { rx: 0.5, rz: -0.6 }, 0.06, 0.28, c, 0.45);
      cristal(m, -0.25, 0.12, 0.14, { rx: 0.7, rz: 0.4 }, 0.055, 0.25, c, 0.45);
      cristal(m, -0.18, 0.1, -0.16, { rx: -0.6, rz: 0.5 }, 0.06, 0.3, c, 0.45);
    },
  },
];

/** Une tête de chat, de 1 de large, face à +z. */
function teteChat(m: Volume, poil: Couleur, blanc: Couleur, yeux: "ouverts" | "fermes" = "fermes") {
  m.peindre(poil, { brille: 0.4 }).boule(0, 0, 0, 0.5, 0.41, 0.41, 16);
  for (const s of [-1, 1]) {
    m.peindre(poil, { brille: 0.4 }).poser(s * 0.3, 0.24, -0.02, { rz: -s * 0.3 }, () => void m.tour(0, 0, 0, [[0.2, 0], [0.15, 0.14], [0.05, 0.29], [0.0, 0.31]], 10));
    m.tissu("#f29aa8").poser(s * 0.305, 0.26, 0.07, { rz: -s * 0.3 }, () => void m.tour(0, 0, 0, [[0.12, 0], [0.09, 0.1], [0.02, 0.2], [0, 0.21]], 8));
    m.peindre(blanc, { brille: 0.35 }).boule(s * 0.1, -0.13, 0.345, 0.135, 0.105, 0.1, 10);
    if (yeux === "ouverts") {
      m.laque("#1d1712").boule(s * 0.23, 0.03, 0.34, 0.085, 0.105, 0.05, 10);
      m.lueur("#ffffff", 0.35).boule(s * 0.23 + 0.03, 0.07, 0.385, 0.028, 0.032, 0.015, 6);
    } else lien(m.laque("#1d1712"), [[s * 0.13, 0.03, 0.4], [s * 0.225, -0.025, 0.385], [s * 0.32, 0.04, 0.335]], 0.02, 6, 3);
    for (const k of [0, 1]) lien(m.peindre("#fffaf0"), [[s * 0.21, -0.1 - k * 0.07, 0.38], [s * 0.4, -0.09 - k * 0.1, 0.38], [s * 0.56, -0.05 - k * 0.14, 0.34]], (u) => 0.014 - 0.008 * u, 5, 2);
    lien(m.peindre(nuance(poil, 0.68)), [[s * 0.14, 0.36, 0.17], [s * 0.12, 0.27, 0.31]], 0.028, 6, 2);
  }
  lien(m.peindre(nuance(poil, 0.68)), [[0, 0.39, 0.13], [0, 0.26, 0.33]], 0.03, 6, 2);
  m.laque("#f0788c").boule(0, -0.06, 0.435, 0.05, 0.036, 0.03, 8);
}

/** Un chat roulé en boule qui dort : 0,56 de large, posé en y = 0. */
function chatEnBoule(m: Volume, poil: Couleur, blanc: Couleur) {
  m.peindre(poil, { brille: 0.4 }).boule(0.03, 0.14, -0.02, 0.26, 0.155, 0.21, 18);
  for (const [i, a] of [0.5, 1.15, 1.8].entries()) lien(m.peindre(nuance(poil, 0.68)), [[0.03 + Math.cos(a) * 0.16, 0.235, 0.12], [0.03 + Math.cos(a) * 0.17, 0.3 - i * 0.004, -0.02], [0.03 + Math.cos(a) * 0.16, 0.235, -0.16]], 0.017, 6, 3);
  lien(m.peindre(poil, { brille: 0.4 }), [[0.24, 0.1, -0.1], [0.32, 0.07, 0.05], [0.22, 0.06, 0.19], [0.06, 0.06, 0.24]], (u) => 0.055 - 0.01 * u, 10, 4);
  m.peindre(blanc).boule(0.05, 0.06, 0.24, 0.052, 0.05, 0.05, 10).boule(-0.05, 0.035, 0.27, 0.05, 0.034, 0.05, 8);
  m.poser(-0.13, 0.15, 0.13, { ry: -0.3, rz: 0.22, e: 0.29 }, () => teteChat(m, poil, blanc));
}

/** Une tuile ronde, posée le long de +z et en pente : largeur, longueur. */
function tuile(m: Volume, x: number, y: number, z: number, l: number, L: number, pente: number, c: Couleur, ry = 0) {
  m.peindre(c, { brille: 0.3 }).poser(x, y, z, { rx: pente, ry }, () => {
    const R = (v: number) => (l / 2) * (0.9 + 0.14 * v);
    m.nappe((u, v) => [Math.cos((1 - u) * Math.PI) * R(v), Math.sin((1 - u) * Math.PI) * R(v) * 0.75, (1 - v) * -L + L / 2 + 0], 8, 1);
    const bout: P3[] = [];
    for (let i = 0; i <= 8; i++) bout.push([Math.cos((i / 8) * Math.PI) * R(1), Math.sin((i / 8) * Math.PI) * R(1) * 0.75, L / 2]);
    m.peindre(nuance(c, 1.12), { brille: 0.3 }).tube(bout, 0.016, 5);
  });
}

/** Une souche de briques autour de (x, z) : seulement les faces, bombées, sur un cœur de mortier. */
function briques(m: Volume, x: number, y: number, z: number, hx: number, hz: number, rangs: number, h: number, c: Couleur, mortier: Couleur, graine = 4) {
  const g = hasard(graine);
  m.peindre(mortier, { brille: 0.05 }).bloc(x, y + (rangs * h) / 2, z, hx - 0.018, (rangs * h) / 2, hz - 0.018, 0.01, { seg: 1 });
  for (const [k, [a, b]] of [[hx, hz], [hz, hx], [hx, hz], [hz, hx]].entries())
    m.poser(x, y, z, { ry: (k * Math.PI) / 2 }, () => {
      for (let i = 0; i < rangs; i++) {
        const n = Math.max(2, Math.round((a * 2) / 0.21));
        const pas = (a * 2) / n;
        const bords = (i + k) % 2 ? [0, 0.5, ...Array.from({ length: n - 1 }, (_, j) => j + 1.5), n] : Array.from({ length: n + 1 }, (_, j) => j);
        for (let j = 0; j < bords.length - 1; j++) {
          const [p, q] = [-a + bords[j] * pas, -a + bords[j + 1] * pas];
          m.peindre(nuance(c, 0.82 + g() * 0.36), { brille: 0.16 }).bloc((p + q) / 2, (i + 0.5) * h, b - 0.03, (q - p) / 2 - 0.007, h / 2 - 0.007, 0.035, 0.022, { seg: 1, sans: "x+x-y+y-z-" });
        }
      }
    });
}

/** Un poteau entouré de corde. */
function corde(m: Volume, x: number, y: number, z: number, r: number, h: number, c: Couleur) {
  const n = Math.round(h / 0.052);
  const p: number[][] = [];
  for (let i = 0; i < n; i++) p.push([r * 0.9, (i / n) * h], [r * 1.05, ((i + 0.3) / n) * h], [r * 1.05, ((i + 0.7) / n) * h]);
  p.push([r * 0.9, h]);
  m.tissu(c).tour(x, y, z, p, 14);
}

const TOITS: readonly Meuble[] = [
  {
    id: "arbre-a-chat",
    nom: "Arbre à chat",
    rayon: "deco",
    univers: "toits",
    pose: "sol",
    l: 1.3,
    p: 0.95,
    h: 1.85,
    geste: "sauter",
    places: [{ x: 0, y: 0, z: 0.85, ry: Math.PI }],
    couleurs: [["#7a5bb5", "#e9c48a", "#d9653f", "#ef8f35"], ["#2f8078", "#ecd3a0", "#c8443a", "#8d93a3"], ["#d9785a", "#f0dcb4", "#5a6ab0", "#4a4350"], ["#4a5a86", "#e6c48e", "#e0a032", "#f3ead8"]],
    corps(m, [moquette, sisal, toit, poil]) {
      m.tissu(moquette).bloc(0, 0.055, 0, 0.62, 0.055, 0.42, 0.05, { seg: 2 });
      corde(m, -0.3, 0.1, -0.05, 0.085, 1.2, sisal);
      corde(m, 0.3, 0.1, 0, 0.085, 0.5, sisal);
      // une marche moelleuse à mi-hauteur
      m.tissu(nuance(moquette, 1.12)).bloc(-0.3, 0.56, 0.04, 0.26, 0.045, 0.27, 0.045, { seg: 2 });
      // la maisonnette sur le petit poteau : un trou rond, deux yeux dedans
      m.tissu(moquette).bloc(0.3, 0.82, 0, 0.28, 0.23, 0.27, 0.07, { seg: 2 });
      m.poser(0.3, 0.8, 0.262, { rx: Math.PI / 2 }, () => {
        m.tissu(nuance(moquette, 1.3)).anneau(0, 0.005, 0, 0.165, 0.032, { seg: 24, coupe: 8 });
        m.tissu("#241c33").disque(0, 0.012, 0, 0.16, 1, 22);
      });
      for (const s of [-1, 1]) {
        m.lueur("#ffe45c", 0.6).boule(0.3 + s * 0.06, 0.83, 0.275, 0.038, 0.04, 0.02, 10);
        m.laque("#1a1512").boule(0.3 + s * 0.06, 0.83, 0.295, 0.012, 0.03, 0.006, 6);
        m.peindre("#fbf1e2").boule(0.3 + s * 0.065, 0.685, 0.3, 0.045, 0.036, 0.055, 10);
      }
      m.laque("#f0788c").boule(0.3, 0.785, 0.28, 0.018, 0.013, 0.012, 6);
      // une fenêtre éclairée au dos
      m.bois(nuance(toit, 0.8)).bloc(0.3, 0.83, -0.265, 0.1, 0.11, 0.02, 0.02, { seg: 1 });
      m.lueur("#ffd873", 0.7).bloc(0.3, 0.83, -0.279, 0.075, 0.085, 0.012, 0.01, { seg: 1 });
      m.bois(nuance(toit, 0.8)).bloc(0.3, 0.83, -0.292, 0.01, 0.085, 0.007, 0.005, { seg: 1 }).bloc(0.3, 0.83, -0.292, 0.075, 0.01, 0.007, 0.005, { seg: 1 });
      // son toit de tuiles et sa cheminée
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) for (const k of [0, 1]) tuile(m, 0.3 + s * (0.09 + k * 0.155), 1.19 - k * 0.09, -0.225 + i * 0.15, 0.155, 0.2, 0.52, nuance(toit, 0.86 + ((i * 3 + k * 2 + (s > 0 ? 1 : 0)) % 4) * 0.09), (s * Math.PI) / 2);
      m.peindre(nuance(toit, 1.1), { brille: 0.3 }).baton([0.3, 1.27, -0.29], [0.3, 1.27, 0.29], 0.05, 10);
      m.tissu(nuance(moquette, 0.85)).poser(0.3, 1.03, 0, {}, () => void m.plaque([[-0.27, 0], [0.27, 0], [0, 0.2]], 0, 0, 0, 0.5, 0.02));
      m.peindre(nuance(toit, 0.75)).bloc(0.42, 1.28, -0.12, 0.05, 0.11, 0.05, 0.02, { seg: 1 }).bloc(0.42, 1.4, -0.12, 0.065, 0.025, 0.065, 0.02, { seg: 1 });
      // le nid du haut, et son locataire
      m.tissu(moquette).tour(-0.3, 1.29, -0.04, [[0.08, -0.03], [0.27, 0], [0.335, 0.05], [0.345, 0.11], [0.31, 0.135], [0.27, 0.11], [0.24, 0.07]], 26);
      m.tissu(nuance(moquette, 1.35)).disque(-0.3, 1.37, -0.04, 0.27, 1, 22);
      m.poser(-0.3, 1.37, -0.07, { e: 0.95 }, () => chatEnBoule(m, poil, "#fbf1e2"));
    },
    parties: [
      {
        id: "pompon",
        pivot: [-0.52, 1.3, 0.17],
        faire(m, [, , toit]) {
          m.tissu("#fff3dc").baton([0, 0, 0], [0, -0.3, 0], 0.01, 6);
          m.tissu(toit);
          const g = hasard(6);
          m.boule(0, -0.36, 0, 0.065, 0.065, 0.065, 12);
          for (let i = 0; i < 14; i++) {
            const y = 1 - (2 * (i + 0.5)) / 14;
            const r = Math.sqrt(1 - y * y);
            m.boule(Math.cos(i * 2.4) * r * 0.058, -0.36 + y * 0.058, Math.sin(i * 2.4) * r * 0.058, 0.026 + g() * 0.008, undefined, undefined, 6);
          }
        },
        bouger: (e) => ({ rz: Math.sin(e.t * 2.1) * (e.occupe ? 0.5 : 0.12), rx: Math.sin(e.t * 1.7) * 0.08 }),
      },
    ],
  },
  {
    id: "cheminee-toit",
    nom: "Cheminée des toits",
    rayon: "tables",
    univers: "toits",
    pose: "sol",
    l: 1.2,
    p: 1.05,
    h: 1.55,
    dessus: [{ y: 0.95, l: 0.5, p: 0.55, x: 0.2 }],
    couleurs: [["#c9603f", "#e07a45", "#6a4d94", "#ef8f35"], ["#a8574e", "#4f6a9a", "#3a4468", "#8d93a3"], ["#d08a55", "#c8443a", "#4f7f78", "#3f3a48"], ["#8c6fae", "#e8a25a", "#4a3a6b", "#f6efe2"]],
    corps(m, [brique, toit, mur]) {
      // un bout de toit à deux pentes
      m.bois(mur).bloc(0, 0.045, 0, 0.56, 0.045, 0.46, 0.03, { seg: 2 });
      m.bois(nuance(mur, 1.15)).poser(0, 0.07, 0, { ry: Math.PI / 2 }, () => void m.plaque([[-0.45, 0], [0.45, 0], [0, 0.31]], 0, 0, 0, 1.06, 0.03));
      for (const s of [-1, 1])
        for (let k = 0; k < 3; k++)
          for (let i = 0; i < 6; i++) if (k !== 0 || Math.abs(i - 2.5) > 1.6) tuile(m, -0.46 + i * 0.184, 0.35 - k * 0.105, s * (0.12 + k * 0.165), 0.184, 0.225, 0.56, nuance(toit, 0.82 + ((i * 5 + k * 3 + (s > 0 ? 2 : 0)) % 5) * 0.085), s > 0 ? 0 : Math.PI);
      for (const s of [-1, 1]) m.peindre(nuance(toit, 1.08), { brille: 0.3 }).baton([s * 0.36, 0.43, 0], [s * 0.54, 0.43, 0], 0.06, 10);
      // la souche
      briques(m, 0, 0.2, 0, 0.36, 0.27, 5, 0.108, brique, "#e8d6bd");
      m.peindre(nuance(brique, 0.72), { brille: 0.16 }).bloc(0, 0.775, 0, 0.41, 0.045, 0.32, 0.03);
      m.peindre("#efe0c6", { brille: 0.22 }).bloc(0, 0.885, 0, 0.5, 0.065, 0.39, 0.045, { seg: 2 });
      // le pot de cheminée, bien chaud
      m.peindre(nuance(toit, 1.05), { brille: 0.35 }).tour(-0.24, 0.94, 0, [[0.15, 0], [0.165, 0.02], [0.13, 0.05], [0.12, 0.2], [0.17, 0.225], [0.175, 0.265], [0.15, 0.285], [0.12, 0.27]], 22);
      m.tissu("#2a2028").disque(-0.24, 1.2, 0, 0.13, 1, 18);
      // une petite lucarne éclairée dans la souche
      m.bois(nuance(mur, 0.8)).bloc(0.0, 0.53, 0.275, 0.1, 0.115, 0.02, 0.02, { seg: 1 });
      m.lueur("#ffd873", 0.75).bloc(0, 0.53, 0.29, 0.075, 0.09, 0.012, 0.01, { seg: 1 });
      m.bois(nuance(mur, 0.8)).bloc(0, 0.53, 0.303, 0.01, 0.09, 0.008, 0.005, { seg: 1 }).bloc(0, 0.54, 0.303, 0.075, 0.01, 0.008, 0.005, { seg: 1 });
    },
    parties: [
      {
        id: "chat",
        pivot: [-0.24, 1.2, 0],
        faire: (m, [, , , poil]) => chatEnBoule(m, poil, "#fbf1e2"),
        bouger: (e) => ({ e: 1 + 0.022 * Math.sin(e.t * 1.9) }),
      },
    ],
  },
  {
    id: "lune",
    nom: "Croissant de lune",
    rayon: "lumieres",
    univers: "toits",
    pose: "plafond",
    l: 1.2,
    p: 0.45,
    h: 1.55,
    allume: true,
    lampe: { x: 0, y: -0.95, z: 0.2, c: [1.0, 0.86, 0.55], portee: 4.4, force: 1.3 },
    couleurs: [["#ffe9a8", "#f0b63a", "#f7f3ff"], ["#cfe0ff", "#d9e0e6", "#4a4358"], ["#ffc9b0", "#f0b63a", "#ef8f35"], ["#d9c4ff", "#f6cf6a", "#fbf1e2"]],
    corps(m, [lune, or, poil]) {
      m.or(or).tour(0, 0, 0, [[0.03, -0.07], [0.09, -0.05], [0.13, -0.015], [0.13, 0]], 20);
      const C: P3 = [0, -1.0, 0];
      const R = 0.37;
      const pt = (a: number, r = R, z = 0): P3 => [C[0] + Math.cos(a) * r, C[1] + Math.sin(a) * r, z];
      const [a0, a1] = [1.22, 5.55];
      const arc: P3[] = [];
      for (let i = 0; i <= 26; i++) arc.push(pt(a0 + ((a1 - a0) * i) / 26));
      lien(m.peindre(lune, { brille: 0.35, braise: 0.42 }), arc, (u) => 0.018 + 0.165 * Math.pow(Math.sin(u * Math.PI), 0.85), 18, 2);
      m.boule(...pt(a0), 0.022, 0.022, 0.022, 8).boule(...pt(a1), 0.022, 0.022, 0.022, 8);
      // les cratères et le visage endormi, tourné vers nous
      const cr = (a: number, r: number, t: number, z: number) => m.peindre(nuance(lune, 0.86), { brille: 0.2, braise: 0.3 }).boule(...pt(a, r, z), t, t, 0.02, 10);
      cr(2.0, 0.4, 0.035, 0.105);
      cr(4.62, 0.37, 0.05, 0.145);
      cr(4.25, 0.45, 0.03, 0.14);
      for (const s of [1, -1]) {
        const z = (q: number) => s * q;
        m.laque("#6b4a3a");
        // posé sur l'arrondi : la profondeur se déduit de la distance au milieu du croissant
        const sur = (x: number, y: number): P3 => [x, y, z(Math.sqrt(Math.max(0, 0.183 ** 2 - (Math.hypot(x, y + 1) - R) ** 2)))];
        for (const x of [-0.445, -0.3]) lien(m, [sur(x - 0.042, -0.93), sur(x - 0.02, -0.955), sur(x + 0.02, -0.955), sur(x + 0.042, -0.93)], 0.014, 6, 3);
        lien(m, [sur(-0.42, -1.045), sur(-0.39, -1.075), sur(-0.35, -1.075), sur(-0.32, -1.045)], 0.014, 6, 3);
        m.peindre("#ff9d8a", { braise: 0.3 }).boule(...sur(-0.475, -1.02), 0.032, 0.025, 0.014, 8).boule(...sur(-0.265, -1.02), 0.032, 0.025, 0.014, 8);
      }
      // les fils
      m.or(or).baton([0, -0.04, 0], pt(1.45, R), 0.011, 6);
      m.boule(...pt(1.45, R), 0.03, 0.03, 0.03, 8);
      // le chat blanc, assis dans le creux
      m.peindre(poil, { brille: 0.4 }).poser(0.13, -1.215, 0, { ry: -0.25 }, () => {
        m.boule(0, 0.09, 0, 0.1, 0.13, 0.1, 14).boule(-0.045, 0.0, 0.07, 0.04, 0.03, 0.055, 8).boule(0.045, 0.0, 0.07, 0.04, 0.03, 0.055, 8);
        m.poser(0, 0.27, 0.03, { e: 0.25, rz: 0.12 }, () => teteChat(m, poil, "#ffffff"));
      });
    },
    parties: [
      {
        id: "queue",
        pivot: [0.2, -1.2, -0.05],
        faire: (m, [, , poil]) => void lien(m.peindre(poil, { brille: 0.4 }), [[-0.05, 0.02, 0], [0.04, -0.06, -0.06], [0.05, -0.2, -0.08], [0.1, -0.3, -0.06]], (u) => 0.036 - 0.008 * u, 8, 4).boule(0.1, -0.3, -0.06, 0.029, 0.029, 0.029, 8),
        bouger: (e) => ({ rz: 0.22 * Math.sin(e.t * 1.6) }),
      },
      {
        id: "etoile",
        pivot: [0.17, -0.655, 0],
        faire(m, [, or]) {
          m.or(or).baton([0, 0.0, 0], [0, -0.1, 0], 0.007, 5);
          m.lueur("#ffdf7a", 0.6).etoile(0, -0.17, 0, 0.085, 0.05, { creux: 0.55 });
        },
        bouger: (e) => ({ ry: e.t * 0.7 }),
      },
    ],
  },
  {
    id: "linge",
    nom: "Corde à linge",
    rayon: "deco",
    univers: "toits",
    pose: "sol",
    l: 2.35,
    p: 0.5,
    h: 1.6,
    couleurs: [["#8a5a3a", "#f3b13c", "#4a7fd0", "#d8343f"], ["#5a4a6a", "#5fb88a", "#7a5bb5", "#f3b13c"], ["#a5683a", "#e08aa4", "#2f8078", "#5a62a8"]],
    corps(m, [bois]) {
      for (const s of [-1, 1]) {
        // les poteaux plantés dans des pots de fleurs
        m.peindre("#d8784a", { brille: 0.35 }).tour(s * 0.98, 0, 0, [[0.13, 0], [0.14, 0.01], [0.17, 0.2], [0.195, 0.205], [0.2, 0.26], [0.18, 0.27], [0.165, 0.25]], 22);
        m.tissu("#4a3226").disque(s * 0.98, 0.245, 0, 0.17, 1, 18);
        m.bois(bois).baton([s * 0.98, 0.2, 0], [s * 1.0, 1.5, 0], 0.05, 12, 0.042);
        m.boule(s * 1.0, 1.53, 0, 0.065, 0.065, 0.065, 12);
        m.bois(nuance(bois, 1.15)).baton([s * 1.0, 1.4, -0.17], [s * 1.0, 1.4, 0.17], 0.034, 10);
        const g = hasard(s > 0 ? 3 : 9);
        for (let i = 0; i < 6; i++) {
          const a = i * 1.05 + 0.3;
          const [x, z] = [s * 0.98 + Math.cos(a) * 0.12, Math.sin(a) * 0.12];
          m.peindre("#4f9d47", { brille: 0.4 }).boule(x, 0.29, z, 0.065, 0.05, 0.065, 8);
          if (i % 2) m.laque(g() > 0.4 ? "#f2566a" : "#ffd24a").boule(x * 1.0, 0.345, z * 1.15, 0.036, 0.03, 0.036, 8);
        }
      }
      const fil = (z: number): P3[] => [[-1.0, 1.4, z], [-0.5, 1.345, z], [0, 1.325, z], [0.5, 1.345, z], [1.0, 1.4, z]];
      lien(m.tissu("#f6ead2"), fil(0.13), 0.013, 6, 4);
      lien(m.tissu("#f6ead2"), fil(-0.13), 0.013, 6, 4);
    },
    parties: [
      ...([[-0.62, 1], [0.12, 3]] as const).map(([x, k], i) => ({
        id: `haut-${i}`,
        pivot: [x, 1.35, 0.13] as P3,
        faire(m: Volume, c: readonly string[]) {
          // un tee-shirt dodu, son bord et son étoile
          m.tissu(c[k]).bloc(0, -0.27, 0, 0.17, 0.24, 0.045, 0.045, { seg: 1, gonfle: 0.02, coupe: 3 });
          for (const s of [-1, 1]) {
            m.tissu(c[k]).poser(s * 0.2, -0.13, 0, { rz: s * 0.65 }, () => void m.bloc(0, 0, 0, 0.1, 0.085, 0.045, 0.04, { seg: 1 }));
            m.tissu(nuance(c[k], 1.35)).poser(s * 0.268, -0.182, 0, { rz: s * 0.65 }, () => void m.bloc(0, 0, 0, 0.02, 0.09, 0.05, 0.02, { seg: 1 }));
            m.bois("#e8c48a").bloc(s * 0.12, -0.02, 0, 0.018, 0.05, 0.062, 0.012, { seg: 1 });
          }
          m.tissu(nuance(c[k], 1.35)).bloc(0, -0.5, 0, 0.172, 0.018, 0.05, 0.016, { seg: 1 });
          m.tissu(nuance(c[k], 0.6)).boule(0, -0.045, 0.0, 0.07, 0.035, 0.05, 10);
          if (i) for (const y of [-0.24, -0.33, -0.42]) m.tissu("#fff3dc").bloc(0, y, 0, 0.165, 0.018, 0.064, 0.015, { seg: 1 });
          else for (const s of [1, -1]) m.peindre("#fff3dc").etoile(0, -0.28, s * 0.064, 0.085, 0.03);
        },
        bouger: (e: { t: number }) => ({ rx: 0.1 * Math.sin(e.t * 1.5 + i * 2) }),
      })),
      {
        id: "pantalon",
        pivot: [-0.24, 1.33, 0.13],
        faire(m, c) {
          m.tissu(c[2]).bloc(0, -0.1, 0, 0.15, 0.09, 0.05, 0.04, { seg: 2 });
          for (const s of [-1, 1]) {
            m.tissu(nuance(c[2], s > 0 ? 1 : 0.94)).poser(s * 0.08, -0.33, 0, { rz: s * 0.07 }, () => void m.bloc(0, 0, 0, 0.073, 0.22, 0.048, 0.04, { seg: 1 }));
            m.tissu(nuance(c[2], 1.5)).poser(s * 0.095, -0.54, 0, { rz: s * 0.07 }, () => void m.bloc(0, 0, 0, 0.08, 0.035, 0.056, 0.025, { seg: 1 }));
            m.tissu(nuance(c[2], 0.75)).bloc(s * 0.085, -0.13, 0.047, 0.045, 0.045, 0.012, 0.01, { seg: 1 });
            m.bois("#e8c48a").bloc(s * 0.1, -0.02, 0, 0.018, 0.05, 0.062, 0.012, { seg: 1 });
          }
          m.tissu(nuance(c[2], 0.75)).bloc(0, -0.035, 0, 0.152, 0.022, 0.055, 0.018, { seg: 1 });
          m.or().boule(0, -0.036, 0.058, 0.018, 0.018, 0.01, 8);
        },
        bouger: (e) => ({ rx: 0.12 * Math.sin(e.t * 1.3 + 1) }),
      },
      {
        // un chat qui s'est pris pour une chaussette
        id: "chat",
        pivot: [0.55, 1.345, 0.13],
        faire(m) {
          const poil = "#ef8f35";
          m.peindre(poil, { brille: 0.4 });
          for (const s of [-1, 1]) {
            m.baton([s * 0.08, 0.0, 0.0], [s * 0.065, -0.2, 0], 0.036, 10, 0.045);
            m.peindre("#fbf1e2").boule(s * 0.08, 0.005, 0.005, 0.045, 0.042, 0.045, 10).boule(s * 0.055, -0.62, 0.03, 0.045, 0.035, 0.055, 10);
            m.peindre(poil, { brille: 0.4 }).baton([s * 0.055, -0.5, 0], [s * 0.055, -0.6, 0.01], 0.045, 10, 0.04);
          }
          m.boule(0, -0.37, 0, 0.115, 0.18, 0.095, 16);
          m.peindre("#fbf1e2").boule(0, -0.38, 0.035, 0.08, 0.13, 0.07, 12);
          m.poser(0, -0.15, 0.05, { e: 0.29 }, () => teteChat(m, poil, "#fbf1e2", "ouverts"));
          lien(m.peindre(poil, { brille: 0.4 }), [[0, -0.5, -0.06], [0.05, -0.62, -0.09], [0.13, -0.68, -0.05], [0.17, -0.62, 0]], (u) => 0.032 - 0.006 * u, 8, 4).boule(0.17, -0.62, 0, 0.026, 0.026, 0.026, 8);
        },
        bouger: (e) => ({ rz: 0.13 * Math.sin(e.t * 1.9), rx: 0.06 * Math.sin(e.t * 1.1) }),
      },
      {
        id: "chaussettes",
        pivot: [-0.02, 1.325, -0.13],
        faire(m, c) {
          for (const [i, x] of [-0.55, 0.05, 0.62].entries()) {
            const t = c[[3, 1, 2][i]];
            lien(m.tissu(t), [[x, -0.03, 0], [x, -0.16, 0], [x + 0.015, -0.25, 0], [x + 0.11, -0.29, 0]], 0.055, 10, 4).boule(x + 0.12, -0.29, 0, 0.056, 0.056, 0.056, 10);
            m.tissu("#fff3dc").fut(x, -0.09, 0, 0.066, 0.07, 0.02, 12);
            m.bois("#e8c48a").bloc(x, -0.0, 0, 0.018, 0.045, 0.05, 0.012, { seg: 1 });
          }
        },
        bouger: (e) => ({ rx: 0.13 * Math.sin(e.t * 1.7 + 3) }),
      },
    ],
  },
  {
    id: "gouttiere-chat",
    nom: "Étagère de gouttière",
    rayon: "murs",
    univers: "toits",
    pose: "mur",
    l: 1.45,
    p: 0.5,
    h: 0.85,
    dessus: [{ y: 0.24, l: 1.15, p: 0.24, z: 0.14 }],
    couleurs: [["#e07a45", "#8fa3b5", "#6a4d94", "#ef8f35"], ["#4f6a9a", "#c98a4a", "#efe4d2", "#8d93a3"], ["#c8443a", "#6f8f86", "#5a3a26", "#f6efe2"], ["#5f9f7a", "#d9a23a", "#4a3a5a", "#4a4350"]],
    corps(m, [toit, zinc, bois, poil]) {
      // la planche du dessus, sur ses consoles
      m.bois(bois).bloc(0, 0.205, 0.145, 0.63, 0.035, 0.145, 0.03, { seg: 2 });
      m.bois(nuance(bois, 0.85)).bloc(0, 0.04, 0.035, 0.6, 0.16, 0.035, 0.025, { seg: 1 });
      for (const s of [-1, 1]) lien(m.bois(nuance(bois, 1.12)), [[s * 0.42, -0.2, 0.04], [s * 0.42, -0.17, 0.14], [s * 0.42, -0.06, 0.24], [s * 0.42, 0.02, 0.27]], 0.035, 10, 4);
      // les tuiles qui dépassent
      for (let i = 0; i < 7; i++) tuile(m, -0.54 + i * 0.18, 0.105, 0.21, 0.18, 0.34, 0.34, nuance(toit, 0.84 + ((i * 3) % 4) * 0.1));
      // la gouttière en zinc
      const z0 = 0.4;
      const demi = (r: number, s: number) => (u: number, v: number): P3 => [s * (v - 0.5) * 1.3, -0.02 - Math.sin(u * Math.PI) * r, z0 - Math.cos(u * Math.PI) * r];
      m.acier(zinc).nappe(demi(0.09, 1), 12, 1);
      m.acier(nuance(zinc, 0.7)).nappe(demi(0.075, -1), 12, 1);
      m.acier(nuance(zinc, 1.15)).baton([-0.65, -0.02, z0 + 0.085], [0.65, -0.02, z0 + 0.085], 0.018, 8);
      m.acier(zinc);
      for (const x of [-0.32, 0.32]) m.poser(x, -0.02, z0, { rz: Math.PI / 2 }, () => void m.tour(0, -0.02, 0, [[0.1, 0], [0.1, 0.04]], 20));
      m.poser(-0.65, -0.03, z0, { rz: Math.PI / 2 }, () => void m.fut(0, -0.015, 0, 0.1, 0.03, 0.01, 18));
      // la descente, qui file dans le mur, et la gargouille-chat
      lien(m, [[0.56, -0.09, z0], [0.56, -0.19, z0 - 0.02], [0.56, -0.27, 0.2], [0.56, -0.38, 0.12]], 0.05, 12, 4);
      m.fut(0.56, -0.44, 0.115, 0.063, 0.07, 0.015, 16);
      m.poser(0.68, -0.03, z0, { ry: Math.PI / 2 - 0.35, e: 0.24 }, () => teteChat(m, nuance(zinc, 0.92), nuance(zinc, 1.2), "ouverts"));
      m.poser(-0.24, 0.0, z0 + 0.01, {}, () => {
        // le chat vautré dans la gouttière
        m.peindre(poil, { brille: 0.4 }).boule(0.06, 0.03, 0, 0.26, 0.105, 0.085, 16);
        for (const x of [0.04, 0.12, 0.2]) lien(m.peindre(nuance(poil, 0.68)), [[x, 0.09, 0.07], [x, 0.138, 0], [x, 0.09, -0.07]], 0.014, 6, 3);
        m.poser(-0.2, 0.09, 0.06, { ry: 0.12, rz: 0.18, e: 0.27 }, () => teteChat(m, poil, "#fbf1e2"));
        for (const x of [-0.31, -0.08]) {
          m.peindre(poil, { brille: 0.4 }).baton([x, 0.04, 0.05], [x, -0.07, 0.115], 0.034, 8);
          m.peindre("#fbf1e2").boule(x, -0.095, 0.118, 0.042, 0.042, 0.04, 10);
        }
      });
    },
    parties: [
      {
        id: "queue",
        pivot: [0.03, 0.01, 0.49],
        faire: (m, [, , , poil]) => void lien(m.peindre(poil, { brille: 0.4 }), [[0, 0.02, -0.05], [0.03, 0.0, 0.02], [0.05, -0.13, 0.035], [0.02, -0.24, 0.03], [0.07, -0.31, 0.03]], (u) => 0.034 - 0.006 * u, 8, 4).boule(0.07, -0.31, 0.03, 0.029, 0.029, 0.029, 8),
        bouger: (e) => ({ rz: 0.25 * Math.sin(e.t * 1.8) }),
      },
    ],
  },
];

/** Une tête de rat, de 1 de large environ, face à +z ; la casquette si on la donne. */
function teteRat(m: Volume, poil: Couleur, casquette?: Couleur) {
  const p = () => m.peindre(poil, { brille: 0.35 });
  p().boule(0, 0, 0, 0.44, 0.42, 0.4, 16);
  p().boule(0, -0.12, 0.3, 0.25, 0.2, 0.28, 12);
  for (const s of [-1, 1]) {
    p().poser(s * 0.42, 0.33, -0.06, { ry: -s * 0.25 }, () => {
      m.boule(0, 0, 0, 0.25, 0.25, 0.07, 14);
      m.peindre("#f4a3b0", { brille: 0.3 }).boule(0, -0.01, 0.04, 0.18, 0.18, 0.05, 12);
    });
    m.laque("#ffffff").boule(s * 0.17, 0.1, 0.32, 0.125, 0.14, 0.09, 12);
    m.laque("#1d1712").boule(s * 0.15, 0.09, 0.4, 0.05, 0.06, 0.028, 8);
    lien(m.peindre(nuance(poil, 0.55)), [[s * 0.06, 0.27, 0.36], [s * 0.18, 0.31, 0.33], [s * 0.3, 0.26, 0.26]], 0.028, 6, 2);
    m.laque("#fffaf0").bloc(s * 0.045, -0.31, 0.47, 0.042, 0.075, 0.025, 0.018, { seg: 1 });
    for (const k of [0, 1]) lien(m.peindre("#4a4550"), [[s * 0.2, -0.12 - k * 0.07, 0.42], [s * 0.42, -0.1 - k * 0.11, 0.42], [s * 0.6, -0.04 - k * 0.16, 0.38]], (u) => 0.013 - 0.007 * u, 5, 2);
  }
  m.laque("#f0788c").boule(0, -0.04, 0.58, 0.09, 0.075, 0.07, 10);
  if (casquette) {
    m.tissu(casquette).boule(0, 0.3, -0.03, 0.4, 0.2, 0.38, 16);
    m.tissu(nuance(casquette, 0.8)).boule(0, 0.29, 0.3, 0.29, 0.045, 0.2, 14).boule(0, 0.5, -0.03, 0.045, 0.035, 0.045, 8);
  }
}

/** Un pigeon rondouillard, posé en y = 0, face à +z : 0,3 de haut. */
function pigeon(m: Volume, c: Couleur = "#93a3b8") {
  m.peindre(c, { brille: 0.35 }).poser(0, 0.12, 0, { rx: -0.25 }, () => void m.boule(0, 0, 0, 0.095, 0.09, 0.14, 14));
  m.peindre(nuance(c, 0.7), { brille: 0.35 }).poser(0, 0.1, -0.16, { rx: 0.15 }, () => void m.bloc(0, 0, 0, 0.05, 0.016, 0.075, 0.015, { seg: 1 }));
  for (const s of [-1, 1]) {
    m.peindre(nuance(c, 0.8), { brille: 0.35 }).poser(s * 0.085, 0.125, -0.03, { rx: -0.2, rz: -s * 0.15 }, () => void m.boule(0, 0, 0, 0.026, 0.06, 0.115, 10));
    m.laque("#e8743a").boule(s * 0.036, 0.012, 0.03, 0.022, 0.014, 0.034, 6).baton([s * 0.034, 0.01, 0.015], [s * 0.034, 0.05, 0.01], 0.009, 5);
  }
  m.peindre("#5fae9a", { brille: 0.6 }).boule(0, 0.195, 0.085, 0.062, 0.055, 0.06, 12);
  m.peindre(nuance(c, 0.92), { brille: 0.35 }).boule(0, 0.25, 0.1, 0.064, 0.062, 0.064, 12);
  for (const s of [-1, 1]) {
    m.laque("#ffffff").boule(s * 0.042, 0.262, 0.138, 0.022, 0.024, 0.016, 8);
    m.laque("#1d1712").boule(s * 0.043, 0.262, 0.153, 0.01, 0.011, 0.006, 6);
  }
  m.laque("#f0b63a").poser(0, 0.242, 0.155, { rx: Math.PI / 2 }, () => void m.tour(0, 0, 0, [[0.024, 0], [0.02, 0.02], [0.002, 0.05]], 8));
}

/** Une facture froissée : sans un mot, mais on a compris. Face à +z, 0,24 sur 0,34. */
function facture(m: Volume) {
  m.tissu("#fffaf0").bloc(0, 0, 0, 0.12, 0.165, 0.01, 0.01, { seg: 1, gonfle: 0.006, coupe: 2 });
  m.tissu("#e03a34").bloc(0, 0.115, 0.012, 0.1, 0.028, 0.006, 0.005, { seg: 1 });
  m.tissu("#9a93a6");
  for (const [i, l] of [0.095, 0.075, 0.09].entries()) m.bloc(l - 0.095, 0.055 - i * 0.04, 0.014, l, 0.008, 0.004, 0.003, { seg: 1 });
  m.tissu("#e03a34").bloc(0.0, -0.105, 0.012, 0.075, 0.027, 0.006, 0.005, { seg: 1 });
  m.tissu("#fffaf0").bloc(0, -0.105, 0.015, 0.06, 0.013, 0.006, 0.004, { seg: 1 });
}

const RUE: readonly Meuble[] = [
  {
    id: "reverbere",
    nom: "Réverbère",
    rayon: "lumieres",
    univers: "rue",
    pose: "sol",
    l: 0.7,
    p: 0.7,
    h: 2.35,
    allume: true,
    lampe: { x: 0, y: 1.62, z: 0, c: [1.0, 0.74, 0.36], portee: 5, force: 1.7 },
    couleurs: [["#2f4a4a", "#f0b63a"], ["#3a3550", "#d9b25a"], ["#8a2f34", "#f0b63a"], ["#4f7f78", "#f3dca0"]],
    corps(m, [fer, or]) {
      m.laque(fer).tour(0, 0, 0, [[0.26, 0], [0.27, 0.02], [0.265, 0.07], [0.2, 0.1], [0.17, 0.13], [0.15, 0.3], [0.13, 0.36], [0.085, 0.4]], 24);
      m.or(or).anneau(0, 0.12, 0, 0.178, 0.02, { seg: 24, coupe: 8 }).anneau(0, 0.4, 0, 0.085, 0.024, { seg: 20, coupe: 8 });
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        m.laque(nuance(fer, 1.25)).baton([Math.cos(a) * 0.16, 0.16, Math.sin(a) * 0.16], [Math.cos(a) * 0.14, 0.31, Math.sin(a) * 0.14], 0.018, 6);
      }
      // le fût cannelé
      m.laque(fer).nappe((u, v) => {
        const r = (0.088 - 0.02 * v) * (1 + 0.1 * Math.cos(u * TAU * 8));
        return [Math.cos(u * TAU) * r, 0.38 + v * 0.93, -Math.sin(u * TAU) * r];
      }, 48, 1);
      m.or(or).boule(0, 0.85, 0, 0.1, 0.05, 0.1, 16);
      m.poser(0, -0.62, 0, { e: 1.24 }, () => {
      m.or(or).boule(0, 1.54, 0, 0.07, 0.05, 0.07, 16);
      m.laque(fer).baton([-0.24, 1.42, 0], [0.24, 1.42, 0], 0.025, 10);
      for (const s of [-1, 1]) {
        m.or(or).boule(s * 0.25, 1.42, 0, 0.042, 0.042, 0.042, 12);
        lien(m.laque(fer), [[s * 0.05, 1.26, 0], [s * 0.13, 1.3, 0], [s * 0.17, 1.38, 0]], 0.018, 8, 4);
      }
      // la lanterne à six pans, évasée
      m.laque(fer).tour(0, 1.56, 0, [[0.05, 0], [0.13, 0.05], [0.155, 0.08], [0.15, 0.1], [0, 0.101]], 6);
      const coin = (i: number, r: number, y: number): P3 => [Math.cos((i / 6) * TAU) * r, y, Math.sin((i / 6) * TAU) * r];
      for (let i = 0; i < 6; i++) {
        m.laque(fer).baton(coin(i, 0.142, 1.65), coin(i, 0.225, 2.05), 0.018, 6);
        m.baton(coin(i, 0.225, 2.06), coin(i + 1, 0.225, 2.06), 0.024, 6);
      }
      m.lueur("#ff8a1e", 0.6).tour(0, 1.66, 0, [[0.05, 0], [0.09, 0.07], [0.095, 0.13], [0.055, 0.23], [0.01, 0.3]], 14);
      m.lueur("#ffd873", 0.8).boule(0, 1.75, 0, 0.098, 0.07, 0.098, 12);
      m.laque(fer).tour(0, 2.06, 0, [[0.26, -0.01], [0.265, 0.02], [0.2, 0.08], [0.1, 0.16], [0.085, 0.2], [0.11, 0.215], [0.06, 0.255], [0, 0.26]], 24);
      m.or(or).boule(0, 2.35, 0, 0.045, 0.055, 0.045, 12).boule(0, 2.42, 0, 0.022, 0.03, 0.022, 8);
      });
      // un avis collé au poteau, qui se décolle
      m.poser(0.01, 0.98, 0.1, { rx: -0.05, rz: -0.12 }, () => facture(m));
      m.tissu("#f3d37a").poser(0.03, 1.275, 0.09, { rz: 0.4 }, () => void m.bloc(0, 0, 0, 0.055, 0.018, 0.006, 0.004, { seg: 1 }));
    },
    verre(m) {
      m.peindre("#ffd98a", { braise: 0.16, ao: 0.6 }).tour(0, 1.44, 0, [[0.171, 0], [0.27, 0.484]], 6);
    },
  },
  {
    id: "plaque-egout",
    nom: "Plaque d'égout",
    rayon: "deco",
    univers: "rue",
    pose: "tapis",
    l: 1.6,
    p: 1.6,
    h: 0.05,
    couleurs: [["#6b7686", "#a79fc0", "#e0a93a"], ["#4f5a60", "#c9b9a0", "#d8604a"], ["#7a6a5a", "#8fa3ad", "#6fd0a8"]],
    corps(m, [fonte, pave, or]) {
      // les pavés, deux rangs en rond
      const g = hasard(12);
      for (const [r, n, l] of [[0.715, 22, 0.075]] as const)
        for (let i = 0; i < n; i++) {
          const a = (i / n) * TAU;
          m.peindre(nuance(pave, 0.86 + g() * 0.26), { brille: 0.15 }).poser(Math.cos(a) * r, 0.012, Math.sin(a) * r, { ry: Math.PI / 2 - a }, () => void m.bloc(0, 0, 0, (Math.PI * r) / n - 0.008, 0.02 + g() * 0.006, l, 0.02, { seg: 1, sans: "y-" }));
        }
      m.peindre(nuance(pave, 0.45), { brille: 0.05 }).disque(0, 0.006, 0, 0.77, 1, 32);
      m.acier(nuance(fonte, 0.8)).tour(0, 0, 0, [[0.635, 0], [0.635, 0.03], [0.62, 0.038], [0.585, 0.038], [0.575, 0.02]], 40);
      m.acier(fonte).tour(0, 0, 0, [[0.565, 0.015], [0.562, 0.03], [0.55, 0.036], [0.52, 0.036], [0.51, 0.024]], 40).disque(0, 0.024, 0, 0.515, 1, 40);
      // le motif : des pastilles en étoile, comme des miettes de fromage
      for (let k = 0; k < 2; k++)
        for (let i = 0; i < 20 - k * 4; i++) {
          const n = 20 - k * 4;
          const a = ((i + k * 0.5) / n) * TAU;
          const r = 0.455 - k * 0.09;
          m.acier(nuance(fonte, 1.25)).poser(Math.cos(a) * r, 0.026, Math.sin(a) * r, { ry: -a }, () => void m.bloc(0, 0, 0, 0.034, 0.013, 0.021 - k * 0.002, 0.012, { seg: 1, sans: "y-" }));
        }
      // au centre, le blason du quartier : un rat en laiton
      m.or(or).anneau(0, 0.026, 0, 0.29, 0.013, { seg: 36, coupe: 6 });
      m.acier(nuance(fonte, 0.6)).disque(0, 0.027, 0, 0.285, 1, 32);
      m.poser(0, 0.028, 0.01, { rx: -Math.PI / 2, e: 1.22 }, () => {
        m.or(or).boule(0, -0.01, 0, 0.13, 0.12, 0.018, 18);
        for (const s of [-1, 1]) {
          m.or(or).boule(s * 0.125, 0.11, 0, 0.082, 0.082, 0.016, 14);
          m.or(nuance(or, 0.6)).boule(s * 0.125, 0.11, 0.007, 0.05, 0.05, 0.013, 12);
          m.laque("#2a2430").boule(s * 0.05, 0.02, 0.014, 0.022, 0.028, 0.008, 8);
          m.laque("#fff3dc").bloc(s * 0.018, -0.115, 0.01, 0.016, 0.028, 0.007, 0.005, { seg: 1 });
          for (const k of [0, 1]) m.or(nuance(or, 1.2)).baton([s * 0.06, -0.05 - k * 0.025, 0.012], [s * 0.2, -0.03 - k * 0.055, 0.008], 0.006, 5);
        }
        m.or(nuance(or, 1.25)).boule(0, -0.045, 0.012, 0.03, 0.025, 0.014, 10);
      });
    },
  },
  {
    id: "borne-incendie",
    nom: "Borne à incendie",
    rayon: "deco",
    univers: "rue",
    pose: "sol",
    l: 0.85,
    p: 0.75,
    h: 1.0,
    couleurs: [["#dd3b33", "#f3b13c", "#fff1dc"], ["#f0b63a", "#d8343f", "#3f4a5a"], ["#2f74d8", "#f0e2c0", "#d8343f"], ["#4fa88a", "#f3b13c", "#fff1dc"]],
    corps(m, [a, b, c]) {
      m.laque(a).fut(0, 0, 0, 0.23, 0.075, 0.03, 26);
      for (let i = 0; i < 6; i++) m.or(b).boule(Math.cos(i * 1.047 + 0.5) * 0.19, 0.08, Math.sin(i * 1.047 + 0.5) * 0.19, 0.025, 0.02, 0.025, 8);
      m.laque(a).tour(0, 0.07, 0, [[0.17, 0], [0.165, 0.04], [0.16, 0.5], [0.165, 0.54]], 26);
      m.laque(c).tour(0, 0.17, 0, [[0.16, 0], [0.172, 0.01], [0.172, 0.055], [0.16, 0.065]], 26);
      m.laque(a).fut(0, 0.6, 0, 0.215, 0.07, 0.03, 26);
      m.tour(0, 0.67, 0, [[0.18, 0], [0.175, 0.04], [0.14, 0.12], [0.08, 0.165], [0.06, 0.17]], 26);
      for (let i = 0; i < 6; i++) {
        const t = i * 1.047;
        lien(m.laque(nuance(a, 1.15)), [[Math.cos(t) * 0.18, 0.68, Math.sin(t) * 0.18], [Math.cos(t) * 0.155, 0.77, Math.sin(t) * 0.155], [Math.cos(t) * 0.09, 0.835, Math.sin(t) * 0.09]], 0.018, 6, 3);
      }
      m.or(b).fut(0, 0.83, 0, 0.075, 0.05, 0.015, 18).tour(0, 0.88, 0, [[0.045, 0], [0.045, 0.06], [0.035, 0.075], [0, 0.076]], 6);
      // les bouches : une grosse devant, deux sur les côtés
      const bouche = (ry: number, r: number, loin: number) =>
        m.poser(0, 0.44, 0, { rx: Math.PI / 2, ry }, () => {
          m.laque(a).fut(0, 0.12, 0, r * 0.82, loin - 0.12, 0.01, 18);
          m.or(b).fut(0, loin, 0, r * 1.05, 0.05, 0.015, 20).fut(0, loin + 0.05, 0, r * 0.8, 0.025, 0.012, 18).tour(0, loin + 0.07, 0, [[r * 0.4, 0], [r * 0.4, 0.035], [r * 0.3, 0.045], [0, 0.046]], 6);
          for (let i = 0; i < 6; i++) m.or(nuance(b, 0.85)).bloc(Math.cos(i * 1.047) * r * 1.04, loin + 0.025, Math.sin(i * 1.047) * r * 1.04, 0.014, 0.02, 0.014, 0.01, { seg: 1 });
        });
      bouche(0, 0.12, 0.2);
      bouche(Math.PI / 2, 0.088, 0.21);
      bouche(-Math.PI / 2, 0.088, 0.21);
      // les chaînettes
      m.acier("#d6dde3");
      for (const s of [-1, 1])
        for (let i = 0; i <= 9; i++) {
          const u = i / 9;
          m.boule(s * (0.17 + 0.09 * u), 0.62 - 0.12 * u - 0.09 * Math.sin(u * Math.PI), 0.06 + 0.02 * Math.sin(u * Math.PI), 0.015, 0.015, 0.015, 6);
        }
      // le canard de bain, ravi de la fuite
      m.poser(0.29, 0.02, 0.27, { ry: 0.7, e: 0.9 }, () => {
        m.laque("#ffd23c").boule(0, 0.055, 0, 0.075, 0.055, 0.095, 14).boule(0, 0.14, 0.05, 0.055, 0.053, 0.055, 12).boule(0, 0.085, -0.09, 0.03, 0.035, 0.03, 8);
        m.laque("#ff8a2e").boule(0, 0.13, 0.108, 0.028, 0.013, 0.026, 8);
        m.laque("#1d1712");
        for (const s of [-1, 1]) m.boule(s * 0.028, 0.158, 0.094, 0.01, 0.012, 0.008, 6);
      });
    },
    verre(m) {
      // la fuite et sa flaque
      m.peindre("#7fd0f5", { ao: 1 });
      lien(m, [[0.29, 0.405, 0], [0.33, 0.37, 0.03], [0.345, 0.2, 0.05], [0.345, 0.03, 0.06]], (u) => 0.012 + 0.016 * u, 8, 4);
      m.nappe((u, v) => {
        const r = v * (0.2 + 0.03 * Math.sin(u * TAU * 3) + 0.02 * Math.sin(u * TAU * 5 + 1));
        return [0.27 + Math.cos(u * TAU) * r, 0.022 - 0.014 * v ** 4, 0.2 - Math.sin(u * TAU) * r * 0.9];
      }, 40, 5);
    },
  },
  {
    id: "feu-rouge",
    nom: "Feu tricolore",
    rayon: "lumieres",
    univers: "rue",
    pose: "sol",
    l: 0.6,
    p: 0.6,
    h: 2.4,
    allume: true,
    lampe: { x: 0, y: 1.7, z: 0.3, c: [1.0, 0.5, 0.25], portee: 3, force: 0.7 },
    couleurs: [["#f3b13c", "#39414f", "#f7f1e4"], ["#3f7f6a", "#2f3a3a", "#f0b63a"], ["#d8443a", "#3a3038", "#f7f1e4"], ["#5a62a8", "#2d2f48", "#f0b63a"]],
    corps(m, [a, noir, bande]) {
      m.laque(noir).tour(0, 0, 0, [[0.24, 0], [0.25, 0.02], [0.24, 0.07], [0.12, 0.11], [0.07, 0.17]], 24);
      m.laque(noir).fut(0, 0.1, 0, 0.074, 1.15, 0.01, 16);
      for (const y of [0.32, 0.52]) m.laque(bande).fut(0, y, 0, 0.081, 0.1, 0.01, 16);
      // le bouton des piétons
      m.laque(a).bloc(0, 0.86, 0.07, 0.09, 0.12, 0.045, 0.03, { seg: 2 });
      m.or().poser(0, 0.83, 0.11, { rx: Math.PI / 2 }, () => void m.fut(0, -0.005, 0, 0.042, 0.02, 0.006, 16));
      m.laque("#e23a34").boule(0, 0.83, 0.127, 0.028, 0.028, 0.015, 10);
      m.lueur("#7af0a0", 0.5).bloc(0, 0.92, 0.112, 0.04, 0.012, 0.006, 0.005, { seg: 1 });
      // la boîte, son liseré et son dos
      m.laque(bande).bloc(0, 1.65, -0.045, 0.225, 0.47, 0.03, 0.03, { seg: 2 });
      m.laque(a).bloc(0, 1.65, 0.0, 0.18, 0.43, 0.125, 0.07, { seg: 3 });
      m.laque(noir).bloc(0, 1.65, 0.105, 0.145, 0.395, 0.03, 0.03, { seg: 2 });
      m.laque(noir).bloc(0, 1.65, -0.1, 0.1, 0.3, 0.04, 0.03, { seg: 1 });
      for (const y of [1.45, 1.65, 1.85]) m.or().boule(0, y, -0.142, 0.018, 0.018, 0.01, 8);
      m.or().fut(0, 1.2, 0, 0.1, 0.05, 0.015, 18);
      for (const [i, c] of ["#ff4238", "#ffb52e", "#3ddc72"].entries()) {
        const y = 1.92 - i * 0.27;
        m.poser(0, y, 0.13, { rx: Math.PI / 2 }, () => {
          m.laque(nuance(noir, 1.2)).anneau(0, 0, 0, 0.108, 0.016, { seg: 24, coupe: 6 });
          m.laque(nuance(c, 0.42)).boule(0, 0, 0, 0.1, 0.03, 0.1, 18);
        });
        // la visière
        const v = (r: number, s: number) => (u: number, w: number): P3 => {
          const t = (s > 0 ? 1 - u : u) * Math.PI;
          return [Math.cos(t) * r, y + Math.sin(t) * r, 0.125 + w * (0.05 + 0.1 * Math.sin(t))];
        };
        m.laque(a).nappe(v(0.127, -1), 14, 1);
        m.laque(noir).nappe(v(0.115, 1), 14, 1);
        const bord: P3[] = [];
        for (let k = 0; k <= 14; k++) bord.push(v(0.121, 1)(k / 14, 1));
        lien(m.laque(a), bord, 0.011, 6, 1);
      }
      m.laque(a).tour(0, 2.07, 0, [[0.12, 0], [0.11, 0.02], [0.05, 0.035], [0, 0.037]], 16);
      m.poser(0.01, 2.1, 0.0, { ry: 0.35 }, () => pigeon(m));
    },
    parties: ["#f0180c", "#ff9500", "#0fc24a"].map((c, i) => ({
      id: `feu-${i}`,
      pivot: [0, 1.92 - i * 0.27, 0.135] as P3,
      faire: (m: Volume) => void m.lueur(c, 0.75).boule(0, 0, 0, 0.101, 0.101, 0.04, 18),
      // vert 3 s, orange 1 s, rouge 3 s
      bouger: (e: { t: number; allume: boolean }) => {
        const q = (e.t + 4) % 7;
        const feu = q < 3 ? 2 : q < 4 ? 1 : 0;
        return { e: e.allume && feu === i ? 1 : 0.001 };
      },
    })),
  },
  {
    id: "cabine-telephone",
    nom: "Cabine téléphonique",
    rayon: "deco",
    univers: "rue",
    pose: "sol",
    l: 1.05,
    p: 1.05,
    h: 2.4,
    geste: "sonner",
    places: [{ x: 0, y: 0, z: 0.85, ry: Math.PI }],
    allume: true,
    lampe: { x: 0, y: 1.7, z: 0.15, c: [1.0, 0.82, 0.52], portee: 2.8, force: 0.9 },
    couleurs: [["#d42f2f", "#f0b63a", "#2a2a35"], ["#2f6fb5", "#f0e2c0", "#2a2a35"], ["#3f8f6a", "#f0b63a", "#2f2622"], ["#e08a2e", "#fff1dc", "#3a2f4a"]],
    corps(m, [a, or, noir]) {
      m.laque(nuance(a, 0.72)).bloc(0, 0.05, 0, 0.5, 0.05, 0.5, 0.04, { seg: 2 });
      m.peindre("#5a5566", { brille: 0.2 }).bloc(0, 0.1, 0.02, 0.4, 0.015, 0.42, 0.01, { seg: 1 });
      const H = 1.92;
      for (const x of [-1, 1]) for (const z of [-1, 1]) m.laque(a).bloc(x * 0.43, 0.1 + H / 2, z * 0.43, 0.055, H / 2, 0.055, 0.035, { seg: 2 });
      // trois côtés vitrés : soubassement et croisillons
      for (const k of [1, 2, 3])
        m.poser(0, 0, 0, { ry: (k * Math.PI) / 2 }, () => {
          m.laque(a).bloc(0, 0.26, 0.43, 0.4, 0.17, 0.035, 0.02, { seg: 1 });
          m.laque(nuance(a, 1.12)).bloc(0, 0.26, 0.462, 0.29, 0.1, 0.012, 0.01, { seg: 1 });
          for (const x of [-0.14, 0.14]) m.laque(a).bloc(x, 1.06, 0.43, 0.014, 0.65, 0.016, 0.012, { seg: 1 });
          for (const y of [0.74, 1.06, 1.38]) m.laque(a).bloc(0, y, 0.43, 0.39, 0.016, 0.018, 0.012, { seg: 1 });
        });
      // l'entrée, en arche
      for (const s of [-1, 1]) lien(m.laque(a), [[s * 0.36, 1.45, 0.43], [s * 0.34, 1.6, 0.43], [s * 0.24, 1.7, 0.43], [s * 0.1, 1.73, 0.43]], 0.035, 8, 3);
      // le bandeau éclairé, sans un mot : un combiné doré
      m.laque(a).bloc(0, 1.86, 0, 0.485, 0.15, 0.485, 0.05, { seg: 2 });
      for (const k of [0, 1, 2, 3])
        m.poser(0, 1.86, 0, { ry: (k * Math.PI) / 2 }, () => {
          m.lueur("#fff0c8", 0.6).bloc(0, 0, 0.482, 0.33, 0.075, 0.014, 0.012, { seg: 1 });
          lien(m.laque(noir), [[-0.12, -0.012, 0.505], [-0.06, 0.028, 0.505], [0.06, 0.028, 0.505], [0.12, -0.012, 0.505]], 0.017, 6, 3);
          for (const s of [-1, 1]) m.boule(s * 0.12, -0.02, 0.505, 0.036, 0.028, 0.018, 8);
        });
      m.laque(nuance(a, 0.85)).bloc(0, 2.035, 0, 0.52, 0.035, 0.52, 0.03, { seg: 2 });
      m.laque(a).nappe((u, v) => {
        // le toit bombé, carré en bas
        const [x, z] = [(u - 0.5) * 2, (0.5 - v) * 2];
        return [x * 0.47, 2.06 + 0.2 * Math.pow(Math.max(0, (1 - x ** 4) * (1 - z ** 4)), 0.5), z * 0.47];
      }, 14, 14);
      m.or(or).fut(0, 2.25, 0, 0.07, 0.03, 0.01, 16).boule(0, 2.32, 0, 0.055, 0.06, 0.055, 12);
      m.lueur("#fff0c8", 0.9).tour(0, 1.7, 0, [[0.001, -0.045], [0.08, -0.03], [0.11, 0.01]], 16);
      // l'appareil au fond
      m.laque(noir).bloc(0, 1.12, -0.33, 0.2, 0.3, 0.085, 0.05, { seg: 2 });
      m.acier().bloc(0, 1.09, -0.245, 0.15, 0.1, 0.012, 0.01, { seg: 1 });
      m.poser(0.035, 1.09, -0.228, { rx: Math.PI / 2 }, () => {
        m.or(or).fut(0, 0, 0, 0.082, 0.018, 0.006, 20);
        m.laque(noir);
        for (let i = 0; i < 9; i++) m.disque(Math.cos(i * 0.6 + 0.3) * 0.058, 0.0195, Math.sin(i * 0.6 + 0.3) * 0.058, 0.012, 1, 8);
        m.laque(a).disque(0, 0.0195, 0, 0.034, 1, 14);
      });
      m.or(or).bloc(-0.1, 1.13, -0.23, 0.022, 0.03, 0.01, 0.008, { seg: 1 });
      m.acier().bloc(0, 0.9, -0.25, 0.07, 0.035, 0.03, 0.015, { seg: 1 });
      for (const s of [-1, 1]) lien(m.or(or), [[s * 0.1, 1.32, -0.25], [s * 0.1, 1.33, -0.19], [s * 0.1, 1.37, -0.165]], 0.018, 6, 3);
      lien(m.acier("#aab4c0"), [[-0.17, 1.35, -0.2], [-0.24, 1.1, -0.17], [-0.23, 0.85, -0.19], [-0.17, 0.88, -0.28]], 0.014, 6, 5);
      // la tablette et l'annuaire
      m.laque(a).bloc(0, 0.72, -0.28, 0.3, 0.025, 0.13, 0.02, { seg: 1 });
      m.tissu("#fff1dc").bloc(0.14, 0.765, -0.26, 0.09, 0.02, 0.07, 0.01, { seg: 1 });
      m.tissu("#f3c33c").bloc(0.14, 0.79, -0.26, 0.095, 0.008, 0.075, 0.006, { seg: 1 });
      m.poser(-0.485, 0.98, 0.1, { ry: -Math.PI / 2, rz: 0.08 }, () => facture(m));
    },
    verre(m) {
      for (const k of [1, 2, 3]) m.poser(0, 0, 0, { ry: (k * Math.PI) / 2 }, () => void m.peindre("#bfe6f2", { braise: 0 }).bloc(0, 1.06, 0.43, 0.38, 0.64, 0.004, 0, { seg: 1, sans: "x+x-y+y-" }));
    },
    parties: [
      {
        id: "combine",
        pivot: [0, 1.4, -0.17],
        faire(m, [, or, noir]) {
          lien(m.laque(noir), [[-0.15, 0, 0], [-0.08, 0.035, 0], [0.08, 0.035, 0], [0.15, 0, 0]], 0.028, 10, 4);
          for (const s of [-1, 1]) {
            m.laque(noir).fut(s * 0.15, -0.055, 0, 0.052, 0.06, 0.02, 16, 0.042);
            m.or(or).anneau(s * 0.15, -0.045, 0, 0.05, 0.008, { seg: 16, coupe: 5 });
          }
        },
        // il tressaute quand on s'en sert
        bouger: (e) => {
          const k = e.occupe && e.depuis % 2 < 1.1 ? 1 : 0;
          return { y: k * (0.03 + 0.012 * Math.sin(e.t * 47)), rz: k * 0.13 * Math.sin(e.t * 38) };
        },
      },
    ],
  },
  {
    id: "banc",
    nom: "Banc public",
    rayon: "assises",
    univers: "rue",
    pose: "sol",
    l: 1.9,
    p: 0.8,
    h: 1.3,
    geste: "asseoir",
    places: [{ x: -0.42, y: 0.5, z: 0.08 }, { x: 0.36, y: 0.5, z: 0.08 }],
    couleurs: [["#3f8f5f", "#2f3a3f", "#f0b63a"], ["#c8763a", "#3a3038", "#f0b63a"], ["#4a7fd0", "#f0e8d8", "#f0b63a"], ["#d8443a", "#3a3f4a", "#f3dca0"]],
    corps(m, [a, fer, or]) {
      const teinte = [0.9, 1.06, 0.96, 1.1];
      for (let i = 0; i < 4; i++) m.laque(nuance(a, teinte[i])).bloc(0, 0.455 - 0.012 * (i === 0 ? 0 : i === 3 ? 1.6 : 1), -0.17 + i * 0.135, 0.86, 0.034, 0.058, 0.03, { seg: 2 });
      for (let i = 0; i < 3; i++) m.laque(nuance(a, teinte[i + 1])).poser(0, 0.63 + i * 0.145, -0.285 - i * 0.04, { rx: -0.26 }, () => void m.bloc(0, 0, 0, 0.86, 0.06, 0.032, 0.028, { seg: 2 }));
      for (const x of [-0.66, 0.66]) {
        // les pieds en fonte, tout en volutes
        lien(m.laque(fer), [[x, 0.05, 0.31], [x, 0.14, 0.27], [x, 0.3, 0.23], [x, 0.385, 0.27]], 0.038, 10, 4);
        lien(m, [[x, 0.05, -0.34], [x, 0.2, -0.25], [x, 0.4, -0.25], [x, 0.7, -0.33], [x, 1.0, -0.415]], 0.036, 10, 4);
        m.baton([x, 0.4, -0.26], [x, 0.4, 0.29], 0.034, 10);
        lien(m, [[x, 0.13, 0.27], [x, 0.24, 0.08], [x, 0.24, -0.08], [x, 0.15, -0.27]], 0.024, 8, 4);
        lien(m, [[x, 0.72, -0.31], [x, 0.76, -0.12], [x, 0.74, 0.12], [x, 0.66, 0.24], [x, 0.56, 0.23], [x, 0.44, 0.24]], 0.034, 10, 4);
        for (const z of [-0.345, 0.315]) m.boule(x, 0.035, z, 0.055, 0.035, 0.06, 10);
        m.or(or).boule(x, 0.72, 0.17, 0.045, 0.045, 0.045, 10).boule(x, 1.02, -0.42, 0.045, 0.045, 0.045, 10);
      }
      m.or(or);
      for (const x of [-0.66, 0.66]) for (let i = 0; i < 3; i++) m.boule(x, 0.64 + i * 0.145, -0.248 - i * 0.04, 0.016, 0.016, 0.01, 6);
      // l'habitué, et ce qu'il est venu chercher
      m.poser(0.3, 0.985, -0.39, { ry: 0.35 }, () => pigeon(m));
      m.tissu("#e8b878").poser(0.79, 0.485, 0.02, { ry: 0.5 }, () => void m.bloc(0, 0.02, 0, 0.05, 0.02, 0.08, 0.018, { seg: 1 }));
      m.poser(-0.3, 0.02, 0.33, { rx: -1.45, rz: 0.3 }, () => facture(m));
    },
  },
  {
    id: "poubelle-rat",
    nom: "Poubelle habitée",
    rayon: "deco",
    univers: "rue",
    pose: "sol",
    l: 0.85,
    p: 0.8,
    h: 1.4,
    couleurs: [["#8d9aa8", "#c3bccb", "#4a7fb5"], ["#5f9f7a", "#a08a78", "#d8443a"], ["#d9a23a", "#8d8a96", "#7a5bb5"]],
    corps(m, [zinc, , casq]) {
      const r = (v: number) => 0.26 + 0.05 * v;
      m.acier(zinc).nappe((u, v) => {
        const q = r(v) + 0.013 * Math.cos(u * TAU * 16) * Math.min(1, 12 * v * (1 - v));
        return [Math.cos(u * TAU) * q, 0.03 + v * 0.7, -Math.sin(u * TAU) * q];
      }, 96, 5);
      m.acier(nuance(zinc, 1.12)).anneau(0, 0.035, 0, 0.262, 0.024, { seg: 30, coupe: 8 }).anneau(0, 0.73, 0, 0.312, 0.026, { seg: 32, coupe: 8 });
      m.acier(nuance(zinc, 0.9)).tour(0, 0.36, 0, [[0.285, 0], [0.3, 0.01], [0.303, 0.045], [0.29, 0.055]], 32);
      m.peindre("#2a2430", { brille: 0.05 }).disque(0, 0.6, 0, 0.283, 1, 28).nappe((u, v) => [Math.cos(u * TAU) * -0.286, 0.6 + v * 0.13, -Math.sin(u * TAU) * 0.286], 24, 1);
      for (const s of [-1, 1]) lien(m.acier(nuance(zinc, 0.75)), [[s * 0.29, 0.6, -0.08], [s * 0.37, 0.57, -0.075], [s * 0.39, 0.54, 0], [s * 0.37, 0.57, 0.075], [s * 0.29, 0.6, 0.08]], 0.022, 8, 4);
      // ce qui déborde : une peau de banane, une arête, un billet
      m.peindre("#ffd23c", { brille: 0.4 });
      for (const [i, a] of [0.55, 0.95, 1.35].entries()) {
        const [x, z] = [Math.sin(a - 2.15), Math.cos(a - 2.15)];
        lien(m, [[x * 0.24, 0.74, z * 0.24], [x * 0.33, 0.785, z * 0.33], [x * 0.385, 0.7, z * 0.385], [x * (0.38 + i * 0.01), 0.58 - (i % 2) * 0.05, z * 0.38]], (u) => 0.05 * (1 - u * 0.75), 8, 4);
      }
      m.peindre("#6b4a2a").baton([-0.24, 0.77, 0.09], [-0.25, 0.85, 0.09], 0.018, 6);
      m.poser(0.29, 0.78, 0.13, { rz: -0.5, ry: 0.5 }, () => {
        m.peindre("#fff6e6", { brille: 0.4 }).baton([0, -0.12, 0], [0, 0.16, 0], 0.013, 6);
        for (const [i, y] of [0.0, 0.05, 0.1].entries()) m.baton([-0.055 + i * 0.01, y - 0.02, 0], [0, y, 0], 0.01, 5).baton([0.055 - i * 0.01, y - 0.02, 0], [0, y, 0], 0.01, 5);
        m.boule(0, 0.2, 0, 0.05, 0.055, 0.03, 10);
        m.laque("#1d1712").boule(0.012, 0.21, 0.028, 0.013, 0.013, 0.008, 6);
      });
      // ses pattes, qui ne lâchent jamais le bord
      for (const s of [-1, 1]) {
        m.peindre("#f4a3b0", { brille: 0.35 }).boule(s * 0.13, 0.765, 0.285, 0.05, 0.034, 0.045, 10);
        for (const k of [-1, 0, 1]) m.boule(s * 0.13 + k * 0.032, 0.745, 0.322, 0.017, 0.028, 0.017, 6);
      }
      // un vieux graffiti : une petite étoile
      m.laque(casq).poser(0.0, 0.2, 0.291, { rx: 0.07, rz: 0.2 }, () => void m.etoile(0, 0, 0, 0.085, 0.02));
    },
    parties: [
      {
        id: "rat",
        pivot: [0, 0.74, -0.02],
        faire(m, [zinc, poil, casq]) {
          m.peindre(poil, { brille: 0.35 }).boule(0, -0.08, 0, 0.17, 0.24, 0.15, 14);
          m.poser(0, 0.24, 0.03, { rx: 0.05, e: 0.42 }, () => teteRat(m, poil, casq));
          // le couvercle, en guise de chapeau
          m.poser(0.03, 0.45, -0.03, { rx: -0.14, rz: -0.14 }, () => {
            m.acier(nuance(zinc, 1.08)).tour(0, 0, 0, [[0.27, -0.03], [0.335, -0.03], [0.345, -0.01], [0.335, 0.01], [0.27, 0.03], [0.15, 0.065], [0, 0.075]], 28);
            m.acier(nuance(zinc, 0.8)).disque(0, -0.02, 0, 0.3, -1, 24);
            lien(m.acier(nuance(zinc, 0.75)), [[-0.08, 0.065, 0], [-0.07, 0.12, 0], [0, 0.135, 0], [0.07, 0.12, 0], [0.08, 0.065, 0]], 0.02, 8, 3);
          });
        },
        // il guette, puis replonge
        bouger: (e) => {
          const k = Math.min(1, Math.max(0, 0.5 + 1.1 * Math.sin(e.t * 0.9 + 0.6)));
          const q = k * k * (3 - 2 * k);
          return { y: -0.41 + 0.41 * q, ry: q * 0.35 * Math.sin(e.t * 1.7) };
        },
      },
    ],
  },
];

/** Une boule à neige de panneaux : le ballon de foot, ses douze pentagones et ses vingt hexagones bombés. `forme` déforme la sphère unité. */
function ballon(m: Volume, clair: Couleur, sombre: Couleur, forme: (p: P3) => P3, fin = 3) {
  const f = (1 + Math.sqrt(5)) / 2;
  const S: P3[] = [];
  for (const a of [-1, 1]) for (const b of [-f, f]) S.push([0, a, b], [a, b, 0], [b, 0, a]);
  const l = Math.hypot(1, f);
  const pres = (a: P3, b: P3) => Math.abs(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) - 2) < 0.01;
  const tiers = (a: P3, b: P3): P3 => [0, 1, 2].map((k) => (2 * a[k] + b[k]) / 3 / l) as P3;
  const un = (p: number[]): P3 => {
    const q = Math.hypot(...p);
    return [p[0] / q, p[1] / q, p[2] / q];
  };
  const panneau = (contour: P3[], c: Couleur) => {
    const centre = un([0, 1, 2].map((k) => contour.reduce((s, p) => s + p[k], 0)));
    // ordre autour du centre, vu du dehors
    const u = un([0, 1, 2].map((k) => contour[0][k] - centre[k] * contour[0].reduce((s, q, i) => s + q * centre[i], 0)));
    const v: P3 = [centre[1] * u[2] - centre[2] * u[1], centre[2] * u[0] - centre[0] * u[2], centre[0] * u[1] - centre[1] * u[0]];
    const ang = (p: P3) => Math.atan2(p[0] * v[0] + p[1] * v[1] + p[2] * v[2], p[0] * u[0] + p[1] * u[1] + p[2] * u[2]);
    const C = [...contour].sort((a, b) => ang(a) - ang(b));
    const bord: P3[] = C.flatMap((p, i) => Array.from({ length: fin }, (_, j) => [0, 1, 2].map((k) => p[k] + ((C[(i + 1) % C.length][k] - p[k]) * j) / fin) as P3));
    const rangs = fin > 2 ? [0, 0.5, 0.86, 1] : [0, 0.8, 1];
    const pt = (b: number, i: number): P3 => {
      const t = rangs[b];
      const d = un([0, 1, 2].map((k) => centre[k] * (1 - t) + bord[i % bord.length][k] * t));
      const r = 1 - 0.035 * t ** 8;
      return forme([d[0] * r, d[1] * r, d[2] * r]);
    };
    const P = rangs.map((_, b) => bord.map((_, i) => pt(b, i)));
    const N = P.map((g) => g.map(() => [0, 0, 0]));
    const T: [number, number][][] = [];
    for (let b = 0; b < rangs.length - 1; b++)
      for (let i = 0; i < bord.length; i++) {
        const j = (i + 1) % bord.length;
        T.push([[b, i], [b + 1, i], [b + 1, j]]);
        if (b) T.push([[b, i], [b + 1, j], [b, j]]);
      }
    for (const t of T) {
      const [a, b, c] = t.map(([p, q]) => P[p][q]);
      const [x, y] = [[0, 1, 2].map((k) => b[k] - a[k]), [0, 1, 2].map((k) => c[k] - a[k])];
      const n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]];
      for (const [p, q] of t) for (let k = 0; k < 3; k++) N[p][q][k] += n[k];
    }
    const milieu = [0, 0, 0];
    N[0].forEach((n) => n.forEach((q, k) => (milieu[k] += q)));
    N[0].forEach((n) => milieu.forEach((q, k) => (n[k] = q)));
    m.peindre(c, { brille: 0.5 });
    const id = P.map((g, b) => g.map((p, i) => m.som(...p, ...un(N[b][i]))));
    for (const t of T) m.tri(id[t[0][0]][t[0][1]], id[t[1][0]][t[1][1]], id[t[2][0]][t[2][1]]);
  };
  for (const s of S) panneau(S.filter((o) => pres(s, o)).map((o) => tiers(s, o)), sombre);
  for (let i = 0; i < 12; i++) for (let j = i + 1; j < 12; j++) for (let k = j + 1; k < 12; k++) if (pres(S[i], S[j]) && pres(S[j], S[k]) && pres(S[i], S[k])) panneau([tiers(S[i], S[j]), tiers(S[j], S[i]), tiers(S[j], S[k]), tiers(S[k], S[j]), tiers(S[k], S[i]), tiers(S[i], S[k])], clair);
}

/** Un disque de fonte colorée, debout, dans l'axe x : rayon, demi-épaisseur. */
function disqueFonte(m: Volume, x: number, r: number, e: number, c: Couleur) {
  m.poser(x, 0, 0, { rz: Math.PI / 2 }, () => {
    m.laque(c).tour(0, 0, 0, [[r * 0.55, -e * 0.7], [r * 0.82, -e], [r * 0.95, -e], [r, -e * 0.6], [r, e * 0.6], [r * 0.95, e], [r * 0.82, e], [r * 0.55, e * 0.7]], 24);
    for (const s of [1, -1] as const) m.laque(nuance(c, 0.82)).disque(0, s * e * 0.7, 0, r * 0.56, s, 22);
  });
}

/** Un gant de boxe, le poing vers +y, 0,3 de haut. */
function gant(m: Volume, c: Couleur, blanc: Couleur) {
  m.laque(c).bloc(0, 0.19, 0, 0.09, 0.105, 0.075, 0.07, { seg: 3 });
  lien(m, [[0.05, 0.1, 0.05], [0.085, 0.16, 0.075], [0.06, 0.225, 0.08]], 0.036, 8, 3).boule(0.06, 0.225, 0.08, 0.037, 0.037, 0.037, 8);
  m.peindre(blanc).fut(0, 0, 0, 0.066, 0.085, 0.02, 16);
  m.laque(nuance(c, 0.8)).anneau(0, 0.045, 0, 0.067, 0.01, { seg: 16, coupe: 5 });
}

const RING: readonly Meuble[] = [
  {
    id: "sac-frappe",
    nom: "Sac de frappe",
    rayon: "jeux",
    univers: "ring",
    pose: "sol",
    l: 1.1,
    p: 1.45,
    h: 2.3,
    geste: "frapper",
    places: [{ x: 0, y: 0, z: 0.95, ry: Math.PI }],
    couleurs: [["#d8302f", "#2f3a4a", "#f0b63a", "#fff1dc"], ["#2fb3a8", "#4a3022", "#f0b63a", "#fff1dc"], ["#f0a52e", "#3a3550", "#d9e0e6", "#fff1dc"], ["#8a4a2a", "#2f4a4a", "#f0b63a", "#f3dca0"]],
    corps(m, [, fer, or]) {
      // le pied en patin, la potence et sa jambe de force
      m.laque(fer).bloc(0, 0.05, -0.55, 0.5, 0.05, 0.12, 0.045, { seg: 2 });
      for (const s of [-1, 1]) m.laque(fer).poser(s * 0.36, 0.05, -0.1, { ry: -s * 0.12 }, () => void m.bloc(0, 0, 0, 0.075, 0.05, 0.5, 0.045, { seg: 2 }));
      for (const s of [-1, 1]) m.laque(or).fut(s * 0.36, 0.1, -0.55, 0.11, 0.09, 0.025, 18);
      m.laque(fer).bloc(0, 1.13, -0.55, 0.07, 1.08, 0.07, 0.045, { seg: 2 });
      m.bloc(0, 2.19, -0.24, 0.065, 0.065, 0.38, 0.045, { seg: 2 });
      m.laque(nuance(fer, 1.3)).baton([0, 1.75, -0.5], [0, 2.15, -0.12], 0.042, 10);
      for (const y of [0.3, 0.42, 0.54]) m.laque(or).bloc(0, y, -0.55, 0.076, 0.03, 0.076, 0.02, { seg: 1 });
      m.or().boule(0, 2.19, 0.145, 0.05, 0.05, 0.03, 12);
      for (const y of [1.76, 2.05]) for (const s of [-1, 1]) m.or().boule(s * 0.07, y, -0.55, 0.02, 0.026, 0.026, 8);
      m.acier().poser(0, 2.1, 0.05, { rz: Math.PI / 2 }, () => void m.anneau(0, 0, 0, 0.035, 0.014, { seg: 14, coupe: 6 }));
      // une paire de gants pendue au poteau
      for (const s of [-1, 1]) {
        lien(m.tissu("#fff1dc"), [[s * 0.075, 1.42, -0.5], [s * 0.15, 1.36, -0.45], [s * 0.17, 1.24, -0.43]], 0.012, 6, 3);
        m.poser(s * 0.17, 1.26, -0.43, { rz: Math.PI - s * 0.12, ry: s * 0.4 }, () => gant(m, or, "#fff1dc"));
      }
    },
    parties: [
      {
        id: "sac",
        pivot: [0, 2.08, 0.05],
        faire(m, [a, , or, clair]) {
          for (let i = 0; i < 4; i++) {
            const t = (i / 4) * TAU + 0.785;
            m.acier().baton([0, -0.02, 0], [Math.cos(t) * 0.17, -0.33, Math.sin(t) * 0.17], 0.013, 6);
            m.or().boule(Math.cos(t) * 0.18, -0.35, Math.sin(t) * 0.18, 0.026, 0.026, 0.026, 8);
          }
          m.acier().boule(0, -0.02, 0, 0.032, 0.032, 0.032, 10);
          // le sac, un peu ventru, ses coutures et ses bandes
          m.peindre(a, { brille: 0.6 }).tour(0, -1.5, 0, [[0, 0], [0.16, 0.005], [0.215, 0.035], [0.235, 0.1], [0.25, 0.4], [0.245, 0.75], [0.235, 1.06], [0.215, 1.12], [0.17, 1.15], [0, 1.152]], 28);
          m.peindre(clair, { brille: 0.4 }).tour(0, -1.5, 0, [[0.238, 0.1], [0.247, 0.11], [0.251, 0.21], [0.245, 0.22]], 28);
          m.tour(0, -1.5, 0, [[0.241, 0.95], [0.249, 0.96], [0.246, 1.05], [0.236, 1.06]], 28);
          for (const s of [-1, 1]) for (let i = 0; i < 7; i++) m.tissu(nuance(a, 0.55)).poser(s * 0.247, -1.18 + i * 0.09, -0.02, { rx: 0.5 * s }, () => void m.boule(0, 0, 0, 0.01, 0.024, 0.01, 5));
          // la tête de celui qu'on aime frapper
          const surf = (x: number, y: number, e = 0): P3 => [x, y, Math.sqrt(0.25 ** 2 - x * x) + e];
          m.laque("#2a2026");
          for (const s of [-1, 1]) {
            lien(m, [surf(s * 0.045, -0.86, 0.006), surf(s * 0.1, -0.82, 0.006), surf(s * 0.155, -0.795, 0.006)], 0.017, 6, 3);
            if (s < 0) for (const k of [-1, 1]) lien(m, [surf(-0.1 - 0.036, -0.9 - k * 0.032, 0.004), surf(-0.1, -0.9, 0.008), surf(-0.1 + 0.036, -0.9 + k * 0.032, 0.004)], 0.012, 6, 2);
          }
          m.peindre("#ffffff", { brille: 0.7 }).boule(...surf(0.1, -0.905, -0.006), 0.045, 0.048, 0.03, 12);
          m.laque("#2a2026").boule(...surf(0.09, -0.905, 0.022), 0.017, 0.02, 0.01, 8);
          // une bosse et ses pansements en croix
          for (const k of [-1, 1]) m.tissu("#f2c79a").poser(...surf(-0.03, -0.68, 0.004), { rz: k * 0.65 }, () => void m.bloc(0, 0, 0, 0.075, 0.024, 0.014, 0.012, { seg: 1 }));
          // la grimace et la dent en or
          m.laque("#2a2026").poser(...surf(0, -1.03, -0.012), {}, () => void m.bloc(0, 0, 0, 0.1, 0.042, 0.022, 0.02, { seg: 2 }));
          for (const [i, x] of [-0.066, -0.022, 0.022, 0.066].entries()) (i === 2 ? m.or(or) : m.laque("#fff6e6")).bloc(x, -1.03 + 0.012, 0.25 - x * x * 2.2, 0.018, 0.022, 0.01, 0.007, { seg: 1 });
        },
        // un coup toutes les 1,3 s, puis il se calme
        bouger: (e) => {
          if (!e.occupe) return { rz: 0.012 * Math.sin(e.t * 1.2) };
          const q = e.depuis % 1.3;
          const a = Math.exp(-1.9 * q) * Math.sin(q * 7.25);
          const cote = Math.floor(e.depuis / 1.3) % 2 ? 1 : -1;
          return { rx: 0.36 * a, rz: 0.16 * cote * a };
        },
      },
    ],
  },
  {
    id: "coin-ring",
    nom: "Coin du ring",
    rayon: "deco",
    univers: "ring",
    pose: "sol",
    l: 1.6,
    p: 1.6,
    h: 1.5,
    couleurs: [["#d8302f", "#54c4cf", "#f0b63a", "#fff6e6"], ["#2f6fd8", "#f3dca0", "#d9e0e6", "#fff6e6"], ["#7a45c0", "#f29ab4", "#f0b63a", "#fff6e6"]],
    corps(m, [a, tapis, or, blanc]) {
      // l'estrade : jupe rouge, dalles bleues, galon blanc
      m.tissu(a).bloc(0, 0.11, 0, 0.77, 0.11, 0.77, 0.05, { seg: 2 });
      m.peindre(blanc).bloc(0, 0.2, 0, 0.785, 0.022, 0.785, 0.02, { seg: 1 });
      for (const x of [-1, 1]) for (const z of [-1, 1]) m.tissu(nuance(tapis, x * z > 0 ? 1.08 : 0.92)).bloc(x * 0.38, 0.235, z * 0.38, 0.372, 0.035, 0.372, 0.03, { seg: 2 });
      for (const s of [-1, 1]) for (const k of [0, 1]) m.or(or).poser(k ? 0.775 : s * 0.4, 0.1, k ? s * 0.4 : 0.775, { ry: k ? Math.PI / 2 : 0 }, () => void m.etoile(0, 0, 0, 0.06, 0.025));
      const [X, Z] = [-0.62, -0.62];
      // le grand poteau, ses coussins, son bonnet
      m.acier().fut(X, 0.25, Z, 0.055, 1.1, 0.01, 16);
      m.or(or).fut(X, 0.26, Z, 0.1, 0.05, 0.015, 20).boule(X, 1.4, Z, 0.085, 0.08, 0.085, 16);
      const cordes = [0.58, 0.86, 1.14];
      m.poser(X + 0.055, 0, Z + 0.055, { ry: Math.PI / 4 }, () => {
        for (const y of cordes) m.laque(a).bloc(0, y, 0.045, 0.125, 0.105, 0.06, 0.05, { seg: 2, gonfle: 0.015, coupe: 2 });
        for (const y of cordes) m.or(or).boule(0, y, 0.122, 0.022, 0.022, 0.012, 8);
      });
      // les petits poteaux du bout
      for (const [x, z] of [[0.68, Z], [X, 0.68]]) {
        m.acier().fut(x, 0.25, z, 0.04, 1.0, 0.01, 14);
        m.laque(a).boule(x, 1.27, z, 0.062, 0.06, 0.062, 12);
        m.or(or).fut(x, 0.26, z, 0.07, 0.035, 0.01, 16);
      }
      for (const [i, y] of cordes.entries()) {
        m.peindre([a, blanc, a][i], { brille: 0.45 });
        for (const k of [0, 1]) {
          const p = (u: number, b = 0): P3 => (k ? [X + b, y - 0.018 * Math.sin(u * Math.PI), Z + 1.3 * u] : [X + 1.3 * u, y - 0.018 * Math.sin(u * Math.PI), Z + b]);
          lien(m, [p(0.04), p(0.35), p(0.65), p(1)], 0.032, 10, 2);
        }
      }
      for (const k of [0, 1]) for (const u of [0.45, 0.75]) m.tissu(blanc).bloc(k ? X : X + 1.3 * u, 0.86, k ? Z + 1.3 * u : Z, 0.014, 0.3, 0.014, 0.01, { seg: 1 });
      // le tabouret, la serviette et le seau
      m.laque(blanc).fut(-0.12, 0.6, -0.12, 0.17, 0.06, 0.025, 22);
      m.laque(a).tour(-0.12, 0.655, -0.12, [[0.13, 0], [0.125, 0.02], [0, 0.025]], 20);
      for (let i = 0; i < 3; i++) {
        const t = i * 2.094 + 0.4;
        m.acier().baton([-0.12 + Math.cos(t) * 0.11, 0.6, -0.12 + Math.sin(t) * 0.11], [-0.12 + Math.cos(t) * 0.18, 0.285, -0.12 + Math.sin(t) * 0.18], 0.022, 8);
      }
      m.or(or).anneau(-0.12, 0.42, -0.12, 0.15, 0.013, { seg: 20, coupe: 6 });
      m.acier("#aebac6").tour(0.32, 0.27, 0.16, [[0.1, 0], [0.11, 0.01], [0.14, 0.2], [0.15, 0.205], [0.148, 0.22], [0.135, 0.215], [0.125, 0.12]], 22);
      m.laque("#7fd0f5").disque(0.32, 0.44, 0.16, 0.13, 1, 18);
      m.peindre("#ffcf4a", { brille: 0.15 }).poser(0.36, 0.47, 0.18, { rx: 0.4, ry: 0.5 }, () => void m.bloc(0, 0, 0, 0.065, 0.032, 0.045, 0.02, { seg: 1 }));
      lien(m.acier(), [[0.18, 0.48, 0.16], [0.17, 0.56, 0.2], [0.3, 0.6, 0.31], [0.45, 0.55, 0.22], [0.46, 0.48, 0.16]], 0.01, 6, 4);
      m.tissu("#ffffff").nappe((u, v) => {
        // la serviette jetée sur la corde du haut
        const t = (v - 0.5) * 2;
        const y = 1.18 - Math.pow(Math.abs(t), 1.6) * 0.42;
        return [0.05 + (u - 0.5) * 0.3 * (1 + 0.05 * Math.sin(v * 9)), y, Z + 0.045 * Math.sign(t) * Math.min(1, Math.abs(t) * 5) + 0.012 * Math.sin(u * 14)];
      }, 14, 16);
      for (const s of [-1, 1]) m.tissu(a).bloc(0.05, 0.83, Z + s * 0.045, 0.15, 0.02, 0.02, 0.012, { seg: 1 });
      // les gants abandonnés
      m.poser(0.45, 0.33, -0.3, { rx: 1.45, rz: 0.7 }, () => gant(m, a, blanc));
      m.poser(0.25, 0.33, 0.52, { rx: 1.45, rz: -0.5 }, () => gant(m, a, blanc));
    },
  },
  {
    id: "haltere",
    nom: "Barre et haltères",
    rayon: "jeux",
    univers: "ring",
    pose: "sol",
    l: 2.1,
    p: 1.0,
    h: 1.25,
    geste: "frapper",
    places: [{ x: 0, y: 0, z: 0.85, ry: Math.PI }],
    couleurs: [["#2fae5a", "#f3c33c", "#2f8fd8", "#dd3b33", "#d9a066"], ["#dd3b33", "#fff1dc", "#2f3a4a", "#2f8fd8", "#8a5a3a"], ["#7a45c0", "#f29ab4", "#f0b63a", "#2fae8a", "#c08a52"]],
    corps(m, [, jaune, , rouge, bois]) {
      // le plancher, en lattes
      for (let i = 0; i < 6; i++) m.bois(nuance(bois, [1, 0.9, 1.08][i % 3])).bloc(-0.75 + i * 0.3, 0.045, -0.12, 0.146, 0.035, 0.34, 0.02, { seg: 1 });
      m.laque(jaune).bloc(0, 0.035, 0.24, 0.92, 0.035, 0.035, 0.03, { seg: 1 }).bloc(0, 0.035, -0.48, 0.92, 0.035, 0.035, 0.03, { seg: 1 });
      // les deux chandelles
      for (const s of [-1, 1]) {
        m.laque("#39414f").bloc(s * 0.46, 0.1, -0.12, 0.07, 0.035, 0.26, 0.03, { seg: 1 });
        m.bloc(s * 0.46, 0.46, -0.16, 0.05, 0.4, 0.05, 0.03, { seg: 2 });
        lien(m.acier(), [[s * 0.46, 0.9, -0.18], [s * 0.46, 0.83, -0.17], [s * 0.46, 0.79, -0.12], [s * 0.46, 0.81, -0.05], [s * 0.46, 0.87, -0.035]], 0.034, 10, 4).boule(s * 0.46, 0.87, -0.035, 0.036, 0.036, 0.036, 10);
        for (const y of [0.3, 0.45, 0.6]) m.or().boule(s * 0.46, y, -0.107, 0.018, 0.018, 0.01, 6);
        m.laque(jaune).bloc(s * 0.46, 0.2, -0.16, 0.056, 0.03, 0.056, 0.02, { seg: 1 });
      }
      m.laque("#39414f").baton([-0.46, 0.3, -0.16], [0.46, 0.3, -0.16], 0.03, 8);
      // les deux kettlebells : le gros plus et le petit moins
      const poids = (x: number, z: number, e: number, c: Couleur, plus: boolean, ry: number) =>
        m.poser(x, 0, z, { e, ry }, () => {
          m.laque(c).tour(0, 0, 0, [[0, 0], [0.12, 0], [0.15, 0.015], [0.21, 0.1], [0.225, 0.19], [0.2, 0.29], [0.14, 0.355], [0.06, 0.385], [0, 0.39]], 26);
          lien(m, [[-0.11, 0.33, 0], [-0.155, 0.45, 0], [-0.12, 0.55, 0], [0, 0.575, 0], [0.12, 0.55, 0], [0.155, 0.45, 0], [0.11, 0.33, 0]], 0.042, 10, 3);
          for (const s of [1, -1]) {
            m.peindre("#fff9ec", { brille: 0.4 }).poser(0, 0.19, s * 0.195, { rx: (s * Math.PI) / 2 }, () => void m.fut(0, 0, 0, 0.14, 0.045, 0.012, 24));
            m.laque("#1f3a3a").bloc(0, 0.19, s * 0.245, 0.09, 0.03, 0.012, 0.01, { seg: 1 });
            if (plus) m.bloc(0, 0.19, s * 0.2455, 0.03, 0.09, 0.012, 0.01, { seg: 1 });
          }
        });
      poids(-0.72, 0.27, 0.92, jaune, true, 0.25);
      poids(0.7, 0.32, 0.62, rouge, false, -0.3);
      // la magnésie, dans sa coupelle
      m.laque("#ffffff").tour(0.33, 0.0, 0.35, [[0.06, 0], [0.065, 0.01], [0.1, 0.06], [0.09, 0.062], [0.07, 0.04]], 16);
      m.tissu("#ffffff").boule(0.33, 0.045, 0.35, 0.08, 0.035, 0.08, 10);
    },
    parties: [
      {
        id: "barre",
        pivot: [0, 0.85, -0.11],
        faire(m, [vert, jaune, bleu]) {
          m.acier("#dfe6ec").baton([-0.98, 0, 0], [0.98, 0, 0], 0.026, 12);
          for (const s of [-1, 1]) {
            disqueFonte(m, s * 0.63, 0.31, 0.045, vert);
            disqueFonte(m, s * 0.735, 0.27, 0.04, jaune);
            disqueFonte(m, s * 0.825, 0.21, 0.035, bleu);
            m.or().poser(s * 0.885, 0, 0, { rz: Math.PI / 2 }, () => void m.fut(0, -0.025, 0, 0.055, 0.05, 0.012, 16));
            m.acier().poser(s * 0.57, 0, 0, { rz: Math.PI / 2 }, () => void m.fut(0, -0.02, 0, 0.05, 0.04, 0.01, 14));
            m.tissu("#39414f").poser(s * 0.26, 0, 0, { rz: Math.PI / 2 }, () => void m.fut(0, -0.1, 0, 0.031, 0.2, 0.008, 12));
          }
        },
        // elle se soulève, tremble, retombe
        bouger: (e) => {
          if (!e.occupe) return {};
          const k = Math.max(0, Math.sin(e.depuis * 2.4));
          return { y: 0.24 * Math.pow(k, 0.6), rz: 0.03 * k * Math.sin(e.t * 31), rx: e.depuis * 0.6 };
        },
      },
    ],
  },
  {
    id: "ceinture-murale",
    nom: "Ceinture de champion",
    rayon: "murs",
    univers: "ring",
    pose: "mur",
    l: 1.7,
    p: 0.2,
    h: 0.75,
    couleurs: [["#3a2a2e", "#f0b63a", "#d8302f"], ["#b8262f", "#f0b63a", "#2f6fd8"], ["#f6efe2", "#f0b63a", "#7a45c0"], ["#234a8a", "#d9e0e6", "#d8302f"]],
    corps(m, [cuir, or, pierre]) {
      // la lanière, cintrée, avec son passepoil
      const y = (u: number) => -0.1 * Math.cos((u - 0.5) * Math.PI) + 0.06;
      const large = (u: number) => 0.15 + 0.07 * Math.exp(-(((u - 0.5) * 4.2) ** 2));
      const z = (u: number) => 0.045 + 0.045 * Math.sin(u * Math.PI);
      const P = (u: number, v: number, dz = 0): P3 => [(u - 0.5) * 1.62, y(u) + (v - 0.5) * 2 * large(u), z(u) + dz];
      m.peindre(cuir, { brille: 0.55 }).nappe((u, v) => P(u, v, 0.02 * (1 - (2 * v - 1) ** 4)), 36, 8);
      m.peindre(nuance(cuir, 0.6)).nappe((u, v) => P(1 - u, v, -0.025), 24, 1);
      for (const v of [0, 1]) lien(m.or(or), Array.from({ length: 13 }, (_, i) => P(i / 12, v, -0.005)), 0.017, 8, 2);
      for (const u of [0, 1]) m.or(or).baton(P(u, 0, -0.005), P(u, 1, -0.005), 0.022, 8);
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) m.or(nuance(or, 0.85)).boule(...P(0.5 + s * 0.44, 0.25 + i * 0.25, 0.02), 0.02, 0.02, 0.012, 8);
      // la grande plaque : un écu rond dentelé, une étoile, une couronne
      const rosace = (R: number, k: number): [number, number][] => Array.from({ length: 48 }, (_, i) => {
        const a = (i / 48) * TAU;
        const r = R * (1 + k * Math.cos(a * 12));
        return [Math.cos(a) * r * 1.04, Math.sin(a) * r];
      });
      m.or(nuance(or, 0.92)).plaque(rosace(0.315, 0.045), 0, -0.02, 0.13, 0.05, 0.02);
      m.or(or).poser(0, -0.02, 0.155, { rx: Math.PI / 2 }, () => void m.anneau(0, 0, 0, 0.245, 0.024, { seg: 36, coupe: 8 }));
      m.laque(pierre).plaque(Array.from({ length: 32 }, (_, i) => [Math.cos((i / 32) * TAU) * 0.225, Math.sin((i / 32) * TAU) * 0.225] as [number, number]), 0, -0.02, 0.15, 0.03, 0.01);
      m.or(nuance(or, 1.1)).etoile(0, -0.045, 0.175, 0.15, 0.05, { creux: 0.52 });
      gemme(m, 0, -0.045, 0.2, 0.05, "#ffffff", { rx: Math.PI / 2, braise: 0.25 });
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) m.or(or).poser(s * (0.17 + i * 0.012), -0.13 + i * 0.065, 0.172, { rz: s * (-0.9 + i * 0.35) }, () => void m.boule(0, 0, 0, 0.014, 0.038, 0.012, 6));
      // la couronne en haut de la plaque
      m.or(or).plaque([[-0.13, 0], [0.13, 0], [0.17, 0.12], [0.08, 0.065], [0, 0.15], [-0.08, 0.065], [-0.17, 0.12]], 0, 0.27, 0.14, 0.055, 0.018);
      for (const [x, h] of [[-0.17, 0.4], [0, 0.43], [0.17, 0.4]]) m.or(or).boule(x, h, 0.14, 0.025, 0.025, 0.025, 8);
      gemme(m, 0, 0.315, 0.165, 0.03, RUBIS, { rx: Math.PI / 2, n: 6 });
      // les plaques des côtés, avec un petit haltère en relief
      for (const s of [-1, 1])
        m.poser(s * 0.5, y(0.5 + (s * 0.5) / 1.62), 0.115, { ry: s * 0.09, rz: s * 0.11 }, () => {
          m.or(or).bloc(0, 0, 0, 0.115, 0.135, 0.022, 0.02, { seg: 2 });
          m.laque(pierre).bloc(0, 0, 0.018, 0.09, 0.108, 0.012, 0.01, { seg: 1 });
          m.or(nuance(or, 1.1)).baton([-0.06, 0, 0.035], [0.06, 0, 0.035], 0.012, 6);
          for (const x of [-0.055, 0.055]) m.bloc(x, 0, 0.035, 0.014, 0.05, 0.012, 0.01, { seg: 1 }).bloc(x * 1.45, 0, 0.035, 0.011, 0.032, 0.01, 0.008, { seg: 1 });
          for (const x of [-1, 1]) for (const v of [-1, 1]) m.or(or).boule(x * 0.1, v * 0.12, 0.022, 0.012, 0.012, 0.008, 6);
        });
      // les deux clous
      for (const s of [-1, 1]) m.acier().boule(s * 0.72, y(0.5 + (s * 0.72) / 1.62) + large(0.5 + (s * 0.72) / 1.62) + 0.02, 0.05, 0.03, 0.03, 0.03, 10);
    },
  },
  {
    id: "cloche-ring",
    nom: "Cloche du ring",
    rayon: "murs",
    univers: "ring",
    pose: "mur",
    l: 0.8,
    p: 0.35,
    h: 1.15,
    geste: "sonner",
    places: [{ x: 0, y: 0, z: 0.75, ry: Math.PI }],
    couleurs: [["#d8302f", "#f0b63a", "#fff1dc"], ["#2fa39a", "#f0b63a", "#fff1dc"], ["#6b4630", "#f0b63a", "#d8302f"], ["#2f4a8a", "#d9e0e6", "#f0b63a"]],
    corps(m, [a, or, clair]) {
      // le panneau rond
      const rond = (r: number): [number, number][] => Array.from({ length: 36 }, (_, i) => [Math.cos((i / 36) * TAU) * r, Math.sin((i / 36) * TAU) * r]);
      m.laque(a).plaque(rond(0.39), 0, 0.14, 0.04, 0.08, 0.025);
      m.peindre(clair, { brille: 0.4 }).plaque(rond(0.335), 0, 0.14, 0.075, 0.03, 0.01);
      m.laque(a).plaque(rond(0.295), 0, 0.14, 0.085, 0.03, 0.01);
      for (let i = 0; i < 10; i++) m.or(or).boule(Math.cos(i * 0.628) * 0.365, 0.14 + Math.sin(i * 0.628) * 0.365, 0.08, 0.02, 0.02, 0.012, 8);
      // le bouton central et l'équerre du marteau
      m.or(or).poser(0, 0.14, 0.1, { rx: Math.PI / 2 }, () => void m.fut(0, 0, 0, 0.04, 0.08, 0.01, 14));
      m.laque(nuance(a, 0.7)).bloc(0, -0.27, 0.06, 0.09, 0.08, 0.06, 0.03, { seg: 2 });
      m.or(or);
      for (const x of [-0.055, 0.055]) m.boule(x, -0.31, 0.12, 0.014, 0.014, 0.01, 6);
    },
    parties: [
      {
        id: "timbre",
        pivot: [0, 0.14, 0.15],
        faire(m, [, or]) {
          m.poser(0, 0, 0, { rx: Math.PI / 2 }, () => {
            m.or(or).tour(0, 0, 0, [[0.235, -0.02], [0.262, -0.02], [0.268, 0.0], [0.255, 0.025], [0.225, 0.05], [0.18, 0.095], [0.11, 0.125], [0.05, 0.133], [0, 0.134]], 34);
            m.or(nuance(or, 0.6)).disque(0, -0.012, 0, 0.24, -1, 28);
            m.or(nuance(or, 0.8)).anneau(0, 0.063, 0, 0.215, 0.009, { seg: 34, coupe: 5 });
            m.laque("#d8302f").boule(0, 0.135, 0, 0.045, 0.026, 0.045, 14);
          });
        },
        bouger: (e) => {
          const q = e.occupe ? e.depuis % 0.9 : 9;
          return { rz: 0.05 * Math.exp(-4 * q) * Math.sin(q * 60), e: 1 + 0.03 * Math.exp(-5 * q) * Math.cos(q * 50) };
        },
      },
      {
        id: "marteau",
        pivot: [0, -0.27, 0.15],
        faire(m, [, or, clair]) {
          m.acier().baton([0, 0, 0], [0.2, 0.17, 0.03], 0.018, 8);
          m.or(or).boule(0, 0, 0, 0.045, 0.045, 0.035, 12);
          m.laque("#2f3440").boule(0.215, 0.183, 0.032, 0.055, 0.055, 0.055, 12);
          // la corde et son pompon
          lien(m.tissu(clair), [[0, -0.02, 0], [0.02, -0.08, 0.02], [-0.005, -0.15, 0.02]], 0.014, 8, 3);
          m.laque("#d8302f").boule(-0.005, -0.18, 0.02, 0.04, 0.045, 0.04, 12);
        },
        bouger: (e) => {
          const q = e.occupe ? e.depuis % 0.9 : 0.45;
          return { rz: -0.42 * Math.sin(Math.min(1, q / 0.9) * Math.PI) + 0.06 };
        },
      },
    ],
  },
  {
    id: "vestiaire",
    nom: "Casier de vestiaire",
    rayon: "deco",
    univers: "ring",
    pose: "sol",
    l: 1.15,
    p: 1.0,
    h: 2.1,
    couleurs: [["#d8302f", "#f3c33c", "#ffffff"], ["#2fa39a", "#f3c33c", "#fff1dc"], ["#2f6fd8", "#ff8a4a", "#ffffff"], ["#6d4a9a", "#7fe0b0", "#fff1dc"]],
    corps(m, [a, b, linge]) {
      const S = nuance(a, 0.62);
      for (const x of [-0.44, 0.44]) for (const z of [-0.36, 0.08]) m.laque("#39414f").fut(x, 0, z, 0.045, 0.1, 0.015, 12);
      // la caisse ouverte : dos, côtés, dessus, dessous, cloison
      m.laque(a).bloc(0, 0.97, -0.4, 0.5, 0.88, 0.03, 0.025, { seg: 1 });
      for (const x of [-0.485, 0.485]) m.laque(a).bloc(x, 0.97, -0.14, 0.03, 0.88, 0.29, 0.025, { seg: 1 });
      // le dos, embouti, avec un vieil autocollant
      for (const s of [-1, 1]) for (const y of [0.56, 1.4]) m.laque(nuance(a, 1.08)).bloc(s * 0.23, y, -0.43, 0.18, 0.36, 0.016, 0.014, { seg: 1 });
      m.peindre(b).poser(0.2, 1.42, -0.452, { rz: 0.25 }, () => void m.etoile(0, 0, 0, 0.12, 0.02));
      m.laque(nuance(a, 1.1)).bloc(0, 1.85, -0.13, 0.535, 0.035, 0.32, 0.03, { seg: 2 }).bloc(0, 0.12, -0.13, 0.525, 0.035, 0.31, 0.03, { seg: 2 });
      m.laque(a).bloc(0, 0.97, -0.13, 0.022, 0.86, 0.27, 0.015, { seg: 1 });
      // la porte de gauche, fermée, avec ses ouïes
      const porte = (gauche: boolean) => {
        const s = gauche ? 1 : -1;
        m.laque(nuance(a, 1.12)).bloc(s * 0.23, 0, 0, 0.215, 0.83, 0.026, 0.024, { seg: 1 });
        m.laque(nuance(a, 0.95)).bloc(s * 0.23, 0, 0.022, 0.175, 0.79, 0.012, 0.01, { seg: 1 });
        for (const y of [0.62, 0.55, 0.48, -0.52, -0.59, -0.66]) {
          m.laque(S).boite(s * 0.23, y, 0.034, 0.12, 0.018, 0.006, 0);
          m.laque(nuance(a, 1.2)).poser(s * 0.23, y + 0.016, 0.04, { rx: 0.5 }, () => void m.bloc(0, 0, 0, 0.125, 0.018, 0.007, 0.006, { seg: 1 }));
        }
        m.acier().bloc(s * 0.39, 0.03, 0.045, 0.022, 0.09, 0.02, 0.015, { seg: 1 });
        for (const y of [-0.7, 0, 0.7]) m.acier().fut(s * 0.005, y - 0.05, 0.02, 0.02, 0.1, 0.005, 10);
      };
      m.poser(-0.47, 0.985, 0.155, {}, () => {
        porte(true);
        m.or(b).etoile(0.23, 0.24, 0.05, 0.11, 0.035);
        // le cadenas
        lien(m.acier(), [[0.365, -0.08, 0.075], [0.365, -0.035, 0.075], [0.39, -0.015, 0.075], [0.415, -0.035, 0.075], [0.415, -0.08, 0.075]], 0.011, 6, 3);
        m.or(b).bloc(0.39, -0.115, 0.075, 0.045, 0.04, 0.025, 0.018, { seg: 2 });
        m.laque("#2a2430").boule(0.39, -0.115, 0.1, 0.01, 0.014, 0.004, 6);
      });
      // celle de droite, grande ouverte, une serviette sur l'épaule et les gants au crochet
      m.poser(0.475, 0.985, 0.155, { ry: 1.15 }, () => {
        porte(false);
        m.laque(S).bloc(-0.23, 0.0, -0.026, 0.18, 0.78, 0.008, 0.006, { seg: 1 });
        m.tissu(linge).nappe((u, v) => {
          const t = (v - 0.42) * 2;
          return [-0.23 + (u - 0.5) * 0.31, 0.875 - Math.pow(Math.abs(t), 1.5) * (t > 0 ? 0.62 : 0.5), Math.sign(t) * Math.min(1, Math.abs(t) * 6) * 0.078 + 0.012 * Math.sin(u * 13)];
        }, 14, 18);
        for (const y of [0.4, 0.335]) m.tissu(b).bloc(-0.23, y, 0.09, 0.155, 0.018, 0.012, 0.01, { seg: 1 });
      });
      // dedans : l'étagère, des baskets, une gourde, un gant, et un maillot au crochet
      m.laque(nuance(a, 0.8)).bloc(0.245, 1.38, -0.13, 0.21, 0.018, 0.25, 0.012, { seg: 1 });
      m.laque("#4fc3f0").fut(0.35, 1.4, -0.08, 0.055, 0.2, 0.02, 16);
      m.laque("#ffffff").fut(0.35, 1.6, -0.08, 0.04, 0.05, 0.012, 14);
      m.poser(0.16, 1.4, -0.06, { ry: 0.4 }, () => gant(m, b, linge));
      m.acier().baton([0.245, 1.25, -0.36], [0.245, 1.25, -0.2], 0.014, 6);
      m.tissu(b).bloc(0.245, 0.98, -0.2, 0.13, 0.22, 0.06, 0.05, { seg: 1, gonfle: 0.02, coupe: 2 });
      for (const s of [-1, 1]) m.tissu(b).baton([0.245 + s * 0.09, 1.16, -0.2], [0.245 + s * 0.03, 1.24, -0.2], 0.03, 8);
      m.tissu(linge).bloc(0.245, 0.93, -0.125, 0.045, 0.07, 0.014, 0.01, { seg: 1 });
      for (const [i, x] of [0.15, 0.32].entries())
        m.poser(x, 0.155, -0.02 - i * 0.05, { ry: 0.15 - i * 0.3 }, () => {
          m.peindre("#ffffff").bloc(0, 0.02, 0, 0.06, 0.02, 0.13, 0.018, { seg: 1 });
          m.laque("#2f3a4a").bloc(0, 0.065, 0.02, 0.055, 0.04, 0.1, 0.036, { seg: 1 }).bloc(0, 0.1, -0.06, 0.052, 0.06, 0.055, 0.035, { seg: 1 });
          for (const z of [0.0, 0.035]) m.peindre("#ffffff").bloc(0, 0.104, z, 0.035, 0.008, 0.009, 0.006, { seg: 1 });
        });
      // le sac de sport, posé sur le dessus
      m.tissu("#2f3a4a").poser(-0.05, 1.885, -0.12, {}, () => {
        m.poser(0, 0.115, 0, { rz: Math.PI / 2 }, () => void m.fut(0, -0.27, 0, 0.115, 0.54, 0.04, 20));
        for (const x of [-0.14, 0.14]) m.tissu(b).poser(x, 0.115, 0, { rz: Math.PI / 2 }, () => void m.tour(0, -0.022, 0, [[0.114, 0], [0.122, 0.005], [0.122, 0.04], [0.114, 0.045]], 20));
        lien(m, [[-0.14, 0.2, 0.06], [-0.1, 0.29, 0.05], [0.1, 0.29, 0.05], [0.14, 0.2, 0.06]], 0.016, 8, 4);
        m.acier().baton([-0.2, 0.232, 0], [0.2, 0.232, 0], 0.01, 6);
      });
    },
  },
];

const STADE: readonly Meuble[] = [
  {
    id: "ballon-pouf",
    nom: "Pouf ballon",
    rayon: "assises",
    univers: "stade",
    pose: "sol",
    l: 1.0,
    p: 1.0,
    h: 0.62,
    geste: "asseoir",
    places: [{ x: 0, y: 0.5, z: 0.06 }],
    couleurs: [["#ffffff", "#262a38"], ["#fff3dc", "#d8302f"], ["#ffffff", "#2f74d8"], ["#ffd23c", "#6d3fb0"]],
    corps(m, [clair, sombre]) {
      // écrasé en bas, creusé là où l'on s'assoit
      ballon(m, clair, sombre, ([x, y, z]) => {
        const q = Math.hypot(x, z);
        const creux = y > 0 ? 0.3 * Math.exp(-((q / 0.55) ** 2)) : 0;
        const Y = Math.max(-0.74, y - creux);
        const large = 0.47 * (1 + 0.05 * (1 - y * y));
        return [x * large, (Y + 0.74) * 0.36 + 0.005, z * large];
      }, 4);
      m.peindre("#2a2430").disque(0, 0.012, 0, 0.32, -1, 20);
    },
  },
  {
    id: "but",
    nom: "Petite cage",
    rayon: "deco",
    univers: "stade",
    pose: "sol",
    l: 2.0,
    p: 1.0,
    h: 1.35,
    couleurs: [["#ffffff", "#eef3f5", "#5ab552", "#262a38"], ["#ffd23c", "#fff6e6", "#5ab552", "#d8302f"], ["#ff6a4a", "#fff6e6", "#4aa894", "#2f74d8"]],
    corps(m, [blanc, filet, herbe, sombre]) {
      // une bande de pelouse, et la ligne
      m.tissu(herbe).bloc(0, 0.025, 0, 0.98, 0.025, 0.49, 0.02, { seg: 1 });
      for (const [i, x] of [-0.735, -0.245, 0.245, 0.735].entries()) if (i % 2) m.tissu(nuance(herbe, 1.14)).bloc(x, 0.029, 0, 0.245, 0.025, 0.485, 0.02, { seg: 1 });
      m.peindre("#ffffff").bloc(0, 0.034, 0.36, 0.96, 0.024, 0.03, 0.01, { seg: 1 });
      const [L, H, A, B, C] = [0.86, 1.25, 0.36, -0.42, -0.1];
      m.laque(blanc);
      for (const s of [-1, 1]) {
        m.baton([s * L, 0.06, A], [s * L, H, A], 0.055, 14);
        lien(m, [[s * L, H, A], [s * L, H, (A + C) / 2], [s * L, H - 0.01, C], [s * L, H * 0.55, (B + C) / 2 - 0.02], [s * L, 0.08, B]], 0.032, 10, 4);
        m.baton([s * L, 0.08, B], [s * L, 0.08, A], 0.032, 10);
      }
      m.baton([-L, H, A], [L, H, A], 0.055, 14);
      m.baton([-L, 0.08, B], [L, 0.08, B], 0.032, 10);
      // le filet : une grille molle, repoussée par le ballon
      const [bx, by] = [0.38, 0.62];
      const N = (u: number, v: number): P3 => {
        // v : 0 en haut devant, 1 en bas derrière
        const x = (u - 0.5) * 2 * L;
        const [y, z] = v < 0.3 ? [H - 0.05 * Math.sin((v / 0.3) * Math.PI) * Math.sin(u * Math.PI), A + (C - A) * (v / 0.3)] : [H + (0.08 - H) * ((v - 0.3) / 0.7), C + (B - C) * ((v - 0.3) / 0.7)];
        const g = Math.exp(-(((x - bx) / 0.24) ** 2) - ((y - by) / 0.24) ** 2);
        return [x, y, z - 0.03 * Math.sin(u * Math.PI) * Math.sin(v * Math.PI) - 0.17 * g];
      };
      m.peindre(filet, { brille: 0.3 });
      for (let i = 1; i < 12; i++) m.tube(Array.from({ length: 17 }, (_, k) => N(i / 12, k / 16)), 0.0095, 4);
      for (let i = 1; i < 11; i++) m.tube(Array.from({ length: 21 }, (_, k) => N(k / 20, i / 11)), 0.0095, 4);
      for (const s of [-1, 1]) {
        const c = (z: number) => (z >= C ? H : 0.08 + ((H - 0.08) * (z - B)) / (C - B));
        for (let i = 1; i < 6; i++) {
          const z = B + ((A - B) * i) / 6;
          m.tube([[s * L, 0.08, z], [s * L, c(z), z]], 0.0095, 4);
        }
        for (let i = 1; i < 8; i++) {
          const y = 0.08 + ((H - 0.08) * i) / 8;
          m.tube([[s * L, y, B + ((C - B) * (y - 0.08)) / (H - 0.08)], [s * L, y, A]], 0.0095, 4);
        }
      }
      // en pleine lucarne : le ballon est resté dans les mailles
      m.poser(bx, by, -0.335, { rx: 0.4, rz: 0.3 }, () => ballon(m, "#ffffff", sombre, ([x, y, z]) => [x * 0.17, y * 0.17, z * 0.17], 2));
      // une paire de gants de gardien au pied du poteau
      for (const [i, x] of [-0.62, -0.44].entries())
        m.poser(x, 0.075, 0.2 + i * 0.08, { ry: 0.5 - i * 0.9 }, () => {
          m.peindre("#ff8a2e", { brille: 0.3 }).bloc(0, 0.02, 0, 0.055, 0.026, 0.06, 0.025, { seg: 1 });
          for (const k of [-1.5, -0.5, 0.5, 1.5]) m.baton([k * 0.028, 0.022, -0.05], [k * 0.036, 0.022, -0.125], 0.018, 6);
          m.baton([0.05, 0.02, 0.01], [0.095, 0.02, -0.035], 0.018, 6);
          m.peindre("#ffffff").bloc(0, 0.02, 0.075, 0.045, 0.024, 0.025, 0.018, { seg: 1 });
        });
    },
  },
  {
    id: "banc-touche",
    nom: "Banc de touche",
    rayon: "assises",
    univers: "stade",
    pose: "sol",
    l: 1.9,
    p: 1.05,
    h: 1.7,
    geste: "asseoir",
    places: [{ x: -0.42, y: 0.5, z: 0.06 }, { x: 0.42, y: 0.5, z: 0.06 }],
    couleurs: [["#5a3fb0", "#f3c33c", "#ffffff"], ["#d8302f", "#ffffff", "#f0b63a"], ["#2fa35a", "#fff3dc", "#ff8a2e"], ["#2f74d8", "#ffffff", "#ff6a4a"]],
    corps(m, [a, b, blanc]) {
      m.laque(nuance(a, 0.6)).bloc(0, 0.05, -0.05, 0.9, 0.05, 0.42, 0.04, { seg: 2 });
      // les deux baquets, rayés comme un maillot
      for (const s of [-1, 1])
        m.poser(s * 0.42, 0, 0, {}, () => {
          m.acier().fut(0, 0.1, 0.0, 0.06, 0.24, 0.01, 14).fut(0, 0.1, 0, 0.13, 0.03, 0.012, 18);
          m.laque(b).bloc(0, 0.38, 0.03, 0.34, 0.06, 0.3, 0.055, { seg: 2 });
          m.poser(0, 0.72, -0.26, { rx: -0.14 }, () => {
            m.laque(b).bloc(0, 0, 0, 0.34, 0.36, 0.06, 0.055, { seg: 2 });
            m.tissu(a).bloc(0, 0.0, 0.055, 0.27, 0.29, 0.03, 0.028, { seg: 2, gonfle: 0.02, coupe: 3 });
          });
          for (const x of [-1, 1]) lien(m.laque(b), [[x * 0.33, 0.4, 0.26], [x * 0.355, 0.46, 0.12], [x * 0.355, 0.56, -0.08], [x * 0.34, 0.75, -0.24]], 0.045, 10, 4);
          m.tissu(a).bloc(0, 0.45, 0.04, 0.27, 0.035, 0.25, 0.03, { seg: 2, gonfle: 0.02, coupe: 3 });
        });
      // l'abri : trois arceaux et un liseré
      const arc = (x: number): P3[] => [[x, 0.08, -0.44], [x, 0.7, -0.47], [x, 1.25, -0.42], [x, 1.55, -0.16], [x, 1.6, 0.16], [x, 1.55, 0.36]];
      for (const x of [-0.88, 0, 0.88]) lien(m.laque(x ? blanc : nuance(blanc, 0.95)), arc(x), x ? 0.045 : 0.03, 12, 4);
      m.laque(blanc).baton([-0.88, 1.55, 0.36], [0.88, 1.55, 0.36], 0.045, 12).baton([-0.88, 0.7, -0.47], [0.88, 0.7, -0.47], 0.028, 8);
      m.laque(a).bloc(0, 1.63, 0.35, 0.6, 0.075, 0.03, 0.025, { seg: 2 });
      for (const x of [-0.4, -0.2, 0, 0.2, 0.4]) m.or().etoile(x, 1.63, 0.385, x ? 0.045 : 0.058, 0.02);
      // les bouteilles dans leur panier, et la serviette du coach
      m.laque("#39414f").bloc(0, 0.13, 0.3, 0.14, 0.03, 0.075, 0.02, { seg: 1 });
      for (const [i, x] of [-0.085, 0, 0.085].entries()) {
        m.laque(["#7fd0f5", "#ffffff", "#ff8a2e"][i]).fut(x, 0.15, 0.3, 0.036, 0.13, 0.014, 12, 0.034);
        m.laque(["#ffffff", "#e03a34", "#ffffff"][i]).fut(x, 0.28, 0.3, 0.022, 0.035, 0.008, 10);
      }
      m.tissu("#ffffff").poser(0.42, 0.72, -0.26, { rx: -0.14 }, () => {
        m.nappe((u, v) => {
          const t = (v - 0.42) * 2;
          return [0.15 + (u - 0.5) * 0.25, 0.385 - Math.pow(Math.abs(t), 1.6) * 0.34, Math.sign(t) * Math.min(1, Math.abs(t) * 5) * (t > 0 ? 0.125 : 0.08) + 0.007 * Math.sin(u * 13)];
        }, 14, 18);
        m.tissu(a).bloc(0.15, 0.13, 0.13, 0.126, 0.018, 0.01, 0.008, { seg: 1 });
      });
    },
    verre(m) {
      const y = (v: number): [number, number] => {
        const P = [[0.1, -0.44], [0.7, -0.47], [1.25, -0.42], [1.55, -0.16], [1.6, 0.16], [1.55, 0.36]];
        const q = Math.min(4.999, v * 5);
        const i = Math.floor(q);
        const t = q - i;
        const [a, b, c, d] = [P[Math.max(0, i - 1)], P[i], P[i + 1], P[Math.min(5, i + 2)]];
        return [0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)) as [number, number];
      };
      m.peindre("#bfe6f2").nappe((u, v) => {
        const [h, z] = y(Math.max(0, Math.min(1, v)));
        return [(u - 0.5) * 1.76, h, z];
      }, 2, 20);
    },
  },
  {
    id: "tableau-score",
    nom: "Tableau d'affichage",
    rayon: "murs",
    univers: "stade",
    pose: "mur",
    l: 1.75,
    p: 0.25,
    h: 1.05,
    allume: true,
    lampe: { x: 0, y: 0, z: 0.35, c: [1.0, 0.7, 0.3], portee: 2.4, force: 0.6 },
    couleurs: [["#2b2f52", "#f3c33c", "#ff9a1f"], ["#1f5a3f", "#fff3dc", "#ffe14a"], ["#8a2430", "#f0b63a", "#ff5a3a"], ["#30343f", "#d9e0e6", "#4fe08a"]],
    corps(m, [a, b, lueur]) {
      m.laque(a).bloc(0, -0.03, 0.075, 0.84, 0.42, 0.075, 0.06, { seg: 3 });
      m.laque(b).bloc(0, -0.03, 0.13, 0.79, 0.37, 0.03, 0.03, { seg: 2 });
      m.laque("#171a26").bloc(0, -0.03, 0.145, 0.75, 0.33, 0.028, 0.025, { seg: 2 });
      // les chiffres, en sept barrettes : deux à un, à la dernière minute
      const seg = (x: number, y: number, e: number, allumes: string, c: Couleur) => {
        const S: Record<string, [number, number, number]> = { a: [0, 1, 0], b: [0.5, 0.5, 1], c: [0.5, -0.5, 1], d: [0, -1, 0], e: [-0.5, -0.5, 1], f: [-0.5, 0.5, 1], g: [0, 0, 0] };
        for (const [k, [sx, sy, v]] of Object.entries(S)) {
          if (allumes.includes(k)) m.lueur(c, 0.8);
          else m.peindre("#262a3c", { brille: 0.3 });
          m.bloc(x + sx * e, y + sy * e, 0.176, v ? e * 0.1 : e * 0.38, v ? e * 0.38 : e * 0.1, 0.012, 0.012, { seg: 1, sans: "z-" });
        }
      };
      seg(-0.42, -0.04, 0.2, "abged", lueur);
      seg(0.42, -0.04, 0.2, "bc", lueur);
      m.lueur(lueur, 0.8).boule(0, 0.03, 0.172, 0.03, 0.03, 0.015, 10).boule(0, -0.11, 0.172, 0.03, 0.03, 0.015, 10);
      // les fanions des deux camps
      for (const [s, c] of [[-1, "#e03a34"], [1, "#3fa0ff"]] as const) m.lueur(c, 0.35).poser(s * 0.68, 0.2, 0.18, {}, () => void m.plaque([[-0.035, 0.045], [0.035, 0.045], [0, -0.05]], 0, 0, 0, 0.02, 0.006));
      // les buts marqués, un ballon par but
      for (const x of [-0.12, 0, 0.12]) m.poser(x, -0.29, 0.17, {}, () => void m.lueur("#fff3dc", 0.55).boule(0, 0, 0, 0.028, 0.028, 0.012, 10));
      // les spots du haut et la pendule
      m.laque(a).bloc(0, 0.43, 0.07, 0.17, 0.07, 0.06, 0.05, { seg: 2 });
      m.poser(0, 0.44, 0.1, { rx: Math.PI / 2, e: 0.105 }, () => {
        m.or().tour(0, -0.3, 0, [[1, 0], [1.05, 0.2], [1.05, 0.7], [0.9, 0.75], [0.88, 0.62]], 24);
        m.peindre("#ffffff").disque(0, 0.32, 0, 0.9, 1, 22);
      });
      m.laque("#d8302f").baton([0, 0.44, 0.142], [0, 0.51, 0.142], 0.008, 5).baton([0, 0.44, 0.142], [0.045, 0.415, 0.142], 0.01, 5);
      for (const s of [-1, 1])
        for (const x of [0.33, 0.62]) {
          m.laque(b).baton([s * x, 0.37, 0.07], [s * x, 0.45, 0.1], 0.018, 8);
          m.poser(s * x, 0.46, 0.12, { rx: 2.2 }, () => {
            m.laque(b).tour(0, -0.05, 0, [[0.02, 0], [0.045, 0.01], [0.075, 0.09], [0.068, 0.095]], 16);
            m.lueur("#fff3cc", 0.9).boule(0, 0.03, 0, 0.066, 0.025, 0.066, 12);
          });
        }
      m.or();
      for (const x of [-0.79, 0.79]) for (const y of [-0.4, 0.34]) m.boule(x, y, 0.15, 0.022, 0.022, 0.012, 8);
    },
  },
  {
    id: "projecteur",
    nom: "Projecteur de stade",
    rayon: "lumieres",
    univers: "stade",
    pose: "sol",
    l: 1.15,
    p: 0.8,
    h: 2.4,
    allume: true,
    lampe: { x: 0, y: 1.95, z: 0.35, c: [0.92, 0.95, 1.0], portee: 5, force: 1.6 },
    couleurs: [["#3a3f78", "#f3c33c"], ["#2f3a3f", "#ff8a2e"], ["#8a2f3a", "#fff1dc"], ["#dfe5ea", "#2f74d8"]],
    corps(m, [a, b]) {
      m.laque("#6b7280").bloc(0, 0.06, 0, 0.3, 0.06, 0.26, 0.045, { seg: 2 });
      for (const x of [-1, 1]) for (const z of [-1, 1]) m.or().fut(x * 0.23, 0.115, z * 0.19, 0.032, 0.025, 0.008, 6);
      // le mât en treillis, trapu
      const pied = (x: number, z: number, y: number): P3 => {
        const k = 1 - 0.5 * ((y - 0.1) / 1.45);
        return [x * 0.17 * k, y, z * 0.14 * k];
      };
      m.laque(a);
      for (const x of [-1, 1]) for (const z of [-1, 1]) m.baton(pied(x, z, 0.1), pied(x, z, 1.6), 0.03, 8);
      for (let i = 0; i < 4; i++) {
        const [y0, y1] = [0.16 + i * 0.35, 0.16 + (i + 1) * 0.35];
        m.laque(nuance(a, 1.18));
        for (const s of [-1, 1]) {
          const q = i % 2 ? 1 : -1;
          m.tube([pied(q, s, y0), pied(-q, s, y1)], 0.017, 6).tube([pied(s, q, y0), pied(s, -q, y1)], 0.017, 6);
        }
        m.laque(b);
        for (const s of [-1, 1]) m.tube([pied(-1, s, y1), pied(1, s, y1)], 0.02, 6).tube([pied(s, -1, y1), pied(s, 1, y1)], 0.02, 6);
      }
      // les barreaux de l'échelle, et le coffret électrique
      m.laque(b).bloc(0, 0.42, 0.13, 0.085, 0.12, 0.05, 0.025, { seg: 2 });
      m.laque("#2a2430").plaque([[0.012, 0.06], [-0.04, -0.012], [-0.002, -0.012], [-0.014, -0.065], [0.04, 0.014], [0.004, 0.014]], 0, 0.42, 0.185, 0.012, 0.003);
      m.laque(a).baton([-0.2, 1.62, 0], [0.2, 1.62, 0], 0.045, 10);
      for (const s of [-1, 1]) m.laque(a).baton([s * 0.2, 1.62, 0], [s * 0.24, 1.8, 0.02], 0.035, 8);
      // le panneau et ses huit gros yeux
      m.poser(0, 1.98, 0.08, { rx: 0.3 }, () => {
        m.laque(a).bloc(0, 0, 0, 0.55, 0.3, 0.06, 0.05, { seg: 2 });
        m.laque(b).bloc(0, 0, -0.03, 0.58, 0.325, 0.025, 0.025, { seg: 1 });
        for (const x of [-1.5, -0.5, 0.5, 1.5])
          for (const y of [-0.5, 0.5])
            m.poser(x * 0.255, y * 0.27, 0.055, { rx: Math.PI / 2 }, () => {
              m.acier().tour(0, 0, 0, [[0.09, 0], [0.12, 0.05], [0.122, 0.062], [0.108, 0.06], [0.1, 0.03]], 20);
              m.lueur("#f3f7ff", 1).boule(0, 0.03, 0, 0.102, 0.036, 0.102, 16);
            });
        for (const x of [-0.36, -0.12, 0.12, 0.36]) m.laque(nuance(a, 0.75)).bloc(x, 0, -0.07, 0.07, 0.2, 0.035, 0.025, { seg: 1 });
        lien(m.laque("#2a2430"), [[0.12, -0.2, -0.09], [0.1, -0.36, -0.12], [0.06, -0.5, -0.1]], 0.018, 8, 4);
      });
    },
  },
  {
    id: "corbeille-ballons",
    nom: "Corbeille de ballons",
    rayon: "deco",
    univers: "stade",
    pose: "sol",
    l: 0.95,
    p: 0.95,
    h: 1.05,
    couleurs: [["#3a3f78", "#f3c33c"], ["#d8302f", "#ffffff"], ["#2fa35a", "#fff1dc"]],
    corps(m, [a, b]) {
      // le panier évasé, sur quatre roulettes
      const r = (y: number) => 0.27 + (0.13 * (y - 0.16)) / 0.5;
      for (let i = 0; i < 14; i++) {
        const t = (i / 14) * TAU;
        const p = (y: number): P3 => [Math.cos(t) * r(y), y, Math.sin(t) * r(y)];
        m.laque(a).tube([p(0.16), p(0.4), p(0.66)], 0.016, 6);
      }
      m.laque(b).anneau(0, 0.67, 0, r(0.67), 0.034, { seg: 32, coupe: 10 }).anneau(0, 0.43, 0, r(0.43) + 0.005, 0.022, { seg: 30, coupe: 8 });
      m.laque(a).fut(0, 0.13, 0, 0.3, 0.05, 0.02, 26);
      for (let i = 0; i < 4; i++) {
        const t = (i / 4) * TAU + 0.785;
        const [x, z] = [Math.cos(t) * 0.23, Math.sin(t) * 0.23];
        m.acier().fut(x, 0.08, z, 0.024, 0.06, 0.006, 8);
        m.laque("#2a2d3a").poser(x, 0.055, z, { rz: Math.PI / 2, ry: i }, () => void m.fut(0, -0.022, 0, 0.055, 0.044, 0.014, 14));
      }
      // les ballons : foot, basket, volley, plage, et un tout petit
      const foot = (x: number, y: number, z: number, R: number, c: Couleur, d: Couleur, t: number) => m.poser(x, y, z, { rx: t, rz: t * 0.7 }, () => ballon(m, c, d, ([p, q, s]) => [p * R, q * R, s * R], 2));
      foot(0.03, 0.74, 0.19, 0.19, "#ffffff", "#262a38", 0.5);
      foot(-0.2, 0.42, 0.06, 0.165, "#ffd23c", "#2f74d8", 1.2);
      m.poser(-0.2, 0.73, -0.06, { rz: 0.5, rx: 0.3 }, () => {
        m.peindre("#ef7d2c", { brille: 0.3 }).boule(0, 0, 0, 0.18, 0.18, 0.18, 20);
        m.peindre("#3a2420").anneau(0, 0, 0, 0.18, 0.007, { seg: 28, coupe: 5 });
        for (const q of [0, Math.PI / 2]) m.poser(0, 0, 0, { rx: Math.PI / 2, ry: q }, () => void m.anneau(0, 0, 0, 0.18, 0.007, { seg: 28, coupe: 5 }));
        for (const s of [-1, 1]) m.poser(0, 0, s * 0.105, { rx: Math.PI / 2 }, () => void m.anneau(0, 0, 0, 0.147, 0.007, { seg: 24, coupe: 5 }));
      });
      // le ballon de plage, à quartiers
      m.poser(0.17, 0.75, -0.13, { rx: -0.5, rz: -0.5 }, () => {
        m.laque("#fff").nappe((u, v) => {
          const [t, p] = [u * TAU, (v - 0.5) * Math.PI];
          return [Math.cos(t) * Math.cos(p) * 0.185, Math.sin(p) * 0.185, -Math.sin(t) * Math.cos(p) * 0.185];
        }, 48, 12, (u) => ["#e03a34", "#ffffff", "#2fb3e0", "#ffffff", "#f3c33c", "#ffffff"][Math.min(5, Math.floor(u * 6))]);
        for (const s of [-1, 1]) m.laque("#ffffff").boule(0, s * 0.183, 0, 0.04, 0.012, 0.04, 10);
      });
      foot(0.18, 0.42, 0.07, 0.165, "#ffffff", "#d8302f", 2.2);
      m.laque("#c8f04a").boule(0.06, 0.95, 0.03, 0.075, 0.075, 0.075, 14);
      lien(m.peindre("#ffffff"), [[0.0, 0.99, 0.065], [0.05, 0.975, 0.1], [0.1, 0.93, 0.096], [0.13, 0.9, 0.06]], 0.006, 5, 4);
      m.peindre("#2a2430").boule(0, 0.36, -0.12, 0.16, 0.13, 0.14, 12);
    },
  },
];

export const UNIVERS_A: readonly Meuble[] = [...MINE, ...TOITS, ...RUE, ...RING, ...STADE];
