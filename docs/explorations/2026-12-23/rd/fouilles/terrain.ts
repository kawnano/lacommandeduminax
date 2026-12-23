/**
 * Le carré de terre : une grille de hauteurs qu'on creuse. Chaque coup d'outil n'abîme (et ne renvoie) que ses quelques lignes. L'objet
 * enterré est mesuré à la même grille : on sait partout s'il affleure, et combien on en voit.
 */
import { melange, type Maille } from "@/components/jeux/ville3d/briques";
import { appliquer, type Matrice } from "@/components/jeux/plein-jour/matrices";
import { borne, lisse } from "../commun/kit";
import { PAS, rendreVivante, type Vivante } from "./vivante";

export const DEMI = 5.2;
const N = 136;
const V = N + 1;
const COTE = (2 * DEMI) / N;
export type Rectangle = { a: number; b: number };

const hacher = (x: number, y: number) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
};
/** Un bruit doux entre 0 et 1. */
export function bruit(x: number, y: number) {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [u, v] = [lisse(x - i), lisse(y - j)];
  return (hacher(i, j) * (1 - u) + hacher(i + 1, j) * u) * (1 - v) + (hacher(i, j + 1) * (1 - u) + hacher(i + 1, j + 1) * u) * v;
}
export const SABLE = "#ca8d55";
/** Les couches, de la surface au fond : une ligne sombre et une claire disent qu'on descend. */
const COUCHES: [number, string][] = [[0, SABLE], [0.1, "#bb7f4b"], [0.28, "#a96f42"], [0.35, "#7b4a2b"], [0.41, "#9c633b"], [0.6, "#8c5533"], [0.66, "#c49668"], [0.73, "#7c492c"], [1.1, "#633a24"], [2.4, "#452818"]];
const RAMPE = Array.from({ length: 241 }, (_, i) => {
  const d = i / 100;
  const k = Math.max(1, COUCHES.findIndex(([p]) => p >= d));
  const [[p0, a], [p1, b]] = [COUCHES[k - 1], COUCHES[k]];
  return melange(a, b, borne((d - p0) / (p1 - p0)));
});
export const couleurTerre = (d: number) => RAMPE[Math.round(borne(d, 0, 2.4) * 100)];

/** Le relief du sable avant qu'on y touche ; plat au bord du carré, pour se raccorder au désert. */
export const surface = (x: number, z: number) => {
  const bord = lisse((DEMI - Math.max(Math.abs(x), Math.abs(z))) / 0.9);
  return bord * ((bruit(x * 0.7 + 3, z * 0.7) - 0.5) * 0.24 + (bruit(x * 2.3, z * 2.3 + 9) - 0.5) * 0.09 + Math.sin(x * 2.2 + z * 5.5 + bruit(x, z) * 5) * 0.016);
};

export function creerTerrain(gl: WebGL2RenderingContext) {
  const h = new Float32Array(V * V);
  const h0 = new Float32Array(V * V);
  const roche = new Float32Array(V * V);
  const dessus = new Float32Array(V * V);
  const dessous = new Float32Array(V * V);
  const octets = new Uint8Array(V * V * PAS);
  const indices = new Uint32Array(N * N * 6);
  for (let j = 0, k = 0; j < N; j++)
    for (let i = 0; i < N; i++) {
      const a = j * V + i;
      indices.set([a, a + V, a + V + 1, a, a + V + 1, a + 1], k);
      k += 6;
    }
  const maille: Vivante = rendreVivante(gl, octets, indices);
  const X = (i: number) => -DEMI + i * COTE;
  let rect: Rectangle = { a: 4, b: 3 };
  let total = 1;
  let vues = 0;
  let sale: [number, number, number, number] | null = null;

  function peindre(i0: number, j0: number, i1: number, j1: number) {
    i0 = Math.max(0, i0);
    j0 = Math.max(0, j0);
    i1 = Math.min(N, i1);
    j1 = Math.min(N, j1);
    if (i1 < i0 || j1 < j0) return;
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const k = j * V + i;
        const g = h[j * V + Math.max(0, i - 1)];
        const d = h[j * V + Math.min(N, i + 1)];
        const n = h[Math.max(0, j - 1) * V + i];
        const s = h[Math.min(N, j + 1) * V + i];
        let [nx, ny, nz] = [g - d, 2 * COTE, n - s];
        const l = Math.hypot(nx, ny, nz);
        nx /= l;
        ny /= l;
        nz /= l;
        const o = k * PAS;
        const f = k * 6;
        maille.f[f] = X(i);
        maille.f[f + 1] = h[k];
        maille.f[f + 2] = X(j);
        maille.n[o + 12] = nx * 127;
        maille.n[o + 13] = ny * 127;
        maille.n[o + 14] = nz * 127;
        const prof = Math.max(0, h0[k] - h[k]);
        const grain = bruit(X(i) * 9, X(j) * 9);
        const c = couleurTerre(prof + (prof > 0.02 ? (grain - 0.5) * 0.09 : 0));
        const vif = 0.93 + hacher(i, j) * 0.13 + (h[k] > h0[k] + 0.02 ? -0.05 : 0);
        const creux = borne(1 - ((g + d + n + s) / 4 - h[k]) * 5 - prof * 0.22, 0.35, 1);
        octets[o + 16] = Math.min(255, c[0] * vif);
        octets[o + 17] = Math.min(255, c[1] * vif);
        octets[o + 18] = Math.min(255, c[2] * vif);
        octets[o + 19] = 6;
        octets[o + 21] = creux * 255;
      }
    maille.envoyer(j0 * V, (j1 + 1) * V);
  }
  const salir = (i0: number, j0: number, i1: number, j1: number) => {
    sale = sale ? [Math.min(sale[0], i0), Math.min(sale[1], j0), Math.max(sale[2], i1), Math.max(sale[3], j1)] : [i0, j0, i1, j1];
  };
  const dansObjet = (k: number) => dessus[k] > roche[k] + 0.05;
  const compter = () => {
    vues = 0;
    total = 0;
    for (let k = 0; k < h.length; k++) if (dansObjet(k)) {
      total++;
      if (h[k] < dessus[k]) vues++;
    }
    total = Math.max(1, total);
  };

  function neuf(r: Rectangle) {
    rect = r;
    for (let j = 0; j < V; j++) for (let i = 0; i < V; i++) {
      const k = j * V + i;
      h[k] = h0[k] = surface(X(i), X(j));
      roche[k] = -1;
      dessus[k] = -9;
      dessous[k] = 9;
    }
    compter();
    peindre(0, 0, N, N);
  }
  /** Enterre un volume posé par `M` : son dessus affleurera à `sous` sous la surface. Rend la hauteur dont il faut le descendre. */
  function enterrer(m: Maille, M: Matrice, sous: number) {
    const { sommets, indices: tri } = m.emballer();
    const f = new Float32Array(sommets.buffer);
    const p: [number, number, number][] = [];
    let haut = -9;
    let bas = 9;
    for (let i = 0; i < f.length; i += 6) {
      const q = appliquer(M, [f[i], f[i + 1], f[i + 2]]);
      haut = Math.max(haut, q[1]);
      bas = Math.min(bas, q[1]);
      p.push(q);
    }
    const y = -sous - haut;
    const fond = Math.max(-1.02, bas + y + Math.min(0.12, (haut - bas) * 0.25));
    for (let j = 0; j < V; j++) for (let i = 0; i < V; i++) roche[j * V + i] = fond + (bruit(X(i) * 1.7, X(j) * 1.7 + 4) - 0.5) * 0.12;
    const noter = (k: number, v: number) => {
      dessus[k] = Math.max(dessus[k], v);
      dessous[k] = Math.min(dessous[k], v);
    };
    for (let t = 0; t < tri.length; t += 3) {
      const [a, b, c] = [p[tri[t]], p[tri[t + 1]], p[tri[t + 2]]];
      const g = (v: number) => (v + DEMI) / COTE;
      const [i0, i1] = [Math.floor(g(Math.min(a[0], b[0], c[0]))), Math.ceil(g(Math.max(a[0], b[0], c[0])))];
      const [j0, j1] = [Math.floor(g(Math.min(a[2], b[2], c[2]))), Math.ceil(g(Math.max(a[2], b[2], c[2])))];
      const D = (b[2] - c[2]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[2] - c[2]);
      if (Math.abs(D) < 1e-9) continue;
      for (let j = Math.max(0, j0); j <= Math.min(N, j1); j++)
        for (let i = Math.max(0, i0); i <= Math.min(N, i1); i++) {
          const u = ((b[2] - c[2]) * (X(i) - c[0]) + (c[0] - b[0]) * (X(j) - c[2])) / D;
          const v = ((c[2] - a[2]) * (X(i) - c[0]) + (a[0] - c[0]) * (X(j) - c[2])) / D;
          if (u < -0.02 || v < -0.02 || u + v > 1.02) continue;
          noter(j * V + i, a[1] * u + b[1] * v + c[1] * (1 - u - v) + y);
        }
    }
    compter();
    return y;
  }
  const case_ = (x: number, z: number) => {
    const i = Math.round(borne((x + DEMI) / COTE, 0, N));
    const j = Math.round(borne((z + DEMI) / COTE, 0, N));
    return j * V + i;
  };
  const dedans = (x: number, z: number) => lisse(Math.min(rect.a - Math.abs(x), rect.b - Math.abs(z)) / 0.3);

  /**
   * Un coup d'outil : creuse autour de x, z sur un rayon `r`, et pousse un peu de terre devant (`dx`, `dz`) si `bourrelet`.
   * Rend le volume parti, la profondeur, et combien de l'objet vient d'apparaître.
   */
  function creuser(x: number, z: number, r: number, force: number, dx = 0, dz = 0, bourrelet = 0) {
    const large = r * 1.4;
    const [i0, i1] = [Math.max(1, Math.floor((x - large + DEMI) / COTE)), Math.min(N - 1, Math.ceil((x + large + DEMI) / COTE))];
    const [j0, j1] = [Math.max(1, Math.floor((z - large + DEMI) / COTE)), Math.min(N - 1, Math.ceil((z + large + DEMI) / COTE))];
    let volume = 0;
    let nouvelles = 0;
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const [ex, ez] = [X(i) - x, X(j) - z];
        const d = Math.hypot(ex, ez) / r;
        const k = j * V + i;
        if (d < 1) {
          const w = (1 - d * d) ** 1.5 * force * (0.45 + hacher(i * 1.3, j * 2.1) * 0.6 + bruit(X(i) * 3.4, X(j) * 3.4) * 0.6) * dedans(X(i), X(j));
          const avant = h[k];
          const apres = Math.max(roche[k], avant - w);
          if (apres < avant) {
            const objet = dansObjet(k);
            volume += objet && avant < dessus[k] ? 0 : avant - apres;
            h[k] = apres;
            if (objet && avant >= dessus[k] && apres < dessus[k]) nouvelles++;
          }
        } else if (bourrelet && d < 1.4 && ex * dx + ez * dz > 0 && h[k] > dessus[k]) {
          const w = (1 - Math.abs(d - 1.2) / 0.2) * bourrelet * dedans(X(i), X(j));
          h[k] = Math.min(h0[k] + 0.16, h[k] + w);
        }
      }
    vues += nouvelles;
    salir(i0 - 2, j0 - 2, i1 + 2, j1 + 2);
    return { volume: volume * COTE * COTE, nouvelles };
  }
  /** La terre trop raide glisse ; puis ce qui a changé part à la carte graphique. À appeler une fois par image. */
  function reposer(talus = 0.105) {
    if (!sale) return;
    const [i0, j0, i1, j1] = [Math.max(1, sale[0]), Math.max(1, sale[1]), Math.min(N - 1, sale[2]), Math.min(N - 1, sale[3])];
    let bouge = false;
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const k = j * V + i;
        for (const o of [1, V, -1, -V]) {
          const ecart = h[k] - h[k + o] - talus;
          // Elle ne recouvre jamais ce qu'on a dégagé.
          if (ecart <= 0 || h[k + o] < dessus[k + o] || h[k] < dessus[k]) continue;
          const part = ecart * 0.24;
          h[k] -= part;
          h[k + o] += part;
          if (ecart > 0.03) bouge = true;
        }
      }
    peindre(i0 - 1, j0 - 1, i1 + 1, j1 + 1);
    sale = bouge ? [i0, j0, i1, j1] : null;
  }
  /** L'objet parti, il reste sa trace. */
  function empreinte() {
    let [i0, j0, i1, j1] = [N, N, 0, 0];
    for (let j = 0; j < V; j++)
      for (let i = 0; i < V; i++) {
        const k = j * V + i;
        if (dessus[k] < -8) continue;
        h[k] = Math.min(h[k], Math.max(-1.9, Math.min(dessous[k], roche[k])));
        dessus[k] = -9;
        [i0, j0, i1, j1] = [Math.min(i0, i), Math.min(j0, j), Math.max(i1, i), Math.max(j1, j)];
      }
    salir(i0 - 2, j0 - 2, i1 + 2, j1 + 2);
  }
  return {
    maille,
    neuf,
    enterrer,
    creuser,
    reposer,
    empreinte,
    hauteur: (x: number, z: number) => h[case_(x, z)],
    /** Ce qu'on touche en x, z : la terre, ou l'objet s'il dépasse. */
    toucher: (x: number, z: number) => Math.max(h[case_(x, z)], dessus[case_(x, z)] > -8 && h[case_(x, z)] < dessus[case_(x, z)] ? dessus[case_(x, z)] : -9),
    affleure: (x: number, z: number) => h[case_(x, z)] < dessus[case_(x, z)],
    profondeur: (x: number, z: number) => Math.max(0, h0[case_(x, z)] - h[case_(x, z)]),
    /** La part de l'objet qu'on voit, de 0 à 1. */
    degage: () => vues / total,
    dedans: (x: number, z: number) => Math.abs(x) < rect.a && Math.abs(z) < rect.b,
  };
}
export type Terrain = ReturnType<typeof creerTerrain>;
