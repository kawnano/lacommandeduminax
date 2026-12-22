/**
 * Les formes du Poids lourd, façonnées au chargement (aucun fichier) : tout est arrondi, comme des jouets. Le ring, ses poteaux,
 * les gradins et leur public, la chaise, la banane, le poulet, la ceinture. Et le peu de matrices qu'il faut pour les poser.
 */
import { SOL, TUILE } from "@/lib/poids-lourd/regles";

export type Mat = Float32Array;
export type Vec = readonly number[];
export type Forme = { v: Float32Array; idx: Uint32Array };
export const hex = (h: string): number[] => {
  const n = parseInt(h.slice(1), 16);
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
};

// --- Petites matrices (colonnes) ---
export const mul = (a: Mat, b: Mat): Mat => {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let l = 0; l < 4; l++) o[c * 4 + l] = a[l] * b[c * 4] + a[4 + l] * b[c * 4 + 1] + a[8 + l] * b[c * 4 + 2] + a[12 + l] * b[c * 4 + 3];
  return o;
};
export const translation = (x: number, y: number, z: number): Mat => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]);
export const echelle = (x: number, y: number, z: number): Mat => new Float32Array([x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1]);
export const tourY = (a: number): Mat => {
  const c = Math.cos(a),
    s = Math.sin(a);
  return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]);
};
export const tourX = (a: number): Mat => {
  const c = Math.cos(a),
    s = Math.sin(a);
  return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]);
};
export const tourZ = (a: number): Mat => {
  const c = Math.cos(a),
    s = Math.sin(a);
  return new Float32Array([c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
};
export const suite = (...m: Mat[]) => m.reduce(mul);
export const ID = translation(0, 0, 0);
const norme = (a: Vec): number[] => {
  const l = Math.hypot(...a) || 1;
  return a.map((x) => x / l);
};
export const vec = (a: Vec, b: Vec): number[] => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

// --- Fabrique de formes en jouet : tout est arrondi ---
function atelier() {
  const v: number[] = [],
    idx: number[] = [];
  const point = (M: Mat, p: Vec, n: Vec, c: Vec): number => {
    const x = M[0] * p[0] + M[4] * p[1] + M[8] * p[2] + M[12],
      y = M[1] * p[0] + M[5] * p[1] + M[9] * p[2] + M[13],
      z = M[2] * p[0] + M[6] * p[1] + M[10] * p[2] + M[14];
    const q = norme([M[0] * n[0] + M[4] * n[1] + M[8] * n[2], M[1] * n[0] + M[5] * n[1] + M[9] * n[2], M[2] * n[0] + M[6] * n[1] + M[10] * n[2]]);
    v.push(x, y, z, q[0], q[1], q[2], c[0], c[1], c[2]);
    return v.length / 9 - 1;
  };
  const grille = (a: number, b: number, f: (u: number, w: number) => number) => {
    const g: number[] = [];
    for (let i = 0; i <= a; i++) for (let j = 0; j <= b; j++) g.push(f(i / a, j / b));
    for (let i = 0; i < a; i++)
      for (let j = 0; j < b; j++) {
        const k = i * (b + 1) + j;
        idx.push(g[k], g[k + b + 1], g[k + 1], g[k + 1], g[k + b + 1], g[k + b + 2]);
      }
  };
  const F = {
    boule(M: Mat, rx: number, ry: number, rz: number, c: Vec, a = 12, b = 8) {
      grille(a, b, (u, w) => {
        const t = u * 2 * Math.PI,
          f = w * Math.PI,
          n = [Math.sin(f) * Math.cos(t), Math.cos(f), Math.sin(f) * Math.sin(t)];
        return point(M, [n[0] * rx, n[1] * ry, n[2] * rz], [n[0] / rx, n[1] / ry, n[2] / rz], c);
      });
      return F;
    },
    boite(M: Mat, w: number, h: number, d: number, r: number, c: Vec, seg = 2) {
      const e = [w / 2 - r, h / 2 - r, d / 2 - r];
      // Sur chaque face, une grille serrée près des bords : le cube est gonflé puis arrondi.
      const t: number[] = [];
      for (let i = 0; i <= seg; i++) t.push(-1 + i / seg);
      const g = [...t.map((x) => [-1, x]), ...t.map((x) => [1, x + 1])];
      for (const [ax, s] of [
        [0, 1],
        [0, -1],
        [1, 1],
        [1, -1],
        [2, 1],
        [2, -1],
      ]) {
        const b1 = (ax + 1) % 3,
          b2 = (ax + 2) % 3,
          id: number[] = [];
        for (const [c1, a1] of g)
          for (const [c2, a2] of g) {
            const n = [0, 0, 0];
            n[ax] = s;
            n[b1] = Math.tan((a1 * Math.PI) / 4);
            n[b2] = Math.tan((a2 * Math.PI) / 4);
            const q = norme(n),
              p = [0, 0, 0];
            p[ax] = s * e[ax] + q[ax] * r;
            p[b1] = c1 * e[b1] + q[b1] * r;
            p[b2] = c2 * e[b2] + q[b2] * r;
            id.push(point(M, p, q, c));
          }
        const m = g.length;
        for (let i = 0; i < m - 1; i++)
          for (let j = 0; j < m - 1; j++) {
            const k = i * m + j;
            if (s > 0) idx.push(id[k], id[k + m], id[k + 1], id[k + 1], id[k + m], id[k + m + 1]);
            else idx.push(id[k], id[k + 1], id[k + m], id[k + 1], id[k + m + 1], id[k + m]);
          }
      }
      return F;
    },
    /** Un tube qui suit des points, bouts arrondis, rayon variable. */
    tube(M: Mat, pts: Vec[], r: number | ((u: number) => number), c: Vec, cotes = 8) {
      const n = pts.length,
        ray = (i: number) => (typeof r === "function" ? r(i / (n - 1)) : r);
      const cadre = pts.map((p, i) => {
        const t = norme([0, 1, 2].map((k) => pts[Math.min(n - 1, i + 1)][k] - pts[Math.max(0, i - 1)][k])),
          h = Math.abs(t[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0],
          a = norme(vec(t, h));
        return [a, vec(a, t), t];
      });
      grille(n - 1, cotes, (u, w) => {
        const i = Math.round(u * (n - 1)),
          t = w * 2 * Math.PI,
          [a, b] = cadre[i],
          q = [0, 1, 2].map((k) => a[k] * Math.cos(t) + b[k] * Math.sin(t)),
          ri = ray(i);
        return point(
          M,
          [0, 1, 2].map((k) => pts[i][k] + q[k] * ri),
          q,
          c,
        );
      });
      for (const i of [0, n - 1]) F.boule(mul(M, translation(pts[i][0], pts[i][1], pts[i][2])), ray(i), ray(i), ray(i), c, cotes, 6);
      return F;
    },
    couronne(M: Mat, r0: number, r1: number, y: number, c: Vec, n = 48, y1 = y) {
      grille(n, 1, (u, w) => {
        const t = -u * 2 * Math.PI,
          r = r0 + (r1 - r0) * w;
        return point(M, [Math.cos(t) * r, y + (y1 - y) * w, Math.sin(t) * r], [0, 1, 0], c);
      });
      return F;
    },
    facette(M: Mat, pts: Vec[], c: Vec) {
      const n = [0, 1, 0],
        k = pts.map((p) => point(M, p, n, c));
      for (let i = 1; i < k.length - 1; i++) idx.push(k[0], k[i], k[i + 1]);
      return F;
    },
    fin: (): Forme => ({ v: new Float32Array(v), idx: new Uint32Array(idx) }),
  };
  return F;
}

// --- Les objets et le décor, en formes simples ---
export const P = {
  rouge: hex("#e23a28"),
  jaune: hex("#ffcf33"),
  blanc: hex("#fff4e0"),
  prune: hex("#3a1440"),
  nuit: hex("#220b2a"),
  acier: hex("#b9c2cf"),
  turquoise: hex("#3fb8ad"),
  brun: hex("#c5743a"),
  os: hex("#fff1dc"),
  encre: hex("#2b0f2e"),
};
export const formes = {
  tuile: () =>
    atelier()
      .boite(translation(0, -0.65, 0), TUILE - 0.006, 1.3, TUILE - 0.006, 0.03, P.blanc, 1)
      .fin(),
  poteau: () =>
    atelier()
      .tube(
        ID,
        [
          [0, -1.3, 0],
          [0, 0, 0],
          [0, 1.5, 0],
        ],
        0.085,
        P.acier,
        10,
      )
      .boite(translation(0, 0.8, 0), 0.32, 1.12, 0.32, 0.12, P.rouge, 3)
      .boule(translation(0, 1.6, 0), 0.15, 0.15, 0.15, P.jaune)
      .fin(),
  chaise: () => {
    const f = atelier(),
      a = P.acier,
      r = hex("#3c6fe0");
    for (const s of [-1, 1])
      f.tube(
        ID,
        [
          [s * 0.27, 0, 0.26],
          [s * 0.27, 0.45, -0.08],
          [s * 0.27, 1.05, -0.26],
        ],
        0.035,
        a,
        7,
      ).tube(
        ID,
        [
          [s * 0.23, 0, -0.28],
          [s * 0.23, 0.46, 0.2],
        ],
        0.035,
        a,
        7,
      );
    return f
      .boite(translation(0, 0.48, 0.04), 0.54, 0.09, 0.46, 0.04, r)
      .boite(mul(translation(0, 0.88, -0.21), tourX(-0.28)), 0.56, 0.32, 0.08, 0.035, r)
      .fin();
  },
  banane: () => {
    const f = atelier(),
      j = hex("#ffd83a");
    f.boule(translation(0, 0.13, 0), 0.13, 0.13, 0.13, j).tube(
      ID,
      [
        [0, 0.2, 0],
        [0.02, 0.34, 0],
      ],
      0.045,
      hex("#7a5a1c"),
      7,
    );
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2 + 0.4,
        c = Math.cos(a),
        s = Math.sin(a);
      f.tube(
        ID,
        [0, 0.35, 0.7, 1].map((u) => [c * (0.06 + 0.42 * u), 0.17 - 0.13 * u * u + 0.05 * Math.sin(u * 3), s * (0.06 + 0.42 * u)]),
        (u) => 0.1 * (1 - u * 0.65),
        k % 2 ? j : hex("#ffe880"),
        8,
      );
    }
    return f.fin();
  },
  poulet: () =>
    atelier()
      .boule(mul(translation(0, 0.3, 0), tourX(0.2)), 0.28, 0.24, 0.36, P.brun, 16, 12)
      .tube(
        ID,
        [
          [0.18, 0.28, 0.16],
          [0.24, 0.42, 0.38],
        ],
        (u) => 0.15 - 0.06 * u,
        hex("#b8652e"),
        9,
      )
      .tube(
        ID,
        [
          [-0.18, 0.28, 0.16],
          [-0.24, 0.42, 0.38],
        ],
        (u) => 0.15 - 0.06 * u,
        hex("#b8652e"),
        9,
      )
      .tube(
        ID,
        [
          [0.24, 0.42, 0.4],
          [0.27, 0.5, 0.52],
        ],
        0.045,
        P.os,
        7,
      )
      .tube(
        ID,
        [
          [-0.24, 0.42, 0.4],
          [-0.27, 0.5, 0.52],
        ],
        0.045,
        P.os,
        7,
      )
      .boule(translation(0.28, 0.3, -0.05), 0.09, 0.14, 0.18, hex("#b8652e"))
      .boule(translation(-0.28, 0.3, -0.05), 0.09, 0.14, 0.18, hex("#b8652e"))
      .boite(translation(0, 0.04, 0.05), 0.75, 0.06, 0.95, 0.03, P.blanc)
      .fin(),
  ceinture: () => {
    const f = atelier(),
      pts: number[][] = [];
    for (let k = 0; k <= 24; k++) {
      const a = -2.2 + (k / 24) * 4.4;
      pts.push([Math.sin(a) * 0.62, 0, Math.cos(a) * 0.4 - 0.1]);
    }
    for (const y of [-0.09, 0, 0.09]) f.tube(translation(0, y, 0), pts, 0.065, P.encre, 7);
    return f
      .boule(translation(0, 0, 0.36), 0.32, 0.25, 0.07, P.jaune, 20, 12)
      .boule(translation(0, 0, 0.41), 0.17, 0.14, 0.05, P.rouge, 16, 10)
      .boule(translation(0.42, 0, 0.23), 0.13, 0.13, 0.07, P.jaune)
      .boule(translation(-0.42, 0, 0.23), 0.13, 0.13, 0.07, P.jaune)
      .fin();
  },
  cercle: () => atelier().couronne(ID, 0.8, 1, 0, [1, 1, 1], 40).fin(),
  fleche: () =>
    atelier()
      .facette(
        ID,
        [
          [-0.16, 0, 0],
          [-0.16, 0, 0.7],
          [0.16, 0, 0.7],
          [0.16, 0, 0],
        ],
        [1, 1, 1],
      )
      .facette(
        ID,
        [
          [-0.36, 0, 0.66],
          [0, 0, 1],
          [0.36, 0, 0.66],
        ],
        [1, 1, 1],
      )
      .fin(),
  pointe: () =>
    atelier()
      .tube(
        ID,
        [
          [0, 0, 0],
          [0, 0.34, 0],
        ],
        (u) => 0.02 + u * 0.2,
        P.jaune,
        10,
      )
      .fin(),
  faisceau: () =>
    atelier()
      .tube(
        ID,
        [
          [0, 0, 0],
          [0, -1, 0],
        ],
        (u) => 0.02 + u * 0.24,
        [1, 1, 1],
        20,
      )
      .fin(),
  salle: () => {
    const f = atelier();
    f.couronne(ID, 0, 30, SOL, hex("#54244f"), 64);
    for (let i = 0; i < 7; i++)
      f.couronne(ID, 9.3 + i * 1.15, 9.3 + (i + 1) * 1.15, SOL + 0.15 + i * 0.42, P.nuit, 48).couronne(
        ID,
        9.3 + i * 1.15,
        9.3 + i * 1.15,
        SOL - 0.27 + i * 0.42,
        P.nuit,
        48,
        SOL + 0.15 + i * 0.42,
      );
    for (let k = 0; k < 36; k++) {
      const a = (k / 36) * 2 * Math.PI;
      f.boite(suite(tourY(a), translation(0, SOL + 0.42, 8.75)), 1.42, 0.84, 0.16, 0.07, k % 3 === 0 ? P.jaune : k % 3 === 1 ? P.rouge : P.turquoise, 1);
    }
    return f.fin();
  },
  /** Le portique des projecteurs : montré seulement quand la caméra descend, sinon il barrerait le ring. */
  portique: () => {
    const f = atelier();
    for (const s of [-1, 1])
      f.tube(
        ID,
        [
          [s * 7, 7.4, -7],
          [s * 7, 7.4, 7],
        ],
        0.1,
        hex("#6b4a72"),
        6,
      ).tube(
        ID,
        [
          [-7, 7.4, s * 7],
          [7, 7.4, s * 7],
        ],
        0.1,
        hex("#6b4a72"),
        6,
      );
    return f.fin();
  },
  spectateur: () => {
    // rouge > .5 : peau ; bleu > .95 : bras (levés quand le public s'excite)
    const f = atelier(),
      corps = [0, 0, 0],
      peau = [1, 0, 0],
      bras = [0, 0, 1];
    f.boule(translation(0, 0.42, 0), 0.32, 0.46, 0.25, corps, 9, 6).boule(translation(0, 1.05, 0), 0.25, 0.26, 0.25, peau, 10, 7);
    for (const s of [-1, 1]) f.boule(mul(translation(s * 0.38, 0.95, 0.04), tourZ(-s * 0.25)), 0.075, 0.36, 0.075, bras, 5, 4);
    return f.fin();
  },
};
