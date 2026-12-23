/**
 * Les masques du bal, en vraie 3D (aucun fichier). Chacun est moulé sur le visage de sa figurine : on relève le relief du modèle
 * autour des yeux, on le lisse, et le masque suit cette surface à deux doigts de la peau. Galon doré, plumes, pierre.
 * Une figurine nouvelle demande une ligne dans `VISAGES`. Posé sur la tête par `matriceTete` (figurines-perspective.ts).
 */
import type { Releve } from "@/components/jeux/figurines-perspective";
import type { Modele } from "@/components/jeux/figurines3d";
import { hex, mul, translation, type Mat, type Vec } from "@/components/jeux/matrices";
import type { IdBal } from "@/lib/bal-masque/regles";
import { atelier, type Forme } from "./formes";

/** Du repère de la tête (docs/design/comptoir/figurines/*.glsl) au fichier .corps : (p * s + t - centre) / k. */
const K = 0.8 / 0.9;
const CY = 1.15 / 0.9;

type FormeMasque = "loup" | "pointu" | "felin" | "papillon" | "eclair";
type Visage = {
  /** L'échelle et le décalage de la tête dans la sculpture. */
  s?: number;
  y?: number;
  z?: number;
  /** Les yeux : écart au milieu, hauteur. */
  oeil: readonly [number, number];
  forme: FormeMasque;
  large?: number;
  haut: string;
  bas: string;
  plumes: readonly string[];
  /** De quel côté partent les plumes. */
  cote: 1 | -1;
};
const VISAGES: Record<IdBal, Visage> = {
  nain: { s: 0.81, y: -0.2541, oeil: [0.17, 1.37], forme: "loup", haut: "#2f66d0", bas: "#1c3f8f", plumes: ["#f6d26b", "#ffffff"], cote: 1 },
  gobelin: { oeil: [0.18, 1.35], forme: "pointu", haut: "#8a3bd1", bas: "#5a1f96", plumes: ["#f08bc0", "#8a3bd1", "#f6d26b"], cote: -1 },
  chat: { oeil: [0.175, 1.375], forme: "felin", haut: "#f0a020", bas: "#b86a08", plumes: [], cote: 1 },
  parrain: { oeil: [0.18, 1.385], forme: "loup", haut: "#26222e", bas: "#0e0c14", plumes: ["#f4efe6"], cote: 1 },
  randonneur: { oeil: [0.18, 1.4], forme: "papillon", haut: "#1f9c74", bas: "#0f6248", plumes: ["#a8e05f", "#1f9c74"], cote: -1 },
  coureur: { oeil: [0.175, 1.47], forme: "eclair", haut: "#f4c81e", bas: "#c08a06", plumes: [], cote: 1 },
  gorille: { s: 0.84, y: 0.252, z: 0.2016, oeil: [0.135, 1.355], forme: "pointu", large: 0.86, haut: "#e8562a", bas: "#a3300f", plumes: ["#ffb347"], cote: 1 },
  ours: { oeil: [0.17, 1.46], forme: "papillon", haut: "#f2ead9", bas: "#c9b48c", plumes: ["#e2547f", "#f7b6c8"], cote: 1 },
  durag: { oeil: [0.18, 1.415], forme: "loup", haut: "#22b3c9", bas: "#0f7385", plumes: ["#ffffff", "#22b3c9"], cote: -1 },
};

type P2 = readonly [number, number];
/** Le demi-contour de chaque forme, du milieu du front au nez, autour du milieu des yeux. */
const FORMES: Record<FormeMasque, readonly P2[]> = {
  loup: [[0, 0.085], [0.09, 0.128], [0.21, 0.148], [0.33, 0.165], [0.41, 0.2], [0.405, 0.09], [0.365, -0.02], [0.28, -0.09], [0.17, -0.108], [0.085, -0.075], [0.04, -0.03], [0, -0.022]],
  pointu: [[0, 0.16], [0.07, 0.125], [0.2, 0.15], [0.32, 0.215], [0.43, 0.27], [0.4, 0.1], [0.37, -0.02], [0.29, -0.105], [0.17, -0.105], [0.09, -0.08], [0.045, -0.035], [0, -0.025]],
  felin: [[0, 0.09], [0.08, 0.115], [0.15, 0.15], [0.23, 0.26], [0.32, 0.17], [0.42, 0.1], [0.39, 0], [0.3, -0.085], [0.18, -0.115], [0.09, -0.085], [0.045, -0.035], [0, -0.025]],
  papillon: [[0, 0.06], [0.06, 0.12], [0.18, 0.18], [0.31, 0.21], [0.41, 0.17], [0.38, 0.055], [0.37, -0.05], [0.31, -0.13], [0.2, -0.13], [0.1, -0.085], [0.045, -0.03], [0, -0.022]],
  eclair: [[0, 0.075], [0.1, 0.12], [0.2, 0.125], [0.31, 0.135], [0.44, 0.16], [0.4, 0.06], [0.42, 0.005], [0.33, -0.045], [0.25, -0.1], [0.14, -0.1], [0.05, -0.04], [0, -0.025]],
};

const borne = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

/** Une courbe lisse et fermée par ses points (Catmull-Rom), `n` points entre deux. */
function lisser(pts: readonly P2[], n: number): P2[] {
  const o: P2[] = [];
  const N = pts.length;
  for (let i = 0; i < N; i++) {
    const [a, b, c, d] = [pts[(i + N - 1) % N], pts[i], pts[(i + 1) % N], pts[(i + 2) % N]];
    for (let k = 0; k < n; k++) {
      const t = k / n;
      const q = (j: 0 | 1) => 0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t);
      o.push([q(0), q(1)]);
    }
  }
  return o;
}

/** Distance signée à un contour fermé : positive dedans. */
function dedans(contour: readonly P2[], x: number, y: number): number {
  let d = 1e9;
  let s = -1;
  for (let i = 0, j = contour.length - 1; i < contour.length; j = i++) {
    const ax = contour[j][0];
    const ay = contour[j][1];
    const bx = contour[i][0];
    const by = contour[i][1];
    const ex = bx - ax;
    const ey = by - ay;
    const t = borne(((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey || 1), 0, 1);
    const dx = x - ax - ex * t;
    const dy = y - ay - ey * t;
    d = Math.min(d, dx * dx + dy * dy);
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) s = -s;
  }
  return Math.sqrt(d) * s;
}

/** Le relief du visage, lissé : rend z(x, y) dans le repère de la tête, autour du milieu des yeux. */
function relief({ points, indices }: Releve, modele: Modele, v: Visage): (x: number, y: number) => number {
  const { s = 1, y: ty = 0, z: tz = 0 } = v;
  const e = modele.echelle * K;
  const X0 = -0.56;
  const Y0 = -0.24;
  const PAS = 0.014;
  const NX = 81;
  const NY = 46;
  const brut = new Float32Array(NX * NY).fill(-9);
  const lire = (i: number) => [(points[i * 4] * e) / s, (points[i * 4 + 1] * e + CY - ty) / s - v.oeil[1], (points[i * 4 + 2] * e - tz) / s];
  for (let t = 0; t < indices.length; t += 3) {
    const a = lire(indices[t]);
    const b = lire(indices[t + 1]);
    const c = lire(indices[t + 2]);
    if (Math.max(a[2], b[2], c[2]) < 0) continue; // derrière la tête
    const x0 = Math.max(0, Math.ceil((Math.min(a[0], b[0], c[0]) - X0) / PAS));
    const x1 = Math.min(NX - 1, Math.floor((Math.max(a[0], b[0], c[0]) - X0) / PAS));
    const y0 = Math.max(0, Math.ceil((Math.min(a[1], b[1], c[1]) - Y0) / PAS));
    const y1 = Math.min(NY - 1, Math.floor((Math.max(a[1], b[1], c[1]) - Y0) / PAS));
    const den = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    if (Math.abs(den) < 1e-9) continue;
    for (let j = y0; j <= y1; j++)
      for (let i = x0; i <= x1; i++) {
        const x = X0 + i * PAS;
        const y = Y0 + j * PAS;
        const u = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / den;
        const w = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / den;
        if (u < 0 || w < 0 || u + w > 1) continue;
        brut[j * NX + i] = Math.max(brut[j * NX + i], u * a[2] + w * b[2] + (1 - u - w) * c[2]);
      }
  }
  // Au-delà de la joue, la tête tourne : on continue l'arrondi au lieu de tomber dans le vide.
  const borde = brut.map((z, n) => {
    const x = X0 + (n % NX) * PAS;
    const y = Y0 + Math.floor(n / NX) * PAS;
    const f = 0.44 - 1.15 * x * x - 0.35 * y * y;
    return borne(z, f - 0.13, f + 0.16);
  });
  const lu = (g: Float32Array, i: number, j: number) => g[borne(j, 0, NY - 1) * NX + borne(i, 0, NX - 1)];
  // Quatre passages sur toute la grille par visage : boucles plates et poids calculés une fois, sinon le téléphone se fige.
  const passe = (g: Float32Array, r: number, f: (cases: Int32Array) => number) => {
    const o = new Float32Array(g.length);
    const cases = new Int32Array((2 * r + 1) ** 2);
    for (let j = 0; j < NY; j++)
      for (let i = 0; i < NX; i++) {
        let k = 0;
        for (let b = -r; b <= r; b++) {
          const rang = borne(j + b, 0, NY - 1) * NX;
          for (let a = -r; a <= r; a++) cases[k++] = rang + borne(i + a, 0, NX - 1);
        }
        o[j * NX + i] = f(cases);
      }
    return o;
  };
  /** Une valeur par voisin, dans l'ordre des cases de `passe`. */
  const noyau = (r: number, f: (d2: number) => number) =>
    Float64Array.from({ length: (2 * r + 1) ** 2 }, (_, k) => f(((k % (2 * r + 1)) - r) ** 2 + (Math.floor(k / (2 * r + 1)) - r) ** 2));
  const gonfler = (g: Float32Array, r: number) => {
    const pris = noyau(r, (d2) => (d2 <= r * r + 1 ? 1 : 0));
    return passe(g, r, (cases) => {
      let m = -9;
      for (let k = 0; k < cases.length; k++) if (pris[k] && g[cases[k]] > m) m = g[cases[k]];
      return m;
    });
  };
  const flouter = (g: Float32Array, r: number) => {
    const poids = noyau(r, (d2) => Math.exp((-2 * d2) / (r * r)));
    const n = poids.reduce((x, p) => x + p, 0);
    return passe(g, r, (cases) => {
      let m = 0;
      for (let k = 0; k < cases.length; k++) m += poids[k] * g[cases[k]];
      return m / n;
    });
  };
  const large = flouter(gonfler(borde, 2), 4);
  const pres = flouter(gonfler(borde, 1), 1);
  const h = flouter(large.map((z, n) => Math.max(z + 0.012, pres[n] + 0.01)), 2);
  return (x, y) => {
    const a = borne((x - X0) / PAS, 0, NX - 1.001);
    const b = borne((y - Y0) / PAS, 0, NY - 1.001);
    const i = Math.floor(a);
    const j = Math.floor(b);
    const u = a - i;
    const w = b - j;
    return (lu(h, i, j) * (1 - u) + lu(h, i + 1, j) * u) * (1 - w) + (lu(h, i, j + 1) * (1 - u) + lu(h, i + 1, j + 1) * u) * w;
  };
}

const OR = hex("#f0bf4a");

/** Le relief d'un visage, relevé une fois : on peut y coudre un masque d'une autre couleur. */
export type Moule = (x: number, y: number) => number;
export const mouler = (id: IdBal, modele: Modele, releve: Releve): Moule => relief(releve, modele, VISAGES[id]);

const foncer = (c: string) => hex(c).map((x) => x * 0.5);
/** Celui de l'ordinateur, quand les autres masques disent qui joue : gris, il ne ressemble à aucun joueur. */
const GRIS = { haut: "#6b6472", plumes: ["#a49cab", "#7d7685"] };

/**
 * La forme du masque, dans le repère du fichier .corps. `couleur` : celle du joueur ; null : l'ordinateur en salon ; sans rien,
 * les couleurs de la figurine.
 */
export function coudreMasque(id: IdBal, z: Moule, couleur?: string | null): Forme {
  const F = atelier();
  const v = VISAGES[id];
  const tissu = couleur === undefined ? v : couleur ? { haut: couleur, plumes: ["#ffffff", couleur] } : GRIS;
  const plumes = v.plumes.map((c, i) => (tissu === v ? c : tissu.plumes[i % 2]));
  const { s = 1, y: ty = 0, z: tz = 0, large: l = 1 } = v;
  const [ex, ey] = v.oeil;
  const demi = FORMES[v.forme].map(([x, y]): P2 => [x * l, y * l]);
  const contour = lisser([...demi, ...demi.slice(1, -1).reverse().map(([x, y]): P2 => [-x, y])], 6);
  const trou = (cote: number) =>
    Array.from({ length: 28 }, (_, i): P2 => {
      const c = Math.cos((i / 28) * 2 * Math.PI);
      const si = Math.sin((i / 28) * 2 * Math.PI);
      return [cote * (ex + 0.004 + 0.082 * l * c), 0.004 + (0.074 + 0.012 * c) * l * si + 0.012 * c];
    });
  const trous = [trou(1), trou(-1)];
  const bord = (x: number, y: number) => Math.min(dedans(contour, x, y), -dedans(trous[0], x, y), -dedans(trous[1], x, y));
  const k = s / K;
  const M: Mat = new Float32Array([k, 0, 0, 0, 0, k, 0, 0, 0, 0, k, 0, 0, (ey * s + ty - CY) / K, tz / K, 1]);

  // La toile du masque : une grille coupée net au bord, plus sombre en bas et sur les bords.
  const haut = hex(tissu.haut);
  const bas = tissu === v ? hex(v.bas) : foncer(tissu.haut);
  const normale = (x: number, y: number) => {
    const h = 0.012;
    return [-(z(x + h, y) - z(x - h, y)) / (2 * h), -(z(x, y + h) - z(x, y - h)) / (2 * h), 1];
  };
  const faits = new Map<string, number>();
  const pt = ([x, y]: P2) => {
    const cle = `${Math.round(x * 5000)},${Math.round(y * 5000)}`;
    let i = faits.get(cle);
    if (i === undefined) {
      const m = (0.5 + 0.5 * borne((y + 0.1) / 0.22, 0, 1)) * (0.55 + 0.45 * borne(bord(x, y) / 0.05, 0, 1));
      faits.set(cle, (i = F.point(M, [x, y, z(x, y)], normale(x, y), haut.map((q, n) => bas[n] + (q - bas[n]) * m), 0.45)));
    }
    return i;
  };
  const PAS = 0.017;
  const couper = (tri: readonly P2[], d: readonly number[]) => {
    if (d.every((q) => q <= 0)) return;
    const o: P2[] = [];
    for (let i = 0; i < 3; i++) {
      const j = (i + 1) % 3;
      if (d[i] > 0) o.push(tri[i]);
      if (d[i] > 0 === d[j] > 0) continue;
      const t = d[i] / (d[i] - d[j]);
      o.push([tri[i][0] + (tri[j][0] - tri[i][0]) * t, tri[i][1] + (tri[j][1] - tri[i][1]) * t]);
    }
    const q = o.map(pt);
    for (let i = 1; i < q.length - 1; i++) F.triangle(q[0], q[i], q[i + 1]);
  };
  // La distance au bord coûte cher : une seule fois par point de la grille, partagé par ses six triangles.
  const lignes = [-0.2];
  while (lignes[lignes.length - 1] < 0.32) lignes.push(lignes[lignes.length - 1] + PAS);
  let ici = lignes.map((b) => bord(-0.5, b));
  for (let a = -0.5; a < 0.5; a += PAS) {
    const apres = lignes.map((b) => bord(a + PAS, b));
    for (let j = 0; j < lignes.length - 1; j++) {
      const [b, c] = [lignes[j], lignes[j + 1]];
      couper([[a, b], [a + PAS, b], [a + PAS, c]], [ici[j], apres[j], apres[j + 1]]);
      couper([[a, b], [a + PAS, c], [a, c]], [ici[j], apres[j + 1], ici[j + 1]]);
    }
    ici = apres;
  }

  // Le galon doré autour du masque et des yeux, la pierre au milieu du front.
  const suivre = (c: readonly P2[]): Vec[] => [...c, c[0], c[1]].map(([x, y]) => [x, y, z(x, y) + 0.003]);
  F.tube(M, suivre(contour), 0.0125, OR, 6, 1);
  for (const t of trous) F.tube(M, suivre(t), 0.0095, OR, 6, 1);
  const py = demi[0][1] - 0.028;
  F.boule(mul(M, translation(0, py, z(0, py) + 0.012)), 0.026, 0.032, 0.018, hex(plumes[0] ?? "#e2547f"), 10, 8, 0.8);

  // Les plumes : une tige qui part de la tempe, une palme de chaque côté.
  plumes.forEach((plume, i) => {
    const x0 = v.cote * (0.3 - i * 0.045) * l;
    const y0 = 0.15 * l;
    const z0 = z(x0, y0) + 0.012;
    const L = 0.54 - i * 0.07;
    const a0 = 0.35 - i * 0.42;
    const cl = hex(plume);
    const tige = Array.from({ length: 15 }, (_, q): number[] => {
      const u = q / 14;
      const an = a0 + u * u * 1.15;
      return [x0 + v.cote * (Math.sin(a0 + an * 0.35 * u) * L * u + u * u * 0.07), y0 + Math.cos(an * 0.55) * L * u - u * u * u * 0.06, z0 - 0.1 * u * u + 0.05 * u + i * 0.014];
    });
    F.grille(14, 6, (u, w) => {
      const q = Math.round(u * 14);
      const p = tige[q];
      const n = tige[Math.min(14, q + 1)];
      const o = tige[Math.max(0, q - 1)];
      const r = Math.hypot(n[0] - o[0], n[1] - o[1]) || 1;
      const dx = (n[0] - o[0]) / r;
      const dy = (n[1] - o[1]) / r;
      const k2 = (w - 0.5) * 2;
      const largeur = 0.072 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.06 + u * 0.9)), 0.7) * (1 + 0.04 * Math.sin(u * 60));
      const frange = 0.04 * Math.abs(k2);
      const m = 0.72 + 0.28 * (1 - Math.abs(k2)) + 0.05 * Math.sin(u * 40);
      return F.point(M, [p[0] + dy * largeur * k2 + dx * frange, p[1] - dx * largeur * k2 + dy * frange, p[2] - 0.03 * k2 * k2], [dy * k2 * 0.55, -dx * k2 * 0.55, 1], cl.map((x) => x * m), 0.1);
    });
    F.tube(M, tige.map(([x, y, q]) => [x, y, q + 0.004]), (u) => 0.007 * (1 - u * 0.7), OR, 5, 1);
  });
  return F.fin();
}

/** Le milieu du masque, dans le repère du fichier : il tourne autour en tombant. */
export function centreMasque(id: IdBal): Vec {
  const { s = 1, y = 0, z = 0, oeil } = VISAGES[id];
  return [0, ((oeil[1] + 0.03) * s + y - CY) / K, (0.42 * s + z) / K];
}
