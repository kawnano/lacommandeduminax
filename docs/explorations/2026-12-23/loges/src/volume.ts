/**
 * De quoi modeler un meuble : les briques du site (src/components/jeux/ville3d/briques.ts) avec, en plus, des blocs bien ronds, des
 * coussins gonflés, des objets en métal, et l'ombre des creux calculée toute seule. Même matière de jouet que les figurines.
 * Repère d'un meuble : posé au sol, centré, l'avant vers +z ; une figurine mesure environ 1,5.
 */
import { Maille, type Couleur, type P3 } from "@/components/jeux/ville3d/briques";

export { melange, nuance, rgb, type Couleur, type P3 } from "@/components/jeux/ville3d/briques";

/** brille : 0 mat (tissu) à 1 (laque). metal : 1 pour l'or, l'acier. braise : 0 à 1, éclaire tout seul (ampoule, écran). */
type Matiere = { brille?: number; braise?: number; ao?: number; metal?: number };

export class Volume extends Maille {
  override peindre(c: Couleur, { metal = 0, ...m }: Matiere = {}) {
    return super.peindre(c, { ...m, souple: metal });
  }
  or(c: Couleur = "#f0b63a") {
    return this.peindre(c, { brille: 0.72, metal: 1 });
  }
  acier(c: Couleur = "#c9d2da") {
    return this.peindre(c, { brille: 0.7, metal: 1 });
  }
  tissu(c: Couleur) {
    return this.peindre(c, { brille: 0.06 });
  }
  bois(c: Couleur) {
    return this.peindre(c, { brille: 0.38 });
  }
  laque(c: Couleur) {
    return this.peindre(c, { brille: 0.85 });
  }
  lueur(c: Couleur, k = 1) {
    return this.peindre(c, { brille: 0.2, braise: k });
  }

  /**
   * Un bloc aux bords ronds, bien lisses : centre, demi-tailles, rayon des bords. `gonfle` : les faces se bombent (un coussin).
   * `seg` : finesse des arrondis (1 petit objet, 2 normal, 3 gros plan). `coupe` : subdivisions des faces plates, utiles avec `gonfle`.
   */
  bloc(x: number, y: number, z: number, hx: number, hy: number, hz: number, r = 0.05, { seg = 2, gonfle = 0, coupe = gonfle ? 4 : 1, sans = "" }: { seg?: number; gonfle?: number; coupe?: number; sans?: string } = {}): this {
    const H = [hx, hy, hz];
    const O = [x, y, z];
    r = Math.min(r, hx, hy, hz);
    // Le long d'une face : l'arrondi, le plat (coupé en morceaux), l'arrondi. [place de -1 à 1 sur le plat, pente de la normale]
    const k: [number, number][] = [];
    if (r > 0.001) for (let i = 0; i < seg; i++) k.push([-1, -Math.tan((Math.PI / 4) * (1 - i / seg))]);
    for (let i = 0; i <= coupe; i++) k.push([-1 + (2 * i) / coupe, 0]);
    if (r > 0.001) for (let i = 1; i <= seg; i++) k.push([1, Math.tan((Math.PI / 4) * (i / seg))]);
    const m = k.length;
    for (const [ax, sg] of [[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]]) {
      if (sans.includes("xyz"[ax] + (sg > 0 ? "+" : "-"))) continue;
      const u = (ax + 1) % 3;
      const v = (ax + 2) % 3;
      const b = this.n;
      for (const [cj, aj] of k)
        for (const [ci, ai] of k) {
          const n = [0, 0, 0];
          n[ax] = sg;
          n[u] = ai;
          n[v] = aj;
          const l = Math.hypot(...n);
          const p = [0, 0, 0];
          p[ax] = O[ax] + sg * (H[ax] - r) + (n[ax] / l) * r;
          p[u] = O[u] + ci * (H[u] - r) + (n[u] / l) * r;
          p[v] = O[v] + cj * (H[v] - r) + (n[v] / l) * r;
          const N = n.map((q) => q / l);
          if (gonfle) {
            const fu = 1 - ci * ci;
            const fv = 1 - cj * cj;
            p[ax] += sg * gonfle * fu * fv;
            N[u] += (2 * ci * fv * gonfle) / Math.max(0.02, H[u] - r);
            N[v] += (2 * cj * fu * gonfle) / Math.max(0.02, H[v] - r);
            const q = Math.hypot(...N);
            for (let i = 0; i < 3; i++) N[i] /= q;
          }
          this.som(p[0], p[1], p[2], N[0], N[1], N[2]);
        }
      for (let j = 0; j < m - 1; j++)
        for (let i = 0; i < m - 1; i++) {
          const a = b + j * m + i;
          if (sg > 0) this.quad(a, a + 1, a + m + 1, a + m);
          else this.quad(a, a + m, a + m + 1, a + 1);
        }
    }
    return this;
  }
  /** Un coussin : un bloc gonflé. */
  coussin(x: number, y: number, z: number, hx: number, hy: number, hz: number, gonfle = 0.05): this {
    return this.bloc(x, y, z, hx, hy, hz, Math.min(hx, hy, hz) * 0.8, { seg: 3, gonfle, coupe: 4 });
  }
  /** Un cylindre debout, bords adoucis : du sol `y` à `y + h`. */
  fut(x: number, y: number, z: number, r: number, h: number, bord = 0.02, seg = 20, rHaut = r): this {
    const b = Math.min(bord, r * 0.5, h * 0.4);
    const q = b * 0.3;
    // Les bouts plats ont leurs propres points : sans cela, la lumière du bord bave dessus.
    this.tour(x, y, z, [[r - b, 0], [r - q, q], [r, b], [rHaut, h - b], [rHaut - q, h - q], [rHaut - b, h]], seg);
    this.disque(x, y + h, z, rHaut - b, 1, seg);
    return this.disque(x, y, z, r - b, -1, seg);
  }
  /** Un disque plat, face en haut (1) ou en bas (-1). */
  disque(x: number, y: number, z: number, r: number, sens: 1 | -1 = 1, seg = 20): this {
    const c = this.som(x, y, z, 0, sens, 0);
    const b = this.n;
    for (let i = 0; i <= seg; i++) this.som(x + Math.cos((i / seg) * Math.PI * 2) * r, y, z + Math.sin((i / seg) * Math.PI * 2) * r, 0, sens, 0);
    for (let i = 0; i < seg; i++) this.tri(c, b + i + (sens > 0 ? 1 : 0), b + i + (sens > 0 ? 0 : 1));
    return this;
  }
  /** Un bâton entre deux points, bouts ronds. */
  baton(a: P3, b: P3, r: number, seg = 8, r2 = r): this {
    this.tube([a, b], (u) => r + (r2 - r) * u, seg);
    this.boule(...a, r, r, r, seg);
    return this.boule(...b, r2, r2, r2, seg);
  }
  /** Un anneau couché (autour de y), ou debout face à nous avec `debout`. */
  anneau(x: number, y: number, z: number, R: number, r: number, { debout = false, seg = 24, coupe = 8 }: { debout?: boolean; seg?: number; coupe?: number } = {}): this {
    const pts: P3[] = [];
    for (let i = 0; i <= seg; i++) {
      const a = (i / seg) * Math.PI * 2;
      pts.push(debout ? [x + Math.cos(a) * R, y + Math.sin(a) * R, z] : [x + Math.cos(a) * R, y, z + Math.sin(a) * R]);
    }
    return this.tube(pts, r, coupe);
  }
  /** Une courbe lissée qui passe par des points : un câble, une branche, une anse. */
  lien(pts: P3[], r: number | ((u: number) => number), seg = 8, pas = 5): this {
    const fin: P3[] = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const [a, b, c, d] = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]];
      for (let j = 0; j < pas; j++) {
        const t = j / pas;
        fin.push([0, 1, 2].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)) as P3);
      }
    }
    fin.push(pts[pts.length - 1]);
    return this.tube(fin, r, seg);
  }
  /** Une forme plate épaisse (étoile, cœur, lettre) face à nous : contour dans l'ordre, épaisseur, bord adouci. */
  plaque(contour: [number, number][], x: number, y: number, z: number, ep: number, bord = 0.015): this {
    // Le contour tourne dans le sens direct ; on le retourne sinon.
    let aire = 0;
    contour.forEach(([a, b], i) => {
      const [c, d] = contour[(i + 1) % contour.length];
      aire += a * d - c * b;
    });
    const C = aire < 0 ? [...contour].reverse() : contour;
    const n = C.length;
    const norm = C.map((_, i) => {
      const [a, b] = C[(i + n - 1) % n];
      const [c, d] = C[(i + 1) % n];
      const l = Math.hypot(c - a, d - b) || 1;
      return [(d - b) / l, -(c - a) / l];
    });
    const rang = (dz: number, retrait: number, nz: number, plat: number) => {
      const b = this.n;
      C.forEach(([a, c], i) => {
        const [nx, ny] = norm[i];
        const l = Math.hypot(plat, nz);
        this.som(x + a - nx * retrait, y + c - ny * retrait, z + dz, (nx * plat) / l, (ny * plat) / l, nz / l);
      });
      return b;
    };
    const e = ep / 2;
    const R = [rang(-e, bord, -1, 0.6), rang(-e + bord, 0, -0.3, 1), rang(e - bord, 0, 0.3, 1), rang(e, bord, 1, 0.6)];
    for (let k = 0; k < 3; k++)
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        this.quad(R[k] + i, R[k] + j, R[k + 1] + j, R[k + 1] + i);
      }
    // Les deux faces, en éventail depuis le centre (formes étoilées depuis leur centre).
    const cx = C.reduce((s, p) => s + p[0], 0) / n;
    const cy = C.reduce((s, p) => s + p[1], 0) / n;
    for (const s of [1, -1]) {
      const c = this.som(x + cx, y + cy, z + s * e, 0, 0, s);
      const b = this.n;
      C.forEach(([a, d], i) => this.som(x + a - norm[i][0] * bord, y + d - norm[i][1] * bord, z + s * e, 0, 0, s));
      for (let i = 0; i < n; i++) {
        const j = (i + 1) % n;
        if (s > 0) this.tri(c, b + i, b + j);
        else this.tri(c, b + j, b + i);
      }
    }
    return this;
  }
  etoile(x: number, y: number, z: number, R: number, ep: number, { branches = 5, creux = 0.5, tour = 0 }: { branches?: number; creux?: number; tour?: number } = {}): this {
    const c: [number, number][] = [];
    for (let i = 0; i < branches * 2; i++) {
      const a = Math.PI / 2 + tour + (i / (branches * 2)) * Math.PI * 2;
      const r = i % 2 ? R * creux : R;
      c.push([Math.cos(a) * r, Math.sin(a) * r]);
    }
    return this.plaque(c, x, y, z, ep, Math.min(0.02, ep * 0.35));
  }
}

/** Un tirage au hasard qui redonne toujours la même suite. */
export function hasard(graine: number) {
  let g = (graine * 48271 + 11) % 2147483647;
  return () => (g = (g * 16807) % 2147483647) / 2147483647;
}

/**
 * L'ombre des creux, une fois pour toutes : le volume est rangé dans une grille de petits cubes, et chaque point regarde autour de lui
 * combien de ciel il voit. Quelques millisecondes par meuble. `sol` : le meuble est posé (le dessous est caché).
 */
export function ombrer({ sommets, indices }: { sommets: Uint8Array; indices: Uint32Array }, sol = true) {
  const n = sommets.byteLength / 24;
  if (!n) return;
  const f = new Float32Array(sommets.buffer);
  const N = new Int8Array(sommets.buffer);
  const bas = [1e9, 1e9, 1e9];
  const haut = [-1e9, -1e9, -1e9];
  for (let i = 0; i < n; i++)
    for (let k = 0; k < 3; k++) {
      const v = f[i * 6 + k];
      if (v < bas[k]) bas[k] = v;
      if (v > haut[k]) haut[k] = v;
    }
  const pas = Math.max(0.035, Math.max(haut[0] - bas[0], haut[1] - bas[1], haut[2] - bas[2]) / 44);
  const dim = [0, 1, 2].map((k) => Math.ceil((haut[k] - bas[k]) / pas) + 3);
  const plein = new Uint8Array(dim[0] * dim[1] * dim[2]);
  const la = (x: number, y: number, z: number) => {
    const a = Math.floor((x - bas[0]) / pas) + 1;
    const b = Math.floor((y - bas[1]) / pas) + 1;
    const c = Math.floor((z - bas[2]) / pas) + 1;
    return a < 0 || b < 0 || c < 0 || a >= dim[0] || b >= dim[1] || c >= dim[2] ? -1 : a + dim[0] * (b + dim[1] * c);
  };
  // Le contour des triangles, en les parcourant plus finement que la grille
  for (let i = 0; i < indices.length; i += 3) {
    const [a, b, c] = [indices[i] * 6, indices[i + 1] * 6, indices[i + 2] * 6];
    const long = Math.max(Math.hypot(f[b] - f[a], f[b + 1] - f[a + 1], f[b + 2] - f[a + 2]), Math.hypot(f[c] - f[a], f[c + 1] - f[a + 1], f[c + 2] - f[a + 2]));
    const m = Math.min(160, Math.ceil((long / pas) * 1.3) + 1);
    for (let u = 0; u <= m; u++)
      for (let v = 0; v <= m - u; v++) {
        const s = u / m;
        const t = v / m;
        const q = la(f[a] + (f[b] - f[a]) * s + (f[c] - f[a]) * t, f[a + 1] + (f[b + 1] - f[a + 1]) * s + (f[c + 1] - f[a + 1]) * t, f[a + 2] + (f[b + 2] - f[a + 2]) * s + (f[c + 2] - f[a + 2]) * t);
        if (q >= 0) plein[q] = 1;
      }
  }
  const R = 22;
  const dirs = Array.from({ length: R }, (_, i) => {
    const y = 1 - (2 * (i + 0.5)) / R;
    const r = Math.sqrt(1 - y * y);
    return [r * Math.cos(i * 2.399963), y, r * Math.sin(i * 2.399963)];
  });
  const PAS = 9;
  for (let i = 0; i < n; i++) {
    const nx = N[i * 24 + 12] / 127;
    const ny = N[i * 24 + 13] / 127;
    const nz = N[i * 24 + 14] / 127;
    const x = f[i * 6] + nx * pas * 1.7;
    const y = f[i * 6 + 1] + ny * pas * 1.7;
    const z = f[i * 6 + 2] + nz * pas * 1.7;
    let vu = 0;
    let tout = 0;
    for (const [dx, dy, dz] of dirs) {
      const c = dx * nx + dy * ny + dz * nz;
      if (c <= 0.05) continue;
      tout += c;
      let libre = 1;
      for (let k = 1; k <= PAS; k++) {
        const e = pas * k * 1.35;
        if (sol && y + dy * e < 0.004) {
          libre = Math.min(1, 0.35 + k / PAS / 2);
          break;
        }
        const q = la(x + dx * e, y + dy * e, z + dz * e);
        if (q < 0) break;
        if (plein[q]) {
          libre = (k / PAS) * 0.7;
          break;
        }
      }
      vu += c * libre;
    }
    const ao = tout ? Math.pow(vu / tout, 0.85) : 1;
    sommets[i * 24 + 21] = sommets[i * 24 + 21] * (0.22 + 0.78 * ao);
  }
}
