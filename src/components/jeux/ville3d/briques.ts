/**
 * Les briques d'un décor en volumes : boîtes arrondies, boules, tubes, formes tournées, tissus, en matière de jouet comme
 * les figurines, qui se fondent en une seule maille. Rien n'est une image. Sans navigateur ; le dessin est dans ./moteur.ts.
 * Mode d'emploi : docs/design/modeles/LISEZMOI.md.
 */

/** Une couleur : "#rrggbb", ou trois nombres de 0 à 255. */
export type Couleur = string | number[];
export type P3 = [number, number, number];
type Sommet = [number, number, number, number, number, number];
type Matiere = { brille?: number; braise?: number; ao?: number; souple?: number };

const hex = (h: string) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const cache = new Map<string, number[]>();
export const rgb = (c: Couleur): number[] => {
  if (typeof c !== "string") return c;
  let r = cache.get(c);
  if (!r) cache.set(c, (r = hex(c)));
  return r;
};
/** Éclaircir (k > 1) ou assombrir une couleur. */
export const nuance = (c: Couleur, k: number): number[] => rgb(c).map((v) => Math.max(0, Math.min(255, v * k)));
export const melange = (a: Couleur, b: Couleur, t: number): number[] => {
  const A = rgb(a),
    B = rgb(b);
  return A.map((v, i) => v + (B[i] - v) * t);
};

export class Maille {
  /** Le nombre de sommets. */
  n = 0;
  /** Positions, normales (et souplesse), couleurs (et brillance, braise, ombre de coin), triangles. */
  private P: number[] = [];
  private N: number[] = [];
  private C: number[] = [];
  private I: number[] = [];
  private T: ((...s: Sommet) => Sommet) | null = null;
  private c: number[] = [255, 255, 255];
  private q: [number, number, number, number] = [0.35, 0, 1, 0];
  /** Réglages des sommets qui suivent : couleur, brillance, braise (lumière propre), ombre de coin, souplesse. */
  peindre(c: Couleur, { brille = 0.35, braise = 0, ao = 1, souple = 0 }: Matiere = {}) {
    this.c = rgb(c);
    this.q = [brille, braise, ao, souple];
    return this;
  }
  som(x: number, y: number, z: number, nx: number, ny: number, nz: number, ao = 1) {
    if (this.T) [x, y, z, nx, ny, nz] = this.T(x, y, z, nx, ny, nz);
    this.P.push(x, y, z);
    this.N.push(nx, ny, nz, this.q[3]);
    this.C.push(this.c[0], this.c[1], this.c[2], this.q[0] * 255, this.q[1] * 255, this.q[2] * ao * 255, 0, 0);
    return this.n++;
  }
  tri(a: number, b: number, c: number) {
    this.I.push(a, b, c);
  }
  quad(a: number, b: number, c: number, d: number) {
    this.I.push(a, b, c, a, c, d);
  }
  /** Tout ce que fait f() est tourné (rx puis rz) et posé en x, y, z. */
  poser(x: number, y: number, z: number, { rx = 0, ry = 0, rz = 0, e = 1 }: { rx?: number; ry?: number; rz?: number; e?: number }, f: () => void): this {
    const avant = this.T,
      cx = Math.cos(rx),
      sx = Math.sin(rx),
      cy = Math.cos(ry),
      sy = Math.sin(ry),
      cz = Math.cos(rz),
      sz = Math.sin(rz);
    const tour = (a: number, b: number, c: number): P3 => {
      let q = b * cx - c * sx;
      c = b * sx + c * cx;
      b = q;
      q = a * cy + c * sy;
      c = -a * sy + c * cy;
      a = q;
      return [a * cz - b * sz, a * sz + b * cz, c];
    };
    this.T = (...[a, b, c, na, nb, nc]: Sommet) => {
      const p = tour(a * e, b * e, c * e),
        n = tour(na, nb, nc);
      const r: Sommet = [p[0] + x, p[1] + y, p[2] + z, ...n];
      return avant ? avant(...r) : r;
    };
    f();
    this.T = avant;
    return this;
  }
  /** Une boîte aux bords arrondis (centre, demi-tailles, rayon). sans : faces oubliées ("z-" = le dos). */
  boite(x: number, y: number, z: number, hx: number, hy: number, hz: number, r = 0.06, sans = "z-"): this {
    r = Math.min(hx, hy, hz) < 0.055 ? 0 : Math.min(r, hx, hy, hz); // une pièce toute fine n'a pas besoin d'arrondi
    const k =
        r > 0.001
          ? [
              [-1, -1],
              [-1, 0],
              [1, 0],
              [1, 1],
            ]
          : [
              [-1, 0],
              [1, 0],
            ],
      m = k.length,
      H = [hx, hy, hz],
      O = [x, y, z];
    for (const [ax, sg] of [
      [0, 1],
      [0, -1],
      [1, 1],
      [1, -1],
      [2, 1],
      [2, -1],
    ]) {
      if (sans.includes("xyz"[ax] + (sg > 0 ? "+" : "-"))) continue;
      const u = (ax + 1) % 3,
        v = (ax + 2) % 3,
        b = this.n;
      for (const [cj, aj] of k)
        for (const [ci, ai] of k) {
          const n = [0, 0, 0];
          n[ax] = sg;
          n[u] = ai;
          n[v] = aj;
          const l = Math.hypot(...n),
            p = [0, 0, 0];
          p[ax] = O[ax] + sg * (H[ax] - r) + (n[ax] / l) * r;
          p[u] = O[u] + ci * (H[u] - r) + (n[u] / l) * r;
          p[v] = O[v] + cj * (H[v] - r) + (n[v] / l) * r;
          this.som(p[0], p[1], p[2], n[0] / l, n[1] / l, n[2] / l);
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
  boule(x: number, y: number, z: number, rx: number, ry = rx, rz = rx, seg = 10): this {
    const b = this.n,
      h = Math.max(4, seg >> 1);
    for (let j = 0; j <= h; j++)
      for (let i = 0; i <= seg; i++) {
        const a = (j / h) * Math.PI,
          o = (i / seg) * Math.PI * 2,
          n = [Math.sin(a) * Math.cos(o), Math.cos(a), Math.sin(a) * Math.sin(o)],
          l = Math.hypot(n[0] / rx, n[1] / ry, n[2] / rz);
        this.som(x + n[0] * rx, y + n[1] * ry, z + n[2] * rz, n[0] / rx / l, n[1] / ry / l, n[2] / rz / l);
      }
    for (let j = 0; j < h; j++)
      for (let i = 0; i < seg; i++) {
        const a = b + j * (seg + 1) + i;
        this.quad(a, a + 1, a + seg + 2, a + seg + 1);
      }
    return this;
  }
  /** Une forme tournée autour d'un axe vertical : profil = [[rayon, hauteur], …] de bas en haut. */
  tour(x: number, y: number, z: number, profil: number[][], seg = 12): this {
    const b = this.n,
      m = profil.length;
    for (let j = 0; j < m; j++) {
      const [r, h] = profil[j],
        [r0, h0] = profil[Math.max(0, j - 1)],
        [r1, h1] = profil[Math.min(m - 1, j + 1)],
        dr = r1 - r0,
        dh = h1 - h0,
        l = Math.hypot(dr, dh) || 1;
      for (let i = 0; i <= seg; i++) {
        const o = (i / seg) * Math.PI * 2;
        this.som(x + Math.cos(o) * r, y + h, z + Math.sin(o) * r, (Math.cos(o) * dh) / l, -dr / l, (Math.sin(o) * dh) / l);
      }
    }
    for (let j = 0; j < m - 1; j++)
      for (let i = 0; i < seg; i++) {
        const a = b + j * (seg + 1) + i;
        this.quad(a, a + seg + 1, a + seg + 2, a + 1);
      }
    return this;
  }
  /** Un tube le long d'une suite de points. */
  tube(pts: number[][], r: number | ((u: number) => number), seg = 6): this {
    const b = this.n;
    pts.forEach((p, k) => {
      const q0 = pts[Math.max(0, k - 1)],
        q1 = pts[Math.min(pts.length - 1, k + 1)];
      let d = [q1[0] - q0[0], q1[1] - q0[1], q1[2] - q0[2]];
      const l = Math.hypot(...d);
      d = d.map((v) => v / l);
      const h = Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0];
      let u = [h[1] * d[2] - h[2] * d[1], h[2] * d[0] - h[0] * d[2], h[0] * d[1] - h[1] * d[0]];
      const lu = Math.hypot(...u);
      u = u.map((v) => v / lu);
      const v = [d[1] * u[2] - d[2] * u[1], d[2] * u[0] - d[0] * u[2], d[0] * u[1] - d[1] * u[0]],
        ray = typeof r === "function" ? r(k / (pts.length - 1)) : r;
      for (let i = 0; i <= seg; i++) {
        const o = (i / seg) * Math.PI * 2,
          c = Math.cos(o),
          s = Math.sin(o),
          n = [u[0] * c + v[0] * s, u[1] * c + v[1] * s, u[2] * c + v[2] * s];
        this.som(p[0] + n[0] * ray, p[1] + n[1] * ray, p[2] + n[2] * ray, n[0], n[1], n[2]);
      }
    });
    for (let k = 0; k < pts.length - 1; k++)
      for (let i = 0; i < seg; i++) {
        const a = b + k * (seg + 1) + i;
        this.quad(a, a + 1, a + seg + 2, a + seg + 1);
      }
    return this;
  }
  /** Une surface plane ou courbe, vue des deux côtés : f(u, v) → [x, y, z] ; couleur(u, v) la peint point par point. */
  nappe(f: (u: number, v: number) => P3, nu: number, nv: number, couleur?: (u: number, v: number) => Couleur): this {
    const b = this.n,
      e = 0.01;
    for (let j = 0; j <= nv; j++)
      for (let i = 0; i <= nu; i++) {
        const u = i / nu,
          v = j / nv,
          p = f(u, v),
          a = f(u + e, v),
          c = f(u, v + e),
          A = [a[0] - p[0], a[1] - p[1], a[2] - p[2]],
          B = [c[0] - p[0], c[1] - p[1], c[2] - p[2]];
        let n = [A[1] * B[2] - A[2] * B[1], A[2] * B[0] - A[0] * B[2], A[0] * B[1] - A[1] * B[0]];
        const l = Math.hypot(...n) || 1;
        n = n.map((q) => q / l);
        if (couleur) this.c = rgb(couleur(u, v));
        this.som(p[0], p[1], p[2], n[0], n[1], n[2]);
      }
    for (let j = 0; j < nv; j++)
      for (let i = 0; i < nu; i++) {
        const a = b + j * (nu + 1) + i;
        this.quad(a, a + 1, a + nu + 2, a + nu + 1);
      }
    return this;
  }
  /** Pour la carte graphique : 24 octets par sommet. */
  emballer() {
    const s = new ArrayBuffer(this.n * 24),
      f = new Float32Array(s),
      b = new Int8Array(s),
      o = new Uint8Array(s);
    for (let i = 0; i < this.n; i++) {
      f[i * 6] = this.P[i * 3];
      f[i * 6 + 1] = this.P[i * 3 + 1];
      f[i * 6 + 2] = this.P[i * 3 + 2];
      for (let k = 0; k < 4; k++) b[i * 24 + 12 + k] = Math.max(-127, Math.min(127, this.N[i * 4 + k] * 127));
      for (let k = 0; k < 6; k++) o[i * 24 + 16 + k] = Math.max(0, Math.min(255, this.C[i * 8 + k]));
    }
    return { sommets: new Uint8Array(s), indices: new Uint32Array(this.I) };
  }
}
