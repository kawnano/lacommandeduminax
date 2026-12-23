/** Les dix objets de notre vie sur le site, en matière de jouet, debout et de face ; ils tiennent dans une boule de 1,4. */
import { Maille, melange, nuance, type P3 } from "@/components/jeux/ville3d/briques";
import { courbe, coussin, lettre, TAU, zero, type P2 } from "./formes";
import type { NomObjet } from "./textes";

const OR = "#dc8c12";
const ROUGE = "#dc2f25";
const NUIT = "#1f2c5c";
const CREME = "#fbf3e0";

const unite = (v: P3): P3 => {
  const l = Math.hypot(...v);
  return [v[0] / l, v[1] / l, v[2] / l];
};
const vers = (a: P3, b: P3, t: number): P3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const scal = (a: P3, b: P3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const croix = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

/** Douze pentagones, vingt hexagones, chacun bombé et creusé à la couture. */
function ballon() {
  const m = new Maille();
  const R = 1.16;
  const o = (1 + Math.sqrt(5)) / 2;
  const s: P3[] = [];
  for (const i of [-1, 1]) for (const k of [-1, 1]) s.push([0, i, k * o], [i, k * o, 0], [k * o, 0, i]);
  const pts = s.map(unite);
  const piece = (centre: P3, coins: P3[], pan: boolean) => {
    const c = unite(centre);
    const u = unite([coins[0][0] - c[0] * scal(coins[0], c), coins[0][1] - c[1] * scal(coins[0], c), coins[0][2] - c[2] * scal(coins[0], c)]);
    const w = croix(c, u);
    const tries = coins.map((p) => ({ p, a: Math.atan2(scal(p, w), scal(p, u)) })).sort((a, b) => a.a - b.a).map((q) => q.p);
    const tour = tries.flatMap((a, i) => [0, 1, 2, 3].map((t) => unite(vers(a, tries[(i + 1) % tries.length], t / 4))));
    m.peindre(pan ? "#1b2560" : "#fbfaf6", { brille: 0.6 });
    const n = tour.length;
    const anneaux = [0, 0.3, 0.6, 0.82, 0.94, 1];
    const debut = m.n;
    for (const t of anneaux) {
      const creux = t > 0.8 ? ((t - 0.8) / 0.2) ** 2 : 0;
      for (const q of tour) {
        const p = unite(vers(c, q, t));
        const h = R * (1 - creux * 0.045);
        const dehors = unite([q[0] - c[0], q[1] - c[1], q[2] - c[2]]);
        const N = unite([p[0] + dehors[0] * creux * 0.75, p[1] + dehors[1] * creux * 0.75, p[2] + dehors[2] * creux * 0.75]);
        m.som(p[0] * h, p[1] * h, p[2] * h, ...N, 1 - creux * 0.45);
      }
    }
    for (let j = 0; j < anneaux.length - 1; j++) for (let i = 0; i < n; i++) m.quad(debut + j * n + i, debut + (j + 1) * n + i, debut + (j + 1) * n + ((i + 1) % n), debut + j * n + ((i + 1) % n));
  };
  for (const v of pts) piece(v, pts.filter((w) => w !== v && scal(v, w) > 0.3).map((w) => unite(vers(v, w, 1 / 3))), true);
  for (let i = 0; i < 12; i++)
    for (let j = i + 1; j < 12; j++)
      for (let k = j + 1; k < 12; k++) {
        const [a, b, c] = [pts[i], pts[j], pts[k]];
        if (scal(a, b) < 0.3 || scal(b, c) < 0.3 || scal(a, c) < 0.3) continue;
        const t = (p: P3, q: P3) => unite(vers(p, q, 1 / 3));
        piece([a[0] + b[0] + c[0], a[1] + b[1] + c[1], a[2] + b[2] + c[2]], [t(a, b), t(b, a), t(b, c), t(c, b), t(c, a), t(a, c)], false);
      }
  return m;
}

function barre() {
  const m = new Maille();
  const disque = (x: number, r: number, e: number, couleur: string) =>
    m.poser(x, 0, 0, { rz: -Math.PI / 2 }, () => {
      m.peindre(couleur, { brille: 0.45 }).tour(0, 0, 0, [[0.09, -e], [r * 0.34, -e], [r * 0.38, -e * 0.55], [r * 0.7, -e * 0.55], [r * 0.76, -e], [r - 0.05, -e], [r, -e + 0.05], [r, e - 0.05], [r - 0.05, e], [r * 0.76, e], [r * 0.7, e * 0.55], [r * 0.38, e * 0.55], [r * 0.34, e], [0.09, e]], 32);
      m.peindre("#e9edf2", { brille: 1 });
      for (const s of [-1, 1]) m.tour(0, s > 0 ? e * 0.98 : -e * 0.98 - 0.02, 0, [[0.06, 0], [r * 0.26, 0], [r * 0.26, 0.02], [0.06, 0.02]], 18);
    });
  m.poser(0, 0, 0, { rz: -Math.PI / 2 }, () => {
    m.peindre("#c9d2db", { brille: 1 }).tour(0, 0, 0, [[0, -1.62], [0.085, -1.62], [0.1, -1.6], [0.1, -0.68], [0.062, -0.66], [0.062, 0.66], [0.1, 0.68], [0.1, 1.6], [0.085, 1.62], [0, 1.62]], 18);
    m.peindre("#59636e", { brille: 0.5 });
    for (const a of [-0.42, 0.42]) m.tour(0, a, 0, [[0.066, -0.16], [0.072, -0.15], [0.072, 0.15], [0.066, 0.16]], 14);
  });
  for (const s of [-1, 1]) {
    disque(s * 0.82, 0.96, 0.12, ROUGE);
    disque(s * 1.06, 0.78, 0.1, "#2b5fc4");
    disque(s * 1.25, 0.56, 0.08, OR);
    m.peindre("#8a949e", { brille: 0.9 }).poser(s * 1.41, 0, 0, { rz: -Math.PI / 2 }, () => m.tour(0, 0, 0, [[0.1, -0.06], [0.17, -0.06], [0.18, 0], [0.17, 0.06], [0.1, 0.06]], 16));
    m.tube([[s * 1.41, 0.14, 0], [s * 1.41, 0.34, 0.05]], 0.03, 6).boule(s * 1.41, 0.36, 0.055, 0.05);
  }
  return m;
}

function couronne() {
  const m = new Maille();
  const N = 8;
  const evase = (h: number) => 0.92 + h * 0.2;
  const haut = (u: number) => {
    const k = (u * N) % 1;
    const t = 1 - Math.abs(k * 2 - 1);
    return 0.42 + t ** 1.25 * 0.72;
  };
  const paroi = (dr: number, dehors: boolean) =>
    m.nappe((u, v) => {
      const h = haut(((u % 1) + 1) % 1) * Math.min(1, v);
      const a = (dehors ? -u : u) * TAU;
      const r = evase(h) + dr;
      return [Math.cos(a) * r, -0.62 + h, Math.sin(a) * r];
    }, N * 12, 5);
  m.peindre(OR, { brille: 0.95 });
  paroi(0, true);
  m.peindre("#c98a1c", { brille: 0.6, ao: 0.8 });
  paroi(-0.07, false);
  m.peindre(OR, { brille: 0.95 });
  m.nappe((u, v) => {
    const a = -u * TAU;
    const h = haut(((u % 1) + 1) % 1);
    const r = evase(h) - 0.07 * v;
    return [Math.cos(a) * r, -0.62 + h + 0.0, Math.sin(a) * r];
  }, N * 12, 1);
  // Le bandeau du bas, en bourrelets.
  m.tour(0, -0.68, 0, [[0.82, 0.02], [0.9, 0], [0.98, 0.04], [1.0, 0.1], [0.97, 0.16], [0.95, 0.18]], 48);
  m.tour(0, -0.36, 0, [[0.98, 0], [1.02, 0.02], [1.03, 0.05], [1.02, 0.08], [0.98, 0.1]], 48);
  for (let i = 0; i < N; i++) {
    const a = ((i + 0.5) / N) * TAU;
    const r = evase(1.14) + 0.0;
    m.peindre(ROUGE, { brille: 0.9 }).boule(Math.cos(a) * r, 0.6, Math.sin(a) * r, 0.125, 0.125, 0.125, 12);
    m.peindre(OR, { brille: 0.95 }).tour(Math.cos(a) * r, 0.42, Math.sin(a) * r, [[0.03, 0], [0.09, 0.05], [0.05, 0.09]], 10);
    // Les pierres, une rouge une bleue, serties.
    const b = (i / N) * TAU + Math.PI / 2;
    const q = 0.985;
    m.poser(Math.cos(b) * q, -0.43, Math.sin(b) * q, { ry: Math.PI / 2 - b }, () => {
      m.peindre("#ffd873", { brille: 1 }).boule(0, 0, 0, 0.13, 0.13, 0.06, 14);
      m.peindre(i % 2 ? "#2f6fe0" : ROUGE, { brille: 1 }).boule(0, 0, 0.04, 0.09, 0.09, 0.07, 12);
    });
  }
  return m;
}

function sonnette() {
  const m = new Maille();
  m.peindre("#8f1a14", { brille: 0.5 }).tour(0, -0.86, 0, [[0, 0], [1.22, 0], [1.28, 0.05], [1.28, 0.16], [1.2, 0.24], [1.0, 0.26], [0, 0.26]], 44);
  m.peindre(CREME, { brille: 0.5 }).tour(0, -0.62, 0, [[1.04, 0], [1.05, 0.04], [1.0, 0.07], [0.9, 0.07]], 44);
  const dome: number[][] = [[1.05, 0], [1.07, 0.04], [1.05, 0.1]];
  for (let i = 1; i <= 12; i++) {
    const a = (i / 12) * Math.PI * 0.5;
    dome.push([Math.max(0.02, Math.cos(a) * 1.03), 0.1 + Math.sin(a) * 0.86]);
  }
  m.peindre(ROUGE, { brille: 1 }).tour(0, -0.55, 0, dome, 48);
  m.peindre(OR, { brille: 1 }).tour(0, 0.36, 0, [[0.3, 0], [0.3, 0.05], [0.2, 0.09], [0.13, 0.12], [0.12, 0.26]], 24);
  m.tour(0, 0.6, 0, [[0.12, 0], [0.3, 0.02], [0.34, 0.08], [0.3, 0.15], [0.12, 0.19], [0, 0.19]], 24);
  return m;
}

function miel() {
  const m = new Maille();
  const pot: number[][] = [[0, -0.98], [0.62, -0.98], [0.76, -0.94], [0.94, -0.7], [1.0, -0.4], [0.97, -0.05], [0.84, 0.24], [0.74, 0.36], [0.74, 0.42], [0.88, 0.47], [0.9, 0.54], [0.87, 0.61], [0.76, 0.63], [0.7, 0.58]];
  m.peindre(CREME, { brille: 0.7 }).tour(0, 0, 0, pot, 40);
  const MIEL = "#e88708";
  m.peindre(MIEL, { brille: 1, braise: 0.1 }).tour(0, 0, 0, [[0.86, 0.6], [0.8, 0.68], [0.6, 0.74], [0.3, 0.77], [0, 0.78]], 32);
  // Les coulures : elles suivent le ventre du pot.
  const rayon = (h: number) => {
    for (let i = 1; i < pot.length; i++) if (h <= pot[i][1]) return pot[i - 1][0] + ((pot[i][0] - pot[i - 1][0]) * (h - pot[i - 1][1])) / (pot[i][1] - pot[i - 1][1] || 1);
    return 0.86;
  };
  for (const [a, bas, l] of [[0.35, 0.02, 0.1], [0.95, -0.32, 0.12], [2.2, 0.14, 0.1], [2.75, -0.18, 0.12], [3.9, 0.0, 0.11], [5.2, -0.3, 0.12]]) {
    const pts: number[][] = [];
    for (let i = 0; i <= 12; i++) {
      const h = 0.62 + (bas - 0.62) * (i / 12);
      const r = Math.max(rayon(h), h > 0.4 ? 0.86 : 0) + 0.015;
      pts.push([Math.cos(a) * r, h, Math.sin(a) * r]);
    }
    m.tube(pts, (u) => l * (0.62 + 0.38 * u), 10);
    const q = pts[12];
    m.boule(q[0], q[1], q[2], l * 1.12, l * 1.35, l * 1.12, 12);
  }
  // L'étiquette en alvéole.
  const hexa = (r: number, e: number, couleur: string) =>
    m.peindre(couleur, { brille: 0.7 }).poser(0, -0.42, 0.97, { rx: 0.03 }, () => coussin(m, Array.from({ length: 24 }, (_, i): P2 => {
      const a = (i / 24) * TAU;
      const k = Math.cos(Math.PI / 6) / Math.cos(((a + Math.PI / 6) % (Math.PI / 3)) - Math.PI / 6);
      return [Math.cos(a) * r * k, Math.sin(a) * r * k];
    }), e, { plat: 0.2, anneaux: 6 }));
  hexa(0.42, 0.08, "#5a3413");
  hexa(0.33, 0.12, OR);
  // La cuillère à miel.
  m.poser(0.16, 0.7, 0, { rz: -0.42, rx: -0.12 }, () => {
    m.peindre("#b9773a", { brille: 0.4 }).tour(0, 0, 0, [[0.055, 0], [0.05, 0.75], [0.07, 0.8], [0.05, 0.86], [0, 0.87]], 12);
  });
  return m;
}

function manette() {
  const m = new Maille();
  const contour = courbe([[0, 0.5], [0.45, 0.56], [0.86, 0.55], [1.14, 0.28], [1.3, -0.2], [1.34, -0.66], [1.12, -0.84], [0.86, -0.66], [0.62, -0.34], [0.32, -0.26], [0, -0.26], [-0.32, -0.26], [-0.62, -0.34], [-0.86, -0.66], [-1.12, -0.84], [-1.34, -0.66], [-1.3, -0.2], [-1.14, 0.28], [-0.86, 0.55], [-0.45, 0.56]], 4, true).reverse() as P2[];
  const C = "#3a4a8f";
  m.peindre("#2a3570", { brille: 0.4 });
  // Les gâchettes, derrière.
  for (const s of [-1, 1]) m.boite(s * 0.78, 0.56, -0.12, 0.3, 0.13, 0.15, 0.1, "");
  coussin(m.peindre(C, { brille: 0.5 }), contour, 0.36, { plat: 0.55, anneaux: 10, couleur: (x, y) => (Math.abs(x) > 1.02 && y < 0.1 ? "#26306a" : C) });
  const Z = 0.33;
  // La croix.
  m.peindre("#161b3c", { brille: 0.4 }).boite(-0.78, 0.2, Z, 0.23, 0.075, 0.09, 0.03, "").boite(-0.78, 0.2, Z, 0.075, 0.23, 0.09, 0.03, "");
  const bouton = (x: number, y: number, r: number, h: number, couleur: string) => m.peindre(couleur, { brille: 0.9 }).poser(x, y, Z - 0.02, { rx: Math.PI / 2 }, () => m.tour(0, 0, 0, [[r, 0], [r, h * 0.7], [r * 0.8, h], [0, h * 1.05]], 18));
  for (const [dx, dy, c] of [[0, 0.17, OR], [0.17, 0, ROUGE], [0, -0.17, "#33a853"], [-0.17, 0, "#4aa3ff"]] as const) bouton(0.78 + dx, 0.2 + dy, 0.082, 0.12, c);
  // Les champignons.
  for (const x of [-0.38, 0.38]) {
    m.peindre("#161b3c", { brille: 0.3 }).poser(x, -0.06, Z - 0.03, { rx: Math.PI / 2 }, () => m.tour(0, 0, 0, [[0.21, 0], [0.21, 0.04], [0.1, 0.05], [0.09, 0.16], [0.18, 0.19], [0.19, 0.25], [0.14, 0.27], [0, 0.23]], 22));
  }
  m.peindre(CREME, { brille: 0.7 }).boite(-0.17, 0.3, Z + 0.02, 0.07, 0.03, 0.05, 0.02, "").boite(0.17, 0.3, Z + 0.02, 0.07, 0.03, 0.05, 0.02, "");
  bouton(0, 0.16, 0.07, 0.07, "#ffffff");
  // Le fil, arraché.
  m.peindre("#161b3c", { brille: 0.3 }).tube(courbe([[0, 0.5, -0.05], [0.05, 0.78, -0.06], [-0.22, 0.98, 0], [-0.1, 1.2, 0.08], [0.2, 1.16, 0.04]], 5), 0.045, 8);
  m.peindre("#d8762a", { brille: 0.9 }).tube([[0.2, 1.16, 0.04], [0.29, 1.12, 0.07]], 0.016, 5).tube([[0.2, 1.17, 0.04], [0.28, 1.2, 0.02]], 0.016, 5);
  return m;
}

const RANGS = [["S", "#f0584d", 1], ["A", "#f79a3c", 2], ["B", "#f6cf45", 3], ["C", "#7dc65a", 2], ["D", "#5fa8e6", 1]] as const;
function ardoise() {
  const m = new Maille();
  const [L, H] = [1.22, 1.06];
  m.peindre("#23413c", { brille: 0.12 }).nappe((u, v) => [-L + 2 * L * u, -H + 2 * H * v, 0.05], 22, 20, (u, v) => melange("#23413c", "#35594f", 0.5 + 0.5 * Math.sin(u * 9 + Math.sin(v * 7) * 2) * Math.sin(v * 11)));
  m.peindre("#8a5a31", { brille: 0.2 }).nappe((u, v) => [L - 2 * L * u, -H + 2 * H * v, -0.06], 10, 10);
  m.peindre("#b87a41", { brille: 0.35 });
  for (const s of [-1, 1]) {
    for (let i = 0; i < 4; i++) m.boite(s * (L + 0.02), (i - 1.5) * H * 0.56, 0, 0.1, H * 0.29, 0.12, 0.04, "");
    for (let i = 0; i < 4; i++) m.boite((i - 1.5) * L * 0.56, s * (H + 0.02), 0, L * 0.29, 0.1, 0.12, 0.04, "");
  }
  m.peindre("#8a5a31", { brille: 0.5 });
  for (const x of [-1, 1]) for (const y of [-1, 1]) m.boite(x * (L + 0.02), y * (H + 0.02), 0, 0.14, 0.14, 0.14, 0.04, "").peindre("#8a5a31", { brille: 0.5 });
  const pas = (2 * H - 0.12) / 5;
  RANGS.forEach(([l, couleur, nb], i) => {
    const y = H - 0.06 - pas * (i + 0.5);
    m.peindre(couleur, { brille: 0.5 }).boite(-L + 0.29, y, 0.09, 0.2, pas * 0.42, 0.055, 0.05, "");
    m.peindre("#fffdf5", { brille: 0.2 });
    lettre(m, l, -L + 0.29, y, 0.155, pas * 0.5, 0.026);
    if (i) m.peindre("#c9d8cf", { brille: 0 }).tube([[-L + 0.08, y + pas / 2, 0.052], [L - 0.08, y + pas / 2, 0.052]], 0.008, 4);
    // Neuf pions, chacun à son rang.
    const teintes = ["#f2c14e", "#3fa34d", "#4a4f59", "#2f6fe0", "#8a4f2a", "#27376f", "#f4b942", "#d9483b", "#9aa3a8"];
    const debut = [0, 1, 3, 6, 8][i];
    for (let k = 0; k < nb; k++) {
      const x = -L + 0.78 + k * 0.42;
      const puni = i === 4;
      m.poser(x, y - (puni ? 0.04 : 0), 0.05, { rz: puni ? 1.3 : 0 }, () => {
        m.peindre(teintes[debut + k], { brille: 0.7 }).boule(0, -pas * 0.17, 0.05, 0.13, 0.11, 0.09, 12);
        m.boule(0, pas * 0.14, 0.07, 0.11, 0.11, 0.1, 12);
      });
    }
  });
  return m;
}

function foulard() {
  const m = new Maille();
  const BLEU = "#1f6fd6";
  const BAS = -0.1;
  const point = (u: number, v: number, k = 1): P3 => {
    // u : autour de la tête ; v : du bandeau au sommet.
    const a = u * TAU;
    const h = (Math.min(1, v) * Math.PI) / 2;
    const pli = 1 + 0.03 * Math.sin(a * 11) * Math.cos(h) ** 1.5 * (0.45 - 0.55 * Math.sin(a));
    const r = Math.max(0.001, Math.cos(h) ** 0.8);
    return [Math.cos(a) * r * 0.98 * pli * k, BAS + Math.sin(h) * 0.98 * k, -Math.sin(a) * r * 1.08 * pli * k];
  };
  m.peindre(BLEU, { brille: 0.5 }).nappe((u, v) => point(u, Math.min(v, 0.995)), 66, 14, (u) => nuance(BLEU, 0.95 + 0.09 * Math.sin(u * TAU * 11)));
  m.peindre("#123c7c", { brille: 0.1, ao: 0.6 }).nappe((u, v) => point(-u, Math.min(v, 0.995), 0.95), 40, 8);
  m.peindre("#134f9f", { brille: 0.4 }).tube(Array.from({ length: 25 }, (_, i) => {
    const a = (i / 24) * Math.PI;
    return [0, BAS + Math.sin(a) * 0.99, Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** 0.8 * 1.09];
  }), 0.028, 6);
  // Le bandeau, large devant.
  m.peindre("#4f9bf2", { brille: 0.55 }).nappe((u, v) => {
    const a = -u * TAU;
    const b = v * TAU;
    const r = 1 + Math.cos(b) * 0.055;
    return [Math.cos(a) * 1.01 * r, BAS + Math.sin(b) * (0.15 + 0.05 * Math.sin(a)), Math.sin(a) * 1.11 * r];
  }, 56, 8);
  // Le nœud sur le côté, et ses deux longs pans.
  m.poser(0.98, BAS, 0.34, { ry: 0.25 }, () => {
    m.peindre("#3f8bea", { brille: 0.5 }).boule(0.05, 0, 0, 0.17, 0.19, 0.16, 14);
    for (const [s, l, w, z] of [[-0.12, 1.32, 0.24, 0.1], [0.42, 1.0, 0.22, -0.06]]) {
      const pan = (u: number, v: number, dos: number): P3 => {
        const t = v * l;
        const large = w * (0.4 + 0.8 * Math.min(1, v * 1.3));
        return [0.06 + s * t + (u - 0.5) * 2 * large, -t - (u - 0.5) * large * 0.7, z + Math.sin(v * 7 + s * 4) * 0.07 + Math.sin(u * Math.PI * 2) * 0.045 + dos];
      };
      const teinte = (u: number) => nuance("#2f7fe0", 0.92 + 0.14 * Math.sin(u * Math.PI));
      m.peindre(BLEU, { brille: 0.5 }).nappe((u, v) => pan(u, 1 - v, 0.014), 8, 14, teinte).nappe((u, v) => pan(1 - u, 1 - v, -0.014), 8, 14, teinte);
    }
  });
  return m;
}

function maillot() {
  const m = new Maille();
  const JAUNE = "#e8a010";
  const demi: P2[] = [[0.24, 0.94], [0.5, 0.98], [0.84, 0.8], [1.34, 0.36], [1.12, 0.04], [0.98, 0.06], [0.74, 0.3], [0.7, 0], [0.7, -0.5], [0.74, -0.98]];
  const plein: P2[] = [];
  const cote = (pts: P2[]) => pts.flatMap((a, i): P2[] => (i === pts.length - 1 ? [a] : [0, 1, 2, 3].map((k): P2 => [a[0] + ((pts[i + 1][0] - a[0]) * k) / 4, a[1] + ((pts[i + 1][1] - a[1]) * k) / 4])));
  const droite = cote(demi);
  plein.push(...droite);
  for (let i = 1; i < 8; i++) plein.push([0.74 - (1.48 * i) / 8, -0.98 - Math.sin((i / 8) * Math.PI) * 0.04]);
  plein.push(...[...droite].reverse().map(([x, y]): P2 => [-x, y]));
  for (let i = 1; i < 6; i++) {
    const a = (i / 6) * Math.PI;
    plein.push([-0.24 * Math.cos(a), 0.94 - Math.sin(a) * 0.2]);
  }
  const contour = plein.reverse();
  const manche = (x: number, y: number) => Math.abs(x) * 0.8 - y * 0.58 - 0.72;
  const onde = (x: number, y: number) => Math.sin(x * 5 + y * 3) * 0.022 * (1 - Math.max(0, y)) + Math.sin(y * 7 + x * 2) * 0.012;
  coussin(m.peindre(JAUNE, { brille: 0.25 }), contour, 0.22, { plat: 0.42, anneaux: 14, onde, couleur: (x, y, t) => ((Math.abs(x) > 0.8 && manche(x, y) > 0.03) || (y < -0.86 && t > 0.8) ? NUIT : JAUNE) });
  // Le col.
  m.peindre(NUIT, { brille: 0.4 }).tube(Array.from({ length: 17 }, (_, i) => {
    const a = (i / 16) * Math.PI;
    return [-0.27 * Math.cos(a), 0.93 - Math.sin(a) * 0.24, 0.05 + Math.sin(a) * 0.12];
  }), 0.055, 8);
  m.peindre("#d79f0c", { brille: 0.1, ao: 0.6 }).boule(0, 0.88, 0, 0.23, 0.12, 0.06, 12);
  // Le 10.
  m.peindre(NUIT, { brille: 0.5 }).boite(-0.31, -0.08, 0.22, 0.085, 0.37, 0.04, 0, "").poser(-0.41, 0.19, 0.22, { rz: 0.75 }, () => m.boite(0, 0, 0, 0.15, 0.07, 0.04, 0, ""));
  zero(m, 0.18, -0.08, 0.19, 0.28, 0.37, 0.15, 0.075);
  return m;
}

function contrat() {
  const m = new Maille();
  const [L, H] = [0.92, 1.12];
  // Une feuille épaisse, roulée en haut et en bas.
  const papier = (dos: number) => (u: number, v: number): P3 => {
    const x = (dos > 0 ? u - 0.5 : 0.5 - u) * 2 * L;
    const y = (v - 0.5) * 2 * (H + 0.42);
    const s = Math.sign(y);
    const reste = Math.abs(y) - (H - 0.12);
    if (reste <= 0) return [x, y, dos * 0.02 + Math.sin(x * 2.2) * 0.03];
    const r = 0.16;
    const a = reste / r;
    return [x, s * (H - 0.12 + Math.sin(a) * (r - dos * 0.02 * 0.5)), r - Math.cos(a) * (r - dos * 0.02) + Math.sin(x * 2.2) * 0.03];
  };
  const teinte = (u: number, v: number) => melange("#f6e7c1", "#e0c387", Math.min(1, Math.max(Math.abs(u - 0.5) * 2, Math.abs(v - 0.5) * 2) ** 8 + 0.1 * Math.sin(u * 13) * Math.sin(v * 17)));
  m.peindre("#f6e7c1", { brille: 0.12 }).nappe(papier(1), 14, 44, teinte).nappe(papier(-1), 14, 44, teinte);
  const encre = (x: number, y: number, l: number, h = 0.022) => m.peindre("#4a3726", { brille: 0.1 }).boite(x, y, 0.045 + Math.sin(x * 2.2) * 0.03, l, h, 0.008, 0, "");
  // Le chapeau, en guise d'en-tête.
  m.peindre(NUIT, { brille: 0.4 }).boule(0, 0.62, 0.05, 0.42, 0.075, 0.05, 18).boite(0, 0.75, 0.05, 0.22, 0.13, 0.05, 0.05, "");
  m.peindre(ROUGE, { brille: 0.4 }).boite(0, 0.68, 0.07, 0.226, 0.035, 0.05, 0, "");
  encre(0, 0.4, 0.5, 0.035);
  for (const [i, l] of [0.68, 0.62, 0.7, 0.55, 0.66].entries()) {
    encre(-0.72 + l * 0.5 + 0.02, 0.22 - i * 0.14, l * 0.5);
    encre(0.72 - (1.36 - l) * 0.42, 0.22 - i * 0.14, (1.3 - l) * 0.42);
  }
  // La signature, puis le cachet de cire et son ruban.
  m.peindre("#1c3f9e", { brille: 0.4 }).tube(courbe([[-0.7, -0.68, 0.05], [-0.56, -0.5, 0.05], [-0.5, -0.76, 0.05], [-0.34, -0.55, 0.06], [-0.26, -0.74, 0.06], [-0.1, -0.62, 0.06], [0.02, -0.7, 0.06], [0.14, -0.64, 0.06]], 5), 0.02, 6);
  m.poser(0.52, -0.62, 0.12, {}, () => {
    m.peindre("#9c1710", { brille: 0.5 });
    for (const a of [-0.3, 0.28]) m.poser(0, -0.1, -0.02, { rz: a }, () => m.boite(0, -0.26, 0, 0.09, 0.24, 0.014, 0, ""));
    coussin(m.peindre("#c91f16", { brille: 0.9 }), Array.from({ length: 36 }, (_, i): P2 => {
      const a = (i / 36) * TAU;
      const r = 0.29 + 0.022 * Math.sin(a * 5 + 1) + 0.014 * Math.sin(a * 9);
      return [Math.cos(a) * r, Math.sin(a) * r];
    }), 0.09, { plat: 0.35, anneaux: 7 });
    m.peindre("#e5463a", { brille: 0.9 }).poser(0, 0, 0.075, { rx: Math.PI / 2 }, () => m.tour(0, 0, 0, [[0.2, 0], [0.2, 0.035], [0.16, 0.035], [0.16, 0]], 26));
    m.peindre("#e5463a", { brille: 0.9 }).boule(0, -0.035, 0.09, 0.13, 0.03, 0.03, 10).boite(0, 0.025, 0.09, 0.07, 0.05, 0.02, 0, "");
  });
  return m;
}

export type Fiche = {
  modele: () => Maille;
  /** Comme il dort dans la terre : couché de `rx`, tourné de `ry`, penché de `rz`. */
  rx: number;
  ry: number;
  rz: number;
  /** Sa taille dans la terre, et sous sa cloche. */
  e: number;
  /** De quoi il est fait : ce qu'on entend quand on le touche. */
  matiere: "cuir" | "metal" | "cloche" | "terre" | "plastique" | "bois" | "tissu" | "papier";
};
const COUCHE = -Math.PI / 2;
export const FICHES: Record<NomObjet, Fiche> = {
  ballon: { modele: ballon, rx: 0.5, ry: 0.4, rz: 0.3, e: 1.05, matiere: "cuir" },
  barre: { modele: barre, rx: 0, ry: 0.62, rz: 0.1, e: 1.12, matiere: "metal" },
  couronne: { modele: couronne, rx: -1.3, ry: 0.35, rz: 0.06, e: 1.12, matiere: "metal" },
  sonnette: { modele: sonnette, rx: 0.95, ry: 0.3, rz: 0, e: 1.05, matiere: "cloche" },
  miel: { modele: miel, rx: COUCHE * 0.62, ry: 0.5, rz: 0.0, e: 1.08, matiere: "terre" },
  manette: { modele: manette, rx: COUCHE + 0.12, ry: 0.35, rz: 0.06, e: 1.08, matiere: "plastique" },
  ardoise: { modele: ardoise, rx: COUCHE + 0.1, ry: -0.28, rz: 0.04, e: 1.08, matiere: "bois" },
  foulard: { modele: foulard, rx: -0.75, ry: -0.5, rz: -0.12, e: 1.08, matiere: "tissu" },
  maillot: { modele: maillot, rx: COUCHE + 0.06, ry: 0.3, rz: 0.05, e: 1.14, matiere: "tissu" },
  contrat: { modele: contrat, rx: COUCHE + 0.1, ry: -0.35, rz: -0.04, e: 1.06, matiere: "papier" },
};
