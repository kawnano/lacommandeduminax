/**
 * Un maillage 3D construit par le code, à la manière des figurines : des boîtes aux bords arrondis, des prismes.
 * Chaque sommet porte sa position, sa normale, sa couleur (sRGB, 0 à 1), sa brillance, et deux réglages :
 * `lum` (s'allume la nuit : fenêtres, vitrines) et une place dans la texture des enseignes (`u`, `v`, `tex`).
 * Sans navigateur : on peut construire un décor côté serveur ou dans un test. Le dessin est dans ./rue.ts.
 */

export type Vec3 = readonly [number, number, number];
export type Couleur = readonly [number, number, number];
export type Options = {
  /** Brillance : 0 mat, 1 verre. */
  g?: number;
  /** S'allume la nuit : de 0 à 1 en lumière chaude, de 1 à 2 dans sa propre couleur (écrans, néons). */
  lum?: number;
  /** Repère tourné : les trois axes (unitaires) de la boîte. */
  axes?: readonly [Vec3, Vec3, Vec3];
  /** La face avant (vers -z) prend cette zone de la texture des enseignes : u0, v0, u1, v1. */
  uv?: readonly [number, number, number, number];
  /** La couleur des lettres de cette zone : 1 crème (enseignes), 2 encre sombre, 3 blanc, 4 rouge, 5 or. */
  encre?: number;
};

/** Sommets : 12 nombres chacun (position 3, normale 3, couleur 3, brillance, lum, tex), plus u, v. */
export const PAR_SOMMET = 14;

export function hex(h: string): Couleur {
  const n = parseInt(h.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}
export const melange = (a: Couleur, b: Couleur, t: number): Couleur => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];

const FACES: readonly { n: Vec3; u: Vec3; v: Vec3 }[] = [
  { n: [1, 0, 0], u: [0, 0, -1], v: [0, 1, 0] },
  { n: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0] },
  { n: [0, 1, 0], u: [1, 0, 0], v: [0, 0, -1] },
  { n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1] },
  { n: [0, 0, 1], u: [-1, 0, 0], v: [0, 1, 0] },
  { n: [0, 0, -1], u: [1, 0, 0], v: [0, 1, 0] },
];

export class Maillage {
  s: number[] = [];
  i: number[] = [];
  /** Simple : sans arrondis ni boules découpées, pour les immeubles au loin (dix fois moins de triangles). */
  constructor(readonly simple = false) {}

  private sommet(p: Vec3, n: Vec3, c: Couleur, o: Options, u = 0, v = 0, tex = 0) {
    this.s.push(p[0], p[1], p[2], n[0], n[1], n[2], c[0], c[1], c[2], o.g ?? 0.25, o.lum ?? 0, tex, u, v);
    return this.s.length / PAR_SOMMET - 1;
  }

  /**
   * Une boîte de centre c et de demi-tailles h, aux bords arrondis de rayon r. Les sommets se serrent près des bords :
   * les faces restent plates, les arêtes s'arrondissent, comme le plastique des figurines.
   */
  boite(c: Vec3, h: Vec3, couleur: Couleur, r = 0.03, o: Options = {}) {
    const [ax, ay, az] = o.axes ?? [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ];
    const rr = this.simple ? 0 : Math.max(0, Math.min(r, h[0], h[1], h[2]));
    const vers = (l: Vec3): Vec3 => [c[0] + ax[0] * l[0] + ay[0] * l[1] + az[0] * l[2], c[1] + ax[1] * l[0] + ay[1] * l[1] + az[1] * l[2], c[2] + ax[2] * l[0] + ay[2] * l[1] + az[2] * l[2]];
    const tourne = (l: Vec3): Vec3 => [ax[0] * l[0] + ay[0] * l[1] + az[0] * l[2], ax[1] * l[0] + ay[1] * l[1] + az[1] * l[2], ax[2] * l[0] + ay[2] * l[1] + az[2] * l[2]];
    for (const f of FACES) {
      const hu = Math.abs(f.u[0] * h[0] + f.u[1] * h[1] + f.u[2] * h[2]),
        hv = Math.abs(f.v[0] * h[0] + f.v[1] * h[1] + f.v[2] * h[2]),
        hn = Math.abs(f.n[0] * h[0] + f.n[1] * h[1] + f.n[2] * h[2]);
      const tu = rr > 0 ? [-hu, -hu + rr, hu - rr, hu] : [-hu, hu],
        tv = rr > 0 ? [-hv, -hv + rr, hv - rr, hv] : [-hv, hv];
      const avant = o.uv && f.n[2] === -1;
      const base = this.s.length / PAR_SOMMET;
      for (const b of tv)
        for (const a of tu) {
          const p: Vec3 = [f.n[0] * hn + f.u[0] * a + f.v[0] * b, f.n[1] * hn + f.u[1] * a + f.v[1] * b, f.n[2] * hn + f.u[2] * a + f.v[2] * b];
          // le point le plus proche dans la boîte rétrécie de r, puis on ressort de r le long de la normale
          const q: Vec3 = [Math.max(-h[0] + rr, Math.min(h[0] - rr, p[0])), Math.max(-h[1] + rr, Math.min(h[1] - rr, p[1])), Math.max(-h[2] + rr, Math.min(h[2] - rr, p[2]))];
          let d: Vec3 = [p[0] - q[0], p[1] - q[1], p[2] - q[2]];
          const ld = Math.hypot(d[0], d[1], d[2]);
          d = ld > 1e-6 ? [d[0] / ld, d[1] / ld, d[2] / ld] : f.n;
          const l: Vec3 = ld > 1e-6 ? [q[0] + d[0] * rr, q[1] + d[1] * rr, q[2] + d[2] * rr] : p;
          if (avant) {
            const [u0, v0, u1, v1] = o.uv!;
            this.sommet(vers(l), tourne(d), couleur, o, u0 + ((a + hu) / (2 * hu)) * (u1 - u0), v1 + ((b + hv) / (2 * hv)) * (v0 - v1), o.encre ?? 1);
          } else this.sommet(vers(l), tourne(d), couleur, o);
        }
      const nu = tu.length;
      for (let y = 0; y < tv.length - 1; y++)
        for (let x = 0; x < nu - 1; x++) {
          const k = base + y * nu + x;
          this.i.push(k, k + 1, k + nu + 1, k, k + nu + 1, k + nu);
        }
    }
  }

  /** Une boule (une boîte entièrement arrondie, assez découpée pour être ronde). */
  boule(c: Vec3, r: number, couleur: Couleur, o: Options = {}, n = 3) {
    if (this.simple) n = 1;
    const base = this.s.length / PAR_SOMMET;
    for (const f of FACES) {
      const b0 = this.s.length / PAR_SOMMET;
      for (let y = 0; y <= n; y++)
        for (let x = 0; x <= n; x++) {
          const a = (x / n) * 2 - 1,
            b = (y / n) * 2 - 1;
          const p = [f.n[0] + f.u[0] * a + f.v[0] * b, f.n[1] + f.u[1] * a + f.v[1] * b, f.n[2] + f.u[2] * a + f.v[2] * b];
          const l = Math.hypot(p[0], p[1], p[2]);
          const d: Vec3 = [p[0] / l, p[1] / l, p[2] / l];
          this.sommet([c[0] + d[0] * r, c[1] + d[1] * r, c[2] + d[2] * r], d, couleur, o);
        }
      for (let y = 0; y < n; y++)
        for (let x = 0; x < n; x++) {
          const k = b0 + y * (n + 1) + x;
          this.i.push(k, k + 1, k + n + 2, k, k + n + 2, k + n + 1);
        }
    }
    return base;
  }

  /**
   * Un prisme : un polygone du plan (a, y) poussé le long de l'axe z, de z0 à z1. Les deux bouts prennent `bouts`,
   * les côtés prennent `cotes` (un toit, un pignon). Le polygone tourne dans le sens inverse des aiguilles d'une montre.
   * Axe "x" : le polygone est dans le plan (z, y) ; axe "y" : il est à plat, dans le plan (x, z), poussé vers le haut.
   */
  prisme(pts: readonly (readonly [number, number])[], z0: number, z1: number, cotes: Couleur, bouts: Couleur, o: Options = {}, axe: "x" | "y" | "z" = "z") {
    const P = (a: number, y: number, z: number): Vec3 => (axe === "z" ? [a, y, z] : axe === "x" ? [z, y, a] : [a, z, y]);
    const N = P;
    const sens = axe === "z" ? 1 : -1;
    for (let k = 0; k < pts.length; k++) {
      const [a0, y0] = pts[k],
        [a1, y1] = pts[(k + 1) % pts.length];
      const l = Math.hypot(a1 - a0, y1 - y0) || 1;
      const n = N((y1 - y0) / l, -(a1 - a0) / l, 0);
      const b = this.s.length / PAR_SOMMET;
      this.sommet(P(a0, y0, z0), n, cotes, o);
      this.sommet(P(a1, y1, z0), n, cotes, o);
      this.sommet(P(a1, y1, z1), n, cotes, o);
      this.sommet(P(a0, y0, z1), n, cotes, o);
      if (sens > 0) this.i.push(b, b + 2, b + 1, b, b + 3, b + 2);
      else this.i.push(b, b + 1, b + 2, b, b + 2, b + 3);
    }
    for (const [z, nz] of [
      [z0, -1],
      [z1, 1],
    ] as const) {
      const b = this.s.length / PAR_SOMMET;
      for (const [a, y] of pts) this.sommet(P(a, y, z), N(0, 0, nz), bouts, o);
      for (let k = 1; k < pts.length - 1; k++) {
        const devant = (nz < 0) === sens > 0;
        if (devant) this.i.push(b, b + k, b + k + 1);
        else this.i.push(b, b + k + 1, b + k);
      }
    }
  }

  /**
   * Une pièce tournée (gobelet, chapeau, pièce de monnaie, bouteille) : le profil [rayon, hauteur], du bas vers le haut,
   * tourne autour de l'axe vertical du point c. Un point répété fait une arête vive. `o.axes` couche ou tourne la pièce
   * (le deuxième axe est celui de la rotation).
   */
  tour(profil: readonly (readonly [number, number])[], c: Vec3, couleur: Couleur, o: Options = {}, n = 20) {
    if (this.simple) n = Math.max(6, n >> 1);
    const [ax, ay, az] = o.axes ?? [
      [1, 0, 0],
      [0, 1, 0],
      [0, 0, 1],
    ];
    const monde = (l: Vec3): Vec3 => [ax[0] * l[0] + ay[0] * l[1] + az[0] * l[2], ax[1] * l[0] + ay[1] * l[1] + az[1] * l[2], ax[2] * l[0] + ay[2] * l[1] + az[2] * l[2]];
    const meme = (a: readonly [number, number], b: readonly [number, number] | undefined) => !!b && a[0] === b[0] && a[1] === b[1];
    const k = profil.length;
    for (let j = 0; j < k; j++) {
      const p = profil[j];
      const av = meme(p, profil[j - 1]) ? p : (profil[j - 1] ?? p),
        ap = meme(p, profil[j + 1]) ? p : (profil[j + 1] ?? p);
      const dr = ap[0] - av[0],
        dy = ap[1] - av[1],
        l = Math.hypot(dr, dy) || 1;
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * Math.PI * 2,
          ca = Math.cos(a),
          sa = Math.sin(a);
        const q = monde([p[0] * ca, p[1], p[0] * sa]);
        this.sommet([c[0] + q[0], c[1] + q[1], c[2] + q[2]], monde([(dy / l) * ca, -dr / l, (dy / l) * sa]), couleur, o);
      }
    }
    const b = this.s.length / PAR_SOMMET - k * (n + 1);
    for (let j = 0; j < k - 1; j++)
      for (let i = 0; i < n; i++) {
        const q = b + j * (n + 1) + i;
        this.i.push(q, q + n + 1, q + 1, q + 1, q + n + 1, q + n + 2);
      }
  }

  ajouter(m: Maillage) {
    const decal = this.s.length / PAR_SOMMET;
    for (const v of m.s) this.s.push(v);
    for (const k of m.i) this.i.push(k + decal);
  }
}
