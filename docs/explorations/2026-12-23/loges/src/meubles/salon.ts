/** Le salon d'une loge d'artiste : tables, rangements, jeux, lumières, tapis, murs, petits objets. */
import type { Meuble } from "../format";
import { hasard, melange, nuance, type Couleur, type P3, type Volume } from "../volume";
import { pieds } from "./maison";

const PI = Math.PI;
type P2 = [number, number];

/** Une courbe dessinée face à nous, dans le plan x, y. */
function trait(m: Volume, pts: P2[], x: number, y: number, z: number, r: number | ((u: number) => number), { ry = 0, seg = 8, pas = 5 } = {}) {
  m.poser(x, y, z, { rx: -PI / 2, ry }, () => void m.lien(pts.map(([a, b]): P3 => [a, 0, b]), r, seg, pas));
}
/** Un anneau debout, face à nous (ou tourné). */
function cercle(m: Volume, x: number, y: number, z: number, R: number, r: number, { ry = 0, seg = 24, coupe = 8 } = {}) {
  m.poser(x, y, z, { rx: PI / 2, ry }, () => void m.anneau(0, 0, 0, R, r, { seg, coupe }));
}
/** Un disque plat, vu du dessus (1) ou du dessous (-1). */
function disque(m: Volume, x: number, y: number, z: number, r: number, sens: 1 | -1 = 1, seg = 20) {
  const c = m.som(x, y, z, 0, sens, 0);
  const b = m.n;
  for (let i = 0; i <= seg; i++) m.som(x + Math.cos((i / seg) * PI * 2) * r, y, z + Math.sin((i / seg) * PI * 2) * r, 0, sens, 0);
  for (let i = 0; i < seg; i++) m.tri(c, b + i + (sens > 0 ? 1 : 0), b + i + (sens > 0 ? 0 : 1));
}
/** Un cylindre debout aux bords adoucis, avec ses deux bouts dans le bon sens. */
function fut(m: Volume, x: number, y: number, z: number, r: number, h: number, bord = 0.02, seg = 20, rHaut = r) {
  const b = Math.min(bord, r * 0.5, h * 0.4);
  const q = b * 0.3;
  m.tour(x, y, z, [[r - b, 0], [r - q, q], [r, b], [rHaut, h - b], [rHaut - q, h - q], [rHaut - b, h]], seg);
  disque(m, x, y + h, z, rHaut - b, 1, seg);
  disque(m, x, y, z, r - b, -1, seg);
}
/** Un cylindre couché, face à nous : une molette, un hublot. */
function rond(m: Volume, x: number, y: number, z: number, r: number, ep: number, bord = 0.02, seg = 20) {
  m.poser(x, y, z, { rx: PI / 2 }, () => void fut(m, 0, 0, 0, r, ep, bord, seg));
}
/** Un contour rond, pour une plaque. */
const ovale = (rx: number, ry = rx, n = 24): P2[] => Array.from({ length: n }, (_, i) => [Math.cos((i / n) * PI * 2) * rx, Math.sin((i / n) * PI * 2) * ry]);
/** Un contour de rectangle aux coins ronds. */
function carton(hx: number, hy: number, r: number, n = 4): P2[] {
  const c: P2[] = [];
  for (const [sx, sy, d] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]])
    for (let i = 0; i <= n; i++) {
      const a = (d + i / n) * (PI / 2);
      c.push([sx * (hx - r) + Math.cos(a) * r, sy * (hy - r) + Math.sin(a) * r]);
    }
  return c;
}
/** Un livre debout, le dos vers +z : bandes dorées et tranche de pages. */
function livre(m: Volume, x: number, y: number, z: number, ep: number, h: number, p: number, c: Couleur, { rz = 0, bandes = 2 } = {}) {
  m.poser(x, y, z, { rz }, () => {
    m.peindre(c, { brille: 0.4 }).bloc(0, h / 2, 0, ep / 2, h / 2, p / 2, 0.014, { seg: 1 });
    m.tissu("#f6ecd6").boite(0, h / 2 + 0.004, -0.012, ep / 2 - 0.012, h / 2, p / 2 - 0.012, 0, "y-");
    m.or();
    for (let i = 0; i < bandes; i++) m.boite(0, h * (i ? 0.8 : 0.2), p / 2, ep / 2 - 0.006, 0.01, 0.005, 0);
  });
}
/** Un biscuit aux pépites, croqué ou non. */
function biscuit(m: Volume, x: number, y: number, z: number, r: number, { ry = 0, rx = 0, croque = false } = {}) {
  m.poser(x, y, z, { rx: -PI / 2 + rx, rz: 0, ry: 0 }, () => {
    const c = ovale(r, r, 22).map(([a, b]): P2 => {
      if (!croque) return [a, b];
      const d = Math.hypot(a - r, b);
      const k = d < r * 0.62 ? (r - 0.62 * r + 0.14 * r * Math.abs(Math.sin(b * 9 / r))) / r : 1;
      return [a * k, b * k];
    });
    m.peindre("#d89a50", { brille: 0.15 }).plaque(c, 0, 0, 0, 0.045, 0.016);
    m.peindre("#4f2c1b", { brille: 0.5 });
    for (let i = 0; i < 6; i++) {
      const t = ry + i * 2.4;
      const q = r * (0.18 + 0.1 * i);
      if (!croque || Math.cos(t) * q < r * 0.25) m.boule(Math.cos(t) * q, Math.sin(t) * q, 0.022, 0.018, 0.018, 0.012, 6);
    }
  });
}

const TABLES: readonly Meuble[] = [
  {
    id: "table-basse",
    nom: "Table basse",
    rayon: "tables",
    pose: "sol",
    l: 1.24,
    p: 1.24,
    h: 0.56,
    dessus: [{ y: 0.45, l: 0.6, p: 0.8, x: 0.2 }],
    couleurs: [["#b8733c", "#7d4524", "#f3ead8"], ["#5e3a28", "#e0a050", "#f2c4cf"], ["#e6c08a", "#c8443a", "#8cc4bd"], ["#2f8078", "#f0b63a", "#fff3df"]],
    corps(m, [bois, pied, plat]) {
      for (let i = 0; i < 3; i++) {
        const t = PI / 2 + (i * PI * 2) / 3;
        const [x, z] = [Math.cos(t), Math.sin(t)];
        m.bois(pied).baton([x * 0.5, 0.05, z * 0.5], [x * 0.34, 0.36, z * 0.34], 0.045, 12, 0.085);
        m.or().poser(x * 0.5, 0, z * 0.5, {}, () => void fut(m, 0, 0, 0, 0.055, 0.07, 0.02, 12));
      }
      m.bois(nuance(bois, 0.8));
      fut(m, 0, 0.31, 0, 0.44, 0.07, 0.03, 32);
      m.bois(bois);
      fut(m, 0, 0.36, 0, 0.6, 0.09, 0.04, 44);
      // les cernes du bois, en creux clair
      m.bois(nuance(bois, 0.84));
      for (const [r, x] of [[0.5, 0], [0.36, 0.03], [0.22, 0.06], [0.09, 0.09]]) m.anneau(x, 0.446, 0.02, r, 0.009, { seg: 36, coupe: 4 });
      // l'assiette de biscuits, un déjà croqué
      m.laque(plat).tour(-0.28, 0.45, 0.06, [[0.1, 0], [0.12, 0.012], [0.225, 0.04], [0.232, 0.052], [0.215, 0.053], [0.12, 0.026], [0, 0.024]], 30);
      biscuit(m, -0.36, 0.5, 0.0, 0.1, { ry: 1 });
      biscuit(m, -0.2, 0.505, 0.03, 0.1, { ry: 2.2, rx: 0.12 });
      biscuit(m, -0.29, 0.515, 0.15, 0.1, { ry: 0.3, rx: 0.2 });
      biscuit(m, -0.28, 0.555, 0.05, 0.1, { ry: 1.7, croque: true, rx: -0.05 });
      m.peindre("#d89a50", { brille: 0.1 });
      for (const [x, z] of [[0.02, 0.2], [0.06, 0.13], [-0.02, 0.27]]) m.boule(x, 0.455, z, 0.014, 0.01, 0.014, 5);
    },
  },
  {
    id: "table-haute",
    nom: "Table de bistrot",
    rayon: "tables",
    pose: "sol",
    l: 0.86,
    p: 0.86,
    h: 0.88,
    dessus: [{ y: 0.88, l: 0.56, p: 0.56 }],
    couleurs: [["#c8443a", "#fff3df", "#3a3f4a"], ["#2f8078", "#fff3df", "#7a4a2a"], ["#3f62b5", "#ffe9c4", "#c89a3a"], ["#f0b63a", "#fff6e6", "#8a3a4a"]],
    corps(m, [a, b, fonte]) {
      // le pied de fonte : trois pattes en volute, un fût tourné
      for (let i = 0; i < 3; i++) {
        const t = PI / 2 + (i * PI * 2) / 3;
        m.peindre(fonte, { brille: 0.6 });
        m.poser(0, 0, 0, { ry: t }, () => {
          trait(m, [[0.02, 0.3], [0.1, 0.24], [0.17, 0.09], [0.27, 0.034], [0.33, 0.08], [0.31, 0.14], [0.27, 0.12]], 0, 0, 0, (u) => 0.042 - 0.016 * u, { seg: 10, pas: 4 });
        });
        m.or().boule(Math.cos(-t) * 0.27, 0.12, Math.sin(-t) * 0.27, 0.03, 0.03, 0.03, 10);
      }
      m.peindre(fonte, { brille: 0.6 }).tour(0, 0, 0, [[0, 0.12], [0.03, 0.12], [0.06, 0.2], [0.075, 0.28], [0.05, 0.36], [0.04, 0.42], [0.04, 0.6], [0.05, 0.66], [0.09, 0.72], [0.2, 0.78], [0.2, 0.8]], 18);
      m.or().anneau(0, 0.39, 0, 0.05, 0.018, { seg: 18, coupe: 6 }).anneau(0, 0.63, 0, 0.05, 0.018, { seg: 18, coupe: 6 });
      m.bois(nuance(fonte, 0.8));
      fut(m, 0, 0.79, 0, 0.36, 0.06, 0.02, 32);
      // la nappe à rayures, festonnée comme un store de café
      const N = 16;
      for (let i = 0; i < N; i++) {
        m.tissu(i % 2 ? a : b);
        m.nappe((u, v) => {
          const t = ((i + 1 - u) / N) * PI * 2;
          const w = Math.min(1, v / 0.62);
          const q = Math.max(0, (v - 0.62) / 0.38);
          const feston = 0.12 + 0.05 * Math.sin(u * PI);
          const r = w * 0.385 + Math.sin(Math.min(1, q * 2.2) * PI / 2) * 0.025 + q * 0.012;
          const bombe = q * 0.012 * Math.sin(u * PI);
          return [Math.cos(t) * (r + bombe), 0.875 - feston * Math.pow(q, 1.25), Math.sin(t) * (r + bombe)];
        }, 6, 12);
      }
      m.or().anneau(0, 0.869, 0, 0.375, 0.011, { seg: 40, coupe: 5 });
    },
  },
  {
    id: "bureau",
    nom: "Bureau",
    rayon: "tables",
    pose: "sol",
    l: 1.6,
    p: 1.0,
    h: 1.09,
    dessus: [{ y: 0.78, l: 1.0, p: 0.5, x: 0.05, z: 0.04 }],
    couleurs: [["#a8653a", "#f0dcb4", "#2f8078"], ["#6b4630", "#d8604a", "#f0b63a"], ["#efe2cc", "#7fb8b0", "#c8443a"], ["#3e4c7a", "#f0b63a", "#e96a4a"]],
    corps(m, [bois, face, a]) {
      // deux pieds en compas à droite, le caisson à gauche
      m.bois(nuance(bois, 0.8));
      for (const z of [-0.24, 0.24]) m.baton([0.7, 0.04, z * 1.16], [0.6, 0.7, z], 0.032, 12, 0.055);
      m.baton([0.665, 0.27, -0.26], [0.665, 0.27, 0.26], 0.024, 8);
      for (const x of [-0.7, -0.3]) for (const z of [-0.24, 0.24]) m.baton([x, 0.03, z], [x, 0.16, z], 0.03, 10, 0.045);
      m.bois(bois).bloc(-0.5, 0.42, -0.01, 0.26, 0.29, 0.33, 0.05, { seg: 3 });
      m.bois(nuance(bois, 1.12)).bloc(-0.5, 0.43, -0.335, 0.19, 0.2, 0.018, 0.017);
      m.bois(bois).bloc(0, 0.74, 0, 0.79, 0.045, 0.38, 0.04, { seg: 3 });
      m.bois(nuance(bois, 0.86)).bloc(0.14, 0.65, -0.01, 0.42, 0.06, 0.28, 0.03);
      // trois tiroirs, celui du milieu mal fermé : une lettre dépasse
      for (const [i, y] of [0.6, 0.42, 0.24].entries()) {
        const d = i === 1 ? 0.1 : 0;
        if (d) {
          m.bois(nuance(bois, 0.6)).bloc(-0.5, y, 0.33, 0.19, 0.055, 0.09, 0.02, { seg: 1 });
          m.tissu("#fff8e8").poser(-0.56, y + 0.075, 0.37, { rx: -0.35, rz: 0.22 }, () => void m.bloc(0, 0.01, 0, 0.09, 0.06, 0.008, 0.007, { seg: 1 }));
          m.laque("#d1203c").poser(-0.555, y + 0.1, 0.375, { rx: -0.35 }, () => rond(m, 0, 0, 0.004, 0.02, 0.012, 0.004, 10));
        }
        m.laque(face).bloc(-0.5, y, 0.33 + d, 0.215, 0.078, 0.028, 0.025, { seg: 3 });
        m.or();
        trait(m, [[-0.06, 0.012], [-0.045, -0.018], [0.045, -0.018], [0.06, 0.012]], -0.5, y, 0.385 + d, 0.013, { seg: 8, pas: 4 });
        for (const x of [-0.06, 0.06]) m.boule(-0.5 + x, y + 0.012, 0.368 + d, 0.019, 0.019, 0.02, 8);
      }
      m.laque(face).bloc(0.14, 0.655, 0.275, 0.33, 0.042, 0.022, 0.02);
      m.or().boule(0.14, 0.655, 0.31, 0.024, 0.024, 0.022, 10);
      // le sous-main, un pot de crayons mâchouillés
      m.tissu(a).bloc(0.08, 0.788, 0.1, 0.32, 0.008, 0.2, 0.007, { seg: 1 });
      m.or();
      for (const s of [-1, 1]) for (const t of [-1, 1]) m.bloc(0.08 + s * 0.3, 0.79, 0.1 + t * 0.18, 0.026, 0.01, 0.026, 0.008, { seg: 1 });
      m.laque(a).tour(-0.6, 0.782, -0.14, [[0, 0], [0.07, 0], [0.08, 0.012], [0.082, 0.13], [0.074, 0.14], [0.066, 0.13], [0.062, 0.06], [0, 0.06]], 18);
      const CRAYONS: [number, number, number, string][] = [[0.03, 0.02, 0.2, "#f0b63a"], [-0.03, 0.01, 0.17, "#d1403c"], [0.0, -0.03, 0.23, "#4b8fd0"], [-0.01, 0.035, 0.15, "#5aa85a"]];
      for (const [x, z, h, c] of CRAYONS) {
        const bas: P3 = [-0.6 + x * 0.6, 0.85, -0.14 + z * 0.6];
        const haut: P3 = [-0.6 + x * 2.3, 0.82 + h, -0.14 + z * 2.3];
        m.laque(c).baton(bas, haut, 0.017, 8);
        m.peindre("#f3d9ae").baton(haut, [haut[0] + x * 0.35, haut[1] + 0.035, haut[2] + z * 0.35], 0.016, 8, 0.004);
      }
      // une boulette de papier : la première version
      m.tissu("#fff8e8").boule(0.6, 0.822, -0.16, 0.045, 0.04, 0.043, 7);
    },
  },
  {
    id: "commode",
    nom: "Commode",
    rayon: "tables",
    pose: "sol",
    l: 1.4,
    p: 0.95,
    h: 1.0,
    dessus: [{ y: 1.0, l: 1.2, p: 0.5 }],
    couleurs: [["#e9b04a", "#f8e3b0", "#8a4a2c", "#d1403c"], ["#4f8f86", "#cfe6da", "#6b3f28", "#f08a5c"], ["#d9707c", "#fbdcd6", "#7a4030", "#3f62b5"], ["#5a62a8", "#cdd2f0", "#4a3022", "#f0b63a"]],
    corps(m, [a, face, bois, tissu]) {
      // des pieds boules, un ventre rond : une commode bien nourrie
      for (const x of [-0.48, 0.48]) for (const z of [-0.2, 0.2]) {
        m.bois(bois).boule(x, 0.075, z, 0.085, 0.075, 0.085, 14);
        m.or().anneau(x, 0.145, z, 0.05, 0.016, { seg: 14, coupe: 6 });
      }
      const RANGS: [number, number, number, number][] = [[0.29, 0.58, 0.29, 0.15], [0.56, 0.645, 0.335, 0.15], [0.81, 0.56, 0.28, 0.13]];
      m.laque(nuance(a, 0.7)).bloc(0, 0.54, -0.02, 0.53, 0.36, 0.25, 0.05);
      for (const [i, [y, hx, hz, hy]] of RANGS.entries()) {
        m.laque(a).bloc(0, y, 0, hx, hy, hz, 0.1, { seg: 3 });
        for (const s of i === 2 ? [-1, 1] : [0]) {
          const w = s ? hx * 0.44 : hx * 0.87;
          const x = s * hx * 0.46;
          const d = i === 1 ? 0.05 : 0;
          if (d) m.laque(nuance(a, 0.5)).bloc(x, y, hz, w * 0.97, hy * 0.62, 0.03, 0.02);
          m.laque(face).bloc(x, y, hz + d, w, hy * 0.7, 0.032, 0.03, { seg: 2, gonfle: 0.012, coupe: 3 });
          for (const k of s ? [0] : [-0.5, 0.5]) {
            m.or().boule(x + k * w, y, hz + d + 0.058, 0.04, 0.04, 0.032, 12);
            rond(m, x + k * w, y, hz + d + 0.032, 0.05, 0.012, 0.005, 14);
          }
        }
      }
      // une chaussette s'échappe
      m.poser(0.31, 0.53, 0.43, { rz: 0.06 }, () => {
        m.tissu(tissu).bloc(0, 0, 0, 0.055, 0.13, 0.03, 0.03, { seg: 2 }).bloc(0.045, -0.125, 0.004, 0.1, 0.05, 0.034, 0.034, { seg: 2 });
        m.tissu("#fff3df").bloc(0.12, -0.125, 0.004, 0.04, 0.052, 0.036, 0.036, { seg: 2 }).bloc(-0.03, -0.14, 0.004, 0.036, 0.04, 0.037, 0.035, { seg: 2 });
        for (const y of [0.03, 0.08]) m.bloc(0, y, 0, 0.058, 0.012, 0.033, 0.012, { seg: 1 });
      });
      m.bois(bois).bloc(0, 0.96, 0, 0.66, 0.04, 0.34, 0.038, { seg: 3 });
    },
  },
  {
    id: "etagere",
    nom: "Étagère",
    rayon: "murs",
    pose: "mur",
    l: 1.3,
    p: 0.34,
    h: 0.46,
    dessus: [{ y: 0.21, l: 1.2, p: 0.26, z: 0.17 }],
    couleurs: [["#b8733c", "#f0b63a", "#d1503c"], ["#f2e6d2", "#2f8078", "#f0b63a"], ["#5a3a26", "#e08aa4", "#fff3df"], ["#e9b04a", "#3f4a6b", "#7fc0b4"]],
    corps(m, [bois, fer, tasse]) {
      m.bois(bois).bloc(0, 0.175, 0.17, 0.64, 0.035, 0.165, 0.03, { seg: 3 });
      m.bois(nuance(bois, 0.85)).bloc(0, 0.075, 0.025, 0.6, 0.06, 0.024, 0.02);
      // deux équerres en arc, avec leur anneau
      for (const x of [-0.44, 0.44]) {
        m.laque(fer).bloc(x, 0, 0.022, 0.035, 0.2, 0.022, 0.02);
        m.bloc(x, 0.125, 0.15, 0.03, 0.02, 0.13, 0.018, { seg: 1 });
        trait(m, [[-0.03, -0.16], [-0.09, -0.13], [-0.14, -0.05], [-0.18, 0.04], [-0.25, 0.1]], x, 0, 0, 0.026, { ry: PI / 2, seg: 9, pas: 4 });
        cercle(m, x, 0.05, 0.085, 0.034, 0.014, { ry: PI / 2, seg: 16, coupe: 6 });
        m.or();
        for (const y of [-0.155, 0.02]) m.boule(x, y, 0.046, 0.016, 0.016, 0.01, 8);
      }
      // des patères, et la tasse de quelqu'un
      m.or();
      for (const x of [-0.2, 0, 0.2]) {
        m.baton([x, 0.07, 0.04], [x, 0.06, 0.1], 0.014, 8);
        m.boule(x, 0.075, 0.115, 0.027, 0.027, 0.027, 10);
      }
      m.poser(0.2, -0.045, 0.095, { rz: 0.5, ry: 0.0 }, () => {
        m.laque(tasse).tour(0.02, -0.12, 0, [[0, 0], [0.055, 0], [0.07, 0.015], [0.078, 0.14], [0.07, 0.148], [0.062, 0.14], [0.056, 0.03], [0, 0.025]], 18);
        cercle(m, -0.07, -0.03, 0, 0.045, 0.014, { seg: 16, coupe: 8 });
        m.tissu("#fff8e8").anneau(0.02, -0.06, 0, 0.074, 0.007, { seg: 18, coupe: 5 });
      });
    },
  },
];

/** Un tissu qui pend : anneaux ovales de haut en bas [rx, rz, y], avec des plis qui s'ouvrent vers le bas. */
function drape(m: Volume, tours: P3[], { plis = 0, creux = 0.1, seg = 28, pas = 3 } = {}) {
  m.nappe((u, v) => {
    const k = Math.min(tours.length - 1.0001, Math.max(0, v * (tours.length - 1)));
    const i = Math.floor(k);
    const f = k - i;
    const [a, b] = [tours[i], tours[i + 1]];
    const t = u * PI * 2;
    const q = 1 + creux * v * v * Math.cos(t * plis) * (plis ? 1 : 0);
    return [Math.cos(t) * (a[0] + (b[0] - a[0]) * f) * q, a[1 + 1] + (b[2] - a[2]) * f, Math.sin(t) * (a[1] + (b[1] - a[1]) * f) * q];
  }, seg, (tours.length - 1) * pas);
}

const LIVRES = ["#c8443a", "#2f8078", "#f0b63a", "#3f62b5", "#e08aa4", "#6d4a9a", "#f3e3c2", "#e07a3c", "#4f8f5b"];

const ASSISES: readonly Meuble[] = [
  {
    id: "tabouret",
    nom: "Tabouret",
    rayon: "assises",
    pose: "sol",
    l: 0.6,
    p: 0.6,
    h: 0.55,
    geste: "asseoir",
    places: [{ x: 0, y: 0.53, z: 0 }],
    couleurs: [["#d1403c", "#fff3df"], ["#2f8f86", "#ffe3a8"], ["#f0b63a", "#fff6e6"], ["#e08aa4", "#fff3f6"]],
    corps(m, [a, b]) {
      // un tabouret de comptoir de diner, raccourci pour des jambes courtes
      m.acier().tour(0, 0, 0, [[0, 0], [0.24, 0], [0.255, 0.015], [0.245, 0.04], [0.13, 0.065], [0.07, 0.1], [0.058, 0.16], [0.058, 0.3], [0.1, 0.34], [0.16, 0.355]], 30);
      m.laque(a).anneau(0, 0.05, 0, 0.225, 0.018, { seg: 28, coupe: 6 });
      m.acier().anneau(0, 0.16, 0, 0.17, 0.02, { seg: 26, coupe: 8 });
      for (let i = 0; i < 3; i++) {
        const t = (i * PI * 2) / 3 + 0.5;
        m.baton([Math.cos(t) * 0.05, 0.19, Math.sin(t) * 0.05], [Math.cos(t) * 0.17, 0.16, Math.sin(t) * 0.17], 0.014, 6);
      }
      // le tour chromé, cannelé
      m.laque(b);
      const dents: P2[] = Array.from({ length: 120 }, (_, i) => {
        const t = (i / 120) * PI * 2;
        const k = 0.274 + 0.008 * Math.cos(t * 24);
        return [Math.cos(t) * k, Math.sin(t) * k];
      });
      m.poser(0, 0.385, 0, { rx: -PI / 2 }, () => void m.plaque(dents, 0, 0, 0, 0.09, 0.012));
      m.or().anneau(0, 0.436, 0, 0.272, 0.014, { seg: 32, coupe: 7 });
      // le coussin de vinyle, tiré par un bouton
      m.laque(a).nappe((u, v) => {
        const t = -u * PI * 2;
        const w = 1 - v;
        const r = 0.285 * Math.sin((Math.min(1, w * 1.06) * PI) / 2 + (w > 0.94 ? (w - 0.94) * 4 : 0));
        const cotes = 0.014 * Math.pow(Math.abs(Math.cos(t * 4)), 0.5) * Math.sin(w * PI);
        return [Math.cos(t) * r, 0.44 + 0.105 * Math.pow(Math.max(0, 1 - Math.pow(w, 3.2)), 0.7) - 0.035 * Math.exp(-w * w * 40) + cotes, Math.sin(t) * r];
      }, 64, 16);
      m.or().boule(0, 0.522, 0, 0.032, 0.018, 0.032, 12);
    },
  },
  {
    id: "pouf",
    nom: "Gros pouf",
    rayon: "assises",
    pose: "sol",
    l: 1.2,
    p: 1.28,
    h: 0.92,
    geste: "asseoir",
    places: [{ x: 0, y: 0.38, z: 0.22 }],
    couleurs: [["#e0703c", "#f6c55e", "#8a3a2a"], ["#3f7fb5", "#a8dce4", "#244a78"], ["#7fae4a", "#f3e3a0", "#476b2a"], ["#a85fae", "#f3c0dc", "#653070"]],
    corps(m, [a, b, fil]) {
      // une poire de billes affaissée : la pointe derrière, l'assise creusée devant, six quartiers cousus
      const N = 6;
      const PROFIL: P2[] = [[0.02, 0.86], [0.11, 0.85], [0.2, 0.78], [0.32, 0.65], [0.46, 0.5], [0.565, 0.33], [0.6, 0.18], [0.55, 0.05], [0.4, 0.004], [0.02, 0.004]];
      const forme = (t: number, w: number): P3 => {
        const k = Math.min(PROFIL.length - 1.001, w * (PROFIL.length - 1));
        const i = Math.floor(k);
        const f = k - i;
        const q = (n: number) => PROFIL[Math.max(0, Math.min(PROFIL.length - 1, n))];
        const lisse = (c: 0 | 1) => 0.5 * (2 * q(i)[c] + (q(i + 1)[c] - q(i - 1)[c]) * f + (2 * q(i - 1)[c] - 5 * q(i)[c] + 4 * q(i + 1)[c] - q(i + 2)[c]) * f * f + (3 * q(i)[c] - q(i - 1)[c] - 3 * q(i + 1)[c] + q(i + 2)[c]) * f * f * f);
        const h = Math.max(0.004, lisse(1));
        const ventre = Math.sin(Math.min(1, w * 1.1) * PI);
        const r = Math.max(0.01, lisse(0)) * (1 - 0.05 * Math.pow(0.5 - 0.5 * Math.cos(t * N), 5) * ventre) * (1 + 0.02 * Math.sin(t * 4 + h * 14));
        const x = Math.cos(t) * r;
        const z = Math.sin(t) * r - 0.3 * Math.pow(h, 1.4);
        const creux = Math.exp(-(x * x * 7 + (z - 0.2) * (z - 0.2) * 9)) * Math.max(0, h - 0.2);
        return [x, h - creux * 0.72, z + 0.06];
      };
      for (let q = 0; q < N; q++) {
        m.tissu(q % 2 ? b : a);
        m.nappe((u, v) => forme(-((q + 0.5 + u) / N) * PI * 2, 1 - Math.min(0.999, Math.max(0, v))), 10, 28);
        const bord: P3[] = [];
        for (let i = 1; i <= 28; i++) bord.push(forme(-((q + 0.5) / N) * PI * 2, 1 - i / 28));
        m.tissu(fil).tube(bord, 0.013, 5);
      }
      // la capsule et la poignée en haut
      const [hx, hy, hz] = forme(0, 0);
      m.tissu(fil).poser(hx - 0.02, hy, hz, { rx: -0.35 }, () => {
        fut(m, 0, -0.01, 0, 0.075, 0.03, 0.012, 16);
        trait(m, [[-0.05, 0.01], [-0.055, 0.075], [0, 0.11], [0.055, 0.075], [0.05, 0.01]], 0, 0, 0, 0.018, { seg: 8, pas: 4 });
      });
    },
  },
  {
    id: "fauteuil-suspendu",
    nom: "Fauteuil suspendu",
    rayon: "assises",
    pose: "sol",
    l: 1.3,
    p: 1.39,
    h: 2.15,
    geste: "asseoir",
    places: [{ x: 0, y: 0.56, z: 0.1 }],
    couleurs: [["#e8c48a", "#2f8078", "#f0b63a", "#5a3a26"], ["#fff3df", "#d9606c", "#f8d0c0", "#c89a3a"], ["#6b4630", "#f0b63a", "#fff0d0", "#3a3f4a"], ["#4a4f63", "#e08aa4", "#fbe0e6", "#d9b25a"]],
    corps(m, [, , , pied]) {
      // la potence : un grand arc qui part de l'anneau posé au sol
      m.laque(pied).anneau(0, 0.045, 0, 0.55, 0.045, { seg: 40, coupe: 10 });
      trait(m, [[-0.55, 0.05], [-0.63, 0.45], [-0.64, 1.1], [-0.52, 1.72], [-0.24, 2.05], [0.0, 2.05], [0.06, 1.93]], 0, 0, 0, (u) => 0.05 - 0.012 * u, { ry: -PI / 2, seg: 12, pas: 6 });
      m.or().boule(0, 1.92, 0.06, 0.05, 0.05, 0.05, 12).boule(0, 0.075, -0.55, 0.075, 0.075, 0.075, 12);
    },
    parties: [
      {
        id: "nacelle",
        pivot: [0, 1.9, 0.06],
        faire(m, [osier, tissu, coussin]) {
          m.or();
          for (let i = 0; i < 3; i++) m.poser(0, -0.045 - i * 0.055, 0, { ry: (i % 2) * (PI / 2) }, () => cercle(m, 0, 0, 0, 0.028, 0.01, { seg: 12, coupe: 6 }));
          // l'oeuf d'osier, ouvert devant
          const O: P3 = [0, -0.92, 0];
          const [RX, RY, RZ] = [0.56, 0.72, 0.5];
          const p = (al: number, be: number, k = 1): P3 => {
            const y = Math.sin(al) * Math.sin(be);
            const etroit = 1 - 0.16 * Math.max(0, y);
            return [O[0] + RX * k * Math.sin(al) * Math.cos(be) * etroit, O[1] + RY * k * y, O[2] + RZ * k * Math.cos(al)];
          };
          const A0 = 1.12;
          // une boucle à plat face à nous : le tube ne se vrille pas
          const tresse = (al: number, r: number, seg: number, n: number) => {
            const pts: P3[] = [];
            for (let i = 0; i <= n; i++) {
              const [x, y] = p(al, (i / n) * PI * 2, 1.01);
              pts.push([x, 0, y]);
            }
            m.poser(0, 0, RZ * Math.cos(al), { rx: -PI / 2 }, () => void m.tube(pts, r, seg));
          };
          m.bois(osier);
          for (let i = 0; i < 16; i++) {
            const pts: P3[] = [];
            for (let j = 0; j <= 7; j++) pts.push(p(PI - 0.16 - (j / 7) * (PI - 0.16 - A0), (i / 16) * PI * 2 + 0.05));
            m.tube(pts, 0.013, 5);
          }
          m.bois(nuance(osier, 0.86));
          for (let j = 0; j < 7; j++) {
            const al = PI - 0.16 - (j / 7) * (PI - 0.16 - A0);
            tresse(al, j ? 0.014 : 0.03, 5, 28);
          }
          m.bois(osier);
          tresse(A0, 0.045, 10, 40);
          m.or().boule(0, -0.92 + RY * 0.95, 0, 0.06, 0.05, 0.06, 12);
          // un nid de coussins
          m.tissu(tissu).coussin(0, -1.45, 0.03, 0.39, 0.09, 0.34, 0.04);
          m.poser(0, -1.0, -0.27, { rx: -0.18 }, () => void m.coussin(0, 0, 0, 0.36, 0.33, 0.1, 0.05));
          m.tissu(coussin).poser(-0.27, -1.21, -0.02, { rx: -0.3, ry: 0.6, rz: 0.2 }, () => void m.coussin(0, 0, 0, 0.16, 0.16, 0.06, 0.04));
          m.or().boule(0, -0.98, -0.125, 0.026, 0.026, 0.018, 10);
        },
        // il ne se balance que vide : assis, on est bien calé
        bouger: (e) => (e.occupe ? {} : { rx: Math.sin(e.t * 1.3) * 0.025, ry: Math.sin(e.t * 0.6) * 0.09 }),
      },
    ],
  },
];

const RANGEMENTS: readonly Meuble[] = [
  {
    id: "bibliotheque",
    nom: "Bibliothèque",
    rayon: "deco",
    pose: "sol",
    l: 1.4,
    p: 0.48,
    h: 2.05,
    couleurs: [["#a8653a", "#2f6f68", "#f0b63a"], ["#f2e6d2", "#d9707c", "#f0b63a"], ["#5a3a26", "#c8443a", "#f0b63a"], ["#3e4c7a", "#f3d9a0", "#e96a4a"]],
    corps(m, [bois, fond, a]) {
      // le caisson, son fronton rond et son étoile
      m.bois(nuance(bois, 0.8)).bloc(0, 0.09, -0.01, 0.6, 0.09, 0.19, 0.04);
      for (const s of [-1, 1]) m.bois(bois).bloc(s * 0.62, 0.95, 0, 0.05, 0.87, 0.21, 0.04, { seg: 2 });
      m.bois(fond).bloc(0, 0.95, -0.175, 0.6, 0.82, 0.025, 0.02);
      const arc: P2[] = [[-0.52, 1.79], [0.52, 1.79]];
      for (let i = 0; i <= 18; i++) arc.push([Math.cos((i / 18) * PI) * 0.52, 1.82 + Math.sin((i / 18) * PI) * 0.21]);
      m.bois(bois).plaque(arc, 0, 0, -0.01, 0.4, 0.03);
      m.bois(nuance(bois, 1.1)).bloc(0, 1.79, 0, 0.7, 0.045, 0.24, 0.04, { seg: 3 });
      m.bois(bois);
      for (const y of [0.55, 1.25]) m.bloc(0, y, -0.2, 0.58, 0.045, 0.018, 0.016, { seg: 1 });
      m.or().etoile(0, 1.915, 0.2, 0.085, 0.04);
      for (const s of [-1, 1]) m.or().boule(s * 0.62, 1.875, 0, 0.05, 0.05, 0.05, 12);
      const ETAGES = [0.18, 0.59, 0.98, 1.36];
      for (const y of ETAGES) m.bois(bois).bloc(0, y, 0.01, 0.59, 0.025, 0.2, 0.02);
      // les livres : serrés, penchés, empilés
      const R = hasard(23);
      const range = (x0: number, x1: number, y: number, hMax: number) => {
        let x = x0;
        for (;;) {
          const ep = 0.05 + R() * 0.045;
          if (x + ep > x1) break;
          const h = hMax * (0.7 + R() * 0.3);
          livre(m, x + ep / 2, y + 0.025, 0.02 + R() * 0.035, ep - 0.004, h, 0.26, LIVRES[Math.floor(R() * LIVRES.length)], { bandes: R() > 0.35 ? 2 : 1 });
          x += ep;
        }
        return x;
      };
      range(-0.55, 0.12, ETAGES[0], 0.33);
      m.poser(0.165, ETAGES[0] + 0.03, 0.03, { rz: 0.2 }, () => livre(m, 0.03, 0, 0, 0.06, 0.3, 0.26, "#e08aa4"));
      range(-0.12, 0.55, ETAGES[1], 0.31);
      range(-0.55, -0.02, ETAGES[2], 0.3);
      m.poser(0.02, ETAGES[2] + 0.03, 0.03, { rz: 0.24 }, () => livre(m, 0.035, 0, 0, 0.07, 0.27, 0.26, "#3f62b5"));
      range(0.08, 0.55, ETAGES[3], 0.31);
      // la boîte à secrets, sa serrure
      m.laque(a).bloc(0.39, ETAGES[0] + 0.115, 0.03, 0.14, 0.09, 0.14, 0.025);
      m.laque(nuance(a, 0.82)).bloc(0.39, ETAGES[0] + 0.21, 0.03, 0.15, 0.028, 0.15, 0.022);
      rond(m, 0.39, ETAGES[0] + 0.15, 0.165, 0.03, 0.02, 0.006, 12);
      m.peindre("#3a2a22").boule(0.39, ETAGES[0] + 0.15, 0.187, 0.009, 0.013, 0.005, 6);
      // trois livres à plat, un cactus dessus
      for (const [i, c] of ["#6d4a9a", "#f0b63a", "#c8443a"].entries()) m.poser(-0.34 + i * 0.012, ETAGES[1] + 0.055 + i * 0.056, 0.03, { rz: PI / 2 }, () => livre(m, 0, -0.17 + i * 0.012, 0, 0.054, 0.33 - i * 0.03, 0.25, c));
      m.peindre("#d8784a", { brille: 0.4 }).tour(-0.33, ETAGES[1] + 0.195, 0.04, [[0, 0], [0.036, 0], [0.05, 0.05], [0.056, 0.052], [0.056, 0.066], [0.044, 0.062], [0, 0.058]], 14);
      m.tissu("#4f9d57").boule(-0.33, ETAGES[1] + 0.285, 0.04, 0.042, 0.05, 0.042, 10);
      m.tissu("#f08aa8").boule(-0.33, ETAGES[1] + 0.336, 0.04, 0.02, 0.016, 0.02, 7);
      // un globe terrestre, et une boule à neige de vacances
      m.or().tour(0.3, ETAGES[2] + 0.025, 0.04, [[0, 0], [0.065, 0], [0.065, 0.015], [0.015, 0.03], [0.012, 0.07]], 14);
      m.laque("#4b9fc4").boule(0.3, ETAGES[2] + 0.18, 0.04, 0.095, 0.095, 0.095, 16);
      m.tissu("#7fb55a");
      for (const [t, h, r] of [[1.2, 0.3, 0.05], [2.1, -0.2, 0.045], [0.5, -0.4, 0.035], [4, 0.2, 0.05], [1.7, 0.75, 0.03]]) {
        const c = Math.cos(h);
        m.boule(0.3 + Math.cos(t) * c * 0.078, ETAGES[2] + 0.18 + Math.sin(h) * 0.078, 0.04 + Math.sin(t) * c * 0.078, r, r * 0.8, r * 0.6, 8);
      }
      m.or().poser(0.3, ETAGES[2] + 0.18, 0.04, { rz: 0.35 }, () => cercle(m, 0, 0, 0, 0.112, 0.009, { seg: 22, coupe: 5 }));
      // un trésor en haut à gauche : une chouette en bois
      m.bois("#e0a050").boule(-0.36, ETAGES[3] + 0.125, 0.05, 0.085, 0.105, 0.075, 14);
      for (const s of [-1, 1]) {
        m.bois("#e0a050").poser(-0.36 + s * 0.05, ETAGES[3] + 0.215, 0.05, { rz: -s * 0.3 }, () => void m.boule(0, 0, 0, 0.02, 0.035, 0.02, 7));
        m.laque("#fff3df").boule(-0.36 + s * 0.036, ETAGES[3] + 0.15, 0.108, 0.034, 0.034, 0.018, 12);
        m.laque("#2a2020").boule(-0.36 + s * 0.034, ETAGES[3] + 0.15, 0.125, 0.015, 0.015, 0.009, 8);
        m.bois("#b0703a").boule(-0.36 + s * 0.08, ETAGES[3] + 0.1, 0.05, 0.022, 0.065, 0.05, 8);
      }
      m.or().boule(-0.36, ETAGES[3] + 0.125, 0.128, 0.013, 0.018, 0.013, 6);
    },
  },
  {
    id: "portant",
    nom: "Portant à costumes",
    rayon: "deco",
    pose: "sol",
    l: 1.6,
    p: 0.72,
    h: 1.75,
    geste: "fouiller",
    places: [{ x: 0, y: 0, z: 0.72, ry: PI }],
    couleurs: [["#f0b63a", "#c8203c", "#2f5fae", "#f08ab0"], ["#c9d2da", "#6d3f9a", "#e8b84a", "#4fb0a4"], ["#e08aa4", "#1f7a70", "#c8443a", "#f6e6c4"], ["#f0b63a", "#2a2f4a", "#d9508a", "#fff3df"]],
    corps(m, [metal, veste, robe, boa]) {
      const tige = () => void (metal === "#c9d2da" ? m.acier() : m.or(metal));
      // le bâti, ses roulettes, la barre
      for (const s of [-1, 1]) {
        tige();
        m.baton([s * 0.74, 0.14, -0.27], [s * 0.74, 0.14, 0.27], 0.03, 10);
        for (const z of [-0.27, 0.27]) {
          m.laque("#2f2a33").poser(s * 0.74, 0.058, z, { ry: PI / 2 + 0.35 * s }, () => rond(m, 0, 0, -0.022, 0.058, 0.044, 0.016, 16));
          tige();
          m.boule(s * 0.74, 0.058, z, 0.03, 0.022, 0.03, 8).baton([s * 0.74, 0.09, z], [s * 0.74, 0.14, z], 0.026, 8);
        }
      }
      tige();
      trait(m, [[-0.74, 0.14], [-0.74, 0.8], [-0.74, 1.45], [-0.7, 1.6], [-0.56, 1.64], [0, 1.64], [0.56, 1.64], [0.7, 1.6], [0.74, 1.45], [0.74, 0.8], [0.74, 0.14]], 0, 0, 0, 0.032, { seg: 10, pas: 4 });
      m.baton([-0.74, 0.14, 0], [0.74, 0.14, 0], 0.024, 8);
      // une planche en bas, des bottes à paillettes dessus
      const cintre = (l: number) => {
        m.or();
        trait(m, [[0, -0.05], [0, 0.0], [0.035, 0.035], [0.03, 0.08], [-0.02, 0.085], [-0.035, 0.06]], 0, 0, 0, 0.009, { seg: 6, pas: 3 });
        m.bois("#8a5230").baton([0, -0.055, 0], [-l, -0.12, 0], 0.018, 8).baton([0, -0.055, 0], [l, -0.12, 0], 0.018, 8);
      };
      const manche = (s: number, x: number, y: number, dx: number, long: number, r: number, bout: () => void) => {
        m.baton([s * x, y, 0], [s * (x + dx), y - long, 0.02], r, 9, r * 0.95);
        bout();
        m.poser(s * (x + dx), y - long, 0.02, { rz: s * 0.12 }, () => fut(m, 0, -0.035, 0, r * 1.18, 0.06, 0.015, 14));
      };
      // la veste de scène, revers et boutons dorés
      m.poser(-0.45, 1.6, 0, { ry: 0.62 }, () => {
        cintre(0.17);
        m.laque(veste);
        drape(m, [[0.03, 0.03, -0.075], [0.13, 0.06, -0.1], [0.19, 0.085, -0.14], [0.19, 0.1, -0.24], [0.165, 0.1, -0.4], [0.185, 0.115, -0.52], [0.2, 0.125, -0.62], [0.17, 0.1, -0.625]], { seg: 24, pas: 2 });
        for (const s of [-1, 1]) {
          m.laque(veste);
          manche(s, 0.185, -0.165, 0.05, 0.36, 0.056, () => void m.or());
          // épaulettes à franges
          m.or().boule(s * 0.2, -0.125, 0, 0.075, 0.032, 0.075, 12);
          for (let i = 0; i < 7; i++) m.tube([[s * (0.2 + 0.06 * Math.sin((i / 6) * PI)), -0.13, 0.066 * Math.cos((i / 6) * PI)], [s * (0.215 + 0.07 * Math.sin((i / 6) * PI)), -0.19, 0.074 * Math.cos((i / 6) * PI)]], (u) => 0.011 + u * 0.004, 5);
          m.laque("#2a2030").poser(s * 0.052, -0.215, 0.098, { rx: 0.1, ry: s * 0.25 }, () => void m.plaque([[-s * 0.045, -0.13], [s * 0.03, 0.02], [s * 0.012, 0.11], [-s * 0.02, 0.1]], 0, 0, 0, 0.022, 0.008));
          m.or();
          for (const y of [-0.38, -0.46, -0.54]) m.boule(s * 0.05, y, 0.112 + (y < -0.5 ? 0.01 : 0), 0.017, 0.017, 0.012, 8);
        }
        m.tissu("#fff6e6").poser(0, -0.17, 0.088, {}, () => void m.plaque([[0, -0.1], [0.05, 0.06], [-0.05, 0.06]], 0, 0, 0, 0.02, 0.006));
        m.laque("#2a2030").boule(-0.028, -0.135, 0.108, 0.03, 0.02, 0.014, 8).boule(0.028, -0.135, 0.108, 0.03, 0.02, 0.014, 8);
      });
      // la robe de gala : bustier, ceinture, trois volants
      m.poser(-0.07, 1.6, 0.01, { ry: 0.5 }, () => {
        cintre(0.13);
        m.or();
        for (const s of [-1, 1]) m.baton([s * 0.075, -0.1, 0.0], [s * 0.075, -0.2, 0.035], 0.01, 6);
        m.laque(robe);
        drape(m, [[0.05, 0.03, -0.215], [0.115, 0.075, -0.19], [0.125, 0.09, -0.26], [0.1, 0.075, -0.36], [0.085, 0.065, -0.43]], { seg: 22, pas: 3 });
        for (const [i, [y0, y1, r0, r1]] of [[-0.42, -0.72, 0.08, 0.17], [-0.64, -0.96, 0.12, 0.215], [-0.86, -1.22, 0.15, 0.265]].reverse().entries()) {
          m.laque(i % 2 ? nuance(robe, 1.18) : robe);
          drape(m, [[r0, r0 * 0.8, y0], [(r0 + r1) * 0.53, (r0 + r1) * 0.42, (y0 + y1) / 2], [r1, r1 * 0.8, y1]], { plis: 8, creux: 0.09, seg: 56, pas: 2 });
        }
        m.or().poser(0, -0.425, 0, {}, () => void m.anneau(0, 0, 0, 0.082, 0.02, { seg: 20, coupe: 6 }));
        m.etoile(0, -0.425, 0.092, 0.045, 0.02);
      });
      // le manteau de fourrure, col énorme et taches
      m.poser(0.32, 1.6, 0, { ry: 0.62 }, () => {
        cintre(0.17);
        const poil = "#d9a35c";
        m.tissu(poil);
        drape(m, [[0.03, 0.03, -0.08], [0.15, 0.08, -0.1], [0.2, 0.11, -0.16], [0.2, 0.12, -0.4], [0.22, 0.14, -0.75], [0.24, 0.15, -1.0], [0.21, 0.12, -1.02]], { seg: 26, pas: 2 });
        for (const s of [-1, 1]) {
          m.tissu(poil);
          manche(s, 0.2, -0.18, 0.05, 0.42, 0.066, () => void m.tissu("#f8ead0"));
        }
        m.tissu("#f8ead0");
        for (let i = 0; i < 9; i++) {
          const t = (i / 8) * PI * 1.25 - PI * 0.125 + PI;
          m.boule(Math.cos(t) * 0.115, -0.13 + Math.sin(t) * 0.035 + 0.02, -Math.sin(t) * 0.11, 0.062, 0.058, 0.06, 8);
        }
        for (let i = 0; i < 6; i++) m.boule(0.0, -0.24 - i * 0.145, 0.115 + i * 0.007, 0.042, 0.082, 0.03, 8);
        m.tissu("#5a3420");
        const R = hasard(5);
        for (let i = 0; i < 24; i++) {
          const y = -0.24 - (i / 24) * 0.72;
          const t = i * 2.4 + R();
          if (Math.abs(Math.atan2(Math.sin(t - PI / 2), Math.cos(t - PI / 2))) < 0.35) continue;
          const k = 0.2 + Math.max(0, -y - 0.4) * 0.065;
          const kz = 0.12 + Math.max(0, -y - 0.4) * 0.05;
          m.poser(Math.cos(t) * k, y, Math.sin(t) * kz, { ry: Math.atan2(Math.cos(t) / k, Math.sin(t) / kz), rz: 0 }, () => void m.boule(0, 0, 0, 0.026 + R() * 0.016, 0.022 + R() * 0.012, 0.01, 6));
        }
      });
      // le boa jeté sur la barre
      const R = hasard(9);
      const boule = (x: number, y: number, z: number, i: number) => void m.tissu(nuance(boa, 0.88 + R() * 0.26)).poser(x, y, z, { rx: R() * 3, ry: R() * 3 }, () => void m.boule(0, 0, 0, 0.062 + (i % 2) * 0.014, 0.05, 0.062, 7));
      for (let i = 0; i < 17; i++) boule(0.6 + 0.02 * Math.sin(i), 1.63 - i * 0.052, 0.075 + 0.03 * Math.sin(i * 0.7), i);
      for (let i = 0; i < 9; i++) boule(0.6 + 0.02 * Math.cos(i), 1.63 - i * 0.052, -0.075 - 0.02 * Math.sin(i * 0.8), i);
      for (let i = 0; i < 3; i++) boule(0.6, 1.68, -0.05 + i * 0.05, i);
      // une paire de bottines qui attend en bas
      for (const [x, z, ry] of [[-0.42, 0.03, 0.5], [-0.24, 0.02, 0.2]]) {
        m.poser(x, 0.155, z, { ry }, () => {
          m.laque(robe).bloc(0, 0.055, 0.045, 0.05, 0.045, 0.1, 0.044, { seg: 2 }).bloc(0, 0.13, -0.015, 0.046, 0.1, 0.05, 0.04, { seg: 1 });
          m.or().bloc(0, 0.01, 0.045, 0.051, 0.012, 0.1, 0.01, { seg: 1 }).bloc(0, 0.222, -0.015, 0.048, 0.012, 0.052, 0.01, { seg: 1 });
        });
      }
    },
  },
  {
    id: "paravent",
    nom: "Paravent",
    rayon: "deco",
    pose: "sol",
    l: 1.75,
    p: 0.42,
    h: 1.85,
    couleurs: [["#2f6f78", "#f0b63a", "#5a3a26", "#f08a6c"], ["#c8443a", "#f6d58a", "#4a2a22", "#fff3df"], ["#f3dcc0", "#d9606c", "#a8653a", "#2f8078"], ["#3a3f78", "#f3d37a", "#2f2a40", "#f0a7c0"]],
    corps(m, [toile, or, bois, foulard]) {
      const L = 0.29;
      const haut = (h: number): P2[] => {
        const c: P2[] = [[-L, 0.14], [L, 0.14]];
        for (let i = 0; i <= 14; i++) c.push([Math.cos((i / 14) * PI) * L, h + Math.sin((i / 14) * PI) * L * 0.75]);
        return c;
      };
      const PANS: [number, number, number, number][] = [[-0.555, 0, 0.45, 1.36], [0, 0, -0.45, 1.54], [0.555, 0, 0.45, 1.36]];
      for (const [k, [x, z, ry, h]] of PANS.entries()) {
        m.poser(x, 0, z, { ry }, () => {
          const c = haut(h);
          m.tissu(toile).plaque(c, 0, 0, 0, 0.035, 0.01);
          m.bois(bois);
          m.poser(0, 0, 0, { rx: -PI / 2 }, () => void m.tube([...c, c[0], c[1]].map(([a, b]): P3 => [a, 0, b]), 0.036, 10));
          for (const s of [-1, 1]) {
            m.bois(bois).tube([[s * L, 0.05, 0], [s * L, 0.15, 0]], 0.036, 10);
            m.or().boule(s * L, 0.045, 0, 0.046, 0.045, 0.046, 12);
          }
          m.or().boule(0, h + L * 0.75 + 0.055, 0, 0.042, 0.05, 0.042, 12);
          // les décors, devant et derrière
          for (const f of [1, -1]) {
            m.poser(0, 0, 0, { ry: f > 0 ? 0 : PI }, () => {
              m.peindre(or, { brille: 0.5 });
              if (k === 1) {
                // un soleil qui se lève sur trois collines
                m.plaque(ovale(0.12, 0.12, 26), 0, 1.02, 0.024, 0.03, 0.01);
                for (let i = 0; i < 12; i++) {
                  const t = (i / 12) * PI * 2;
                  const [r0, r1] = [0.15, i % 2 ? 0.2 : 0.235];
                  m.tube([[Math.cos(t) * r0, 1.02 + Math.sin(t) * r0, 0.022], [Math.cos(t) * r1, 1.02 + Math.sin(t) * r1, 0.022]], (u) => 0.017 * (1 - u), 6);
                }
                m.laque("#3a2a22");
                for (const s of [-1, 1]) trait(m, [[-0.025, 0], [0, -0.012], [0.025, 0]], s * 0.045, 1.035, 0.042, 0.006, { seg: 5, pas: 3 });
                trait(m, [[-0.03, 0.01], [0, -0.012], [0.03, 0.01]], 0, 0.985, 0.042, 0.006, { seg: 5, pas: 3 });
              } else {
                const s = k ? -1 : 1;
                m.poser(0, 1.12, 0.022, { rz: s * 0.4 }, () => trait(m, [[0.05 * s, 0.13], [-0.06 * s, 0.09], [-0.095 * s, 0], [-0.06 * s, -0.09], [0.05 * s, -0.13]], 0, 0, 0, (u) => 0.008 + 0.034 * Math.sin(u * PI), { seg: 8, pas: 5 }));
                for (const [a, b, r] of [[0.13, 1.3, 0.045], [-0.14, 0.9, 0.055], [0.12, 0.8, 0.035], [-0.15, 1.28, 0.03]]) m.etoile(a * s, b, 0.022, r, 0.022);
              }
              // des vagues en écailles au pied
              for (let j = 0; j < (f > 0 ? 3 : 1); j++)
                for (let i = 0; i < 3 - (j % 2); i++) {
                  const cx = (i - (2 - (j % 2)) / 2) * 0.17;
                  const cy = 0.25 + j * 0.1;
                  m.peindre(or, { brille: 0.5 });
                  trait(m, [[-0.075, 0], [-0.054, 0.054], [0, 0.075], [0.054, 0.054], [0.075, 0]], cx, cy, 0.02, 0.012, { seg: 4, pas: 2 });
                  m.boule(cx, cy + 0.012, 0.018, 0.03, 0.03, 0.012, 7);
                }
            });
          }
        });
      }
      // les charnières
      m.or();
      for (const x of [-0.278, 0.278]) for (const y of [0.4, 1.15]) fut(m, x, y, x < 0 ? -0.126 : 0.126, 0.03, 0.12, 0.01, 10);
      // un foulard oublié sur le haut du pan de gauche
      m.tissu(foulard).poser(-0.555, 1.36 + L * 0.75 + 0.045, 0, { ry: 0.45 }, () => {
        m.nappe((u, v) => {
          const q = (v - 0.5) * 2;
          const a = Math.abs(q);
          const z = Math.sign(q) * (0.062 * Math.min(1, a * 6) + 0.012 * a);
          const s = 0.1 + (u - 0.5) * (0.2 + 0.12 * a);
          return [s, -0.012 - Math.pow(a, 1.05) * 0.5 * (q > 0 ? 1 : 0.6) - 0.09 * Math.pow(Math.max(0, s), 1.2), z + 0.022 * Math.sin(u * PI * 5) * Math.min(1, a * 3)];
        }, 22, 20);
      });
    },
  },
];

/** Un petit envahisseur en relief, fait de cubes : une ligne de texte par rangée. */
function pixels(m: Volume, dessin: readonly string[], x: number, y: number, z: number, t: number, ep = 0.012, ry = 0) {
  m.poser(x, y, z, { ry }, () => {
    dessin.forEach((l, j) => {
      // les pixels voisins d'une rangée ne font qu'une seule barre
      for (const r of l.matchAll(/#+/g)) m.boite((r.index + r[0].length / 2 - l.length / 2) * t, (dessin.length / 2 - j - 0.5) * t, 0, (r[0].length * t) / 2, t / 2, ep, 0, "");
    });
  });
}
const INTRUS = ["..#.....#..", "...#...#...", "..#######..", ".##.###.##.", "###########", "#.#######.#", "#.#.....#.#", "...##.##..."];

/** Un poisson qui regarde vers +x. */
function poisson(m: Volume, corps: Couleur, nageoires: Couleur, bandes: Couleur | null, gros = 1) {
  m.laque(corps).boule(0, 0, 0, 0.085, 0.06 * gros, 0.036 * gros, 14);
  m.laque(nageoires).plaque([[0, 0], [-0.05, 0.055], [-0.062, 0.03], [-0.045, 0], [-0.062, -0.03], [-0.05, -0.055]], -0.075, 0, 0, 0.016, 0.005);
  m.plaque([[-0.045, 0], [0.035, 0], [-0.015, 0.04], [-0.05, 0.035]], 0, 0.05 * gros, 0, 0.014, 0.005);
  m.plaque([[-0.03, 0], [-0.045, -0.032], [0.02, 0]], 0, -0.05 * gros, 0, 0.014, 0.004);
  if (bandes) {
    m.laque(bandes);
    for (const x of [0.03, -0.03]) m.boule(x, 0, 0, 0.011, 0.0595 * gros, 0.0375 * gros, 12);
  }
  for (const s of [-1, 1]) {
    m.laque("#ffffff").boule(0.052, 0.015, s * 0.026 * gros, 0.02, 0.02, 0.012, 9);
    m.laque("#1c1a22").boule(0.057, 0.016, s * 0.035 * gros, 0.011, 0.011, 0.007, 7);
  }
}
/** Tourner en rond dans le bocal, la tête devant. */
const nage = (t: number, w: number, phase: number, a: number, b: number, dy: number) => {
  const q = t * w + phase;
  return { x: a * Math.sin(q), z: b * Math.cos(q), y: dy * Math.sin(q * 1.7), ry: Math.atan2(b * Math.sin(q), a * Math.cos(q)), rz: 0.08 * Math.sin(t * 5 + phase) };
};
/** Une flamme : une goutte pointue, qui se tord. */
function flamme(m: Volume, h: number, r: number, c: Couleur, coeur: Couleur) {
  const goutte = (k: number, z: number) =>
    m.nappe((u, v) => {
      const t = u * PI * 2;
      const q = r * k * Math.pow(Math.max(0, Math.sin(Math.pow(Math.max(0, 1 - v), 1.5) * PI)), 0.75);
      return [Math.cos(t) * q + Math.sin(v * 5) * 0.12 * r * v * 2, v * h * k, z - Math.sin(t) * q * 0.62];
    }, 12, 9);
  m.lueur(c, 0.85);
  goutte(1, 0);
  m.lueur(coeur, 1);
  goutte(0.62, r * 0.34);
}

const JEUX: readonly Meuble[] = [
  {
    id: "tele",
    nom: "Vieille télé",
    rayon: "jeux",
    pose: "sol",
    l: 1.3,
    p: 0.68,
    h: 1.62,
    geste: "regarder",
    places: [{ x: 0, y: 0, z: 1.3, ry: PI }],
    allume: true,
    lampe: { x: -0.1, y: 0.85, z: 0.55, c: [0.45, 0.68, 1.0], portee: 2.4, force: 0.7 },
    ecrans: [{ x: -0.13, y: 0.84, z: 0.296, l: 0.56, h: 0.42, quoi: "tele", lueur: 0.9 }],
    couleurs: [["#e8703a", "#fff0d6", "#7a4a2c"], ["#2f9088", "#ffe9b8", "#5a3a26"], ["#f0c040", "#fff6e0", "#8a3a2c"], ["#d9688a", "#fdeaf0", "#6b4630"]],
    corps(m, [a, creme, bois]) {
      // le meuble bas : deux portes, un vieux magnéto au milieu
      m.bois(bois);
      pieds(m, 0.5, 0.2, 0.2, 0.05, 0.04);
      m.bloc(0, 0.34, 0, 0.62, 0.16, 0.29, 0.05, { seg: 3 });
      m.bois(nuance(bois, 0.55)).bloc(0, 0.34, 0.285, 0.18, 0.115, 0.012, 0.01, { seg: 1 });
      for (const s of [-1, 1]) {
        m.laque(creme).bloc(s * 0.385, 0.34, 0.29, 0.185, 0.115, 0.02, 0.018);
        m.or().boule(s * 0.24, 0.34, 0.322, 0.022, 0.022, 0.018, 10);
      }
      m.laque("#4a4650").bloc(0, 0.29, 0.27, 0.15, 0.045, 0.05, 0.015, { seg: 1 });
      m.peindre("#1f1c24").boite(-0.03, 0.305, 0.321, 0.08, 0.012, 0.003, 0);
      m.lueur("#ff5a3a", 0.9).boule(0.1, 0.283, 0.32, 0.011, 0.011, 0.007, 6);
      m.tissu("#c8443a").bloc(-0.05, 0.35, 0.26, 0.08, 0.014, 0.045, 0.008, { seg: 1 });
      // la télé : un gros bonbon
      m.laque(a);
      for (const s of [-1, 1]) m.baton([s * 0.3, 0.5, 0], [s * 0.25, 0.58, 0], 0.035, 10);
      m.bloc(0, 0.84, 0, 0.52, 0.31, 0.27, 0.16, { seg: 5 });
      m.bloc(0, 0.84, -0.27, 0.32, 0.2, 0.06, 0.06, { seg: 3 });
      m.laque(creme).plaque(carton(0.48, 0.275, 0.14, 6), 0, 0.84, 0.25, 0.05, 0.018);
      m.peindre("#2c2a35", { brille: 0.8 }).plaque(carton(0.315, 0.245, 0.09, 6), -0.13, 0.84, 0.27, 0.04, 0.014);
      // l'écran éteint, un peu bombé
      m.laque("#3d5560").plaque(carton(0.285, 0.215, 0.07, 6), -0.13, 0.84, 0.28, 0.026, 0.008);
      // les molettes et la grille
      for (const [y, ry] of [[0.99, 0.5], [0.87, -0.6]]) {
        m.or();
        rond(m, 0.325, y, 0.27, 0.05, 0.022, 0.006, 20);
        m.laque(a);
        rond(m, 0.325, y, 0.285, 0.036, 0.032, 0.01, 16);
        m.laque(creme).poser(0.325, y, 0.32, { rz: ry }, () => void m.boite(0, 0.018, 0, 0.005, 0.014, 0.004, 0));
      }
      m.peindre("#5a4a44");
      for (let i = 0; i < 4; i++) m.bloc(0.325, 0.77 - i * 0.034, 0.276, 0.056, 0.009, 0.006, 0.006, { seg: 1 });
      // l'antenne en oreilles de lapin, un cintre pour mieux capter
      m.laque(creme).boule(0, 1.15, -0.03, 0.09, 0.05, 0.07, 14);
      m.acier();
      m.baton([-0.02, 1.17, -0.03], [-0.3, 1.52, -0.06], 0.012, 6).baton([0.02, 1.17, -0.03], [0.24, 1.56, -0.06], 0.012, 6);
      m.laque(a).boule(-0.3, 1.53, -0.06, 0.034, 0.034, 0.034, 12).boule(0.24, 1.57, -0.06, 0.034, 0.034, 0.034, 12);
      // le dos : la trappe, ses fentes, le fil
      m.peindre("#4a3f3c");
      for (let i = 0; i < 5; i++) m.boite(0, 0.92 - i * 0.045, -0.331, 0.2, 0.01, 0.004, 0, "");
      m.peindre("#3a3238");
      trait(m, [[0.2, 0.7], [0.3, 0.52], [0.33, 0.25], [0.32, 0.05], [0.38, 0.02], [0.48, 0.025]], 0, 0, -0.325, 0.013, { seg: 6, pas: 4 });
    },
  },
  {
    id: "borne",
    nom: "Borne d'arcade",
    rayon: "jeux",
    pose: "sol",
    l: 0.86,
    p: 0.98,
    h: 2.06,
    geste: "jouer",
    places: [{ x: 0, y: 0, z: 0.86, ry: PI }],
    allume: true,
    lampe: { x: 0, y: 1.35, z: 0.6, c: [0.95, 0.45, 0.85], portee: 2.4, force: 0.8 },
    ecrans: [{ x: 0, y: 1.215, z: 0.166, l: 0.54, h: 0.4, rx: -0.22, quoi: "borne", lueur: 1 }],
    couleurs: [["#2f3f9a", "#f0c23a", "#e8402c", "#ff8ad0"], ["#c8283c", "#ffe08a", "#3fb0c8", "#ffb03a"], ["#1f8f86", "#ff8a5c", "#f0c23a", "#8affc8"], ["#3a2f4f", "#ff6ab0", "#58d0e8", "#ffd04a"]],
    corps(m, [a, bord, c, neon]) {
      const X = 0.37;
      // le profil, de bas en haut par devant [z, y]
      const F: P2[] = [[0.3, 0.03], [0.3, 0.66], [0.43, 0.78], [0.43, 0.86], [0.225, 0.96], [0.12, 1.43], [0.33, 1.56], [0.33, 1.84]];
      const dos = -0.4;
      const zA = (y: number) => {
        for (let i = 0; i < F.length - 1; i++) if (y <= F[i + 1][1]) return F[i][0] + ((F[i + 1][0] - F[i][0]) * (y - F[i][1])) / (F[i + 1][1] - F[i][1]);
        return F[F.length - 1][0];
      };
      const zF = (y: number) => (y > 1.84 ? 0.33 : zA(Math.max(0.03, y)));
      for (const s of [-1, 1]) {
        m.laque(a);
        const h = [0.03, 0.66, 0.78, 0.86, 0.96, 1.43, 1.56, 1.84];
        for (const x of [X + 0.022, X - 0.022])
          for (let i = 0; i < h.length - 1; i++)
            m.nappe((u, v) => {
              const y = h[i] + v * (h[i + 1] - h[i]);
              const w = s > 0 ? 1 - u : u;
              return [s * x, y, dos + w * (zF(Math.min(h[i + 1], Math.max(h[i], y))) - dos)];
            }, 1, 1);
        // le jonc de couleur tout autour
        m.laque(bord);
        const tour: P3[] = [[dos, 0, 0.03], ...F.map(([z, y]): P3 => [z, 0, y]), [dos, 0, 1.84], [dos, 0, 0.03]];
        const fin: P3[] = [];
        tour.forEach((p, i) => {
          // coins arrondis
          const q = tour[(i + 1) % tour.length];
          if (i === tour.length - 1) return;
          const l = Math.hypot(q[0] - p[0], q[2] - p[2]);
          const k = Math.min(0.4, 0.03 / l);
          fin.push([p[0] + (q[0] - p[0]) * k, 0, p[2] + (q[2] - p[2]) * k], [p[0] + (q[0] - p[0]) * (1 - k), 0, p[2] + (q[2] - p[2]) * (1 - k)]);
        });
        fin.push(fin[0]);
        m.poser(s * X, 0, 0, { rx: -PI / 2, ry: -PI / 2 }, () => void m.tube(fin, 0.032, 8));
        // l'envahisseur sur le flanc, et ses tirs
        m.laque(bord);
        pixels(m, INTRUS, s * (X + 0.026), 1.12, -0.12, 0.04, 0.008, s * (PI / 2));
        m.laque(neon);
        pixels(m, INTRUS, s * (X + 0.026), 0.42, 0.04, 0.026, 0.008, s * (PI / 2));
        m.laque(c);
        for (const [z, y] of [[-0.25, 0.75], [-0.12, 0.84], [0.06, 0.72]]) m.boite(s * (X + 0.026), y, z, 0.008, 0.045, 0.013, 0, "");
      }
      // la face avant, morceau par morceau
      const pan = (z0: number, y0: number, z1: number, y1: number) => void m.nappe((u, v) => [(u - 0.5) * 2 * X, y0 + (y1 - y0) * v, z0 + (z1 - z0) * v], 1, 1);
      m.laque(nuance(a, 0.8));
      pan(0.28, 0.02, 0.28, 0.66);
      pan(0.28, 0.66, 0.41, 0.79);
      m.laque("#2a2733");
      pan(0.41, 0.79, 0.41, 0.85);
      pan(0.41, 0.85, 0.205, 0.95);
      pan(0.205, 0.95, 0.1, 1.42);
      pan(0.1, 1.42, 0.31, 1.55);
      m.laque(a);
      pan(0.31, 1.55, 0.31, 1.83);
      pan(0.31, 1.83, dos + 0.02, 1.83);
      pan(dos + 0.02, 1.83, dos + 0.02, 0.02);
      // l'enseigne lumineuse
      m.lueur(neon, 0.75).bloc(0, 1.695, 0.315, X - 0.045, 0.105, 0.02, 0.018);
      m.laque("#2a2733");
      pixels(m, INTRUS, 0, 1.695, 0.337, 0.02, 0.008);
      m.laque(a).etoile(-0.22, 1.695, 0.34, 0.06, 0.016).etoile(0.22, 1.695, 0.34, 0.06, 0.016);
      // le cadre de l'écran
      m.poser(0, 1.192, 0.147, { rx: -0.22 }, () => {
        m.peindre("#15131c", { brille: 0.7 }).bloc(0, 0.02, 0.0, 0.31, 0.225, 0.014, 0.012, { seg: 1 });
        m.laque("#26406a").bloc(0, 0.02, 0.012, 0.275, 0.205, 0.004, 0.003, { seg: 1 });
      });
      // le pupitre : la manette à boule, les gros boutons
      m.poser(0, 0.905, 0.31, { rx: 0.455 }, () => {
        m.laque(c).bloc(0, 0.004, 0, X - 0.045, 0.012, 0.1, 0.01, { seg: 1 });
        m.laque("#2a2733");
        fut(m, -0.18, 0.012, 0, 0.055, 0.018, 0.008, 18);
        m.acier().baton([-0.18, 0.02, 0], [-0.165, 0.11, -0.01], 0.014, 8);
        m.laque("#e8202c").boule(-0.162, 0.135, -0.012, 0.045, 0.045, 0.045, 14);
        for (const [x, z, k] of [[0.02, 0.03, "#f0c23a"], [0.105, 0.0, "#3fb95a"], [0.19, -0.02, "#4aa0e8"], [0.055, -0.052, "#ff7ab8"], [0.14, -0.075, "#ffffff"], [0.215, 0.06, "#ff8a3a"]] as const) {
          m.laque("#2a2733");
          fut(m, x, 0.01, z, 0.034, 0.012, 0.004, 14);
          m.laque(k);
          fut(m, x, 0.018, z, 0.025, 0.02, 0.008, 14);
        }
      });
      // la trappe à pièces, ses deux fentes allumées
      m.peindre("#33303c", { brille: 0.7 }).bloc(0, 0.4, 0.285, 0.17, 0.15, 0.016, 0.014);
      for (const s of [-1, 1]) {
        m.acier().bloc(s * 0.075, 0.45, 0.303, 0.045, 0.06, 0.01, 0.008, { seg: 1 });
        m.lueur(neon, 0.9).boite(s * 0.075, 0.455, 0.315, 0.008, 0.028, 0.004, 0);
      }
      m.acier();
      rond(m, 0, 0.31, 0.295, 0.024, 0.014, 0.004, 12);
      m.peindre("#24222c").bloc(0, 0.05, -0.05, 0.34, 0.05, 0.31, 0.02, { seg: 1 });
      // la grille d'aération du dos
      for (let i = 0; i < 6; i++) m.boite(0, 1.5 - i * 0.06, dos + 0.014, 0.2, 0.014, 0.006, 0, "");
      // un gobelet posé sur le toit, évidemment
      m.laque("#fff3df").tour(0.2, 1.84, -0.15, [[0.042, 0], [0.058, 0.12], [0.064, 0.125], [0.058, 0.13], [0, 0.128]], 14);
      m.laque(c).anneau(0.2, 1.9, -0.15, 0.051, 0.012, { seg: 14, coupe: 5 }).baton([0.2, 1.95, -0.15], [0.235, 2.05, -0.13], 0.009, 6);
    },
  },
  {
    id: "tourne-disque",
    nom: "Tourne-disque",
    rayon: "jeux",
    pose: "objet",
    l: 0.62,
    p: 0.67,
    h: 0.5,
    geste: "danser",
    places: [{ x: 0, y: 0, z: 0.8 }],
    allume: true,
    couleurs: [["#d1503c", "#fff0d6", "#f0b63a"], ["#3f8f98", "#ffe9c4", "#e8604a"], ["#e8b03c", "#fff6e0", "#2f6f78"], ["#e58aa6", "#fff3f0", "#5a62a8"]],
    corps(m, [a, creme, rond2]) {
      // la mallette ouverte, le couvercle derrière
      m.laque(a).bloc(0, 0.085, 0, 0.3, 0.07, 0.235, 0.045, { seg: 3 });
      m.laque(creme).bloc(0, 0.15, 0, 0.275, 0.014, 0.21, 0.012, { seg: 1 });
      m.poser(0, 0.155, -0.215, { rx: -0.24 }, () => {
        m.laque(a).bloc(0, 0.155, -0.02, 0.3, 0.16, 0.035, 0.034, { seg: 3 });
        m.tissu(rond2).bloc(0, 0.155, 0.014, 0.265, 0.13, 0.008, 0.007, { seg: 1 });
        m.tissu(creme);
        for (const [x, y, r] of [[-0.16, 0.2, 0.05], [0.02, 0.12, 0.065], [0.18, 0.21, 0.04]]) m.etoile(x, y, 0.024, r, 0.012);
        m.or();
        trait(m, [[-0.07, 0], [-0.065, 0.045], [0, 0.055], [0.065, 0.045], [0.07, 0]], 0, 0.31, -0.02, 0.014, { seg: 7, pas: 3 });
      });
      m.or();
      for (const x of [-0.2, 0.2]) m.baton([x - 0.03, 0.162, -0.212], [x + 0.03, 0.162, -0.212], 0.017, 8);
      for (const x of [-0.27, 0.27]) for (const z of [-0.2, 0.2]) m.boule(x, 0.035, z, 0.034, 0.034, 0.034, 8);
      // le haut-parleur et ses boutons
      m.tissu(creme).bloc(-0.06, 0.085, 0.235, 0.19, 0.045, 0.012, 0.011, { seg: 1 });
      m.tissu(nuance(a, 0.6));
      for (let i = 0; i < 6; i++) m.bloc(-0.06, 0.112 - i * 0.0107, 0.249, 0.17, 0.0028, 0.003, 0.001, { seg: 1 });
      m.or();
      for (const x of [0.185, 0.245]) rond(m, x, 0.085, 0.232, 0.022, 0.03, 0.007, 14);
      // le plateau, le bras de lecture
      m.acier();
      fut(m, -0.065, 0.16, 0.01, 0.185, 0.016, 0.006, 34);
      m.or();
      fut(m, 0.22, 0.16, -0.13, 0.036, 0.05, 0.01, 16);
      m.acier().lien([[0.22, 0.222, -0.17], [0.22, 0.225, -0.1], [0.215, 0.222, 0.03], [0.165, 0.212, 0.09], [0.12, 0.2, 0.1]], 0.012, 7, 4);
      m.laque(rond2).poser(0.11, 0.198, 0.102, { ry: 0.3 }, () => void m.bloc(0, 0, 0, 0.03, 0.013, 0.018, 0.008, { seg: 1 }));
      m.laque(rond2).boule(0.22, 0.222, -0.178, 0.024, 0.02, 0.024, 10);
    },
    parties: [
      {
        id: "disque",
        pivot: [-0.065, 0.177, 0.01],
        faire(m, [a, creme, rond2]) {
          // les sillons, une bande plus claire pour qu'on le voie tourner
          m.laque("#1d1b22").tour(0, 0, 0, [[0.172, 0], [0.176, 0.004], [0.172, 0.009], [0.155, 0.007], [0.15, 0.01], [0.135, 0.007], [0.13, 0.01], [0.115, 0.007], [0.11, 0.01], [0.095, 0.007], [0.09, 0.01], [0.07, 0.008], [0, 0.008]], 34);
          m.laque(rond2);
          fut(m, 0, 0.004, 0, 0.062, 0.009, 0.003, 22);
          m.laque(creme).poser(0.028, 0.014, 0, { rx: -PI / 2 }, () => void m.etoile(0, 0, 0, 0.024, 0.006));
          m.laque(a).poser(-0.03, 0.014, 0, { rx: -PI / 2 }, () => void m.plaque(ovale(0.012, 0.022, 10), 0, 0, 0, 0.006, 0.002));
          m.or().boule(0, 0.016, 0, 0.008, 0.014, 0.008, 8);
          m.peindre("#54505e", { brille: 0.9 });
          for (const q of [0.4, 0.4 + PI]) m.nappe((u, v) => [Math.cos(q - v * 0.28) * (0.075 + u * 0.09), 0.0115, Math.sin(q - v * 0.28) * (0.075 + u * 0.09)], 1, 4);
        },
        bouger: (e) => ({ ry: e.allume || e.occupe ? -e.t * 3.4 : 0, y: e.allume || e.occupe ? 0.0015 * Math.sin(e.t * 3.4) : 0 }),
      },
    ],
  },
  {
    id: "aquarium",
    nom: "Aquarium",
    rayon: "deco",
    pose: "sol",
    l: 1.24,
    p: 0.64,
    h: 1.28,
    geste: "regarder",
    places: [{ x: 0, y: 0, z: 0.75, ry: PI }],
    allume: true,
    lampe: { x: 0, y: 0.95, z: 0.35, c: [0.32, 0.72, 1.0], portee: 2.8, force: 1.0 },
    couleurs: [["#a8653a", "#fff0d6", "#f0b63a"], ["#2f6f8a", "#cfeaf0", "#f08a5c"], ["#fff3e2", "#e58a9a", "#4fa8a0"], ["#4a3a5a", "#e8c25a", "#ff8ab0"]],
    corps(m, [bois, face, a]) {
      // le meuble : deux portes hublots
      m.bois(nuance(bois, 0.8)).bloc(0, 0.04, 0, 0.54, 0.04, 0.23, 0.02);
      m.bois(bois).bloc(0, 0.3, 0, 0.59, 0.23, 0.275, 0.05, { seg: 3 });
      for (const s of [-1, 1]) {
        m.laque(face).bloc(s * 0.29, 0.3, 0.27, 0.265, 0.18, 0.022, 0.02);
        m.or();
        cercle(m, s * 0.29, 0.3, 0.292, 0.095, 0.02, { seg: 22, coupe: 7 });
        m.laque("#3f8fb0");
        rond(m, s * 0.29, 0.3, 0.28, 0.09, 0.016, 0.004, 22);
        m.or().boule(s * 0.06, 0.3, 0.3, 0.02, 0.02, 0.018, 9);
      }
      m.bois(nuance(bois, 1.14));
      for (const s of [-1, 1]) m.bloc(s * 0.28, 0.3, -0.272, 0.23, 0.16, 0.014, 0.013, { seg: 1 });
      // la cuve : socle, montants ronds, couvercle éclairé
      m.laque(a).bloc(0, 0.555, 0, 0.575, 0.035, 0.265, 0.03);
      m.bloc(0, 1.2, 0, 0.575, 0.06, 0.265, 0.05, { seg: 3 });
      m.lueur("#d8f4ff", 0.9).bloc(0, 1.137, 0, 0.5, 0.01, 0.19, 0.008, { seg: 1 });
      m.laque(face).bloc(0.2, 1.26, 0, 0.16, 0.014, 0.12, 0.012, { seg: 1 });
      m.laque(a).boule(0.2, 1.285, 0, 0.03, 0.022, 0.03, 10);
      // le fond : sable, galets, algues, château
      m.tissu("#f2d79a").nappe((u, v) => [(u - 0.5) * 1.08, 0.63 + 0.028 * Math.sin(u * 9 + v * 2) + 0.012 * Math.sin(v * 7 + u * 4), 0.235 - v * 0.47], 22, 8);
      const R = hasard(31);
      for (let i = 0; i < 12; i++) m.laque(["#8fa3b0", "#e58a7a", "#f6efe0", "#6fb0a8"][i % 4]).boule(-0.48 + R() * 0.96, 0.655, -0.18 + R() * 0.38, 0.02 + R() * 0.018, 0.016 + R() * 0.01, 0.02 + R() * 0.014, 7);
      for (const [x, z, h, c] of [[-0.45, -0.1, 0.36, "#3fa45a"], [-0.39, -0.16, 0.27, "#57b84a"], [-0.47, 0.06, 0.2, "#2f8f6b"], [0.46, -0.14, 0.32, "#57b84a"], [0.49, -0.02, 0.22, "#3fa45a"], [0.08, -0.18, 0.25, "#2f8f6b"]] as const) {
        const pts: P3[] = [];
        for (let i = 0; i <= 6; i++) pts.push([x + Math.sin(i * 1.3 + x * 9) * 0.022, 0.64 + (i / 6) * h, z + Math.cos(i * 1.1) * 0.014]);
        m.peindre(c, { brille: 0.5 }).tube(pts, (u) => 0.021 * (1 - u * 0.7), 6);
        for (let i = 1; i < 6; i++) m.poser(...pts[i], { rz: i % 2 ? 0.8 : -0.8 }, () => void m.boule(0, 0.026, 0, 0.012, 0.034, 0.007, 6));
      }
      // un château englouti, de travers
      m.poser(0.23, 0.635, -0.06, { rz: -0.07, ry: -0.25 }, () => {
        m.peindre("#c9b0d8", { brille: 0.3 });
        fut(m, -0.07, 0, 0, 0.05, 0.19, 0.01, 14);
        fut(m, 0.07, 0, 0, 0.042, 0.13, 0.01, 14);
        m.bloc(0, 0.055, 0, 0.07, 0.055, 0.035, 0.012, { seg: 1 });
        m.laque("#e8604a").tour(-0.07, 0.185, 0, [[0.064, 0], [0.06, 0.012], [0.03, 0.06], [0, 0.11]], 14).tour(0.07, 0.125, 0, [[0.055, 0], [0.05, 0.01], [0.026, 0.045], [0, 0.085]], 14);
        m.peindre("#4a3658").plaque([[-0.022, 0], [0.022, 0], [0.022, 0.035], [0, 0.057], [-0.022, 0.035]], 0, 0.0, 0.036, 0.008, 0.002);
        m.boule(-0.07, 0.13, 0.046, 0.012, 0.016, 0.008, 7).boule(0.07, 0.085, 0.039, 0.01, 0.014, 0.007, 7);
      });
      // un petit coffre au trésor ouvert
      m.bois("#8a5230").bloc(-0.16, 0.675, 0.1, 0.06, 0.03, 0.04, 0.01, { seg: 1 });
      m.poser(-0.16, 0.705, 0.065, { rx: -0.9 }, () => void m.bloc(0, 0.01, 0.035, 0.06, 0.016, 0.04, 0.014, { seg: 1 }));
      m.or();
      for (let i = 0; i < 6; i++) m.boule(-0.2 + i * 0.016, 0.708 + (i % 2) * 0.008, 0.1 + ((i * 7) % 3) * 0.012, 0.014, 0.009, 0.014, 7);
      m.laque(a);
      for (const x of [-0.545, 0.545]) for (const z of [-0.235, 0.235]) fut(m, x, 0.58, z, 0.026, 0.57, 0.004, 10);
    },
    verre(m) {
      m.peindre("#5fc4e8", { brille: 1, ao: 0.55, braise: 0.06 }).bloc(0, 0.845, 0, 0.545, 0.25, 0.237, 0.02, { seg: 1 });
      m.peindre("#ffffff", { brille: 1, ao: 0.4 }).nappe((u, v) => [(u - 0.5) * 1.07, 1.085, 0.23 - v * 0.46], 1, 1);
    },
    parties: [
      { id: "clown", pivot: [0, 0.88, 0.03], faire: (m) => m.poser(0, 0, 0, { e: 1.15 }, () => poisson(m, "#f07a2c", "#e85a1c", "#ffffff")), bouger: (e) => nage(e.t, 0.55, 0.3, 0.38, 0.13, 0.03) },
      { id: "chirurgien", pivot: [0.02, 0.97, -0.02], faire: (m) => m.poser(0, 0, 0, { e: 1.05 }, () => poisson(m, "#2f62d8", "#f7d038", null, 1.1)), bouger: (e) => nage(e.t, -0.4, 2.2, 0.36, 0.12, 0.02) },
      {
        // le poisson-lune, vexé
        id: "globe",
        pivot: [-0.02, 0.83, 0.04],
        faire(m) {
          m.laque("#f7dc6a").boule(0, 0, 0, 0.075, 0.07, 0.068, 14);
          for (let i = 0; i < 22; i++) {
            const y = 1 - (2 * (i + 0.5)) / 22;
            const r = Math.sqrt(1 - y * y);
            const d: P3 = [r * Math.cos(i * 2.4), y, r * Math.sin(i * 2.4)];
            if (d[0] > 0.6) continue;
            m.tube([[d[0] * 0.066, d[1] * 0.062, d[2] * 0.06], [d[0] * 0.1, d[1] * 0.095, d[2] * 0.093]], (u) => 0.011 * (1 - u * 0.95), 5);
          }
          m.laque("#f0a83a").plaque([[0, 0], [-0.045, 0.035], [-0.035, 0], [-0.045, -0.035]], -0.07, 0, 0, 0.014, 0.004);
          for (const s of [-1, 1]) {
            m.laque("#ffffff").boule(0.05, 0.025, s * 0.035, 0.022, 0.022, 0.018, 9);
            m.laque("#1c1a22").boule(0.066, 0.025, s * 0.04, 0.01, 0.011, 0.01, 7);
            m.laque("#c88a2a").poser(0.062, 0.051, s * 0.034, { rx: -s * 0.4 }, () => void m.boite(0, 0, 0, 0.012, 0.005, 0.022, 0, ""));
          }
          m.laque("#e8806a").boule(0.074, -0.014, 0, 0.012, 0.014, 0.02, 8);
        },
        bouger: (e) => nage(e.t, 0.28, 4.4, 0.27, 0.1, 0.035),
      },
      ...[0, 1, 2, 3, 4].map((i) => ({
        id: `bulle${i}`,
        pivot: [-0.16 + (i % 2) * 0.02, 0.72, 0.08] as P3,
        faire: (m: Volume) => void m.lueur("#dff6ff", 0.35).boule(0, 0, 0, 0.013 + (i % 3) * 0.004, 0.013 + (i % 3) * 0.004, 0.013 + (i % 3) * 0.004, 8),
        bouger: (e: { t: number }) => {
          const k = (e.t * 0.35 + i / 5) % 1;
          return { y: k * 0.35, x: Math.sin(k * 9 + i) * 0.014, e: 0.5 + k * 0.6 };
        },
      })),
    ],
  },
  {
    id: "cheminee",
    nom: "Cheminée",
    rayon: "lumieres",
    pose: "sol",
    l: 1.66,
    p: 0.72,
    h: 1.32,
    geste: "regarder",
    places: [{ x: 0, y: 0, z: 0.95, ry: PI }],
    allume: true,
    lampe: { x: 0, y: 0.5, z: 0.5, c: [1.0, 0.5, 0.16], portee: 4.4, force: 1.7 },
    dessus: [{ y: 1.32, l: 1.4, p: 0.4, z: -0.05 }],
    couleurs: [["#f0e4d0", "#c8583c", "#7a4a2c"], ["#c9d4da", "#5a7f98", "#4a3022"], ["#f3cdbb", "#d97a6a", "#fff3e2"], ["#4a4658", "#8a86a0", "#c89a3a"]],
    corps(m, [pierre, brique, bois]) {
      const R = hasard(12);
      const teinte = () => nuance(brique, 0.86 + R() * 0.3);
      // la dalle, le corps, le fond noirci
      m.peindre(nuance(pierre, 0.8), { brille: 0.25 }).bloc(0, 0.04, 0.04, 0.8, 0.04, 0.32, 0.03);
      m.peindre(pierre, { brille: 0.2 });
      for (const s of [-1, 1]) m.bloc(s * 0.55, 0.62, -0.08, 0.17, 0.58, 0.22, 0.05);
      m.bloc(0, 1.04, -0.08, 0.7, 0.2, 0.22, 0.05);
      m.peindre("#3a2a28", { brille: 0.1 }).bloc(0, 0.5, -0.235, 0.42, 0.44, 0.03, 0.02);
      m.peindre(pierre, { brille: 0.2 }).bloc(0, 0.5, -0.27, 0.42, 0.44, 0.024, 0.01, { seg: 1 });
      // les briques de l'arche, puis les deux pilastres
      const N = 9;
      for (let i = 0; i < N; i++) {
        const t = ((i + 0.5) / N) * PI;
        const cle = i === 4;
        m.peindre(cle ? pierre : teinte(), { brille: 0.25 }).poser(Math.cos(t) * 0.455, 0.47 + Math.sin(t) * 0.455, 0.13, { rz: t - PI / 2 }, () => void m.bloc(0, cle ? 0.02 : 0, cle ? 0.02 : 0, 0.069, cle ? 0.12 : 0.095, 0.05, 0.026));
      }
      for (const s of [-1, 1]) for (let j = 0; j < 3; j++) m.peindre(teinte(), { brille: 0.25 }).bloc(s * 0.455, 0.145 + j * 0.13, 0.13, 0.095, 0.06, 0.05, 0.026);
      m.or().etoile(0, 0.945, 0.21, 0.05, 0.03);
      // quelques briques qui affleurent sur les côtés et au dos
      for (const [x, y, z, l] of [[0.715, 0.3, -0.02, 0], [0.715, 0.62, -0.14, 0], [-0.715, 0.42, -0.1, 0], [-0.715, 0.75, 0, 0], [-0.3, 0.7, -0.297, 1], [0.22, 0.42, -0.297, 1], [0.05, 1.05, -0.297, 1], [-0.45, 0.3, -0.297, 1], [0.5, 0.88, -0.297, 1]]) m.peindre(teinte(), { brille: 0.25 }).bloc(x, y, z, l ? 0.095 : 0.02, 0.05, l ? 0.02 : 0.085, 0.018, { seg: 1 });
      // la tablette
      m.bois(nuance(bois, 0.85)).bloc(0, 1.22, -0.06, 0.74, 0.035, 0.27, 0.03);
      m.bois(bois).bloc(0, 1.28, -0.05, 0.81, 0.04, 0.31, 0.038, { seg: 3 });
      // les bûches sur leurs chenets
      m.or();
      for (const x of [-0.2, 0.2]) {
        m.baton([x, 0.13, -0.18], [x, 0.13, 0.14], 0.018, 8).baton([x, 0.08, 0.14], [x, 0.24, 0.14], 0.02, 8);
        m.boule(x, 0.265, 0.14, 0.036, 0.036, 0.036, 12);
      }
      for (const [x, y, z, ry, rz] of [[0, 0.19, 0.03, 0.08, 0.03], [0.01, 0.19, -0.1, -0.1, -0.02], [-0.01, 0.285, -0.03, 0.3, 0.1]]) {
        m.poser(x, y, z, { ry, rz }, () => {
          m.poser(0, 0, 0, { rz: PI / 2 }, () => {
            m.bois("#6b4028");
            fut(m, 0, -0.27, 0, 0.056, 0.54, 0.012, 12);
            m.bois("#e8bd80");
            fut(m, 0, -0.274, 0, 0.041, 0.548, 0.004, 12);
          });
          m.bois("#6b4028").baton([0.1, 0.03, 0.02], [0.14, 0.08, 0.04], 0.02, 7);
        });
      }
      m.lueur("#ff5a1c", 0.8);
      for (let i = 0; i < 12; i++) m.boule(-0.24 + R() * 0.48, 0.095, -0.13 + R() * 0.24, 0.026, 0.018, 0.026, 6);
      // le tisonnier et sa pelle, contre le pilastre
      m.peindre("#3a3640", { brille: 0.7 });
      m.baton([0.69, 0.1, 0.22], [0.665, 0.66, 0.165], 0.014, 7).baton([0.69, 0.1, 0.22], [0.74, 0.13, 0.24], 0.013, 7);
      m.or().boule(0.664, 0.69, 0.163, 0.03, 0.03, 0.03, 10);
    },
    parties: ([[-0.16, 0.27, 0.0, 0.33, 0.085, 0], [0.02, 0.29, -0.05, 0.47, 0.115, 1.7], [0.18, 0.27, 0.01, 0.3, 0.08, 3.1], [-0.07, 0.25, 0.07, 0.25, 0.07, 4.4], [0.1, 0.25, 0.075, 0.21, 0.065, 5.6]] as const).map(([x, y, z, h, r, f], i) => ({
      id: `flamme${i}`,
      pivot: [x, y, z] as P3,
      faire: (m: Volume) => flamme(m, h, r, i % 2 ? "#ff8a1c" : "#ff5a14", "#ffd84a"),
      bouger: (e: { allume: boolean; t: number }) => (e.allume ? { rz: 0.13 * Math.sin(e.t * 5.3 + f) + 0.05 * Math.sin(e.t * 11 + f * 2), ry: 0.35 * Math.sin(e.t * 2.6 + f), e: 0.92 + 0.13 * Math.sin(e.t * 7.1 + f * 3) + 0.05 * Math.sin(e.t * 13 + f) } : { e: 0.001 }),
    })),
  },
];

const LUMIERES: readonly Meuble[] = [
  {
    id: "lampe-table",
    nom: "Lampe oie",
    rayon: "lumieres",
    pose: "objet",
    l: 0.42,
    p: 0.5,
    h: 0.77,
    allume: true,
    lampe: { x: 0, y: 0.56, z: 0.1, c: [1.0, 0.7, 0.36], portee: 3.2, force: 1.1 },
    couleurs: [["#fff8ec", "#f3cf86", "#d1403c"], ["#f7e0e4", "#e9705a", "#2f8078"], ["#e6eef0", "#86c0b2", "#f0b63a"], ["#4a4f63", "#f0b0c4", "#f0b63a"]],
    corps(m, [plume, abat, noeud]) {
      // les pattes palmées
      m.laque("#f08a2c");
      for (const s of [-1, 1]) {
        m.baton([s * 0.055, 0.02, 0.03], [s * 0.05, 0.09, 0.0], 0.016, 7);
        m.poser(s * 0.06, 0.014, 0.055, { rx: -PI / 2, rz: -s * 0.2 }, () => void m.plaque([[-0.012, 0.035], [0.012, 0.035], [0.042, -0.03], [0.018, -0.026], [0, -0.042], [-0.018, -0.026], [-0.042, -0.03]], 0, 0, 0, 0.022, 0.008));
      }
      // le corps, la queue retroussée, le long cou
      m.laque(plume).poser(0, 0.18, -0.03, { rx: 0.12 }, () => void m.boule(0, 0, 0, 0.125, 0.115, 0.17, 20));
      m.poser(0, 0.235, -0.185, { rx: 0.75 }, () => void m.boule(0, 0, 0, 0.055, 0.035, 0.075, 12));
      trait(m, [[0.05, 0.19], [0.105, 0.28], [0.1, 0.38], [0.075, 0.47], [0.08, 0.52]], 0, 0, 0, (u) => 0.082 - 0.039 * Math.min(1, u * 1.7), { ry: -PI / 2, seg: 16, pas: 5 });
      m.boule(0, 0.515, 0.095, 0.062, 0.058, 0.072, 16);
      m.laque(nuance(plume, 0.93));
      for (const s of [-1, 1]) {
        m.poser(s * 0.115, 0.2, -0.05, { rx: 0.35, rz: s * 0.12 }, () => void m.boule(0, 0, 0, 0.028, 0.07, 0.12, 12));
        m.laque(nuance(plume, 0.93));
      }
      // le bec, l'air pas content
      m.laque("#f08a2c").poser(0, 0.497, 0.165, { rx: 0.18 }, () => void m.boule(0, 0, 0.01, 0.034, 0.02, 0.055, 12));
      m.laque("#1c1a22");
      for (const s of [-1, 1]) m.boule(s * 0.05, 0.522, 0.13, 0.013, 0.016, 0.013, 9);
      // le noeud papillon
      m.laque(noeud).boule(0, 0.385, 0.155, 0.02, 0.02, 0.016, 10);
      for (const s of [-1, 1]) m.plaque([[0, 0], [s * 0.065, 0.036], [s * 0.074, 0], [s * 0.065, -0.036]], s * 0.008, 0.385, 0.152, 0.024, 0.008);
      // l'abat-jour, enfoncé sur la tête comme un chapeau
      m.poser(0, 0.572, 0.062, { rx: -0.3, rz: 0.1 }, () => {
        m.lueur("#fff2cf").boule(0, 0.06, 0, 0.045, 0.045, 0.045, 10);
        m.peindre(abat, { brille: 0.08, braise: 0.45 });
        for (let q = 0; q < 6; q++)
          m.nappe((u, v) => {
            const t = ((q + u) / 6) * PI * 2;
            const r = 0.18 - 0.098 * Math.pow(v, 0.8);
            const c = 1 - 0.05 * Math.sin(u * PI);
            return [Math.cos(t) * r * c, 0.005 + v * 0.165 - (1 - v) * 0.02 * Math.sin(u * PI), -Math.sin(t) * r * c];
          }, 8, 5);
        m.peindre(noeud, { brille: 0.3 }).anneau(0, 0.17, 0, 0.084, 0.011, { seg: 20, coupe: 6 });
        for (let i = 0; i < 18; i++) {
          const u = ((i % 3) + 0.5) / 3;
          const t = ((i + 0.5) / 18) * PI * 2;
          const r = 0.176 * (1 - 0.05 * Math.sin(u * PI));
          m.boule(Math.cos(t) * r, -0.004 - 0.018 * Math.sin(u * PI), -Math.sin(t) * r, 0.014, 0.017, 0.014, 6);
        }
        m.or().boule(0, 0.185, 0, 0.02, 0.022, 0.02, 8);
      });
    },
  },
  {
    id: "lampe-lave",
    nom: "Lampe à lave",
    rayon: "lumieres",
    pose: "objet",
    l: 0.3,
    p: 0.3,
    h: 0.72,
    allume: true,
    lampe: { x: 0, y: 0.4, z: 0.12, c: [1.0, 0.36, 0.42], portee: 2.8, force: 1.0 },
    couleurs: [["#ff5a3c", "#ff8ac0", "#c9d2da"], ["#ffb02a", "#ff6a5a", "#f0b63a"], ["#ff5ac8", "#a86aff", "#c9d2da"], ["#ff3f5a", "#ffc83a", "#e0785a"]],
    corps(m, [, , metal]) {
      const M = () => void (metal === "#c9d2da" ? m.acier() : m.or(metal));
      M();
      m.tour(0, 0, 0, [[0, 0], [0.125, 0], [0.135, 0.012], [0.128, 0.03], [0.07, 0.12], [0.062, 0.145], [0.075, 0.175], [0.105, 0.225], [0.108, 0.235], [0.1, 0.236]], 28);
      m.anneau(0, 0.145, 0, 0.064, 0.012, { seg: 22, coupe: 6 }).anneau(0, 0.234, 0, 0.106, 0.009, { seg: 26, coupe: 6 });
      m.tour(0, 0.585, 0, [[0.066, 0], [0.07, 0.008], [0.04, 0.09], [0.024, 0.115], [0, 0.122]], 24);
      m.anneau(0, 0.59, 0, 0.067, 0.008, { seg: 22, coupe: 6 });
      // des ailettes de fusée
      for (let i = 0; i < 3; i++) m.poser(0, 0, 0, { ry: (i * PI * 2) / 3 + 0.5 }, () => void m.plaque([[0.075, 0.13], [0.11, 0.09], [0.15, 0.0], [0.1, 0.0], [0.07, 0.08]], 0, 0.0, 0, 0.02, 0.007));
    },
    verre(m, [lave, eau]) {
      m.peindre(melange(eau, lave, 0.2), { brille: 1, ao: 0.75, braise: 0.2 }).tour(0, 0.235, 0, [[0.098, 0], [0.105, 0.05], [0.1, 0.14], [0.085, 0.25], [0.066, 0.355]], 28);
    },
    parties: [
      { id: "fond", pivot: [0, 0.25, 0], faire: (m, [lave]) => void m.lueur(lave, 0.75).boule(0, 0, 0, 0.088, 0.045, 0.088, 16), bouger: (e) => ({ y: 0.006 * Math.sin(e.t * 0.9) }) },
      ...([[0, 0.038, 0.31, 0], [0.028, 0.026, 0.23, 2.1], [-0.026, 0.03, 0.37, 4], [0.012, 0.018, 0.29, 5.2], [-0.016, 0.022, 0.19, 1.2]] as const).map(([x, r, v, f], i) => ({
        id: `goutte${i}`,
        pivot: [x, 0.4, (i % 2 ? 0.024 : -0.016) as number] as P3,
        faire: (m: Volume, [lave]: readonly string[]) => void m.lueur(lave, 0.75).boule(0, 0, 0, r, r * 1.25, r, 14),
        bouger: (e: { t: number }) => ({ y: 0.115 * Math.sin(e.t * v + f), x: 0.006 * Math.sin(e.t * v * 2.3 + f), e: 1 + 0.12 * Math.sin(e.t * v * 3 + f) }),
      })),
    ],
  },
];

/** L'heure qu'il est, pour de vrai : l'angle de la petite et de la grande aiguille. */
const heure = () => {
  const d = new Date();
  const mn = d.getMinutes() + d.getSeconds() / 60;
  return { h: -((d.getHours() % 12) + mn / 60) * (PI / 6), mn: -mn * (PI / 30) };
};

const LUMIERES_2: readonly Meuble[] = [
  {
    id: "guirlande",
    nom: "Guirlande",
    rayon: "lumieres",
    pose: "mur",
    l: 2.4,
    p: 0.16,
    h: 0.56,
    allume: true,
    lampe: { x: 0, y: -0.05, z: 0.3, c: [1.0, 0.66, 0.4], portee: 3.2, force: 0.9 },
    couleurs: [["#3a5a48", "#ff5a4a", "#ffc83a", "#4ab8ff", "#6ae07a"], ["#5a3a2a", "#fff0c0", "#ffd98a", "#fff0c0", "#ffc86a"], ["#3f3a5a", "#ff7ac0", "#a88aff", "#ff9ad8", "#6ad0ff"], ["#f6efe0", "#ff8a4a", "#ff5a6a", "#ffc83a", "#ff8ab0"]],
    corps(m, [fil, ...ampoules]) {
      // trois guirlandes d'un clou à l'autre, et un bout qui pend
      const CLOUS = [-1.08, -0.36, 0.36, 1.08];
      const creux = [0.3, 0.24, 0.3];
      const y0 = 0.2;
      const p = (k: number, u: number): P2 => [CLOUS[k] + (CLOUS[k + 1] - CLOUS[k]) * u, y0 - creux[k] * 4 * u * (1 - u)];
      m.peindre(fil, { brille: 0.4 });
      for (let k = 0; k < 3; k++) trait(m, Array.from({ length: 13 }, (_, i) => p(k, i / 12)), 0, 0, 0.055, 0.014, { seg: 7, pas: 1 });
      for (const s of [-1, 1]) trait(m, [[s * 1.08, y0], [s * 1.12, 0.1], [s * 1.1, -0.02], [s * 1.13, -0.12]], 0, 0, 0.055, 0.014, { seg: 7, pas: 3 });
      let n = 0;
      const ampoule = (x: number, y: number, rz: number) => {
        m.poser(x, y, 0.06, { rz, rx: -0.12 }, () => {
          m.peindre(fil, { brille: 0.5 });
          fut(m, 0, -0.062, 0, 0.026, 0.06, 0.006, 10);
          m.lueur(ampoules[n++ % ampoules.length], 0.95).tour(0, -0.165, 0, [[0, 0], [0.022, 0.006], [0.042, 0.03], [0.047, 0.056], [0.038, 0.085], [0.024, 0.108]], 12);
        });
      };
      for (let k = 0; k < 3; k++) for (const u of [0.13, 0.32, 0.5, 0.68, 0.87]) ampoule(...p(k, u), (0.5 - u) * -0.7);
      ampoule(-1.13, -0.12, 0.15);
      ampoule(1.13, -0.12, -0.15);
      m.or();
      for (const x of CLOUS) {
        m.baton([x, y0, 0.01], [x, y0 + 0.005, 0.08], 0.014, 8);
        m.boule(x, y0 + 0.005, 0.088, 0.032, 0.032, 0.016, 12);
      }
    },
  },
  {
    id: "neon-etoile",
    nom: "Néon étoile",
    rayon: "lumieres",
    pose: "mur",
    l: 1.02,
    p: 0.16,
    h: 0.95,
    allume: true,
    lampe: { x: 0, y: 0, z: 0.35, c: [1.0, 0.3, 0.62], portee: 3.4, force: 1.3 },
    couleurs: [["#ff3f94", "#ffd84a", "#2a2438"], ["#ff6ac8", "#3ad0ff", "#1f2a44"], ["#ffb02a", "#ff5a3a", "#3a2420"], ["#d06aff", "#ff9ac8", "#2a2050"]],
    corps(m, [neon, coeur, fond]) {
      const etoile = (R: number, k: number): P2[] => Array.from({ length: 10 }, (_, i) => [Math.cos(PI / 2 + (i * PI) / 5) * (i % 2 ? R * k : R), Math.sin(PI / 2 + (i * PI) / 5) * (i % 2 ? R * k : R)]);
      // des pointes rondes : chaque coin est coupé en petites courbes
      const arrondi = (c: P2[], q: number): P2[] => {
        const o: P2[] = [];
        c.forEach((b, i) => {
          const a = c[(i + c.length - 1) % c.length];
          const d = c[(i + 1) % c.length];
          const A: P2 = [b[0] + (a[0] - b[0]) * q, b[1] + (a[1] - b[1]) * q];
          const D: P2 = [b[0] + (d[0] - b[0]) * q, b[1] + (d[1] - b[1]) * q];
          for (let j = 0; j <= 4; j++) {
            const t = j / 4;
            o.push([(1 - t) * (1 - t) * A[0] + 2 * t * (1 - t) * b[0] + t * t * D[0], (1 - t) * (1 - t) * A[1] + 2 * t * (1 - t) * b[1] + t * t * D[1]]);
          }
        });
        return o;
      };
      const boucle = (c: P2[], z: number, r: number, seg = 8) => m.poser(0, 0, z, { rx: -PI / 2 }, () => void m.tube([...c, c[0]].map(([a, b]): P3 => [a, 0, b]), r, seg));
      m.laque(fond).plaque(arrondi(etoile(0.52, 0.6), 0.3), 0, -0.02, 0.025, 0.05, 0.016);
      m.lueur(neon, 1);
      m.poser(0, -0.02, 0, {}, () => {
        boucle(arrondi(etoile(0.42, 0.56), 0.28), 0.1, 0.027);
        m.lueur(coeur, 1);
        boucle(arrondi(etoile(0.24, 0.56), 0.28), 0.1, 0.021);
        // les attaches, et le transformateur
        m.or();
        for (let i = 0; i < 5; i++) {
          const t = PI / 2 + (i * 2 * PI) / 5 + 0.0;
          for (const [r, h] of [[0.37, 0.03], [0.205, 0.024]]) m.poser(Math.cos(t) * r, Math.sin(t) * r, 0.05, {}, () => rond(m, 0, 0, 0, h * 0.7, 0.03, 0.004, 9));
        }
        m.or();
        for (let i = 0; i < 5; i++) m.boule(Math.cos(PI / 2 + PI / 5 + (i * 2 * PI) / 5) * 0.3, Math.sin(PI / 2 + PI / 5 + (i * 2 * PI) / 5) * 0.3, 0.052, 0.016, 0.016, 0.01, 8);
      });
      m.laque(nuance(fond, 1.6));
      // un interrupteur à tirette
      m.baton([0.16, -0.3, 0.05], [0.16, -0.44, 0.055], 0.007, 6);
      m.lueur(coeur, 0.5).boule(0.16, -0.455, 0.055, 0.02, 0.026, 0.02, 9);
    },
  },
  {
    id: "boule-disco",
    nom: "Boule disco",
    rayon: "lumieres",
    pose: "plafond",
    l: 0.8,
    p: 0.8,
    h: 1.12,
    geste: "danser",
    places: [{ x: 0, y: 0, z: 0.25 }],
    allume: true,
    lampe: { x: 0, y: -1.45, z: 0.1, c: [0.9, 0.62, 1.0], portee: 4.8, force: 1.4 },
    couleurs: [["#dfe6ee", "#ff8ad0", "#8ad8ff"], ["#f3cf6a", "#ffe9a8", "#ff9a5a"], ["#ff9ac8", "#ffd0ea", "#b89aff"], ["#8ad0e8", "#c8f4ff", "#8affc8"]],
    corps(m, [a]) {
      const M = () => void (a === "#f3cf6a" ? m.or() : m.acier());
      M();
      m.poser(0, 0, 0, { rx: PI }, () => fut(m, 0, 0, 0, 0.12, 0.05, 0.02, 22));
      for (let i = 0; i < 4; i++) m.poser(0, -0.08 - i * 0.055, 0, { ry: (i % 2) * (PI / 2) }, () => cercle(m, 0, 0, 0, 0.03, 0.0105, { seg: 12, coupe: 6 }));
      m.laque("#3a3444").poser(0, -0.36, 0, {}, () => fut(m, 0, 0, 0, 0.06, 0.09, 0.02, 16));
    },
    parties: [
      {
        id: "boule",
        pivot: [0, -0.73, 0],
        faire(m, [a, b, c]) {
          const R = 0.385;
          m.peindre("#2f2b3a", { brille: 0.4 }).boule(0, 0, 0, R - 0.016, R - 0.016, R - 0.016, 20);
          const h = hasard(6);
          const N = 15;
          for (let j = 0; j < N; j++) {
            const a0 = 0.1 + (j / N) * (PI - 0.2);
            const a1 = 0.1 + ((j + 1) / N) * (PI - 0.2);
            const am = (a0 + a1) / 2;
            const n = Math.max(6, Math.round(Math.sin(am) * 30));
            for (let i = 0; i < n; i++) {
              const t0 = ((i + (j % 2) * 0.5) / n) * PI * 2;
              const t1 = t0 + (PI * 2) / n;
              const tm = (t0 + t1) / 2;
              const q = h();
              m.peindre(q < 0.13 ? b : q > 0.88 ? c : nuance(a, 0.8 + h() * 0.25), { brille: 0.9, metal: 1 });
              // chaque facette, bien plate, un peu de travers
              const nx = Math.sin(am) * Math.cos(tm) + (h() - 0.5) * 0.16;
              const ny = Math.cos(am) + (h() - 0.5) * 0.16;
              const nz = Math.sin(am) * Math.sin(tm) + (h() - 0.5) * 0.16;
              const l = Math.hypot(nx, ny, nz);
              const e = 0.07;
              const pt = (u: number, v: number) => {
                const al = a0 + (a1 - a0) * v;
                const t = t0 + (t1 - t0) * u;
                return m.som(Math.sin(al) * Math.cos(t) * R, Math.cos(al) * R, Math.sin(al) * Math.sin(t) * R, nx / l, ny / l, nz / l);
              };
              const [A, B, C, D] = [pt(e, e), pt(1 - e, e), pt(1 - e, 1 - e), pt(e, 1 - e)];
              m.quad(A, B, C, D);
            }
          }
          m.acier();
          fut(m, 0, R - 0.02, 0, 0.055, 0.035, 0.01, 16);
          m.boule(0, -R + 0.002, 0, 0.03, 0.02, 0.03, 10);
        },
        bouger: (e) => ({ ry: e.t * (e.occupe ? 1.5 : 0.45) }),
      },
    ],
  },
];

const PETITS: readonly Meuble[] = [
  {
    id: "cactus",
    nom: "Cactus à lunettes",
    rayon: "deco",
    pose: "objet",
    l: 0.42,
    p: 0.32,
    h: 0.62,
    couleurs: [["#e0784a", "#4fa05a", "#ff7aa8"], ["#fff0d8", "#3f8f6b", "#f0b63a"], ["#4a7fc0", "#6fb04a", "#ff8a5a"], ["#e58aa6", "#4f9d8a", "#fff3a0"]],
    corps(m, [pot, vert, fleur]) {
      m.peindre(pot, { brille: 0.45 }).tour(0, 0, 0, [[0, 0], [0.085, 0], [0.098, 0.012], [0.12, 0.13], [0.142, 0.134], [0.147, 0.15], [0.145, 0.178], [0.13, 0.186], [0.118, 0.178], [0.115, 0.16]], 26);
      m.tissu("#5a3c2a");
      disque(m, 0, 0.165, 0, 0.118, 1, 20);
      const R = hasard(4);
      for (let i = 0; i < 7; i++) m.peindre(["#f3e6cc", "#d8c0a0"][i % 2]).boule(Math.cos(i * 2.1) * 0.088, 0.168, Math.sin(i * 2.1) * 0.088, 0.017, 0.011, 0.015, 6);
      // le tronc et les deux bras levés : haut les mains
      m.tissu(vert);
      const cotes = (h: number, r: number, n: number) =>
        m.nappe((u, v) => {
          const t = -u * PI * 2;
          const w = Math.min(1, Math.max(0, (v - 0.55) / 0.45));
          const q = r * (0.86 + 0.14 * Math.min(1, v * 4)) * Math.sqrt(Math.max(0, 1 - w * w)) * (1 - 0.09 * (0.5 - 0.5 * Math.cos(t * n)));
          return [Math.cos(t) * q, v < 0.55 ? (v / 0.55) * (h - r * 1.1) : h - r * 1.1 + w * r * 1.1, Math.sin(t) * q];
        }, n * 6, 14);
      m.poser(0, 0.155, 0, {}, () => void cotes(0.38, 0.09, 8));
      for (const [s, y, h] of [[-1, 0.27, 0.15], [1, 0.33, 0.13]]) {
        m.tissu(vert);
        trait(m, [[s * 0.06, y], [s * 0.12, y - 0.006], [s * 0.153, y + 0.022], [s * 0.16, y + 0.07]], 0, 0, 0, 0.037, { seg: 12, pas: 4 });
        m.poser(s * 0.16, y + 0.035, 0, { rz: s * 0.06 }, () => void cotes(h, 0.041, 6));
      }
      // les piquants
      m.tissu("#fff6e0");
      for (let i = 0; i < 26; i++) {
        const t = (Math.floor(R() * 8) / 8) * PI * 2;
        const y = 0.21 + R() * 0.23;
        if (Math.sin(t) > 0.5 && y > 0.33) continue;
        m.tube([[Math.cos(t) * 0.084, y, Math.sin(t) * 0.084], [Math.cos(t) * 0.11, y + 0.008, Math.sin(t) * 0.11]], (u) => 0.0055 * (1 - u * 0.8), 4);
      }
      // une fleur sur l'oreille
      m.poser(0.035, 0.528, 0.025, { rx: 0.35, rz: -0.35 }, () => {
        m.laque(fleur);
        for (let i = 0; i < 6; i++) m.poser(0, 0, 0, { ry: (i * PI) / 3 }, () => void m.poser(0.032, 0.012, 0, { rz: 0.35 }, () => void m.boule(0, 0, 0, 0.03, 0.01, 0.02, 8)));
        m.or().boule(0, 0.018, 0, 0.016, 0.014, 0.016, 8);
      });
      // les lunettes de star, et un demi-sourire
      m.laque("#1f1b28");
      for (const s of [-1, 1]) m.poser(s * 0.042, 0.425, 0.092, { ry: s * 0.3 }, () => void m.plaque(ovale(0.038, 0.031, 18), 0, 0, 0, 0.022, 0.008));
      m.or().baton([-0.014, 0.434, 0.1], [0.014, 0.434, 0.1], 0.007, 6);
      for (const s of [-1, 1]) m.baton([s * 0.078, 0.432, 0.078], [s * 0.094, 0.43, 0.0], 0.006, 5);
      m.peindre("#24402c");
      trait(m, [[-0.022, 0.004], [0.002, -0.006], [0.028, 0.012]], 0, 0.366, 0.092, 0.0065, { seg: 6, pas: 4 });
    },
  },
  {
    id: "bouquet",
    nom: "Bouquet",
    rayon: "deco",
    pose: "objet",
    l: 0.5,
    p: 0.55,
    h: 0.68,
    geste: "arroser",
    places: [{ x: 0, y: 0, z: 0.6, ry: PI }],
    couleurs: [["#3f7fc0", "#f0506a", "#ffc83a", "#ffffff"], ["#fff0d8", "#ff8a4a", "#d9508a", "#ffe08a"], ["#2f8078", "#b88af0", "#ff9ac0", "#ffffff"], ["#e8b03c", "#e8402c", "#ffffff", "#ff9a6a"]],
    corps(m, [vase, f1, f2, f3]) {
      m.laque(vase).tour(0, 0, 0, [[0, 0], [0.065, 0], [0.08, 0.012], [0.118, 0.08], [0.115, 0.14], [0.07, 0.205], [0.062, 0.235], [0.088, 0.268], [0.086, 0.276], [0.07, 0.27], [0.05, 0.235]], 26);
      m.or().anneau(0, 0.212, 0, 0.068, 0.013, { seg: 22, coupe: 6 });
      m.laque("#fff8ea");
      for (let i = 0; i < 7; i++) m.poser(0, 0.1, 0, { ry: (i / 7) * PI * 2 }, () => void m.boule(0, 0, 0.115, 0.022, 0.022, 0.009, 8));
      const FLEURS: [number, number, number, "marguerite" | "tulipe" | "boule", string, number][] = [
        [0.0, 0.0, 0.62, "marguerite", f3, 0.2], [0.13, 0.08, 0.52, "tulipe", f1, 0.35], [-0.14, 0.06, 0.53, "tulipe", f1, 0.35], [0.02, 0.15, 0.46, "marguerite", f2, 0.75],
        [-0.09, -0.12, 0.56, "boule", f2, 0.3], [0.12, -0.11, 0.58, "boule", f2, 0.3], [0.19, -0.01, 0.4, "marguerite", f3, 0.8], [-0.19, -0.03, 0.42, "marguerite", f3, 0.8], [0.0, -0.18, 0.45, "tulipe", f1, 0.5],
      ];
      for (const [x, z, y, quoi, c, penche] of FLEURS) {
        const d = Math.atan2(x, z);
        m.peindre("#3f8f4c", { brille: 0.3 });
        const loin = Math.hypot(x, z);
        trait(m, [[loin * 0.12, 0.2], [loin * 0.35, 0.2 + (y - 0.2) * 0.55], [loin, y]], 0, 0, 0, 0.0115, { ry: Math.atan2(-z, x), seg: 6, pas: 3 });
        m.poser(x, y, z, { rx: penche, ry: d }, () => {
          if (quoi === "tulipe") {
            m.laque(c);
            for (let i = 0; i < 5; i++)
              m.poser(0, 0, 0, { ry: (i / 5) * PI * 2 }, () =>
                void m.nappe((u, v) => {
                  const w = Math.sin(Math.pow(v, 0.62) * PI) * 0.042 + 0.004;
                  const a = (u - 0.5) * 2;
                  return [a * w, v * 0.115 - 0.01, 0.018 + 0.036 * Math.sin(Math.min(1, v * 1.25) * PI * 0.62) - a * a * w * 0.42];
                }, 5, 8));
          } else if (quoi === "marguerite") {
            m.laque(c);
            for (let i = 0; i < 9; i++) m.poser(0, 0, 0, { ry: (i / 9) * PI * 2 }, () => void m.poser(0, 0.008, 0.052, { rx: -0.22 }, () => void m.boule(0, 0, 0, 0.018, 0.008, 0.038, 7)));
            m.tissu("#f0a82a").boule(0, 0.014, 0, 0.027, 0.02, 0.027, 10);
          } else {
            const R = hasard(3);
            for (let i = 0; i < 20; i++) {
              const q = 1 - (1.75 * (i + 0.5)) / 20;
              const r = Math.sqrt(Math.max(0, 1 - q * q));
              m.laque(nuance(c, 0.85 + R() * 0.25)).boule(r * Math.cos(i * 2.4) * 0.042, 0.03 + q * 0.04, r * Math.sin(i * 2.4) * 0.042, 0.02, 0.02, 0.02, 6);
            }
          }
        });
      }
      // le feuillage
      for (let i = 0; i < 8; i++) {
        const t = i * 0.785 + 0.4;
        m.peindre(i % 2 ? "#4f9f52" : "#357f48", { brille: 0.4 }).poser(Math.cos(t) * 0.05, 0.255, Math.sin(t) * 0.05, { ry: PI / 2 - t }, () =>
          void m.nappe((u, v) => {
            const a = (u - 0.5) * 2;
            const w = Math.sin(Math.pow(v, 0.75) * PI) * 0.045;
            return [a * w, 0.11 * v - 0.1 * v * v + a * a * w * 0.35, v * 0.17];
          }, 4, 8));
      }
    },
  },
  {
    id: "pile-livres",
    nom: "Pile de livres",
    rayon: "deco",
    pose: "objet",
    l: 0.52,
    p: 0.46,
    h: 0.34,
    couleurs: [["#c8443a", "#2f8078", "#f0b63a", "#3f4f9a"], ["#e08aa4", "#f3e3c2", "#6d4a9a", "#4fa0b0"], ["#e07a3c", "#3f6fb5", "#f3d9a0", "#8a3a4a"], ["#4f8f5b", "#f0b63a", "#c8443a", "#5a3a26"]],
    corps(m, cc) {
      // posés n'importe comment, le dernier ouvert à l'envers pour garder la page
      const TOMES: [number, number, number, number, number][] = [[0.23, 0.17, 0.075, 0.08, 0], [0.205, 0.155, 0.055, -0.22, 0.01], [0.215, 0.15, 0.07, 0.16, -0.012]];
      let y = 0;
      TOMES.forEach(([hx, hz, h, ry, x], i) => {
        m.poser(x, y, 0, { ry }, () => {
          const c = cc[i];
          for (const q of [0.009, h - 0.009]) m.peindre(c, { brille: 0.42 }).bloc(0, q, 0, hx, 0.0095, hz, 0.009, { seg: 1 });
          m.bloc(0, h / 2, hz - 0.008, hx, h / 2, 0.014, 0.013, { seg: 2 });
          m.tissu("#f8efdc").boite(0, h / 2, -0.01, hx - 0.016, h / 2 - 0.012, hz - 0.012, 0, "");
          m.tissu("#dccfb4");
          for (const k of [-0.2, 0.2]) m.boite(0, h / 2 + k * h, -0.0105, hx - 0.0145, 0.002, hz - 0.0115, 0, "");
          m.or();
          for (const k of [-0.72, -0.62, 0.62, 0.72]) m.boite(k * hx, h / 2, hz + 0.005, 0.006, h / 2 - 0.004, 0.003, 0, "");
          if (i !== 1) m.etoile(0, h / 2, hz + 0.007, h * 0.3, 0.008);
          else m.bloc(0, h / 2, hz + 0.005, hx * 0.34, 0.011, 0.004, 0.003, { seg: 1 });
          if (i === 2) m.tissu("#e8402c").poser(-0.1, 0.03, -hz - 0.02, { rx: 0.5 }, () => void m.bloc(0, 0, 0, 0.016, 0.004, 0.05, 0.003, { seg: 1 }));
        });
        y += h + 0.001;
      });
      m.poser(0.01, y, 0, { ry: -0.35 }, () => {
        for (const s of [-1, 1]) {
          m.poser(s * 0.085, 0.056, 0, { rz: -s * 0.52 }, () => {
            m.peindre(cc[3], { brille: 0.42 }).bloc(0, 0.011, 0, 0.1, 0.009, 0.135, 0.008, { seg: 1 });
            m.tissu("#f8efdc").boite(0.0, -0.006, 0, 0.09, 0.012, 0.126, 0, "");
          });
        }
        m.peindre(cc[3], { brille: 0.42 }).poser(0, 0.112, -0.135, { rx: PI / 2 }, () => fut(m, 0, 0, 0, 0.017, 0.27, 0.006, 10));
        m.or().poser(-0.09, 0.07, 0, { rz: 0.52 }, () => void m.poser(0, 0.008, 0, { rx: -PI / 2 }, () => void m.etoile(0, 0, 0, 0.045, 0.008)));
        // les lunettes oubliées dessus
        m.or().poser(0.095, 0.082, 0.02, { rz: -0.52 }, () => {
          for (const s of [-1, 1]) m.anneau(0, 0.006, s * 0.038, 0.03, 0.006, { seg: 16, coupe: 5 });
          m.baton([0, 0.008, -0.01], [0, 0.008, 0.01], 0.006, 5);
          for (const s of [-1, 1]) m.baton([0, 0.008, s * 0.068], [0.075, 0.006, s * 0.06], 0.005, 5);
        });
      });
    },
  },
  {
    id: "reveil",
    nom: "Réveil",
    rayon: "deco",
    pose: "objet",
    l: 0.4,
    p: 0.24,
    h: 0.5,
    couleurs: [["#d1403c", "#fff6e4", "#2a2430"], ["#2f9088", "#fff6e4", "#3a2a22"], ["#f0b63a", "#fffaf0", "#6a2f3a"], ["#7a8ad8", "#fff3f6", "#2a2a4a"]],
    corps(m, [a, cadran, encre]) {
      for (const s of [-1, 1]) m.or().baton([s * 0.115, 0.022, 0.02], [s * 0.075, 0.1, 0], 0.021, 9, 0.016);
      m.laque(a);
      m.poser(0, 0.2, 0, { rx: PI / 2 }, () => fut(m, 0, -0.075, 0, 0.165, 0.15, 0.045, 32));
      m.or();
      cercle(m, 0, 0.2, 0.075, 0.143, 0.017, { seg: 32, coupe: 8 });
      m.laque(cadran);
      rond(m, 0, 0.2, 0.068, 0.138, 0.012, 0.003, 30);
      m.peindre(encre);
      for (let i = 0; i < 12; i++) {
        const t = (i / 12) * PI * 2;
        m.poser(Math.sin(t) * 0.112, 0.2 + Math.cos(t) * 0.112, 0.081, { rz: -t }, () => void m.boite(0, 0, 0, i % 3 ? 0.004 : 0.007, i % 3 ? 0.008 : 0.014, 0.003, 0));
      }
      // il n'a pas envie non plus : paupières lourdes
      for (const s of [-1, 1]) {
        trait(m, [[-0.02, 0.0], [0, -0.01], [0.02, 0.0]], s * 0.05, 0.225, 0.082, 0.005, { seg: 5, pas: 3 });
        m.peindre("#f79a9a").boule(s * 0.075, 0.185, 0.081, 0.016, 0.01, 0.003, 8);
        m.peindre(encre);
      }
      m.boule(0, 0.155, 0.081, 0.014, 0.017, 0.004, 8);
      // le dos : la clé et le couvercle
      m.or();
      m.poser(0, 0.2, -0.075, { rx: -PI / 2 }, () => {
        fut(m, 0, 0, 0, 0.1, 0.014, 0.005, 24);
        fut(m, 0, 0.01, 0, 0.014, 0.03, 0.004, 9);
      });
      for (const s of [-1, 1]) m.poser(s * 0.034, 0.2, -0.122, { rz: s * 0.35 }, () => void m.boule(0, 0, 0, 0.036, 0.026, 0.013, 12));
      m.or();
      // l'arceau entre les cloches
      trait(m, [[-0.045, 0.36], [-0.05, 0.44], [0, 0.475], [0.05, 0.44], [0.045, 0.36]], 0, 0, 0, 0.012, { seg: 7, pas: 4 });
    },
    parties: [
      {
        id: "cloches",
        pivot: [0, 0.36, 0],
        faire(m) {
          m.or();
          for (const s of [-1, 1])
            m.poser(s * 0.092, -0.012, 0, { rz: -s * 0.5 }, () => {
              m.tour(0, 0.012, 0, [[0.06, 0], [0.068, 0.005], [0.064, 0.022], [0.045, 0.048], [0.018, 0.06], [0, 0.062]], 20);
              m.boule(0, 0.08, 0, 0.014, 0.014, 0.014, 8).baton([0, -0.02, 0], [0, 0.02, 0], 0.012, 6);
            });
          m.baton([0, -0.01, 0], [0, 0.045, 0], 0.008, 6).boule(0, 0.055, 0, 0.024, 0.016, 0.018, 10);
        },
        // il tremble toutes les quinze secondes
        bouger: (e) => (e.t % 15 > 13.8 ? { rz: 0.1 * Math.sin(e.t * 70) } : {}),
      },
      { id: "heures", pivot: [0, 0.2, 0.087], faire: (m, [, , encre]) => void m.peindre(encre).bloc(0, 0.032, 0, 0.0075, 0.04, 0.004, 0.003, { seg: 1 }), bouger: () => ({ rz: heure().h }) },
      { id: "minutes", pivot: [0, 0.2, 0.094], faire: (m, [a, , encre]) => (m.peindre(encre).bloc(0, 0.045, 0, 0.0055, 0.054, 0.004, 0.003, { seg: 1 }), void m.laque(a).boule(0, 0, 0.002, 0.013, 0.013, 0.006, 10)), bouger: () => ({ rz: heure().mn }) },
    ],
  },
];

/** Des franges le long d'un bord : de petits brins gonflés, un peu en désordre. */
function franges(m: Volume, pts: { x: number; z: number; t: number }[], long: number) {
  const R = hasard(17);
  for (const { x, z, t } of pts) {
    const l = long * (0.85 + R() * 0.3);
    const a = t + (R() - 0.5) * 0.35;
    m.tube([[x, 0.016, z], [x + Math.cos(t) * l * 0.55, 0.015, z + Math.sin(t) * l * 0.55], [x + Math.cos(a) * l, 0.009, z + Math.sin(a) * l]], (u) => 0.011 + 0.004 * u, 5);
  }
}
/** Un anneau de tapis, bombé. */
const bourrelet = (m: Volume, r0: number, r1: number, h: number, seg: number, y = 0) => void m.tour(0, y, 0, [[r1, 0], [r1 - 0.004, h * 0.6], [r1 - 0.022, h * 0.95], [(r0 + r1) / 2, h], [r0 + 0.022, h * 0.95], [Math.max(0, r0 + 0.004), h * 0.6]], seg);

const TAPIS: readonly Meuble[] = [
  {
    id: "tapis-rond",
    nom: "Tapis rond",
    rayon: "deco",
    pose: "tapis",
    l: 2.1,
    p: 2.1,
    h: 0.05,
    couleurs: [["#c8443a", "#f6dfae", "#2f8078", "#f0b63a"], ["#3f5fa8", "#f3ead8", "#e58aa0", "#8ac0d8"], ["#e08a4a", "#fff0d8", "#8a3a4a", "#f3c86a"], ["#4f8f6b", "#f6efd6", "#d9a03c", "#2f5f4a"]],
    corps(m, [a, b, c, d]) {
      const T: [number, number, string][] = [[0.8, 0.95, a], [0.67, 0.8, b], [0.5, 0.67, c], [0.4, 0.5, d], [0.24, 0.4, a]];
      for (const [r0, r1, k] of T) {
        m.tissu(k);
        bourrelet(m, r0, r1, 0.034, 56);
      }
      m.tissu(b);
      fut(m, 0, 0, 0, 0.245, 0.03, 0.01, 36);
      // le motif : une étoile au centre, des pétales et des pompons sur les anneaux
      m.tissu(d).poser(0, 0.034, 0, { rx: -PI / 2 }, () => void m.etoile(0, 0, 0, 0.2, 0.016, { branches: 8, creux: 0.55 }));
      m.tissu(a);
      m.boule(0, 0.042, 0, 0.05, 0.012, 0.05, 12);
      for (let i = 0; i < 16; i++) {
        const t = (i / 16) * PI * 2;
        m.tissu(i % 2 ? b : d).poser(Math.cos(t) * 0.585, 0.033, Math.sin(t) * 0.585, { ry: -t }, () => void m.boule(0, 0, 0, 0.055, 0.009, 0.03, 9));
      }
      for (let i = 0; i < 24; i++) {
        const t = ((i + 0.5) / 24) * PI * 2;
        m.tissu(b).boule(Math.cos(t) * 0.875, 0.032, Math.sin(t) * 0.875, 0.026, 0.01, 0.026, 7);
      }
      m.tissu(b);
      franges(m, Array.from({ length: 72 }, (_, i) => ({ x: Math.cos((i / 72) * PI * 2) * 0.94, z: Math.sin((i / 72) * PI * 2) * 0.94, t: (i / 72) * PI * 2 })), 0.09);
    },
  },
  {
    id: "tapis-long",
    nom: "Tapis de couloir",
    rayon: "deco",
    pose: "tapis",
    l: 2.7,
    p: 0.95,
    h: 0.09,
    couleurs: [["#2f6f78", "#f6dfae", "#e0603c", "#f0b63a"], ["#a83a48", "#f6e3c2", "#2f4a7a", "#e8a84a"], ["#e8c27a", "#7a3b2e", "#4f8f86", "#fff3df"], ["#5a4a8a", "#f3dcea", "#f08a6c", "#f3cf6a"]],
    corps(m, [a, b, c, d]) {
      const X = 1.24;
      const Z = 0.44;
      m.tissu(a).bloc(0, 0.014, 0, X - 0.002, 0.014, Z, 0.013);
      for (const s of [-1, 1]) {
        m.tissu(b).bloc(0, 0.024, s * (Z - 0.05), X - 0.03, 0.01, 0.018, 0.009, { seg: 1 });
        m.tissu(c).bloc(s * (X - 0.06), 0.022, 0, 0.045, 0.014, Z - 0.09, 0.012, { seg: 1 });
        m.tissu(d).bloc(s * (X - 0.15), 0.022, 0, 0.024, 0.012, Z - 0.09, 0.01, { seg: 1 });
      }
      // cinq losanges emboîtés, des zigzags entre deux
      const plat = (x: number, z: number, rx: number, rz: number, y: number, k: Couleur) => m.tissu(k).poser(x, y, z, { rx: -PI / 2 }, () => void m.plaque([[rx, 0], [0, rz], [-rx, 0], [0, -rz]], 0, 0, 0, 0.018, 0.006));
      for (let i = 0; i < 5; i++) {
        const x = (i - 2) * 0.42;
        plat(x, 0, 0.2, 0.31, 0.026, i % 2 ? c : b);
        plat(x, 0, 0.135, 0.21, 0.034, i % 2 ? b : c);
        plat(x, 0, 0.065, 0.1, 0.042, d);
      }
      for (let i = 0; i < 4; i++) for (const s of [-1, 1]) plat((i - 1.5) * 0.42, s * 0.24, 0.075, 0.075, 0.026, d);
      m.tissu(b);
      for (const s of [-1, 1]) franges(m, Array.from({ length: 23 }, (_, i) => ({ x: s * (X - 0.01), z: (i / 22 - 0.5) * 2 * (Z - 0.02), t: s > 0 ? 0 : PI })), 0.1);
    },
  },
  {
    id: "tapis-etoile",
    nom: "Tapis étoile",
    rayon: "deco",
    pose: "tapis",
    l: 2.0,
    p: 2.1,
    h: 0.06,
    couleurs: [["#f0b63a", "#fff0cc", "#e0603c"], ["#e58aa6", "#fff0f3", "#a8405f"], ["#4a5fa8", "#dfe6fa", "#f3cf6a"], ["#6fae8a", "#f3f6dc", "#2f6f58"]],
    corps(m, [a, b, c]) {
      // une étoile aux pointes rondes, qui fait la sieste
      const N = 100;
      const forme = (R: number): P2[] => Array.from({ length: N }, (_, i) => {
        const t = PI / 2 + (i / N) * PI * 2;
        const q = Math.abs(((((i / N) * 5) % 1) + 1) % 1 - 0.5) * 2;
        const r = R * (0.6 + 0.4 * Math.pow(q, 1.7) * (1 - 0.1 * Math.max(0, q - 0.86) / 0.14));
        return [Math.cos(t) * r, Math.sin(t) * r];
      });
      const etage = (R: number, y: number, ep: number, k: Couleur) => m.tissu(k).poser(0, y, 0, { rx: -PI / 2 }, () => void m.plaque(forme(R), 0, 0, 0, ep, 0.011));
      etage(1.08, 0.013, 0.026, c);
      etage(1.0, 0.024, 0.026, a);
      etage(0.76, 0.034, 0.02, b);
      etage(0.68, 0.041, 0.02, a);
      // les yeux fermés, le sourire, les joues
      const sur = (f: () => void) => m.poser(0, 0.052, -0.02, { rx: -PI / 2 }, f);
      m.tissu(nuance(c, 0.62));
      sur(() => {
        for (const s of [-1, 1]) {
          trait(m, [[-0.085, 0.015], [-0.045, -0.03], [0, -0.045], [0.045, -0.03], [0.085, 0.015]], s * 0.19, 0.06, 0, 0.015, { seg: 6, pas: 4 });
          for (const k of [-0.06, 0, 0.06]) m.baton([s * 0.19 + k, 0.06 - 0.045 + Math.abs(k) * 0.35, 0], [s * 0.19 + k * 1.45, 0.06 - 0.09 + Math.abs(k) * 0.4, 0], 0.01, 5);
        }
        trait(m, [[-0.07, 0.02], [-0.035, -0.02], [0, -0.032], [0.035, -0.02], [0.07, 0.02]], 0, -0.1, 0, 0.014, { seg: 6, pas: 4 });
      });
      m.tissu(melange(c, "#ff7a7a", 0.4));
      for (const s of [-1, 1]) m.boule(s * 0.33, 0.052, 0.07, 0.065, 0.008, 0.045, 14);
      // des points de couture sur le bord
      m.tissu(b);
      const bord = forme(0.93);
      for (let i = 0; i < N; i += 4) {
        const [x, y] = bord[i];
        const [x2, y2] = bord[(i + 2) % N];
        m.tube([[x, 0.038, -y], [(x + x2) / 2, 0.044, -(y + y2) / 2], [x2, 0.038, -y2]], 0.009, 5);
      }
    },
  },
];

const MURS_DECO: readonly Meuble[] = [
  {
    id: "affiche-jeu",
    nom: "Affiche de jeu",
    rayon: "murs",
    pose: "mur",
    l: 0.84,
    p: 0.26,
    h: 1.16,
    allume: true,
    lampe: { x: 0, y: 0.35, z: 0.35, c: [1.0, 0.78, 0.48], portee: 1.8, force: 0.6 },
    ecrans: [{ x: 0, y: -0.07, z: 0.068, l: 0.6, h: 0.8, quoi: "affiche" }],
    couleurs: [["#c8303c", "#fff3df", "#f0b63a"], ["#2a2f4a", "#f3ead8", "#f0b63a"], ["#2f8078", "#fff3df", "#e8a84a"], ["#a8653a", "#fff8ea", "#c89a3a"]],
    corps(m, [a, papier, or]) {
      const y = -0.07;
      m.laque(a);
      // le cadre en quatre baguettes, coins de laiton
      for (const s of [-1, 1]) {
        m.bloc(s * 0.355, y, 0.045, 0.045, 0.5, 0.045, 0.026, { seg: 3 });
        m.bloc(0, y + s * 0.455, 0.045, 0.4, 0.045, 0.045, 0.026, { seg: 3 });
      }
      m.tissu(papier).bloc(0, y, 0.035, 0.325, 0.425, 0.025, 0.006, { seg: 1 });
      m.or(or);
      for (const s of [-1, 1])
        for (const t of [-1, 1]) {
          m.plaque([[0, 0], [-s * 0.12, 0], [0, -t * 0.12]], s * 0.392, y + t * 0.492, 0.088, 0.016, 0.005);
          m.boule(s * 0.366, y + t * 0.466, 0.098, 0.012, 0.012, 0.008, 8);
        }
      // la petite lampe de musée
      trait(m, [[0.06, 0.42], [0.075, 0.52], [0.14, 0.565], [0.2, 0.53]], 0, 0, 0, 0.016, { ry: -PI / 2, seg: 8, pas: 4 });
      m.poser(0, 0.5, 0.2, { rx: 0.35 }, () => {
        m.or(or).nappe((u, v) => {
          const t = v * PI;
          return [(u - 0.5) * 0.44, Math.sin(t) * 0.045, -Math.cos(t) * 0.045];
        }, 1, 10);
        for (const s of [-1, 1]) m.boule(s * 0.22, 0.008, 0, 0.012, 0.042, 0.045, 12);
        m.lueur("#fff0c8", 1).poser(0, 0.006, 0, { rz: PI / 2 }, () => fut(m, 0, -0.19, 0, 0.022, 0.38, 0.01, 10));
      });
    },
  },
  {
    id: "cadre-photo",
    nom: "Cadre photo",
    rayon: "murs",
    pose: "mur",
    l: 0.76,
    p: 0.12,
    h: 0.86,
    ecrans: [{ x: 0, y: -0.03, z: 0.071, l: 0.44, h: 0.44, quoi: "photo" }],
    couleurs: [["#f0b63a", "#8a2f3a"], ["#fff0dc", "#d9707c"], ["#e58aa6", "#fff3df"], ["#3f8f86", "#f3d79a"]],
    corps(m, [a, passe]) {
      const M = () => void (a === "#f0b63a" ? m.or() : m.laque(a));
      const y = -0.03;
      // un cadre de théâtre : volutes aux coins, coquille en haut
      m.laque(nuance(passe, 0.92)).plaque(carton(0.3, 0.3, 0.04), 0, y, 0.03, 0.05, 0.01);
      M();
      for (const s of [-1, 1]) {
        m.bloc(s * 0.285, y, 0.05, 0.048, 0.31, 0.045, 0.04, { seg: 3 });
        m.bloc(0, y + s * 0.285, 0.05, 0.31, 0.048, 0.045, 0.04, { seg: 3 });
      }
      for (const s of [-1, 1])
        for (const t of [-1, 1]) {
          m.poser(s * 0.285, y + t * 0.285, 0.06, {}, () => {
            m.boule(0, 0, 0, 0.082, 0.082, 0.05, 16);
            cercle(m, 0, 0, 0.034, 0.05, 0.013, { seg: 18, coupe: 6 });
            m.boule(0, 0, 0.044, 0.022, 0.022, 0.018, 9);
          });
        }
      for (const s of [-1, 1]) for (const k of [-0.13, 0, 0.13]) m.boule(s * 0.285, y + k, 0.098, 0.018, 0.026, 0.01, 8).boule(k, y - 0.285, 0.098, 0.026, 0.018, 0.01, 8);
      for (let i = 0; i < 7; i++) {
        const t = PI * (0.08 + (0.84 * i) / 6);
        const l = 0.1 + 0.035 * Math.sin(t);
        m.poser(Math.cos(t) * l * 0.75, y + 0.31 + Math.sin(t) * l * 0.75, 0.06, { rz: t - PI / 2 }, () => void m.boule(0, 0, 0, 0.026, l * 0.62, 0.03, 9));
      }
      m.laque(passe).boule(0, y + 0.325, 0.085, 0.034, 0.034, 0.024, 12);
      // le passe-partout : un petit bourrelet autour de la photo
      m.tissu("#fff8ea");
      for (const s of [-1, 1]) m.bloc(s * 0.232, y, 0.058, 0.014, 0.245, 0.014, 0.012, { seg: 1 }).bloc(0, y + s * 0.232, 0.058, 0.245, 0.014, 0.014, 0.012, { seg: 1 });
      m.peindre("#c8b89a").boite(0, y, 0.062, 0.222, 0.222, 0.004, 0);
    },
  },
  {
    id: "fenetre",
    nom: "Fenêtre sur les toits",
    rayon: "murs",
    pose: "mur",
    l: 1.9,
    p: 0.32,
    h: 1.66,
    allume: true,
    lampe: { x: 0, y: 0.1, z: 0.45, c: [1.0, 0.66, 0.6], portee: 2.4, force: 0.4 },
    couleurs: [["#fff3df", "#d1503c", "#f0b63a"], ["#a8653a", "#2f8078", "#f3cf8a"], ["#fffaf0", "#e58aa6", "#c89a3a"], ["#5a6a8a", "#f0b63a", "#fff0d6"]],
    corps(m, [bois, rideau, or]) {
      const [X, Y] = [0.56, 0.62];
      // le ciel, du bleu au rose, et la ville tout au fond
      m.lueur("#e88aa8", 0.24).nappe((u, v) => [(u - 0.5) * 2 * X, -Y + v * 2 * Y, 0.012], 1, 8, (_, v) => v < 0.5 ? melange("#ffb27a", "#e88aa8", v * 2) : melange("#e88aa8", "#5a62b8", v * 2 - 1));
      m.lueur("#fff0c0", 0.7);
      rond(m, 0.25, 0.27, 0.014, 0.1, 0.014, 0.004, 22);
      m.lueur("#ffd8d8", 0.12);
      for (const [x, y, k] of [[-0.29, 0.36, 1], [0.2, 0.14, 0.8], [-0.1, 0.02, 0.55]]) for (const [a, b, r] of [[-0.1, 0, 0.05], [-0.035, 0.03, 0.068], [0.045, 0.018, 0.058], [0.11, -0.004, 0.04]]) m.boule(x + a * k, y + b * k, 0.028, r * k * 1.15, r * k, 0.02, 10);
      const TOITS: [number, number, number, string, string][] = [[-0.42, 0.13, 0.34, "#e8c8a0", "#c8604a"], [-0.16, 0.12, 0.2, "#d8a890", "#5a7f98"], [0.1, 0.13, 0.4, "#f0d8b0", "#a84a4a"], [0.4, 0.16, 0.26, "#d0b8c8", "#6a5a8a"]];
      for (const [x, l, h, mur, toit] of TOITS) {
        m.lueur(mur, 0.05).bloc(x, -Y + h / 2, 0.03, l, h / 2, 0.018, 0.006, { seg: 1 });
        m.lueur(toit, 0.05).plaque([[-l - 0.025, 0], [l + 0.025, 0], [l * 0.45, 0.12], [-l * 0.45, 0.12]], x, -Y + h, 0.036, 0.04, 0.008);
        m.bloc(x + l * 0.35, -Y + h + 0.12, 0.034, 0.022, 0.05, 0.016, 0.006, { seg: 1 });
        m.lueur("#ffe08a", 0.8);
        for (const k of [-0.45, 0.45]) m.boite(x + k * l, -Y + h * 0.62, 0.05, 0.022, 0.03, 0.003, 0);
      }
      // un chat sur le toit
      m.peindre("#3a3040").boule(0.08, -0.05, 0.05, 0.034, 0.045, 0.018, 10).boule(0.08, 0.005, 0.052, 0.026, 0.024, 0.018, 10);
      for (const s of [-1, 1]) m.plaque([[-0.011, 0], [0.011, 0], [0, 0.024]], 0.08 + s * 0.015, 0.018, 0.052, 0.012, 0.003);
      trait(m, [[0.03, -0.03], [0.07, -0.06], [0.1, -0.02], [0.085, 0.01]], 0.08, -0.03, 0.05, 0.0085, { seg: 5, pas: 4 });
      // le châssis et ses croisillons
      m.laque(bois);
      for (const s of [-1, 1]) {
        m.bloc(s * (X + 0.03), 0, 0.06, 0.06, Y + 0.08, 0.06, 0.03);
        m.bloc(0, s * (Y + 0.03), 0.06, X + 0.08, 0.06, 0.06, 0.03);
      }
      m.bloc(0, 0, 0.07, 0.03, Y, 0.032, 0.018).bloc(0, 0.12, 0.07, X, 0.026, 0.03, 0.018);
      m.or(or).boule(0.05, -0.12, 0.105, 0.02, 0.02, 0.016, 9).baton([0.05, -0.12, 0.115], [0.05, -0.18, 0.12], 0.012, 7);
      m.laque(bois).bloc(0, -Y - 0.1, 0.13, X + 0.17, 0.035, 0.13, 0.03, { seg: 3 });
      m.laque(nuance(bois, 0.88)).bloc(0, -Y - 0.16, 0.05, X + 0.08, 0.035, 0.045, 0.02);
      // un pot de géraniums sur le rebord
      m.peindre("#d8784a", { brille: 0.4 }).tour(0.3, -Y - 0.065, 0.15, [[0, 0], [0.045, 0], [0.062, 0.08], [0.072, 0.082], [0.072, 0.1], [0.055, 0.1], [0.05, 0.085]], 16);
      const R = hasard(8);
      for (let i = 0; i < 10; i++) m.tissu(i % 3 ? "#4f9f52" : "#357f48").boule(0.3 + (R() - 0.5) * 0.13, -Y + 0.05 + R() * 0.05, 0.15 + (R() - 0.5) * 0.09, 0.036, 0.028, 0.036, 7);
      for (let i = 0; i < 6; i++) m.laque(i % 2 ? "#ff5a6a" : "#ff8a9a").boule(0.3 + Math.cos(i * 2.2) * 0.055, -Y + 0.115 + (i % 3) * 0.018, 0.155 + Math.sin(i * 2.2) * 0.035, 0.026, 0.024, 0.026, 7);
      // la tringle, ses boules, les rideaux noués
      m.or(or).baton([-0.88, Y + 0.13, 0.19], [0.88, Y + 0.13, 0.19], 0.022, 10);
      for (const s of [-1, 1]) {
        m.or(or).boule(s * 0.9, Y + 0.13, 0.19, 0.045, 0.045, 0.045, 12).baton([s * 0.8, Y + 0.13, 0.0], [s * 0.8, Y + 0.13, 0.19], 0.018, 8);
        const noeud = -0.2;
        m.tissu(rideau);
        m.nappe((u, v) => {
          const y = Y + 0.12 - v * 1.42;
          const q = Math.abs(y - noeud);
          // large en haut, pincé au noeud, qui s'évase en bas
          const serre = y > noeud ? Math.min(1, Math.pow(q / 0.86, 0.75)) : Math.min(1, q / 0.55) * 0.34;
          const dedans = 0.7 - 0.44 * serre;
          const dehors = 0.84 + 0.02 * serre;
          const x = dedans + (dehors - dedans) * u;
          return [s * x, y, 0.19 + (0.018 + 0.022 * serre) * Math.sin(u * PI * 9) + 0.02 * (1 - serre)];
        }, 48, 13);
        m.or(or).poser(s * 0.772, noeud, 0.2, { rz: s * 0.25 }, () => void m.bloc(0, 0, 0, 0.09, 0.022, 0.048, 0.02));
        m.boule(s * 0.7, noeud - 0.03, 0.245, 0.022, 0.022, 0.022, 9).tube([[s * 0.7, noeud - 0.04, 0.245], [s * 0.695, noeud - 0.13, 0.25]], (u) => 0.012 + 0.016 * u, 8);
        for (let i = 0; i < 4; i++) m.poser(s * (0.3 + i * 0.165), Y + 0.13, 0.19, { rz: PI / 2 }, () => void m.anneau(0, 0, 0, 0.032, 0.009, { seg: 12, coupe: 5 }));
      }
    },
  },
  {
    id: "horloge",
    nom: "Coucou",
    rayon: "murs",
    pose: "mur",
    l: 0.8,
    p: 0.34,
    h: 1.3,
    couleurs: [["#a8653a", "#c8443a", "#fff3df", "#4f8f5b"], ["#2f6f78", "#f0b63a", "#fff3df", "#e8604a"], ["#fff0dc", "#d9707c", "#fffaf0", "#6fa88a"], ["#4a3a5a", "#e08aa4", "#fff3df", "#f0b63a"]],
    corps(m, [bois, toit, cadran, feuille]) {
      // le chalet
      m.bois(bois).plaque([[-0.25, -0.24], [0.25, -0.24], [0.25, 0.12], [0, 0.4], [-0.25, 0.12]], 0, 0.1, 0.11, 0.2, 0.025);
      m.bois(nuance(bois, 0.75)).bloc(0, -0.16, 0.11, 0.29, 0.03, 0.12, 0.02);
      // le toit et sa dentelle
      for (const s of [-1, 1]) {
        m.laque(toit).poser(s * 0.165, 0.372, 0.13, { rz: -s * 0.84 }, () => {
          m.bloc(0, 0, 0, 0.25, 0.03, 0.155, 0.025);
          for (let i = 0; i < 5; i++) m.boule(-0.19 + i * 0.095, -0.028, 0.14, 0.045, 0.035, 0.018, 10);
        });
      }
      m.or().boule(0, 0.565, 0.13, 0.045, 0.045, 0.045, 12);
      // le cadran
      m.laque(cadran);
      rond(m, 0, 0.03, 0.205, 0.155, 0.022, 0.008, 30);
      m.or();
      cercle(m, 0, 0.03, 0.222, 0.157, 0.017, { seg: 32, coupe: 7 });
      m.bois("#4a3022");
      for (let i = 0; i < 12; i++) {
        const t = (i / 12) * PI * 2;
        m.boule(Math.sin(t) * 0.122, 0.03 + Math.cos(t) * 0.122, 0.228, i % 3 ? 0.008 : 0.014, i % 3 ? 0.008 : 0.014, 0.004, 7);
      }
      // la porte de l'oiseau, volets ouverts
      m.peindre("#2f2028").plaque([[-0.058, -0.05], [0.058, -0.05], [0.058, 0.03], [0, 0.085], [-0.058, 0.03]], 0, 0.29, 0.212, 0.012, 0.004);
      for (const s of [-1, 1]) {
        m.laque(toit).poser(s * 0.066, 0.29, 0.22, { ry: s * 0.9 }, () => void m.bloc(s * 0.03, -0.008, 0, 0.03, 0.045, 0.009, 0.008, { seg: 1 }));
        // des feuilles sculptées sur les flancs
        m.bois(feuille);
        for (const [x, y, a] of [[0.27, -0.06, 0.5], [0.29, 0.06, 0.9], [0.24, -0.17, 0.1]]) m.poser(s * x, y, 0.2, { rz: -s * a }, () => void m.boule(0, 0.02, 0, 0.034, 0.07, 0.018, 9));
        // les chaînes et leurs pommes de pin
        m.or();
        const bas = s > 0 ? -0.5 : -0.38;
        for (let y = -0.2; y > bas; y -= 0.036) m.boule(s * 0.12, y, 0.1, 0.011, 0.015, 0.011, 6);
        m.bois(nuance(bois, 0.7)).boule(s * 0.12, bas - 0.07, 0.1, 0.045, 0.08, 0.045, 12);
        m.bois(nuance(bois, 0.95));
        for (let j = 0; j < 3; j++) for (let i = 0; i < 6; i++) m.boule(s * 0.12 + Math.cos(i * 1.047 + j * 0.5) * (0.042 - 0.007 * Math.abs(j - 1)), bas - 0.03 - j * 0.04, 0.1 + Math.sin(i * 1.047 + j * 0.5) * (0.042 - 0.007 * Math.abs(j - 1)), 0.017, 0.014, 0.017, 6);
      }
    },
    parties: [
      { id: "balancier", pivot: [0, -0.17, 0.13], faire: (m, [, , , feuille]) => (m.or().baton([0, 0, 0], [0, -0.23, 0], 0.011, 7), m.boule(0, -0.25, 0, 0.055, 0.055, 0.02, 16), void m.laque(feuille).etoile(0, -0.25, 0.02, 0.034, 0.012)), bouger: (e) => ({ rz: 0.3 * Math.sin(e.t * 3.1) }) },
      {
        // il sort toutes les douze secondes, très content de lui
        id: "oiseau",
        pivot: [0, 0.285, 0.15],
        faire(m) {
          m.bois("#8a5230").baton([0, -0.035, -0.02], [0, -0.035, 0.08], 0.011, 6);
          m.laque("#4aa0e0").boule(0, 0, 0.08, 0.04, 0.038, 0.048, 12).boule(0, 0.036, 0.105, 0.032, 0.03, 0.032, 12);
          m.laque("#fff3df").boule(0, -0.004, 0.102, 0.026, 0.026, 0.03, 9);
          m.laque("#f0a02a").boule(0, 0.03, 0.142, 0.011, 0.008, 0.018, 7).boule(0, 0.019, 0.138, 0.009, 0.005, 0.013, 6);
          m.laque("#1c1a22");
          for (const s of [-1, 1]) m.boule(s * 0.02, 0.044, 0.129, 0.007, 0.008, 0.006, 6);
          m.laque("#e8402c");
          for (const k of [-1, 0, 1]) m.boule(0, 0.068, 0.1 + k * 0.012, 0.007, 0.018 - Math.abs(k) * 0.004, 0.008, 6);
        },
        bouger: (e) => {
          const q = e.t % 12;
          const sorti = Math.min(1, q / 0.18) * Math.min(1, Math.max(0, (2.6 - q) / 0.2));
          return { z: -0.1 + 0.14 * sorti, rx: sorti * 0.28 * Math.max(0, Math.sin(q * 9)) };
        },
      },
      { id: "heures", pivot: [0, 0.03, 0.234], faire: (m) => void m.bois("#4a3022").bloc(0, 0.035, 0, 0.01, 0.045, 0.005, 0.004, { seg: 1 }).boule(0, 0.078, 0, 0.017, 0.017, 0.006, 8), bouger: () => ({ rz: heure().h }) },
      { id: "minutes", pivot: [0, 0.03, 0.243], faire: (m) => (m.bois("#4a3022").bloc(0, 0.05, 0, 0.007, 0.062, 0.004, 0.003, { seg: 1 }), void m.or().boule(0, 0, 0.002, 0.018, 0.018, 0.008, 10)), bouger: () => ({ rz: heure().mn }) },
    ],
  },
];

const CUISINE: readonly Meuble[] = [
  {
    id: "frigo",
    nom: "Frigo",
    rayon: "deco",
    pose: "sol",
    l: 0.94,
    p: 0.96,
    h: 1.86,
    geste: "manger",
    places: [{ x: 0.12, y: 0, z: 0.98, ry: PI }],
    couleurs: [["#7fc8c0", "#fff6e6", "#e8504a"], ["#f0605a", "#fff3e0", "#f0b63a"], ["#f6e3b0", "#fffaf0", "#3f8f98"], ["#f0a8be", "#fff6f8", "#6d5ab0"]],
    corps(m, [a, creme]) {
      // le caisson creux, bien rond, et le compartiment du haut
      for (const x of [-0.29, 0.29]) for (const z of [-0.24, 0.2]) {
        m.acier();
        fut(m, x, 0, z, 0.055, 0.1, 0.02, 14, 0.045);
      }
      m.laque(a);
      for (const s of [-1, 1]) m.bloc(s * 0.4, 0.79, -0.03, 0.055, 0.72, 0.33, 0.05, { seg: 3 });
      m.bloc(0, 0.115, -0.03, 0.44, 0.05, 0.33, 0.045, { seg: 2 });
      m.bloc(0, 0.82, -0.33, 0.4, 0.7, 0.035, 0.03, { seg: 1 });
      m.plaque(carton(0.455, 0.225, 0.17, 7), 0, 1.6, -0.035, 0.67, 0.06);
      m.bloc(0, 1.42, -0.03, 0.44, 0.06, 0.33, 0.03, { seg: 1 }).bloc(0, 1.375, 0.295, 0.44, 0.05, 0.035, 0.03, { seg: 2 });
      // la petite porte du freezer
      m.laque(a).plaque(carton(0.435, 0.205, 0.15, 7), 0, 1.6, 0.325, 0.05, 0.004);
      m.plaque(carton(0.43, 0.2, 0.146, 7), 0, 1.6, 0.352, 0.05, 0.03);
      m.acier();
      m.baton([-0.25, 1.51, 0.4], [0.25, 1.51, 0.4], 0.022, 10);
      for (const s of [-1, 1]) m.baton([s * 0.2, 1.51, 0.36], [s * 0.2, 1.51, 0.4], 0.018, 8);
      m.or().etoile(0, 1.635, 0.38, 0.06, 0.022);
      // l'intérieur : clair, deux clayettes, de quoi grignoter
      m.lueur(creme, 0.35).bloc(0, 0.78, -0.285, 0.35, 0.6, 0.012, 0.008, { seg: 1 });
      for (const s of [-1, 1]) m.lueur(creme, 0.2).bloc(s * 0.342, 0.78, -0.01, 0.012, 0.6, 0.28, 0.008, { seg: 1 });
      m.lueur(creme, 0.2).bloc(0, 0.172, -0.01, 0.35, 0.012, 0.28, 0.008, { seg: 1 });
      m.lueur("#fff4d0", 1).boule(0, 1.33, -0.05, 0.05, 0.035, 0.05, 10);
      m.acier();
      for (const y of [0.55, 0.92]) m.bloc(0, y, -0.02, 0.335, 0.014, 0.25, 0.01, { seg: 1 });
      // une bouteille de lait, un gâteau à la cerise, du fromage, des oeufs, une pastèque
      m.laque("#ffffff").tour(-0.23, 0.934, 0.03, [[0, 0], [0.062, 0], [0.068, 0.012], [0.068, 0.15], [0.034, 0.21], [0.034, 0.25], [0, 0.252]], 16);
      m.laque("#e8504a");
      fut(m, -0.23, 1.178, 0.03, 0.04, 0.03, 0.008, 14);
      m.laque("#8a5230");
      fut(m, 0.1, 0.934, 0.02, 0.15, 0.1, 0.02, 24);
      m.laque("#ffb0c4");
      fut(m, 0.1, 1.02, 0.02, 0.157, 0.04, 0.018, 24);
      for (let i = 0; i < 8; i++) m.boule(0.1 + Math.cos(i * 0.785) * 0.148, 1.015 - (i % 2) * 0.018, 0.02 + Math.sin(i * 0.785) * 0.148, 0.024, 0.036, 0.024, 7);
      m.laque("#ffffff").boule(0.1, 1.068, 0.02, 0.045, 0.024, 0.045, 10);
      m.laque("#d1203c").boule(0.1, 1.105, 0.02, 0.03, 0.03, 0.03, 10);
      m.laque("#ffc83a").poser(-0.16, 0.564, 0.07, { rx: -PI / 2 }, () => void m.plaque([[-0.12, -0.08], [0.13, 0], [-0.12, 0.08]], 0, 0, 0.045, 0.09, 0.012));
      m.laque("#e0a01a").boule(-0.2, 0.61, 0.142, 0.024, 0.024, 0.008, 8).boule(-0.13, 0.625, 0.12, 0.016, 0.016, 0.008, 7);
      m.tissu("#b8a890").bloc(0.17, 0.58, 0.05, 0.13, 0.022, 0.075, 0.012, { seg: 1 });
      for (let i = 0; i < 6; i++) m.laque(i === 2 ? "#e8c8a0" : "#fff3e0").boule(0.085 + (i % 3) * 0.085, 0.622, 0.018 + Math.floor(i / 3) * 0.066, 0.03, 0.038, 0.03, 9);
      m.laque("#3f9f4c").boule(-0.13, 0.31, 0.0, 0.15, 0.13, 0.14, 16);
      m.laque("#2f7a3a");
      for (let i = 0; i < 5; i++) m.poser(-0.13, 0.31, 0.0, { ry: i * 0.628 }, () => {
        const pts: P2[] = Array.from({ length: 9 }, (_, j) => [Math.cos((j / 8) * PI) * 0.148, Math.sin((j / 8) * PI) * 0.13]);
        trait(m, pts, 0, 0, 0, 0.009, { seg: 4, pas: 1 });
      });
      for (const [x, c] of [[0.13, "#e8504a"], [0.22, "#f0b63a"], [0.29, "#e8504a"]] as const) {
        m.laque(c);
        fut(m, x, 0.186, 0.05, 0.036, 0.13, 0.012, 12);
        m.acier();
        disque(m, x, 0.3175, 0.05, 0.028, 1, 10);
      }
      // le dos : la grille et le moteur
      m.peindre("#4a4650", { brille: 0.5 });
      for (let i = 0; i < 9; i++) m.bloc(0, 1.35 - i * 0.1, -0.372, 0.3, 0.012, 0.01, 0.008, { seg: 1 });
      for (const s of [-1, 1]) m.bloc(s * 0.24, 0.95, -0.385, 0.012, 0.46, 0.01, 0.008, { seg: 1 });
      m.bloc(0, 0.27, -0.36, 0.2, 0.1, 0.045, 0.03);
    },
    parties: [
      {
        id: "porte",
        pivot: [-0.425, 0.74, 0.31],
        faire(m, [a, creme, c]) {
          const x = 0.425;
          m.laque(a).bloc(x, 0, 0.03, 0.425, 0.6, 0.05, 0.05, { seg: 3 });
          m.laque(nuance(a, 0.88)).bloc(x, -0.44, 0.083, 0.33, 0.03, 0.01, 0.009, { seg: 1 }).bloc(x, -0.5, 0.083, 0.33, 0.014, 0.01, 0.009, { seg: 1 });
          m.peindre(creme, { brille: 0.4 }).bloc(x, 0, -0.022, 0.37, 0.55, 0.014, 0.012, { seg: 1 });
          // la grosse poignée chromée
          m.acier();
          trait(m, [[0.08, 0.4], [0.135, 0.38], [0.15, 0.28], [0.135, 0.16], [0.08, 0.14]], x + 0.33, 0, 0, 0.023, { ry: -PI / 2, seg: 9, pas: 4 });
          for (const y of [0.4, 0.14]) m.boule(x + 0.33, y, 0.083, 0.036, 0.036, 0.018, 12);
          // les aimants : un dessin de travers, une étoile, une banane, un coeur
          m.tissu("#ffffff").poser(x - 0.12, 0.2, 0.086, { rz: 0.09 }, () => {
            m.boite(0, 0, 0, 0.12, 0.15, 0.004, 0, "");
            m.laque("#ffc83a").boule(0.06, 0.085, 0.004, 0.026, 0.026, 0.004, 10);
            m.laque("#e8504a").boite(-0.03, -0.055, 0.004, 0.05, 0.035, 0.003, 0);
            m.laque("#4a7fd0").plaque([[-0.065, 0], [0.065, 0], [0, 0.055]], -0.03, -0.02, 0.005, 0.006, 0.002);
            m.laque("#5ab05a").boite(0, -0.115, 0.004, 0.105, 0.016, 0.003, 0);
          });
          m.laque(c).boule(x - 0.135, 0.34, 0.095, 0.026, 0.026, 0.015, 10);
          m.laque("#ffd23a").poser(x + 0.13, 0.31, 0.095, { rz: 0.3 }, () => void m.etoile(0, 0, 0, 0.055, 0.024));
          trait(m, [[-0.055, 0.02], [-0.03, -0.018], [0.01, -0.03], [0.055, -0.008]], x + 0.12, 0.07, 0.095, (u) => 0.008 + 0.016 * Math.sin(u * PI), { seg: 7, pas: 4 });
          m.laque(c);
          for (const s of [-1, 1]) m.poser(x - 0.05 + s * 0.017, -0.11, 0.092, { rz: -s * 0.65 }, () => void m.boule(0, 0, 0, 0.022, 0.04, 0.014, 10));
          m.laque("#6ab8f0").boule(x + 0.16, -0.14, 0.092, 0.034, 0.034, 0.016, 10);
          // les balconnets
          for (const y of [-0.3, 0.12]) m.laque(creme).bloc(x, y, -0.08, 0.32, 0.05, 0.05, 0.02, { seg: 1 });
          for (const [i, k] of ["#d1403c", "#ffc83a", "#5ab05a"].entries()) {
            m.laque(k);
            m.tour(x - 0.18 + i * 0.16, 0.13, -0.08, [[0.038, 0], [0.042, 0.1], [0.018, 0.15], [0.018, 0.19], [0, 0.192]], 12);
          }
          m.laque("#7a4a9a").tour(x + 0.1, -0.29, -0.08, [[0.045, 0], [0.047, 0.14], [0.018, 0.21], [0.02, 0.27], [0, 0.272]], 12);
        },
        bouger: (e) => {
          if (!e.occupe) return {};
          const k = Math.min(1, e.depuis * 2.6);
          return { ry: -1.85 * k * k * (3 - 2 * k) };
        },
      },
    ],
  },
  {
    id: "panier",
    nom: "Panier de compagnon",
    rayon: "deco",
    pose: "sol",
    l: 1.0,
    p: 0.89,
    h: 0.36,
    couleurs: [["#c8935a", "#d1503c", "#fff0d6"], ["#8a5a3a", "#3f8f98", "#ffe9b8"], ["#e8d0a8", "#e58aa6", "#fffaf0"], ["#6a5a7a", "#f0b63a", "#fff3df"]],
    corps(m, [osier, coussin, os]) {
      // l'osier tressé, une entrée plus basse devant
      const [RX, RZ] = [0.4, 0.33];
      const bas = (t: number) => 1 - 0.5 * Math.pow(Math.max(0, Math.sin(t)), 6);
      const N = 48;
      for (let j = 0; j < 5; j++) {
        const pts: P3[] = [];
        for (let i = 0; i <= N; i++) {
          const t = (i / N) * PI * 2;
          const k = 0.94 + j * 0.032 + 0.018 * (((i >> 1) + j) % 2 ? 1 : -1);
          pts.push([Math.cos(t) * RX * k, 0.035 + j * 0.05 * bas(t), Math.sin(t) * RZ * k]);
        }
        m.bois(j % 2 ? nuance(osier, 0.86) : osier).tube(pts, 0.032, 6);
      }
      const bord: P3[] = [];
      for (let i = 0; i <= N; i++) {
        const t = (i / N) * PI * 2;
        bord.push([Math.cos(t) * RX * 1.1, 0.035 + 0.25 * bas(t), Math.sin(t) * RZ * 1.1]);
      }
      m.bois(nuance(osier, 1.12)).tube(bord, 0.042, 9);
      m.bois(nuance(osier, 0.7));
      fut(m, 0, 0.005, 0, 0.32, 0.03, 0.01, 24);
      // le coussin, avec le creux de celui qui y dort
      m.tissu(coussin).nappe((u, v) => {
        const t = -u * PI * 2;
        const w = 1 - v;
        const r = Math.sin(Math.min(1, w) * PI * 0.5);
        return [Math.cos(t) * r * 0.37, 0.07 + 0.11 * Math.pow(Math.max(0, 1 - Math.pow(w, 4)), 0.6) - 0.055 * Math.exp(-w * w * 5) + 0.008 * Math.cos(t * 6) * w, Math.sin(t) * r * 0.3];
      }, 40, 12);
      // une patte brodée au milieu
      m.tissu(os).boule(0, 0.128, 0.02, 0.055, 0.012, 0.045, 10);
      for (const [x, z] of [[-0.062, -0.035], [-0.022, -0.065], [0.022, -0.065], [0.062, -0.035]]) m.boule(x, 0.132, z, 0.02, 0.011, 0.024, 8);
      // une balle, et l'os, tout baveux
      m.laque("#c8e03a").boule(0.4, 0.055, 0.33, 0.055, 0.055, 0.055, 14);
      m.tissu("#ffffff").poser(0.4, 0.055, 0.33, { rx: 0.5, rz: 0.4 }, () => void m.anneau(0, 0, 0, 0.0535, 0.006, { seg: 20, coupe: 5 }));
      m.laque(os).poser(-0.33, 0.034, 0.36, { ry: 0.35 }, () => {
        m.baton([-0.075, 0, 0], [0.075, 0, 0], 0.024, 9);
        for (const s of [-1, 1]) for (const t of [-1, 1]) m.boule(s * 0.09, 0.002, t * 0.025, 0.032, 0.032, 0.032, 9);
      });
    },
  },
  {
    id: "bonbons",
    nom: "Distributeur de bonbons",
    rayon: "deco",
    pose: "sol",
    l: 0.62,
    p: 0.66,
    h: 1.5,
    geste: "manger",
    places: [{ x: 0, y: 0, z: 0.68, ry: PI }],
    couleurs: [["#d8303c", "#fff3df"], ["#2f8f98", "#ffe08a"], ["#f0b63a", "#d1503c"], ["#e58ab0", "#fff6f8"]],
    corps(m, [a, b]) {
      // le pied de fonte, l'anneau pour les petits
      m.laque(a).tour(0, 0, 0, [[0, 0], [0.24, 0], [0.26, 0.018], [0.25, 0.05], [0.13, 0.09], [0.06, 0.14], [0.05, 0.2], [0.05, 0.42], [0.075, 0.46], [0.15, 0.5]], 30);
      m.or().anneau(0, 0.063, 0, 0.222, 0.018, { seg: 36, coupe: 7 }).anneau(0, 0.31, 0, 0.055, 0.02, { seg: 18, coupe: 7 });
      // le socle : évasé, la molette, la trappe
      m.laque(a).tour(0, 0.49, 0, [[0.1, 0], [0.215, 0.0], [0.228, 0.02], [0.2, 0.1], [0.178, 0.25], [0.18, 0.29], [0.2, 0.31], [0.19, 0.325], [0.1, 0.33]], 32);
      m.or().anneau(0, 0.505, 0, 0.226, 0.016, { seg: 32, coupe: 6 }).anneau(0, 0.808, 0, 0.196, 0.018, { seg: 32, coupe: 7 });
      m.laque(b).poser(0, 0.655, 0.175, { rx: -0.13 }, () => void m.plaque(carton(0.095, 0.1, 0.03), 0, 0, 0, 0.035, 0.012));
      m.poser(0, 0.69, 0.198, { rx: -0.13 }, () => {
        m.or();
        rond(m, 0, 0, 0, 0.05, 0.02, 0.006, 20);
        m.poser(0, 0, 0.028, { rz: 0.5 }, () => void m.bloc(0, 0, 0, 0.056, 0.014, 0.014, 0.012, { seg: 1 }));
      });
      m.acier().poser(0, 0.59, 0.212, { rx: -0.3 }, () => void m.bloc(0, 0, 0, 0.05, 0.034, 0.014, 0.012, { seg: 1 }));
      m.peindre("#2a2028").boite(0, 0.735, 0.195, 0.022, 0.005, 0.004, 0);
      // les billes : une peau de billes serrées, un dôme inégal
      const C = ["#e8303c", "#ffc83a", "#3fb95a", "#3f8fe8", "#ff7ab8", "#ff8a2a", "#ffffff", "#9a5ae0"];
      const R = hasard(19);
      const [cy, RB] = [1.07, 0.222];
      for (let i = 0; i < 108; i++) {
        const y = 1 - (2 * (i + 0.5)) / 108;
        if (y > 0.36) continue;
        const r = Math.sqrt(1 - y * y);
        m.laque(C[Math.floor(R() * C.length)]).boule(Math.cos(i * 2.4) * r * RB, cy + y * RB, Math.sin(i * 2.4) * r * RB, 0.041, 0.041, 0.041, 7);
      }
      for (let i = 0; i < 20; i++) {
        const q = Math.sqrt((i + 0.4) / 20) * 0.19;
        m.laque(C[Math.floor(R() * C.length)]).boule(Math.cos(i * 2.4) * q, cy + 0.075 + 0.045 * (1 - q / 0.19) + R() * 0.022, Math.sin(i * 2.4) * q, 0.042, 0.042, 0.042, 8);
      }
      // le chapeau
      m.laque(a).tour(0, 1.31, 0, [[0.13, -0.008], [0.145, 0.004], [0.145, 0.03], [0.11, 0.06], [0.04, 0.082], [0, 0.085]], 28);
      m.or().anneau(0, 1.325, 0, 0.145, 0.013, { seg: 28, coupe: 6 }).boule(0, 1.42, 0, 0.036, 0.036, 0.036, 12);
      // celle qui s'est échappée
      m.laque("#3f8fe8").boule(0.2, 0.04, 0.24, 0.041, 0.041, 0.041, 12);
    },
    verre(m) {
      m.peindre("#e6f6ff", { brille: 1, ao: 0.22 }).boule(0, 1.07, 0, 0.275, 0.268, 0.275, 30);
    },
  },
];

export const SALON: readonly Meuble[] = [...TABLES, ...ASSISES, ...RANGEMENTS, ...JEUX, ...LUMIERES, ...LUMIERES_2, ...PETITS, ...TAPIS, ...MURS_DECO, ...CUISINE];
