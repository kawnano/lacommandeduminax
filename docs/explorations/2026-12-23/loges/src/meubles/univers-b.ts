/** Les objets venus des jeux, deuxième moitié : le poste, la fête foraine, le bal, l'ascenseur, la classe, le bureau du Parrain, le théâtre. */
import type { Meuble } from "../format";
import { hasard, melange, nuance, type Couleur, type P3, type Volume } from "../volume";

const PI = Math.PI;
type Contour = [number, number][];

/** Un demi-disque posé sur son côté plat, à la hauteur `y`. */
const demi = (R: number, y = 0, n = 30): Contour => Array.from({ length: n + 1 }, (_, i) => [Math.cos((i / n) * PI) * R, y + Math.sin((i / n) * PI) * R]);
/** Une part de disque, à plat face à nous. */
function part(m: Volume, x: number, y: number, z: number, r0: number, r1: number, a0: number, a1: number, n = 6) {
  return m.nappe((u, v) => {
    const a = a0 + (a1 - a0) * v;
    const r = r0 + (r1 - r0) * u;
    return [x + Math.cos(a) * r, y + Math.sin(a) * r, z];
  }, 1, n);
}
/** Un arc en boudin, face à nous. */
function arc(m: Volume, x: number, y: number, z: number, R: number, r: number, a0: number, a1: number, n = 24, coupe = 8) {
  // modelé couché puis redressé : un tube qui passe par la verticale se pincerait
  return face(m, x, y, z, () => void m.tube(Array.from({ length: n + 1 }, (_, i) => [Math.cos(a0 + ((a1 - a0) * i) / n) * R, 0, -Math.sin(a0 + ((a1 - a0) * i) / n) * R]), r, coupe));
}
/** Un cerceau debout, face à nous. */
const cerceau = (m: Volume, x: number, y: number, z: number, R: number, r: number, n = 26, coupe = 7) => arc(m, x, y, z, R, r, 0, PI * 2, n, coupe);
/** Ce que fait f, couché : son axe debout pointe vers nous. */
const face = (m: Volume, x: number, y: number, z: number, f: () => void) => m.poser(x, y, z, { rx: PI / 2 }, f);
/** Une rondelle face à nous, bords doux. */
const rond = (m: Volume, x: number, y: number, z: number, r: number, ep: number, bord = 0.015, seg = 24) => face(m, x, y, z, () => void m.fut(0, 0, 0, r, ep, bord, seg));
/** Une tête de vis bombée. */
const vis = (m: Volume, x: number, y: number, z: number, r = 0.02) => m.boule(x, y, z, r, r, r * 0.6, 8);
/** Une flamme de bougie. */
const flamme = (m: Volume, x: number, y: number, z: number, e = 1) => {
  m.lueur("#ffb03a", 1).tour(x, y, z, [[0, 0], [0.02 * e, 0.012 * e], [0.027 * e, 0.035 * e], [0.017 * e, 0.07 * e], [0.004 * e, 0.105 * e], [0, 0.11 * e]], 10);
  return m.lueur("#fff3c4", 1).boule(x, y + 0.032 * e, z, 0.029 * e, 0.024 * e, 0.029 * e, 8);
};
/** Un boyau lissé qui suit des points sans jamais se pincer, même debout ; bouts ronds. `plat` écrase la section sur le côté. */
function boyau(m: Volume, pts: P3[], r: number | ((u: number) => number), coupe = 8, pas = 5, plat = 1) {
  const Q: P3[] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b, c, d] = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]];
    for (let j = 0; j < pas; j++) {
      const t = j / pas;
      Q.push([0, 1, 2].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t)) as P3);
    }
  }
  Q.push(pts[pts.length - 1]);
  const croix = (a: number[], b: number[]) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const uni = (a: number[]) => a.map((v) => v / (Math.hypot(...a) || 1));
  const n = Q.length - 1;
  const R = (k: number) => (typeof r === "function" ? r(k / n) : r);
  let u: number[] = [];
  const b = m.n;
  const rang = (c: number[], U: number[], V: number[], ray: number, d: number[], pente: number) => {
    for (let i = 0; i <= coupe; i++) {
      const o = (i / coupe) * PI * 2;
      const [x, y] = [Math.cos(o), Math.sin(o)];
      const N = uni([0, 1, 2].map((k) => (U[k] * x) / plat + V[k] * y + d[k] * pente));
      m.som(c[0] + (U[0] * x * plat + V[0] * y) * ray, c[1] + (U[1] * x * plat + V[1] * y) * ray, c[2] + (U[2] * x * plat + V[2] * y) * ray, N[0], N[1], N[2]);
    }
  };
  let rangs = 0;
  for (let k = 0; k <= n; k++) {
    const [q0, q1] = [Q[Math.max(0, k - 1)], Q[Math.min(n, k + 1)]];
    const d = uni([q1[0] - q0[0], q1[1] - q0[1], q1[2] - q0[2]]);
    if (!k) u = Math.abs(d[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0];
    const w = u[0] * d[0] + u[1] * d[1] + u[2] * d[2];
    u = uni(u.map((v, i) => v - w * d[i]));
    const v = croix(d, u);
    const ray = R(k);
    const bout = (s: number, a: number) => rang(Q[k].map((q, i) => q + d[i] * s * Math.sin(a) * ray), u, v, ray * Math.cos(a), d, s * Math.tan(Math.min(1.5, a)));
    if (!k) for (const a of coupe > 9 ? [PI / 2, 1.05, 0.55] : [PI / 2, 0.8]) bout(-1, a), rangs++;
    rang(Q[k], u, v, ray, d, 0), rangs++;
    if (k === n) for (const a of coupe > 9 ? [0.55, 1.05, PI / 2] : [0.8, PI / 2]) bout(1, a), rangs++;
  }
  for (let k = 0; k < rangs - 1; k++) for (let i = 0; i < coupe; i++) {
    const a = b + k * (coupe + 1) + i;
    m.quad(a, a + 1, a + coupe + 2, a + coupe + 1);
  }
  return m;
}
/** Une bougie, sa coulure et sa flamme. */
const bougie = (m: Volume, x: number, y: number, z: number, h = 0.16, r = 0.026) => {
  m.peindre("#fff6e2", { brille: 0.3, braise: 0.12 }).fut(x, y, z, r, h, 0.012, 12);
  m.baton([x + r * 0.95, y + h * 0.97, z + r * 0.3], [x + r, y + h * 0.55, z + r * 0.3], r * 0.32, 6);
  return flamme(m, x, y + h, z, 1);
};

const POSTE: readonly Meuble[] = [
  {
    id: "bureau-enquete",
    nom: "Bureau d'enquête",
    rayon: "tables",
    univers: "poste",
    pose: "sol",
    l: 1.95,
    p: 0.98,
    h: 1.5,
    allume: true,
    lampe: { x: -0.3, y: 1.15, z: 0.02, c: [1.0, 0.84, 0.5], portee: 3.2, force: 1.3 },
    dessus: [{ y: 0.79, l: 0.8, p: 0.6, x: 0.02, z: -0.06 }],
    couleurs: [["#e08a34", "#2a62bd", "#f0b63a", "#17264a"], ["#c98f5a", "#2c7a5c", "#f0b63a", "#17342c"], ["#8a5232", "#c8443a", "#f0b63a", "#3a1a1e"]],
    corps(m, [bois, a, or, noir]) {
      m.bois(bois).bloc(0, 0.735, 0, 0.965, 0.055, 0.48, 0.05, { seg: 3 });
      for (const s of [-1, 1]) {
        m.laque(noir).bloc(s * 0.66, 0.05, 0, 0.23, 0.05, 0.38, 0.03);
        m.laque(a).bloc(s * 0.66, 0.38, 0, 0.26, 0.315, 0.42, 0.05);
        // devant : un panneau et ses quatre vis ; derrière : trois tiroirs
        m.laque(nuance(a, 1.18)).bloc(s * 0.66, 0.38, 0.42, 0.19, 0.235, 0.02, 0.018);
        m.or(or);
        for (const x of [-0.15, 0.15]) for (const y of [0.19, 0.57]) vis(m, s * 0.66 + x, y, 0.442);
        for (const y of [0.57, 0.38, 0.19]) {
          m.laque(nuance(a, 1.18)).bloc(s * 0.66, y, -0.42, 0.21, 0.08, 0.025, 0.02);
          m.acier().bloc(s * 0.66, y, -0.46, 0.07, 0.016, 0.018, 0.014, { seg: 1 });
        }
      }
      // le grand panneau, avec l'étoile du shérif
      m.laque(nuance(a, 0.82)).bloc(0, 0.44, 0.24, 0.42, 0.25, 0.035, 0.03);
      m.laque("#fbf3e0");
      rond(m, 0, 0.44, 0.265, 0.2, 0.03);
      m.or(or).etoile(0, 0.44, 0.315, 0.175, 0.05, { creux: 0.52 });
      for (let i = 0; i < 5; i++) m.boule(Math.cos(PI / 2 + (i * PI * 2) / 5) * 0.175, 0.44 + Math.sin(PI / 2 + (i * PI * 2) / 5) * 0.175, 0.315, 0.026, 0.026, 0.026, 8);
      // la lampe d'interrogatoire, braquée sur le suspect
      m.laque(noir).fut(-0.74, 0.785, -0.2, 0.13, 0.045, 0.02, 24);
      m.acier().baton([-0.74, 0.83, -0.2], [-0.82, 1.13, -0.22], 0.02).baton([-0.82, 1.13, -0.22], [-0.52, 1.36, -0.12], 0.02);
      m.or(or).boule(-0.82, 1.13, -0.22, 0.04, 0.04, 0.04, 12).boule(-0.52, 1.36, -0.12, 0.04, 0.04, 0.04, 12);
      m.poser(-0.47, 1.34, -0.1, { rx: -0.35, rz: 0.62 }, () => {
        m.laque(a).tour(0, 0, 0, [[0.215, -0.24], [0.218, -0.225], [0.2, -0.19], [0.1, -0.03], [0.07, 0.03], [0.06, 0.06], [0, 0.07]], 26);
        m.peindre("#fff2c8", { brille: 0.4, braise: 0.7 }).tour(0, 0, 0, [[0, -0.03], [0.08, -0.035], [0.2, -0.225], [0.215, -0.24]], 26);
        m.lueur("#fff3c8").boule(0, -0.13, 0, 0.065, 0.075, 0.065, 12);
      });
      // le goûter des forces de l'ordre : un beignet entamé du regard
      m.laque("#ffffff").tour(0.7, 0.79, 0.22, [[0, 0], [0.09, 0.002], [0.15, 0.022], [0.155, 0.03], [0.14, 0.03], [0.09, 0.014], [0, 0.012]], 24);
      m.peindre("#e2a45c", { brille: 0.3 }).anneau(0.7, 0.85, 0.22, 0.078, 0.05, { seg: 20 });
      m.laque("#ff8fb8").nappe((u, v) => {
        const t = u * PI * 2;
        const q = -0.15 + v * (PI + 0.3) + 0.24 * Math.sin(t * 5) * (v < 0.5 ? -1 : 1) * Math.abs(v - 0.5) * 2;
        return [0.7 + Math.cos(t) * (0.078 + 0.055 * Math.cos(q)), 0.853 + 0.055 * Math.sin(q), 0.22 + Math.sin(t) * (0.078 + 0.055 * Math.cos(q))];
      }, 30, 6);
      const R = hasard(5);
      for (let i = 0; i < 12; i++) {
        const t = i * 0.54 * 1.02;
        const r = 0.078 + (R() - 0.5) * 0.05;
        const b = R() * 3;
        m.laque(["#fff27a", "#5cc8f0", "#ffffff"][i % 3]).baton([0.7 + Math.cos(t) * r - Math.cos(b) * 0.011, 0.908, 0.22 + Math.sin(t) * r - Math.sin(b) * 0.011], [0.7 + Math.cos(t) * r + Math.cos(b) * 0.011, 0.908, 0.22 + Math.sin(t) * r + Math.sin(b) * 0.011], 0.006, 5);
      }
      // les dossiers, et les menottes
      for (const [i, c] of ["#f3d27a", "#e8b95a", "#f7e0a0"].entries()) m.tissu(c).poser(0.66, 0.805 + i * 0.03, -0.22, { ry: 0.12 - i * 0.13 }, () => void m.bloc(0, 0, 0, 0.17, 0.014, 0.13, 0.012, { seg: 1 }));
      m.laque("#d8302a").poser(0.66, 0.883, -0.22, { ry: -0.14 }, () => void m.bloc(0, 0, 0, 0.1, 0.006, 0.025, 0.005, { seg: 1 }));
      m.acier().anneau(-0.66, 0.808, 0.3, 0.07, 0.016, { seg: 18, coupe: 7 }).anneau(-0.44, 0.808, 0.33, 0.07, 0.016, { seg: 18, coupe: 7 });
      m.anneau(-0.565, 0.808, 0.315, 0.022, 0.008, { seg: 10, coupe: 5 }).anneau(-0.532, 0.808, 0.318, 0.022, 0.008, { seg: 10, coupe: 5 });
    },
  },
  {
    id: "cadran-balance",
    nom: "Cadran de la balance",
    rayon: "murs",
    univers: "poste",
    pose: "mur",
    l: 2.0,
    p: 0.26,
    h: 1.3,
    couleurs: [["#2a62bd", "#f6ecd6", "#17264a"], ["#c8443a", "#f6ecd6", "#3a1a1e"], ["#2f8078", "#f6ecd6", "#12302c"]],
    corps(m, [a, creme, noir]) {
      const y0 = -0.24;
      m.laque(a).plaque(demi(0.88, y0 - 0.02, 40), 0, 0, 0.08, 0.16, 0.04);
      m.or().plaque(demi(0.765, y0, 40), 0, 0, 0.11, 0.12, 0.012);
      m.peindre(creme, { brille: 0.45 }).plaque(demi(0.735, y0, 40), 0, 0, 0.112, 0.13, 0.006);
      // les parts : on est froid, tiède, brûlant, pile
      const Z = 0.182;
      const parts: [number, number, string][] = [[1.52, 1.3, "#f7c948"], [1.3, 1.08, "#f08a2c"], [1.08, 0.86, "#1fa04e"], [0.86, 0.64, "#f08a2c"], [0.64, 0.42, "#f7c948"]];
      for (const [a0, a1, c] of parts) part(m.laque(c), 0, y0, Z, 0.1, 0.72, a1, a0);
      m.laque(noir);
      for (let i = 0; i <= 22; i++) {
        const t = 0.1 + (i / 22) * (PI - 0.2);
        if (t > 0.36 && t < 1.58) continue;
        const r = i % 4 === 2 ? 0.55 : 0.62;
        m.baton([Math.cos(t) * r, y0 + Math.sin(t) * r, Z + 0.004], [Math.cos(t) * 0.69, y0 + Math.sin(t) * 0.69, Z + 0.004], i % 4 === 2 ? 0.014 : 0.009, 6);
      }
      // le socle, le froid et le chaud
      m.laque(a).bloc(0, y0 - 0.19, 0.1, 0.94, 0.19, 0.1, 0.045, { seg: 3 });
      m.laque(noir).bloc(0, y0 - 0.375, 0.115, 0.99, 0.035, 0.115, 0.03);
      m.peindre(creme, { brille: 0.45 });
      for (const s of [-1, 1]) m.bloc(s * 0.5, y0 - 0.18, 0.2, 0.36, 0.115, 0.012, 0.01);
      m.laque("#2f9ee8");
      for (let i = 0; i < 3; i++) {
        const t = PI / 2 + (i * PI) / 3;
        const [c, s] = [Math.cos(t), Math.sin(t)];
        m.baton([-0.5 - c * 0.085, y0 - 0.18 - s * 0.085, 0.222], [-0.5 + c * 0.085, y0 - 0.18 + s * 0.085, 0.222], 0.014, 6);
      }
      const feu = (e: number): Contour => ([[0, -0.1], [0.05, -0.09], [0.078, -0.045], [0.07, 0.01], [0.05, 0.035], [0.035, 0.02], [0.03, 0.06], [0, 0.11], [-0.02, 0.06], [-0.045, 0.035], [-0.072, -0.01], [-0.075, -0.05], [-0.05, -0.09]] as Contour).map(([x, y]) => [x * e, y * e]);
      m.laque("#ee4a2a").plaque(feu(1), 0.5, y0 - 0.18, 0.222, 0.03, 0.008);
      m.laque("#ffd24a").plaque(feu(0.5), 0.5, y0 - 0.21, 0.236, 0.02, 0.006);
      m.or();
      for (const s of [-1, 1]) for (const y of [-0.3, -0.06]) vis(m, s * 0.9, y0 + y, 0.2, 0.018);
    },
    parties: [
      {
        id: "aiguille",
        pivot: [0, -0.24, 0.2],
        faire(m, [, , noir]) {
          m.laque("#e8281e").plaque([[-0.045, 0], [0.045, 0], [0.012, 0.62], [0, 0.64], [-0.012, 0.62]], 0, 0, 0.018, 0.03, 0.008);
          m.laque(noir);
          rond(m, 0, 0, -0.01, 0.12, 0.055, 0.02, 26);
          m.or().boule(0, 0, 0.045, 0.055, 0.055, 0.035, 14);
        },
        // elle hésite, frémit, et repasse par le vert
        bouger: (e) => ({ rz: -0.6 + 0.55 * Math.sin(e.t * 0.8) + 0.12 * Math.sin(e.t * 2.7) + 0.02 * Math.sin(e.t * 19) }),
      },
    ],
  },
  {
    id: "gyrophare",
    nom: "Gyrophare",
    rayon: "lumieres",
    univers: "poste",
    pose: "objet",
    l: 0.44,
    p: 0.44,
    h: 0.48,
    allume: true,
    lampe: { x: 0, y: 0.4, z: 0.15, c: [0.25, 0.5, 1.0], portee: 3.4, force: 1.5 },
    couleurs: [["#1746e8", "#17264a"], ["#e81712", "#2a1a1c"], ["#ff8a0a", "#2c2420"]],
    corps(m, [, noir]) {
      m.laque(noir).tour(0, 0, 0, [[0, 0], [0.2, 0], [0.215, 0.012], [0.215, 0.045], [0.19, 0.075], [0.17, 0.085], [0.17, 0.115], [0.155, 0.125], [0, 0.125]], 30);
      m.acier().anneau(0, 0.105, 0, 0.17, 0.014, { seg: 30, coupe: 6 });
      for (let i = 0; i < 6; i++) m.boule(Math.cos(i * 1.047) * 0.193, 0.068, Math.sin(i * 1.047) * 0.193, 0.014, 0.01, 0.014, 6);
    },
    verre(m, [a]) {
      m.peindre(a, { brille: 1, braise: 0.5 }).tour(0, 0.12, 0, [[0.155, 0], [0.16, 0.03], [0.16, 0.16], ...Array.from({ length: 9 }, (_, i) => [Math.cos(((i + 1) / 9) * (PI / 2)) * 0.16, 0.18 + Math.sin(((i + 1) / 9) * (PI / 2)) * 0.155])], 32);
    },
    parties: [
      {
        id: "phare",
        pivot: [0, 0.13, 0],
        faire(m, [a]) {
          m.acier().fut(0, 0, 0, 0.05, 0.05, 0.01, 14);
          m.lueur(melange(a, "#ffffff", 0.75)).boule(0, 0.13, 0.01, 0.052, 0.075, 0.052, 12);
          // le miroir : une demi-coquille
          m.acier("#eef4ff").nappe((u, v) => {
            const t = -PI / 2 + (u - 0.5) * 2.9;
            return [Math.cos(t) * 0.11, 0.035 + v * 0.2, Math.sin(t) * 0.11 * (0.7 + 0.3 * Math.sin(v * PI))];
          }, 16, 5);
        },
        bouger: (e) => ({ ry: e.allume ? e.t * 6 : 0 }),
      },
    ],
  },
  {
    id: "mur-indices",
    nom: "Mur d'indices",
    rayon: "murs",
    univers: "poste",
    pose: "mur",
    l: 2.2,
    p: 0.14,
    h: 1.45,
    couleurs: [["#a5683a", "#d9a566"], ["#2a62bd", "#d9a566"], ["#3a2a26", "#cf9a5e"]],
    corps(m, [cadre, liege]) {
      m.tissu(liege).bloc(0, 0, 0.03, 1.02, 0.65, 0.03, 0.01);
      const R = hasard(21);
      for (let i = 0; i < 60; i++) {
        const [x, y, r] = [(R() - 0.5) * 1.95, (R() - 0.5) * 1.2, 0.008 + R() * 0.012];
        m.tissu(nuance(liege, 0.72 + R() * 0.5)).boule(x, y, 0.06, r, r * 0.8, 0.004, 5);
      }
      m.bois(cadre);
      for (const s of [-1, 1]) {
        m.bloc(0, s * 0.66, 0.05, 1.1, 0.06, 0.05, 0.03);
        m.bloc(s * 1.04, 0, 0.05, 0.06, 0.72, 0.05, 0.03);
      }
      m.or();
      for (const x of [-1, 1]) for (const y of [-1, 1]) vis(m, x * 1.04, y * 0.66, 0.1, 0.022);
      // les suspects, en photo : un ours, un barbu, une souris, une couronne
      const photo = (x: number, y: number, rz: number, fond: string, f: () => void) =>
        m.poser(x, y, 0.075, { rz }, () => {
          m.peindre("#fffaf0", { brille: 0.35 }).bloc(0, 0, 0, 0.165, 0.2, 0.008, 0.006, { seg: 1 });
          m.peindre(fond, { brille: 0.4 }).bloc(0, 0.03, 0.006, 0.135, 0.135, 0.008, 0.005, { seg: 1 });
          f();
        });
      const yeux = (x: number, y: number, z: number) => {
        for (const s of [-1, 1]) m.laque("#201a1c").boule(s * x, y, z, 0.012, 0.015, 0.006, 6);
      };
      photo(-0.72, 0.3, 0.08, "#8ed6b4", () => {
        m.tissu("#8a5530").boule(0, 0.02, 0.018, 0.09, 0.085, 0.02, 16);
        for (const s of [-1, 1]) m.tissu("#8a5530").boule(s * 0.065, 0.095, 0.018, 0.032, 0.032, 0.015, 10);
        m.tissu("#f0b98c").boule(0, 0.02, 0.03, 0.06, 0.05, 0.016, 14);
        m.tissu("#2a1c18").boule(0, -0.02, 0.038, 0.055, 0.035, 0.014, 12);
        yeux(0.024, 0.032, 0.047);
      });
      photo(0.02, 0.36, -0.05, "#f6c55e", () => {
        m.tissu("#e8b08a").boule(0, 0.045, 0.02, 0.085, 0.088, 0.022, 16);
        m.tissu("#241a1c").boule(0, -0.025, 0.03, 0.078, 0.05, 0.022, 14);
        yeux(0.03, 0.05, 0.043);
        for (const s of [-1, 1]) m.tissu("#241a1c").baton([s * 0.05, 0.088, 0.04], [s * 0.014, 0.07, 0.044], 0.007, 5);
      });
      photo(0.74, 0.28, -0.1, "#f39ab0", () => {
        m.tissu("#c98a5e").boule(0, 0.015, 0.018, 0.078, 0.075, 0.022, 14);
        for (const s of [-1, 1]) {
          m.tissu("#b9b3b8").boule(s * 0.07, 0.09, 0.018, 0.045, 0.045, 0.012, 12);
          m.tissu("#ff9db4").boule(s * 0.07, 0.09, 0.026, 0.028, 0.028, 0.01, 10);
        }
        m.tissu("#e8302a").bloc(0, 0.052, 0.03, 0.07, 0.013, 0.014, 0.01, { seg: 1 });
        yeux(0.028, 0.02, 0.04);
        m.laque("#ffffff").bloc(0, -0.032, 0.04, 0.012, 0.012, 0.006, 0.004, { seg: 1 });
      });
      // la carte du quartier, le mot, l'empreinte, le ticket
      m.poser(-0.3, -0.32, 0.07, { rz: -0.04 }, () => {
        m.peindre("#bfe3c4", { brille: 0.2 }).bloc(0, 0, 0, 0.27, 0.19, 0.008, 0.006, { seg: 1 });
        m.peindre("#8ec7ee", { brille: 0.2 }).nappe((u, v) => [-0.26 + u * 0.52, -0.1 + v * 0.07 + Math.sin(u * 7) * 0.035, 0.011], 16, 1);
        m.peindre("#fff6de", { brille: 0.2 });
        for (const [a, b, c, d] of [[-0.25, 0.1, 0.25, 0.14], [-0.12, -0.17, -0.06, 0.17], [0.12, -0.17, 0.1, 0.17]]) m.baton([a, b, 0.01], [c, d, 0.01], 0.009, 5);
        m.laque("#e8281e");
        for (const r of [PI / 4, -PI / 4]) m.baton([0.18 - Math.cos(r) * 0.04, 0.03 - Math.sin(r) * 0.04, 0.014], [0.18 + Math.cos(r) * 0.04, 0.03 + Math.sin(r) * 0.04, 0.014], 0.01, 5);
      });
      m.tissu("#ffe25c").poser(0.32, -0.12, 0.072, { rz: 0.12 }, () => void m.bloc(0, 0, 0, 0.1, 0.1, 0.007, 0.005, { seg: 1 }));
      m.tissu("#3a3550").poser(0.32, -0.12, 0.082, { rz: 0.12 }, () => {
        for (const [i, l] of [0.06, 0.045, 0.055].entries()) m.baton([-l, 0.035 - i * 0.035, 0], [l, 0.035 - i * 0.035, 0], 0.005, 5);
      });
      m.poser(0.7, -0.34, 0.07, { rz: 0.06 }, () => {
        m.peindre("#f7efe0", { brille: 0.2 }).bloc(0, 0, 0, 0.17, 0.2, 0.008, 0.006, { seg: 1 });
        m.peindre("#2a2a3a", { brille: 0.2 });
        for (let k = 1; k < 5; k++) m.tube(Array.from({ length: 15 }, (_, i) => [Math.cos(-0.9 + (i / 14) * 5 + k * 0.5) * k * 0.027, Math.sin(-0.9 + (i / 14) * 5 + k * 0.5) * k * 0.037, 0.011]), 0.006, 5);
      });
      m.tissu("#f29bc0").poser(-0.86, -0.36, 0.072, { rz: -0.14 }, () => void m.bloc(0, 0, 0, 0.09, 0.09, 0.007, 0.005, { seg: 1 }));
      m.laque("#c8304a").poser(-0.86, -0.355, 0.084, { rz: -0.14 }, () => void m.plaque([[0, -0.05], [0.05, 0.005], [0.045, 0.035], [0.022, 0.045], [0, 0.025], [-0.022, 0.045], [-0.045, 0.035], [-0.05, 0.005]], 0, 0, 0, 0.012, 0.004));
      // les fils rouges, de punaise en punaise : tout mène au barbu
      const P: P3[] = [[-0.71, 0.46, 0.12], [0.02, 0.52, 0.12], [0.75, 0.44, 0.12], [-0.12, -0.29, 0.12], [0.32, -0.04, 0.12], [0.7, -0.18, 0.12], [-0.86, -0.29, 0.12]];
      m.tissu("#e0201c");
      for (const [i, j] of [[0, 1], [1, 2], [1, 3], [1, 4], [4, 5], [2, 5], [0, 6], [6, 3]]) {
        const [a, b] = [P[i], P[j]];
        boyau(m, [a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - 0.035, 0.135], b], 0.0085, 5, 4);
      }
      for (const [i, p] of P.entries()) m.laque(["#2f7bff", "#e0201c", "#ffc531", "#e0201c", "#2f7bff", "#1fa04e", "#ffc531"][i]).boule(p[0], p[1], p[2] + 0.008, 0.028, 0.028, 0.026, 10);
    },
  },
  {
    id: "cellule",
    nom: "Cellule de dégrisement",
    rayon: "deco",
    univers: "poste",
    pose: "sol",
    l: 2.1,
    p: 1.3,
    h: 2.1,
    geste: "asseoir",
    places: [{ x: 0, y: 0.5, z: -0.2 }],
    couleurs: [["#a4e3c0", "#23805a", "#33415f", "#c98246"], ["#f3cfa0", "#c8643a", "#3a3340", "#8a5232"], ["#c4cdf0", "#4a5ab0", "#2c3050", "#c98246"]],
    corps(m, [mur, vert, fer, bois]) {
      m.peindre("#c9cdd2", { brille: 0.3 }).bloc(0, 0.05, 0, 1.03, 0.05, 0.64, 0.04, { seg: 2 });
      // le mur de la photo d'identité, avec ses traits de taille
      m.peindre(mur, { brille: 0.3 }).bloc(0, 1.05, -0.55, 0.98, 0.97, 0.07, 0.05, { seg: 2 });
      m.laque(vert).bloc(0, 0.3, -0.55, 0.985, 0.22, 0.08, 0.04);
      m.laque("#fff8e8").bloc(0, 0.54, -0.545, 0.99, 0.025, 0.085, 0.02);
      m.peindre(melange(vert, mur, 0.25), { brille: 0.3 });
      for (let i = 0; i < 8; i++) m.bloc(0, 0.75 + i * 0.145, -0.475, i % 3 ? 0.62 : 0.8, i % 3 ? 0.013 : 0.022, 0.01, 0.008, { seg: 1 });
      m.laque(vert);
      for (const x of [-0.5, 0, 0.5]) m.bloc(x, 1.27, -0.62, 0.05, 0.62, 0.02, 0.018);
      // des jours comptés à la craie
      m.tissu("#fffdf4");
      for (let i = 0; i < 4; i++) m.baton([0.66 + i * 0.045, 1.28, -0.472], [0.67 + i * 0.045, 1.42, -0.472], 0.008, 5);
      m.baton([0.63, 1.31, -0.466], [0.84, 1.4, -0.466], 0.008, 5);
      // la banquette, tenue par deux chaînes
      m.bois(bois).bloc(0, 0.44, -0.24, 0.74, 0.055, 0.26, 0.045, { seg: 3 });
      m.bois(nuance(bois, 0.75));
      for (const x of [-0.6, 0.6]) m.bloc(x, 0.25, -0.24, 0.05, 0.15, 0.2, 0.03);
      m.tissu("#f4efe2").poser(-0.52, 0.56, -0.26, { ry: 0.1 }, () => void m.coussin(0, 0, 0, 0.17, 0.07, 0.2, 0.03));
      // les barreaux ; ceux du milieu ont cédé
      m.peindre(fer, { brille: 0.65, metal: 0 });
      for (const y of [0.14, 1.98]) m.bloc(0, y, 0.54, 1.0, 0.055, 0.06, 0.04);
      for (const s of [-1, 1]) {
        m.bloc(s * 0.95, 1.05, 0.54, 0.065, 0.97, 0.065, 0.05);
        m.bloc(s * 0.95, 1.98, 0.02, 0.05, 0.05, 0.5, 0.04);
        for (const z of [-0.26, 0.0, 0.26]) m.tube([[s * 0.95, 0.08, z], [s * 0.95, 1.98, z]], 0.034, 10);
        for (const x of [0.58, 0.77]) m.tube([[s * x, 0.12, 0.54], [s * x, 1.98, 0.54]], 0.036, 10);
        boyau(m, [[s * 0.2, 0.12, 0.54], [s * 0.21, 0.4, 0.54], [s * 0.38, 0.72, 0.56], [s * 0.44, 1.05, 0.57], [s * 0.38, 1.38, 0.56], [s * 0.21, 1.7, 0.54], [s * 0.2, 1.98, 0.54]], 0.037, 10, 5);
      }
      m.or();
      for (const x of [-0.95, 0.95]) for (const y of [0.14, 1.98]) m.boule(x, y, 0.605, 0.028, 0.028, 0.016, 8);
      // le boulet, son anneau encore ouvert
      m.laque("#23262e").boule(0.62, 0.24, 0.28, 0.14, 0.14, 0.14, 18);
      m.acier();
      const ch: P3[] = [[0.5, 0.17, 0.33], [0.43, 0.125, 0.36], [0.36, 0.118, 0.36], [0.29, 0.118, 0.33], [0.22, 0.118, 0.31]];
      for (const [i, p] of ch.entries()) m.poser(...p, { rx: i % 2 ? PI / 2.6 : 0.2 }, () => void m.anneau(0, 0, 0, 0.034, 0.01, { seg: 10, coupe: 5 }));
      m.tube(Array.from({ length: 15 }, (_, i) => [0.1 + Math.cos(0.5 + i * 0.36) * 0.085, 0.122, 0.3 + Math.sin(0.5 + i * 0.36) * 0.085]), 0.018, 7);
    },
  },
  {
    id: "cone",
    nom: "Cône assermenté",
    rayon: "deco",
    univers: "poste",
    pose: "sol",
    l: 0.6,
    p: 0.6,
    h: 0.98,
    couleurs: [["#ff6a1f", "#ffffff", "#1d3f8a"], ["#e8302a", "#ffffff", "#17264a"], ["#ffc22e", "#2b2b33", "#1d3f8a"]],
    corps(m, [a, b, casq]) {
      m.peindre(nuance(a, 0.92), { brille: 0.45 }).bloc(0, 0.048, 0, 0.28, 0.048, 0.28, 0.045, { seg: 2 });
      const r = (y: number) => 0.21 - (y - 0.09) * 0.235;
      const bandes = [0.09, 0.27, 0.41, 0.54, 0.66, 0.8];
      m.peindre(a, { brille: 0.5 }).tour(0, 0, 0, [[0.25, 0.085], [0.235, 0.1], [0.215, 0.12]], 28);
      for (let i = 0; i < 5; i++) {
        const blanc = i % 2;
        const [y0, y1] = [bandes[i], bandes[i + 1]];
        const e = blanc ? 0.006 : 0;
        m.peindre(blanc ? b : a, { brille: 0.55 }).tour(0, 0, 0, [[r(y0), y0], [r(y0) + e, y0 + 0.004], [r(y1) + e, y1 - 0.004], [r(y1), y1]], 28);
      }
      // la casquette, un peu grande pour lui
      m.poser(0.0, 0.7, 0, { rx: 0.1, rz: -0.16 }, () => {
        m.laque(casq).tour(0, 0, 0, [[0.145, 0], [0.15, 0.01], [0.15, 0.075], [0.158, 0.085], [0.225, 0.15], [0.232, 0.17], [0.215, 0.195], [0.12, 0.215], [0, 0.22]], 28);
        m.tissu(nuance(casq, 0.55)).tour(0, 0, 0, [[0.153, 0.005], [0.158, 0.012], [0.158, 0.062], [0.153, 0.07]], 28);
        m.disque(0, 0.003, 0, 0.146, -1, 24);
        // la visière
        m.laque("#15171f");
        const vz = (d: number) => (u: number, v: number): P3 => {
          const t = PI / 2 + (0.5 - u) * 2.1;
          const q = 0.145 + v * 0.1 * Math.sin(u * PI) ** 0.6;
          return [Math.cos(t) * q, 0.012 - v * 0.045 * Math.sin(u * PI) + d, Math.sin(t) * q];
        };
        m.nappe(vz(0.006), 16, 4).nappe((u, v) => vz(-0.006)(1 - u, v), 16, 4);
        m.tube(Array.from({ length: 17 }, (_, i) => vz(0)(i / 16, 1)), 0.009, 6);
        m.or().poser(0, 0.11, 0.222, { rx: 0.12 }, () => void m.etoile(0, 0, 0, 0.072, 0.035, { creux: 0.55 }));
        m.tube(Array.from({ length: 13 }, (_, i) => { const t = PI / 2 + (0.5 - i / 12) * 2.1; return [Math.cos(t) * 0.162, 0.03, Math.sin(t) * 0.162]; }), 0.009, 6);
        for (const s of [-1, 1]) m.boule(Math.cos(PI / 2 + s * 1.05) * 0.162, 0.03, Math.sin(PI / 2 + s * 1.05) * 0.162, 0.017, 0.017, 0.017, 8);
      });
    },
  },
];

/** Une boule de barbe à papa : un nuage de boules serrées. */
function nuage(m: Volume, x: number, y: number, z: number, R: number, c: Couleur, graine = 3) {
  const H = hasard(graine);
  for (let i = 0; i < 15; i++) {
    const h = 1 - (2 * (i + 0.5)) / 15;
    const q = Math.sqrt(1 - h * h);
    const e = R * (0.42 + H() * 0.1);
    m.peindre(melange(c, "#ffffff", 0.1 + H() * 0.22), { brille: 0.12 }).boule(x + q * Math.cos(i * 2.4) * R * 0.66, y + h * R * 0.72, z + q * Math.sin(i * 2.4) * R * 0.66, e, e, e, R > 0.17 ? 11 : 9);
  }
}

const MANEGE: readonly Meuble[] = [
  {
    id: "wagon",
    nom: "Wagon du grand huit",
    rayon: "assises",
    univers: "manege",
    pose: "sol",
    l: 1.2,
    p: 1.7,
    h: 1.4,
    geste: "asseoir",
    places: [{ x: 0, y: 0.52, z: -0.12 }],
    couleurs: [["#5a2bc4", "#ff7d72", "#ffb52e", "#e8283e"], ["#e8283e", "#fff0d8", "#ffb52e", "#2a62bd"], ["#158a86", "#ffd05a", "#ffb52e", "#e8283e"], ["#ff8fb8", "#fff4e6", "#ffb52e", "#5a2bc4"]],
    corps(m, [a, siege, or, rail]) {
      // un bout de rail
      m.laque("#fff1e2");
      for (const s of [-1, 1]) m.baton([s * 0.34, 0.09, -0.76], [s * 0.34, 0.09, 0.76], 0.055, 12);
      m.laque(rail);
      for (const z of [-0.55, 0, 0.55]) m.bloc(0, 0.055, z, 0.42, 0.045, 0.06, 0.04, { seg: 1 });
      // la coque : elle monte vers le dossier
      const pow = (v: number, k: number) => Math.sign(v) * Math.pow(Math.abs(v), k);
      const bord = (t: number) => 0.7 + 0.42 * Math.pow(Math.max(0, 0.42 - Math.sin(t)) / 1.42, 1.25);
      const coque = (t: number, v: number, e = 1): P3 => {
        const k = (0.76 + 0.24 * Math.sin(Math.min(1, v * 1.15) * (PI / 2))) * e;
        return [pow(Math.cos(t), 0.62) * 0.53 * k, 0.17 + (bord(t) - 0.17) * v, pow(Math.sin(t), 0.62) * 0.68 * k];
      };
      m.laque(a).nappe((u, v) => coque(-u * PI * 2, v), 44, 7);
      m.laque(nuance(a, 0.7)).nappe((u, v) => { const p = coque(u * PI * 2, 0.12 + v * 0.88, 0.93); return p; }, 36, 4);
      m.laque(nuance(a, 0.6)).bloc(0, 0.21, 0, 0.3, 0.05, 0.38, 0.05, { seg: 1 }).bloc(0, 0.32, -0.02, 0.4, 0.04, 0.5, 0.04, { seg: 1 });
      const tourne = (v: number, e: number): P3[] => Array.from({ length: 45 }, (_, i) => coque((i / 44) * PI * 2, v, e));
      m.or(or).tube(tourne(1, 0.965), 0.042, 8);
      m.tube(tourne(0.66, 1.004), 0.022, 5);
      m.peindre(nuance(a, 0.6), { brille: 0.6 }).tube(tourne(0.03, 1.0), 0.035, 5);
      // la banquette et son dossier à boudins
      m.tissu(siege).coussin(0, 0.44, -0.16, 0.37, 0.085, 0.36, 0.03);
      m.poser(0, 0.86, -0.5, { rx: -0.14 }, () => {
        m.laque(a).bloc(0, 0.0, -0.05, 0.4, 0.47, 0.045, 0.045, { seg: 2 });
        m.tissu(siege);
        for (let i = 0; i < 4; i++) m.bloc(0, -0.29 + i * 0.205, 0.035, 0.34, 0.1, 0.075, 0.075, { seg: 2 });
        m.or(or);
        for (const s of [-1, 1]) m.boule(s * 0.36, 0.43, 0.0, 0.03, 0.03, 0.02, 8);
      });
      // le nez : une étoile là où se lirait un numéro, et deux phares
      m.poser(0, 0.45, 0.655, { rx: 0.09 }, () => {
        m.laque("#fff8ec");
        rond(m, 0, 0, 0, 0.2, 0.05, 0.02, 30);
        cerceau(m.or(or), 0, 0, 0.035, 0.2, 0.03, 28);
        m.laque(a).etoile(0, 0, 0.06, 0.145, 0.035, { creux: 0.5 });
      });
      for (const s of [-1, 1]) m.poser(s * 0.365, 0.5, 0.6, { ry: s * 0.5 }, () => {
        m.or(or);
        rond(m, 0, 0, -0.02, 0.085, 0.06, 0.02, 18);
        m.lueur("#fff3c8", 0.8).boule(0, 0, 0.045, 0.062, 0.062, 0.035, 14);
      });
      // la barre qui retient les plus téméraires
      m.acier();
      boyau(m, [[-0.44, 0.66, 0.24], [-0.4, 0.78, 0.22], [-0.25, 0.8, 0.21], [0.25, 0.8, 0.21], [0.4, 0.78, 0.22], [0.44, 0.66, 0.24]], 0.026, 8, 4);
      m.tissu(siege).bloc(0, 0.8, 0.21, 0.2, 0.048, 0.048, 0.046, { seg: 2 });
      // les galets
      for (const s of [-1, 1]) for (const z of [-0.36, 0.36]) m.poser(s * 0.4, 0.15, z, { rz: PI / 2 }, () => {
        m.laque("#2b2140").fut(0, -0.045, 0, 0.09, 0.09, 0.025, 16);
        m.or(or).fut(0, -0.055, 0, 0.04, 0.11, 0.01, 10);
      });
    },
  },
  {
    id: "barriere-file",
    nom: "Cordon de la file",
    rayon: "deco",
    univers: "manege",
    pose: "sol",
    l: 2.3,
    p: 0.42,
    h: 1.35,
    couleurs: [["#d81f3a", "#5a2bc4", "#ffb52e"], ["#5a2bc4", "#ff7d72", "#ffb52e"], ["#158a5e", "#e8283e", "#ffb52e"]],
    corps(m, [corde, a, or]) {
      for (const [i, x] of [-0.96, 0, 0.96].entries()) {
        m.or(or).tour(x, 0, 0, [[0, 0], [0.195, 0], [0.2, 0.015], [0.19, 0.035], [0.1, 0.06], [0.055, 0.1], [0.036, 0.16]], 28);
        m.fut(x, 0.12, 0, 0.034, 0.72, 0.005, 14);
        m.boule(x, 0.42, 0, 0.052, 0.034, 0.052, 14);
        m.tour(x, 0.74, 0, [[0.034, 0], [0.062, 0.015], [0.066, 0.03], [0.05, 0.05], [0.05, 0.1], [0.07, 0.115], [0.07, 0.135], [0.03, 0.15], [0.02, 0.165]], 18);
        if (i !== 1) m.boule(x, 0.955, 0, 0.066, 0.066, 0.066, 14);
      }
      // la corde de velours, torsadée, avec ses embouts
      for (const s of [-1, 1]) {
        const f = (t: number): P3 => [s * (0.09 + t * 0.78), 0.76 - Math.sin(t * PI) * 0.27, 0.0];
        for (const k of [0, 1, 2]) {
          m.tissu(k ? nuance(corde, 0.92 + k * 0.05) : corde);
          m.tube(Array.from({ length: 39 }, (_, i) => {
            const p = f(i / 38);
            const o = (i / 38) * 20 + (k * PI * 2) / 3;
            return [p[0], p[1] + Math.cos(o) * 0.022, p[2] + Math.sin(o) * 0.022];
          }), 0.027, 5);
        }
        m.or(or);
        for (const t of [0, 1]) {
          const [p, q] = [f(t ? 0.965 : 0.035), f(t ? 1.03 : -0.03)];
          m.baton(p, q, 0.052, 12, 0.036);
          m.baton(q, [s * (t ? 0.93 : 0.03), 0.79, 0], 0.014, 6);
        }
      }
      // le panneau : par ici, et c'est long
      m.or(or).fut(0, 0.88, 0, 0.022, 0.16, 0.004, 10);
      m.laque(a).bloc(0, 1.17, 0, 0.27, 0.17, 0.035, 0.05, { seg: 2 });
      m.or(or).tube([[-0.24, 1.03], [0.24, 1.03], [0.24, 1.31], [-0.24, 1.31], [-0.24, 1.03]].map(([x, y]) => [x, y, 0.034]), 0.01, 6).tube([[-0.24, 1.03], [0.24, 1.03], [0.24, 1.31], [-0.24, 1.31], [-0.24, 1.03]].map(([x, y]) => [x, y, -0.034]), 0.01, 6);
      m.laque("#fff4dc");
      for (const s of [-1, 1]) {
        boyau(m, [[-0.17, 1.21, s * 0.036], [-0.1, 1.24, s * 0.036], [-0.05, 1.19, s * 0.036], [0.0, 1.12, s * 0.036], [0.04, 1.14, s * 0.036], [0.07, 1.17, s * 0.036]], 0.02, 7, 4);
        m.plaque([[0.06, -0.075], [0.18, 0], [0.06, 0.075]], 0, 1.17, s * 0.038, 0.024, 0.008);
      }
    },
  },
  {
    id: "barbe-a-papa",
    nom: "Chariot de barbe à papa",
    rayon: "deco",
    univers: "manege",
    pose: "sol",
    l: 1.4,
    p: 0.95,
    h: 2.3,
    geste: "manger",
    places: [{ x: 0, y: 0, z: 0.95, ry: PI }],
    dessus: [{ y: 0.86, l: 0.3, p: 0.4, x: 0.42, z: 0.1 }],
    couleurs: [["#ff8fb8", "#fff6ec", "#5a2bc4", "#ffb52e"], ["#5cc3e8", "#fff6ec", "#e8283e", "#ffb52e"], ["#ffc84a", "#fff6ec", "#158a86", "#ffb52e"]],
    corps(m, [a, creme, b, or]) {
      // la caisse, ses panneaux, le comptoir
      m.laque(a).bloc(0, 0.53, 0, 0.56, 0.26, 0.33, 0.07, { seg: 2 });
      m.laque(creme).bloc(0, 0.82, 0, 0.64, 0.045, 0.4, 0.04, { seg: 2 });
      for (const s of [-1, 1]) {
        m.laque(creme).bloc(0, 0.56, s * 0.325, 0.3, 0.13, 0.02, 0.018);
        m.laque(b).poser(0, 0.56, s * 0.35, {}, () => void m.etoile(0, 0, 0, 0.095, 0.03));
        for (const x of [-0.21, 0.21]) m.or(or).boule(x, 0.56, s * 0.345, 0.024, 0.024, 0.014, 8);
      }
      // quatre grandes roues à rayons, une poignée
      for (const x of [-0.37, 0.37]) for (const s of [-1, 1]) {
        const z = s * 0.4;
        cerceau(m.laque(b), x, 0.23, z, 0.19, 0.036, 22, 6);
        m.or(or);
        for (let i = 0; i < 4; i++) m.baton([x - Math.cos(i * 0.785) * 0.18, 0.23 - Math.sin(i * 0.785) * 0.18, z], [x + Math.cos(i * 0.785) * 0.18, 0.23 + Math.sin(i * 0.785) * 0.18, z], 0.013, 5);
        m.boule(x, 0.23, z + s * 0.01, 0.05, 0.05, 0.035, 12);
      }
      m.or(or);
      boyau(m, [[-0.54, 0.66, -0.2], [-0.68, 0.72, -0.2], [-0.7, 0.72, 0], [-0.68, 0.72, 0.2], [-0.54, 0.66, 0.2]], 0.022, 8, 4);
      // la cuve et son nuage en train de naître
      m.acier().tour(-0.12, 0.86, 0, [[0.2, 0], [0.24, 0.02], [0.29, 0.13], [0.3, 0.15], [0.29, 0.16], [0.27, 0.14], [0.2, 0.04], [0, 0.03]], 30);
      m.or(or).fut(-0.12, 0.88, 0, 0.055, 0.1, 0.01, 14);
      m.peindre(melange("#ff9cc4", "#ffffff", 0.25), { brille: 0.1 });
      for (let i = 0; i < 9; i++) m.boule(-0.12 + Math.cos(i * 0.7) * 0.18, 0.96 + Math.sin(i * 3) * 0.015, Math.sin(i * 0.7) * 0.18, 0.075, 0.06, 0.075, 8);
      // trois cornets au présentoir
      m.laque(b).bloc(0.42, 0.9, -0.16, 0.17, 0.045, 0.1, 0.04);
      for (const [i, c] of ["#8fdcf5", "#ffe27a"].entries()) {
        const x = 0.35 + i * 0.16;
        const y = 1.16 + i * 0.05;
        m.peindre("#fffaf0", { brille: 0.3 }).tour(x, 0.93, -0.16, [[0.012, 0], [0.045, y - 1.0]], 12);
        nuage(m, x, y, -0.16, 0.13, c, 5 + i);
      }
      // l'auvent rayé, à festons
      m.or(or);
      for (const x of [-0.54, 0.54]) for (const z of [-0.31, 0.31]) m.tube([[x, 0.85, z], [x, 1.62, z]], 0.018, 8);
      const N = 12;
      const toit = (t: number, v: number): P3 => {
        const [c, s] = [Math.cos(t), Math.sin(t)];
        const k = 1 / Math.pow(Math.pow(Math.abs(c), 5) + Math.pow(Math.abs(s), 5), 0.2);
        const q = Math.min(1, v / 0.82);
        const f = Math.max(0, v - 0.82) / 0.18;
        const e = 0.13 + 0.87 * Math.pow(q, 0.85) + f * 0.03;
        return [c * k * 0.68 * e, 1.88 - 0.27 * Math.pow(q, 1.5) - f * (0.07 + 0.07 * Math.abs(Math.sin((t * N) / 2))), s * k * 0.47 * e];
      };
      for (let i = 0; i < N; i++) m.tissu(i % 2 ? creme : a).nappe((u, v) => toit(-((i + u) / N) * PI * 2, 1 - v), 5, 8);
      m.or(or).fut(0, 1.86, 0, 0.1, 0.05, 0.02, 18);
      // l'enseigne : une barbe à papa géante
      m.peindre("#fffaf0", { brille: 0.3 }).tour(0, 1.88, 0, [[0.028, 0], [0.075, 0.17]], 14);
      nuage(m, 0, 2.13, 0, 0.21, "#ff9cc4", 9);
    },
  },
  {
    id: "cheval-bois",
    nom: "Cheval de manège",
    rayon: "jeux",
    univers: "manege",
    pose: "sol",
    l: 1.55,
    p: 1.05,
    h: 2.15,
    geste: "asseoir",
    places: [{ x: -0.16, y: 0.98, z: 0, ry: PI / 2 }],
    couleurs: [["#fff4e6", "#ffb52e", "#e8283e", "#5a2bc4"], ["#6b3f2a", "#ffe0a0", "#158a86", "#e8283e"], ["#ffc2d6", "#fff6ec", "#5a2bc4", "#2f8fd8"], ["#2c2a44", "#ffb52e", "#e8283e", "#ff8a3a"]],
    corps(m, [, or, , a]) {
      m.laque(a).tour(0, 0, 0, [[0, 0], [0.5, 0], [0.52, 0.015], [0.52, 0.1], [0.5, 0.115], [0.47, 0.12]], 32);
      m.laque("#fff4e6").tour(0, 0, 0, [[0.47, 0.12], [0.44, 0.145], [0.42, 0.15], [0, 0.152]], 32);
      m.or(or).anneau(0, 0.115, 0, 0.49, 0.02, { seg: 32, coupe: 5 }).anneau(0, 0.015, 0, 0.515, 0.018, { seg: 32, coupe: 5 });
      for (let i = 0; i < 10; i++) m.poser(Math.cos(i * 0.628) * 0.52, 0.062, Math.sin(i * 0.628) * 0.52, { ry: PI / 2 - i * 0.628 }, () => void m.etoile(0, 0, 0, 0.04, 0.016));
      // la barre torsadée
      m.or("#f7c44c").nappe((u, v) => {
        const o = -u * PI * 2;
        const q = 0.036 * (1 + 0.2 * Math.cos(2 * o + v * 44));
        return [0.12 + Math.cos(o) * q, 0.15 + v * 1.8, Math.sin(o) * q];
      }, 10, 60);
      m.or(or).tour(0.12, 0.15, 0, [[0.1, 0], [0.095, 0.02], [0.055, 0.04], [0.045, 0.08]], 20);
      m.boule(0.12, 1.96, 0, 0.055, 0.03, 0.055, 14);
      m.laque(a).boule(0.12, 2.05, 0, 0.08, 0.08, 0.08, 16);
    },
    parties: [
      {
        id: "cheval",
        pivot: [0, 0.8, 0],
        faire(m, [robe, or, b, a]) {
          const poil = () => m.peindre(robe, { brille: 0.6 });
          // le corps, l'encolure, la tête
          poil();
          boyau(m, [[-0.4, 0.05, 0], [-0.24, 0.02, 0], [0, -0.02, 0], [0.2, 0.0, 0], [0.36, 0.08, 0]], (u) => 0.17 + 0.05 * Math.sin(u * PI) + 0.035 * Math.max(0, Math.cos(u * 6)) - 0.02 * u, 16, 3);
          boyau(m, [[0.27, 0.06, 0], [0.4, 0.24, 0], [0.47, 0.42, 0], [0.5, 0.55, 0]], (u) => 0.18 - 0.065 * u, 14, 3);
          boyau(m, [[0.45, 0.56, 0], [0.56, 0.54, 0], [0.68, 0.43, 0], [0.74, 0.36, 0]], (u) => 0.13 - 0.055 * Math.sin(Math.min(1, u * 1.35) * (PI / 2)) + 0.022 * Math.max(0, u - 0.6) * 2.5, 14, 3);
          for (const s of [-1, 1]) {
            m.poser(0.43, 0.68, s * 0.075, { rx: s * 0.25, rz: 0.2 }, () => void m.tour(0, 0, 0, [[0.038, 0], [0.042, 0.03], [0.026, 0.09], [0, 0.125]], 10));
            m.laque("#1c1620").boule(0.575, 0.575, s * 0.103, 0.028, 0.034, 0.018, 12);
            m.laque("#ffffff").boule(0.586, 0.588, s * 0.118, 0.009, 0.009, 0.006, 6);
            m.peindre(nuance(robe, 0.7), { brille: 0.4 }).boule(0.79, 0.37, s * 0.045, 0.013, 0.017, 0.01, 8);
            m.peindre("#ff9ab0", { brille: 0.3 }).boule(0.63, 0.5, s * 0.1, 0.03, 0.026, 0.01, 10);
            poil();
          }
          // les jambes, au galop, sabots dorés
          const jambe = (p: P3[]) => {
            poil();
            boyau(m, p, (u) => 0.088 - 0.045 * Math.sin(Math.min(1, u * 1.5) * (PI / 2)), 9, 3);
            const [f, g] = [p[p.length - 1], p[p.length - 2]];
            const d = [f[0] - g[0], f[1] - g[1]];
            const l = Math.hypot(...d);
            m.or(or).baton(f, [f[0] + (d[0] / l) * 0.055, f[1] + (d[1] / l) * 0.055, f[2]], 0.048, 8, 0.056);
          };
          jambe([[0.3, -0.04, 0.12], [0.47, -0.12, 0.13], [0.56, -0.26, 0.13], [0.45, -0.38, 0.13]]);
          jambe([[0.3, -0.04, -0.12], [0.43, -0.2, -0.13], [0.6, -0.27, -0.13], [0.68, -0.38, -0.13]]);
          jambe([[-0.34, -0.02, 0.12], [-0.42, -0.2, 0.13], [-0.56, -0.28, 0.13], [-0.66, -0.4, 0.13]]);
          jambe([[-0.34, -0.02, -0.12], [-0.33, -0.22, -0.13], [-0.45, -0.32, -0.13], [-0.5, -0.45, -0.13]]);
          // la crinière en boucles et la queue
          m.laque(or === robe ? a : or);
          for (let i = 0; i < 7; i++) {
            const t = i / 6;
            const [x, y] = [0.47 - t * 0.26 - 0.1 * Math.sin(t * 2.4), 0.68 - t * 0.44];
            for (const s of [-1, 1]) boyau(m, [[x + 0.04, y + 0.02, s * 0.01], [x - 0.02, y + 0.02, s * 0.07], [x - 0.03, y - 0.07, s * 0.115], [x + 0.03, y - 0.11, s * 0.125]], (u) => 0.043 - 0.022 * u, 6, 2);
          }
          boyau(m, [[0.42, 0.71, 0], [0.52, 0.72, 0], [0.6, 0.65, 0]], (u) => 0.045 - 0.02 * u, 8, 3);
          for (const s of [-1, 0, 1]) boyau(m, [[-0.54, 0.09, 0], [-0.66, 0.16, s * 0.02], [-0.76, 0.05, s * 0.05], [-0.73, -0.12, s * 0.06], [-0.8, -0.24, s * 0.05]], (u) => 0.035 + 0.035 * Math.sin(u * PI) - 0.02 * u, 7, 3);
          // la couverture, la selle, la sangle
          const dos = (x0: number, x1: number, large: number, e: number) => (u: number, v: number): P3 => {
            const o = (v - 0.5) * large;
            const q = 0.225 + e;
            return [x0 + (x1 - x0) * u, -0.01 + Math.cos(o) * q, Math.sin(o) * q];
          };
          const couv = dos(-0.36, 0.14, 3.5, 0.012);
          m.tissu(a).nappe((u, v) => couv(1 - u, v), 6, 22);
          m.or(or);
          m.tube(Array.from({ length: 23 }, (_, i) => couv(0, i / 22)), 0.016, 6).tube(Array.from({ length: 23 }, (_, i) => couv(1, i / 22)), 0.016, 6);
          for (const v of [0, 1]) {
            m.tube([couv(0, v), couv(1, v)], 0.016, 6);
            for (let i = 0; i < 6; i++) { const p = couv((i + 0.5) / 6, v); m.boule(p[0], p[1] - 0.03, p[2], 0.022, 0.03, 0.022, 6); }
          }
          m.laque(b).nappe((u, v) => { const p = dos(-0.29, 0.05, 2.1, 0.05)(1 - u, v); return [p[0], p[1] + 0.09 * Math.pow(Math.abs(1 - 2 * u), 3) * (1 - Math.abs(v - 0.5) * 1.2), p[2]]; }, 12, 14);
          m.or(or);
          for (const u of [0, 1]) m.tube(Array.from({ length: 15 }, (_, i) => { const p = dos(-0.29, 0.05, 2.1, 0.05)(u, i / 14); return [p[0], p[1] + 0.09 * (1 - Math.abs(i / 14 - 0.5) * 1.2), p[2]]; }), 0.018, 6);
          // le collier et la bride
          m.tissu(b).poser(0.36, 0.17, 0, { rz: -0.62 }, () => void m.anneau(0, 0, 0, 0.17, 0.026, { seg: 22, coupe: 7 }));
          m.or(or);
          for (const s of [-1, 1]) m.boule(0.47, 0.06, s * 0.075, 0.03, 0.03, 0.03, 8);
          m.boule(0.505, 0.055, 0, 0.036, 0.036, 0.036, 10);
          m.tissu(b).poser(0.66, 0.45, 0, { rz: 0.85 }, () => void m.anneau(0, 0, 0, 0.09, 0.016, { seg: 18, coupe: 6 }));
          for (const s of [-1, 1]) boyau(m, [[0.65, 0.44, s * 0.09], [0.5, 0.34, s * 0.16], [0.3, 0.27, s * 0.15], [0.17, 0.27, s * 0.04]], 0.014, 6, 4);
        },
        bouger: (e) => ({ y: e.occupe ? 0.08 * Math.sin(e.depuis * 2.6) : 0, rz: e.occupe ? 0.04 * Math.cos(e.depuis * 2.6) : 0 }),
      },
    ],
  },
  {
    id: "guirlande-fanions",
    nom: "Guirlande de fanions",
    rayon: "murs",
    univers: "manege",
    pose: "mur",
    l: 2.7,
    p: 0.14,
    h: 0.85,
    couleurs: [["#5a2bc4", "#ff5f6d", "#ffc531", "#fff4e6"], ["#2a62bd", "#1fa04e", "#ffc531", "#fff4e6"], ["#e8283e", "#fff4e6", "#e8283e", "#ffc531"], ["#ff8fb8", "#5cc3e8", "#ffe27a", "#fff4e6"]],
    corps(m, C) {
      const f = (u: number): P3 => [(u - 0.5) * 2.4, 0.3 - Math.sin(u * PI) * 0.3, 0.05];
      m.tissu(C[3]).tube(Array.from({ length: 41 }, (_, i) => f(i / 40)), 0.018, 7);
      const n = 9;
      for (let i = 0; i < n; i++) {
        const u = (i + 0.5) / n;
        const [p, a, b] = [f(u), f(u - 0.01), f(u + 0.01)];
        const c = C[i % 3];
        const d = C[(i + 1) % 3 === 2 ? 2 : 3];
        m.poser(p[0], p[1], 0.05, { rz: Math.atan2(b[1] - a[1], b[0] - a[0]) * 0.8 }, () => {
          // le fanion se gonfle un peu, comme au vent
          const g = (s: number, e: number, k: number) => (u2: number, v: number): P3 => {
            const w = (1 - v) * 0.128 * k + 0.004;
            const x = (u2 - 0.5) * 2 * w;
            return [s * x, -0.01 - v * 0.33 * k - (1 - k) * 0.02, e + 0.04 * Math.sin(v * 2.6) * (1 - (u2 - 0.5) ** 2 * 2)];
          };
          m.tissu(c).nappe(g(-1, 0.012, 1), 6, 10).nappe(g(1, 0.0, 1), 6, 10);
          m.tissu(d === c ? C[3] : d);
          m.tube(Array.from({ length: 9 }, (_, j) => g(1, 0.007, 1)(0, j / 8)), 0.011, 6).tube(Array.from({ length: 9 }, (_, j) => g(1, 0.007, 1)(1, j / 8)), 0.011, 6);
          m.laque(d === c ? C[3] : d);
          if (i % 2) rond(m, 0, -0.11, 0.035, 0.045, 0.018, 0.006, 14);
          else m.etoile(0, -0.105, 0.05, 0.062, 0.02);
          m.tissu(C[3]).bloc(0, 0, 0.005, 0.135, 0.024, 0.02, 0.016, { seg: 1 });
        });
        m.or().boule(...f((i + 1) / n - (i === n - 1 ? 0.004 : 0)), 0.03, 0.03, 0.03, 10);
      }
      // les deux cocardes
      for (const s of [-1, 1]) m.poser(s * 1.22, 0.3, 0.06, {}, () => {
        for (const k of [-1, 1]) m.tissu(k > 0 ? C[1] : C[0]).poser(k * 0.045, -0.02, -0.02, { rz: k * 0.22 }, () => void m.plaque([[-0.04, 0], [0.04, 0], [0.045, -0.3], [0, -0.25], [-0.045, -0.3]], 0, 0, 0, 0.018, 0.006));
        m.tissu(C[0]).nappe((u, v) => { const o = u * PI * 2; const q = 0.03 + v * 0.1; return [Math.cos(o) * q, Math.sin(o) * q, 0.02 + 0.014 * Math.cos(o * 14) * v]; }, 84, 2);
        m.tissu(C[1]).nappe((u, v) => { const o = u * PI * 2; const q = 0.02 + v * 0.07; return [Math.cos(o) * q, Math.sin(o) * q, 0.036 + 0.01 * Math.cos(o * 11) * v]; }, 66, 2);
        m.or().boule(0, 0, 0.045, 0.036, 0.036, 0.022, 12);
      });
    },
  },
  {
    id: "ballons",
    nom: "Bouquet de ballons",
    rayon: "deco",
    univers: "manege",
    pose: "sol",
    l: 1.1,
    p: 1.0,
    h: 2.2,
    couleurs: [["#5a2bc4", "#ff5f6d", "#ffc531", "#2fa8e8", "#8a5530"], ["#ff8fb8", "#fff4e6", "#ffb0c8", "#e8283e", "#ff8fb8"], ["#158a86", "#ffc531", "#fff4e6", "#ff7d3a", "#8a5530"]],
    corps(m, [a]) {
      // le lest : un paquet cadeau
      m.laque(a).bloc(0, 0.12, 0, 0.14, 0.12, 0.14, 0.03).bloc(0, 0.225, 0, 0.155, 0.035, 0.155, 0.025);
      m.or().bloc(0, 0.125, 0, 0.147, 0.12, 0.034, 0.012, { seg: 1 }).bloc(0, 0.125, 0, 0.034, 0.12, 0.147, 0.012, { seg: 1 });
      m.bloc(0, 0.228, 0, 0.161, 0.038, 0.034, 0.012, { seg: 1 }).bloc(0, 0.228, 0, 0.034, 0.038, 0.161, 0.012, { seg: 1 });
      for (let i = 0; i < 4; i++) {
        const o = 0.785 + i * PI / 2;
        const [c, s] = [Math.cos(o), Math.sin(o)];
        boyau(m, [[0, 0.265, 0], [c * 0.07, 0.33, s * 0.07], [c * 0.13, 0.315, s * 0.13], [c * 0.09, 0.27, s * 0.09], [0, 0.265, 0]], 0.02, 7, 4);
      }
      m.boule(0, 0.275, 0, 0.034, 0.028, 0.034, 10);
    },
    parties: ([
      [0.02, 1.62, 0.02, 0.24, 4], [-0.34, 1.32, 0.1, 0.2, 0], [0.34, 1.28, 0.14, 0.2, 1], [0.0, 1.14, 0.3, 0.18, 2], [-0.14, 1.36, -0.32, 0.2, 3], [0.26, 1.56, -0.26, 0.2, 0], [-0.32, 1.66, -0.16, 0.19, 1],
    ] as const).map(([x, y, z, R, k], i) => ({
      id: `ballon-${i}`,
      pivot: [0, 0.27, 0] as P3,
      faire(m: Volume, C: readonly string[]) {
        const c = C[k];
        m.peindre("#fff6e2", { brille: 0.3 });
        boyau(m, [[0, 0, 0], [x * 0.25, y * 0.4, z * 0.25], [x * 0.85, y - R * 1.35 - 0.12, z * 0.85], [x, y - R * 1.22, z]], 0.006, 5, 5);
        m.poser(x, y, z, { rx: z * 0.5, rz: -x * 0.5 }, () => {
          m.laque(c).tour(0, 0, 0, [[0.03, -R * 1.3], [0.012, -R * 1.22], [0.035, -R * 1.16], ...Array.from({ length: 13 }, (_, j) => { const o = -1.2 + (j / 12) * (1.2 + PI / 2); return [Math.cos(o) * R * (o < 0 ? 1 + 0.02 * o : 1), Math.sin(o) * R * (o < 0 ? 1.16 : 1.02)]; })], 24);
          if (k !== 4) return;
          // le ballon ours
          for (const s of [-1, 1]) {
            m.laque(c).boule(s * R * 0.72, R * 0.8, 0, R * 0.36, R * 0.36, R * 0.24, 14);
            m.laque("#f3b98a").boule(s * R * 0.74, R * 0.82, R * 0.14, R * 0.21, R * 0.21, R * 0.14, 12);
            m.laque("#1c1620").boule(s * R * 0.36, R * 0.2, R * 0.9, R * 0.09, R * 0.12, R * 0.07, 10);
          }
          m.laque("#f3b98a").boule(0, -R * 0.18, R * 0.84, R * 0.36, R * 0.28, R * 0.26, 14);
          m.laque("#1c1620").boule(0, -R * 0.06, R * 1.08, R * 0.12, R * 0.08, R * 0.06, 10);
        });
      },
      bouger: (e: { t: number }) => ({ rx: 0.035 * Math.sin(e.t * 0.9 + i * 1.7), rz: 0.04 * Math.sin(e.t * 0.7 + i * 2.3), y: 0.012 * Math.sin(e.t * 1.3 + i) }),
    })),
  },
];

/** Le chat blanc des affiches : il dort partout. Couché, la tête vers -x. */
function chat(m: Volume, x: number, y: number, z: number, e = 1) {
  m.poser(x, y, z, { e }, () => {
    m.peindre("#fbfaf6", { brille: 0.45 }).boule(0.02, 0.075, 0, 0.19, 0.085, 0.1, 16).boule(0.13, 0.075, 0.01, 0.1, 0.08, 0.1, 12);
    m.boule(-0.17, 0.085, 0.03, 0.085, 0.075, 0.08, 14);
    for (const s of [-1, 1]) m.poser(-0.17 + s * 0.048, 0.14, 0.03, { rz: -s * 0.3 }, () => void m.tour(0, 0, 0, [[0.032, 0], [0.018, 0.035], [0, 0.056]], 8));
    boyau(m, [[0.2, 0.06, -0.02], [0.27, 0.04, 0.05], [0.2, 0.03, 0.12], [0.06, 0.03, 0.125]], (u) => 0.032 - 0.008 * u, 8, 4);
    for (const s of [-1, 1]) m.boule(-0.13 + s * 0.035, 0.022, 0.095, 0.03, 0.022, 0.04, 8);
    m.laque("#2a2530");
    for (const s of [-1, 1]) boyau(m, [[-0.17 + s * 0.05, 0.095, 0.1], [-0.17 + s * 0.036, 0.086, 0.107], [-0.17 + s * 0.02, 0.095, 0.108]], 0.005, 5, 3);
    m.laque("#ff9db4").boule(-0.17, 0.075, 0.111, 0.009, 0.007, 0.006, 6);
  });
}
/** Une plume, couchée le long de y, courbée vers l'avant ; `ocelle` : l'oeil du paon. */
function plume(m: Volume, L: number, W: number, c: Couleur, c2: Couleur, courbe = 0.1) {
  const axe = (v: number): P3 => [courbe * v * v * 1.4, v * L, 0.02 + 0.09 * v * v];
  m.peindre(c, { brille: 0.35 }).nappe((u, v) => {
    const s = (u - 0.5) * 2;
    const w = W * Math.pow(Math.sin(Math.pow(v, 0.8) * PI * 0.97 + 0.04), 0.62) * (1 + 0.05 * Math.sin(v * 24));
    const p = axe(Math.min(1, v + 0.05 * Math.abs(s) * (1 - v)));
    return [p[0] + s * w, p[1] - 0.05 * Math.abs(s) * L * 0.6, p[2] - 0.035 * s * s];
  }, 4, 18, (u, v) => melange(c, c2, Math.max(0, v - 0.35) * 0.9 * (1 - Math.abs(u - 0.5))));
  m.or();
  boyau(m, [axe(0), axe(0.35), axe(0.7), axe(0.95)].map(([x, y, z]) => [x, y, z + 0.008] as P3), (u) => 0.013 - 0.007 * u, 5, 2);
  const o = axe(0.76);
  m.poser(o[0], o[1], o[2] + 0.012, { rx: 0.14 }, () => {
    m.or().boule(0, 0, 0, W * 0.5, W * 0.62, 0.014, 12);
    m.laque(c2).boule(0, -0.004, 0.008, W * 0.34, W * 0.44, 0.012, 12);
    m.laque("#1a1440").boule(0, -0.01, 0.016, W * 0.18, W * 0.25, 0.011, 10);
  });
}

const BAL: readonly Meuble[] = [
  {
    id: "chandelier",
    nom: "Candélabre",
    rayon: "lumieres",
    univers: "bal",
    pose: "sol",
    l: 0.86,
    p: 0.86,
    h: 1.85,
    allume: true,
    lampe: { x: 0, y: 1.62, z: 0, c: [1.0, 0.62, 0.26], portee: 4.4, force: 1.5 },
    couleurs: [["#f0b63a", "#1f7a56"], ["#d6dde4", "#a81842"], ["#c97a45", "#3a62c0"]],
    corps(m, [or, a]) {
      m.or(or).tour(0, 0, 0, [[0, 0.05], [0.16, 0.05], [0.25, 0.07], [0.27, 0.09], [0.255, 0.115], [0.15, 0.14], [0.08, 0.19], [0.05, 0.27]], 30);
      for (let i = 0; i < 3; i++) m.boule(Math.cos(i * 2.094 + 0.5) * 0.21, 0.045, Math.sin(i * 2.094 + 0.5) * 0.21, 0.05, 0.045, 0.05, 12);
      m.laque(a).tour(0, 0.25, 0, [[0.045, 0], [0.085, 0.03], [0.095, 0.08], [0.06, 0.15], [0.038, 0.18]], 22);
      m.or(or).anneau(0, 0.26, 0, 0.055, 0.02, { seg: 18, coupe: 7 }).anneau(0, 0.43, 0, 0.045, 0.018, { seg: 18, coupe: 7 });
      // le fût cannelé
      m.nappe((u, v) => { const o = -u * PI * 2; const q = (0.043 - 0.012 * v) * (1 + 0.16 * Math.cos(o * 7)); return [Math.cos(o) * q, 0.43 + v * 0.52, Math.sin(o) * q]; }, 42, 1);
      m.tour(0, 0.94, 0, [[0.03, 0], [0.075, 0.02], [0.085, 0.045], [0.05, 0.08], [0.036, 0.13], [0.06, 0.17], [0.062, 0.2], [0.03, 0.23], [0.028, 0.42]], 20);
      const coupe = (x: number, y: number, z: number) => {
        m.or(or).tour(x, y, z, [[0, -0.035], [0.025, -0.03], [0.03, -0.01], [0.08, 0.01], [0.088, 0.025], [0.08, 0.03], [0.035, 0.022], [0.033, 0.05], [0, 0.05]], 18);
        bougie(m, x, y + 0.04, z, 0.2, 0.031);
      };
      for (let i = 0; i < 4; i++) {
        const o = i * (PI / 2) + 0.785;
        const [c, s] = [Math.cos(o), Math.sin(o)];
        m.or(or);
        boyau(m, [[c * 0.03, 1.12, s * 0.03], [c * 0.13, 0.99, s * 0.13], [c * 0.27, 1.02, s * 0.27], [c * 0.345, 1.16, s * 0.345], [c * 0.345, 1.26, s * 0.345]], (u) => 0.026 - 0.006 * u, 9, 5);
        boyau(m, [[c * 0.16, 0.99, s * 0.16], [c * 0.2, 1.08, s * 0.2], [c * 0.15, 1.12, s * 0.15], [c * 0.13, 1.07, s * 0.13]], (u) => 0.016 - 0.006 * u, 6, 3);
        coupe(c * 0.345, 1.28, s * 0.345);
        m.laque(a).tour(c * 0.255, 0.9, s * 0.255, [[0, 0], [0.026, 0.035], [0.018, 0.06], [0, 0.085]], 6);
      }
      coupe(0, 1.4, 0);
    },
  },
  {
    id: "lustre",
    nom: "Lustre du bal",
    rayon: "lumieres",
    univers: "bal",
    pose: "plafond",
    l: 1.55,
    p: 1.55,
    h: 1.5,
    allume: true,
    lampe: { x: 0, y: -0.75, z: 0, c: [1.0, 0.68, 0.32], portee: 6, force: 1.9 },
    couleurs: [["#f0b63a", "#eaf6ff"], ["#d6dde4", "#ff9cc0"], ["#c97a45", "#8ff0d0"]],
    corps(m, [or, cristal]) {
      m.or(or).tour(0, -0.07, 0, [[0.03, 0], [0.1, 0.02], [0.15, 0.05], [0.155, 0.07]], 24).fut(0, -0.36, 0, 0.018, 0.32, 0.003, 10);
      m.anneau(0, -0.2, 0, 0.032, 0.014, { seg: 12, coupe: 6 });
      // le coeur en losanges
      m.tour(0, -1.24, 0, [[0.012, 0], [0.05, 0.05], [0.16, 0.24], [0.165, 0.27], [0.07, 0.4], [0.045, 0.44], [0.06, 0.48], [0.125, 0.62], [0.12, 0.66], [0.04, 0.8], [0.025, 0.88]], 8);
      m.laque("#ffffff").boule(0, -1.33, 0, 0.085, 0.1, 0.085, 16);
      const perle = (x: number, y: number, z: number, e = 1) => m.peindre(cristal, { brille: 1, braise: 0.1 }).tour(x, y, z, [[0, -0.075 * e], [0.027 * e, -0.03 * e], [0.02 * e, -0.005 * e], [0, 0.012 * e]], 6);
      const etage = (R: number, y: number, n: number, o0: number) => {
        m.or(or).anneau(0, y, 0, R, 0.032, { seg: 44, coupe: 8 });
        for (let i = 0; i < n; i++) {
          const o = o0 + (i / n) * PI * 2;
          const [c, s] = [Math.cos(o), Math.sin(o)];
          m.or(or);
          if (n < 8 || i % 2) boyau(m, [[c * 0.08, y + 0.02, s * 0.08], [c * R * 0.45, y - 0.1, s * R * 0.45], [c * R, y, s * R]], 0.016, 6, 4);
          m.tour(c * R, y + 0.02, s * R, [[0.02, 0], [0.065, 0.03], [0.07, 0.045], [0.03, 0.045]], 14);
          m.peindre("#fff6e2", { brille: 0.3, braise: 0.15 }).tour(c * R, y + 0.06, s * R, [[0.029, 0], [0.027, 0.15], [0.02, 0.16], [0, 0.162]], 10);
          flamme(m, c * R, y + 0.215, s * R, 1.1);
          // la guirlande de cristaux jusqu'à la bougie suivante
          for (let k = 0; k < 4; k++) {
            const t = (k + 0.5) / 4;
            const w = o + (t / n) * PI * 2;
            perle(Math.cos(w) * R, y - 0.035 - 0.07 * Math.sin(t * PI), Math.sin(w) * R, 1.05);
          }
          perle(c * R, y - 0.05, s * R, 1.7);
        }
      };
      etage(0.66, -0.98, 8, 0.2);
      etage(0.38, -0.6, 5, 0.5);
    },
  },
  {
    id: "masque-mural",
    nom: "Grand masque",
    rayon: "murs",
    univers: "bal",
    pose: "mur",
    l: 1.65,
    p: 0.42,
    h: 1.55,
    couleurs: [["#5b2ba8", "#12a08c", "#d81f6a", "#f0b63a"], ["#0f8f86", "#f0b63a", "#2f62c8", "#f0b63a"], ["#d8242c", "#ffb52e", "#7a1a3a", "#f0b63a"], ["#22202e", "#d81f6a", "#5b2ba8", "#f0b63a"]],
    corps(m, [a, p1, p2, or]) {
      // les plumes, en éventail, trois couleurs
      for (let i = 0; i < 9; i++) {
        const k = i - 4;
        const arr = Math.abs(k) % 2;
        m.poser(k * 0.085, 0.1, 0.05 + arr * 0.045, { rz: -k * 0.19 }, () => plume(m, 0.86 - Math.abs(k) * 0.03 - arr * 0.1, 0.105, [p1, p2, a][Math.abs(k) % 3], [p2, a, p1][Math.abs(k) % 3], k * 0.025));
      }
      // les rubans
      for (const s of [-1, 1]) for (const d of [0, 1]) m.tissu(d ? p2 : p1).nappe((u, v) => [s * (0.7 - d * 0.03 + 0.05 * v * Math.sin(v * 7 + d * 2) + (u - 0.5) * 0.085), 0.3 - v * (0.86 - d * 0.14), 0.07 + d * 0.015 + 0.03 * v * Math.sin(v * 9 + d)], 2, 18);
      // le loup, bombé, le nez marqué, les pointes relevées
      const haut = (x: number) => 0.2 + 0.17 * Math.pow(Math.abs(x), 1.6) - 0.05 * Math.exp(-x * x * 60);
      const bas = (x: number) => -0.2 + 0.4 * Math.pow(Math.abs(x), 2.6) + 0.13 * Math.exp(-x * x * 40) - 0.1 * Math.exp(-((Math.abs(x) - 0.36) ** 2) * 14);
      const loup = (x: number, v: number, e = 0): P3 => [x * 0.74, bas(x) + (haut(x) - bas(x)) * v, 0.1 + e + 0.2 * (1 - x * x) + 0.045 * Math.sin(v * PI) + 0.075 * Math.exp(-x * x * 70) * (1 - v * 0.6)];
      m.laque(a).nappe((u, v) => loup(u * 2 - 1, v), 44, 9);
      m.peindre(nuance(a, 0.5)).nappe((u, v) => { const p = loup(1 - u * 2, v); return [p[0], p[1], Math.max(0.03, p[2] - 0.05)]; }, 24, 3);
      const tour: P3[] = [];
      for (let i = 0; i <= 44; i++) tour.push(loup(-1 + i / 22, 1));
      m.or(or).tube(tour, 0.026, 8).tube(Array.from({ length: 45 }, (_, i) => loup(-1 + i / 22, 0)), 0.026, 8);
      for (const s of [-1, 1]) m.boule(...loup(s, 0.5), 0.05, 0.05, 0.035, 12);
      // les yeux : deux amandes noires, cernées d'or
      for (const s of [-1, 1]) {
        const oeil = (t: number, e: number): P3 => {
          const [c, q] = [Math.cos(t), Math.sin(t)];
          const X = 0.41 + c * 0.2 * e;
          const Y = 0.055 + q * (q > 0 ? 0.1 : 0.075) * e * Math.pow(Math.abs(q), 0.15) + 0.05 * c * e;
          const p = loup(X, 0.5);
          return [s * p[0], Y, p[2] + 0.004];
        };
        m.laque("#14101c").nappe((u, v) => { const p = oeil(-s * u * PI * 2 * -1, v); return [p[0], p[1], p[2] + 0.004]; }, 24, 3);
        m.or(or).tube(Array.from({ length: 27 }, (_, i) => oeil((i / 26) * PI * 2, 1.05)), 0.016, 6);
        // arabesques et perles
        boyau(m, [[s * 0.1, -0.06, 0.37], [s * 0.2, -0.13, 0.335], [s * 0.36, -0.135, 0.285], [s * 0.47, -0.05, 0.24], [s * 0.45, 0.0, 0.25]], (u) => 0.016 - 0.007 * u, 6, 4);
        for (let i = 0; i < 5; i++) m.laque(i % 2 ? "#ffffff" : p1).boule(...loup(s * (0.2 + i * 0.145), 0.87, 0.012), 0.021, 0.021, 0.017, 9);
      }
      m.or(or).poser(0, 0.215, 0.36, { rx: -0.15 }, () => void m.etoile(0, 0, 0, 0.115, 0.035, { branches: 8, creux: 0.62 }));
      m.laque(p2).boule(0, 0.215, 0.38, 0.056, 0.068, 0.04, 16);
    },
  },
  {
    id: "rideau-velours",
    nom: "Rideau de minuit",
    rayon: "murs",
    univers: "bal",
    pose: "mur",
    l: 2.3,
    p: 0.36,
    h: 2.7,
    couleurs: [["#b01a48", "#f0b63a", "#17479c"], ["#1c7a58", "#f0b63a", "#2a2a6c"], ["#5b2ba8", "#f0b63a", "#17479c"], ["#1d3f8a", "#e6ebf0", "#3a1a5c"]],
    corps(m, [a, or, nuit]) {
      // la fenêtre, la lune, les étoiles
      m.peindre(nuit, { brille: 0.7, braise: 0.22 }).bloc(0, -0.05, 0.03, 0.8, 1.2, 0.02, 0.01);
      m.lueur("#fff0b8", 0.75);
      rond(m, 0.0, 0.42, 0.045, 0.2, 0.02, 0.008, 28);
      m.peindre("#ecd486", { braise: 0.6 }).boule(-0.06, 0.47, 0.066, 0.035, 0.035, 0.004, 10).boule(0.06, 0.34, 0.066, 0.05, 0.045, 0.004, 10).boule(0.06, 0.51, 0.066, 0.022, 0.022, 0.004, 8);
      m.lueur("#ffffff", 0.7);
      for (const [x, y, e] of [[-0.14, 0.02, 1.3], [0.16, -0.12, 1], [0.42, -0.2, 1.4], [-0.42, -0.3, 1.2], [-0.08, -0.4, 1], [0.12, -0.8, 1.3], [-0.4, -0.85, 1], [0.42, -0.95, 1]]) m.etoile(x, y, 0.055, 0.04 * e, 0.012, { branches: 4, creux: 0.35 });
      m.laque("#fff6e6");
      for (const x of [-0.27, 0.27]) m.bloc(x, -0.05, 0.075, 0.022, 1.18, 0.02, 0.015, { seg: 1 });
      for (const y of [-0.6, 0.16, 0.72]) m.bloc(0, y, 0.075, 0.8, 0.022, 0.02, 0.015, { seg: 1 });
      m.bloc(0, -1.25, 0.05, 0.86, 0.05, 0.05, 0.03);
      // les deux pans, retenus par une embrasse
      const T = 0.64;
      for (const s of [-1, 1]) {
        const pan = (u: number, v: number): P3 => {
          const q = v < T ? 1 - Math.pow(1 - v / T, 1) : 1;
          const dedans = v < T ? 0.03 + 0.68 * Math.pow(q, 2.1) : 0.71 - 0.24 * Math.pow((v - T) / (1 - T), 0.8);
          const dehors = v < T ? 1.04 - 0.05 * Math.pow(q, 6) : 0.99 + 0.05 * ((v - T) / (1 - T));
          const serre = Math.exp(-((v - T) ** 2) * 160);
          return [s * (dehors + (dedans - dehors) * u), 1.14 - v * 2.42, 0.17 + 0.05 * Math.cos(u * PI * 2 * 6) * (1 - serre * 0.35) + serre * 0.035 * Math.sin(u * PI)];
        };
        m.tissu(a).nappe((u, v) => pan(s > 0 ? 1 - u : u, 1 - v), 50, 16);
        m.or(or).tube(Array.from({ length: 51 }, (_, i) => pan(i / 50, 0.99)), 0.02, 5);
        m.tube(Array.from({ length: 27 }, (_, i) => { const p = pan(1, i / 26); return [p[0], p[1], p[2] + 0.004]; }), 0.016, 6);
        const y = 1.14 - T * 2.42;
        boyau(m, [[s * 0.67, y - 0.02, 0.19], [s * 0.72, y - 0.05, 0.27], [s * 0.86, y - 0.02, 0.285], [s * 1.0, y + 0.06, 0.24], [s * 1.07, y + 0.12, 0.1]], 0.032, 8, 4);
        m.boule(s * 1.08, y + 0.13, 0.08, 0.06, 0.06, 0.05, 12);
        m.fut(s * 0.86, y - 0.13, 0.32, 0.03, 0.1, 0.01, 12).tour(s * 0.86, y - 0.33, 0.32, [[0.062, 0], [0.052, 0.12], [0.03, 0.2]], 14);
        m.disque(s * 0.86, y - 0.33, 0.32, 0.062, -1, 14);
      }
      // la cantonnière : trois drapés frangés d'or
      for (let i = 0; i < 3; i++) {
        const x0 = (i - 1) * 0.71;
        const dr = (u: number, v: number): P3 => {
          const c = Math.sin(u * PI);
          return [x0 + (u - 0.5) * 0.76, 1.24 - v * (0.13 + 0.3 * Math.pow(c, 0.8)), 0.24 + (i === 1 ? 0.03 : 0) + (0.03 + 0.035 * Math.sin(v * PI * 6)) * Math.pow(c, 0.5) + 0.03 * v];
        };
        m.tissu(nuance(a, 1.1)).nappe((u, v) => dr(u, 1 - v), 10, 20);
        m.or(or).tube(Array.from({ length: 19 }, (_, j) => dr(j / 18, 1)), 0.02, 6);
        for (let j = 0; j < 13; j++) { const p = dr((j + 0.5) / 13, 1); m.tour(p[0], p[1] - 0.075, p[2], [[0.016, 0], [0.014, 0.05], [0.006, 0.07]], 6); }
      }
      for (const x of [-0.355, 0.355]) m.tissu(a).tour(x, 0.86, 0.29, [[0.065, 0], [0.055, 0.2], [0.03, 0.36]], 14).disque(x, 0.86, 0.29, 0.064, -1, 14);
      m.or(or).poser(0, 1.25, 0.24, { rz: PI / 2 }, () => void m.fut(0, -1.1, 0, 0.045, 2.2, 0.01, 14));
      for (const s of [-1, 1]) m.boule(s * 1.12, 1.25, 0.24, 0.075, 0.075, 0.075, 14);
      for (const x of [-0.355, 0.355]) m.boule(x, 1.25, 0.28, 0.055, 0.055, 0.045, 12);
    },
  },
  {
    id: "piano",
    nom: "Piano droit",
    rayon: "jeux",
    univers: "bal",
    pose: "sol",
    l: 1.6,
    p: 1.5,
    h: 1.55,
    geste: "jouer",
    places: [{ x: 0, y: 0.5, z: 0.5, ry: PI }],
    allume: true,
    lampe: { x: 0, y: 1.3, z: -0.05, c: [1.0, 0.65, 0.3], portee: 2.8, force: 1.0 },
    couleurs: [["#17191f", "#f0b63a", "#b01a48"], ["#0f5f48", "#f0b63a", "#b01a48"], ["#b01a48", "#f0b63a", "#17191f"], ["#fbf6ec", "#f0b63a", "#12a08c"]],
    corps(m, [a, or, velours]) {
      const z = -0.45;
      const clair = melange(a, "#ffffff", 0.09);
      m.laque(a).bloc(0, 0.6, z - 0.03, 0.72, 0.56, 0.2, 0.04).bloc(0, 1.19, z, 0.78, 0.04, 0.26, 0.035).bloc(0, 0.06, z + 0.02, 0.76, 0.06, 0.25, 0.04);
      m.laque(a).bloc(0, 0.62, z + 0.32, 0.76, 0.055, 0.21, 0.045);
      for (const s of [-1, 1]) {
        // joues, colonnes, chandelles
        m.laque(a).bloc(s * 0.71, 0.73, z + 0.3, 0.055, 0.09, 0.2, 0.05);
        m.laque(a).tour(s * 0.66, 0.0, z + 0.43, [[0, 0], [0.06, 0], [0.075, 0.03], [0.05, 0.07], [0.04, 0.12], [0.075, 0.3], [0.07, 0.4], [0.04, 0.5], [0.06, 0.54], [0.06, 0.58]], 16);
        m.or(or).anneau(s * 0.66, 0.085, z + 0.43, 0.046, 0.014, { seg: 16, coupe: 6 }).anneau(s * 0.66, 0.5, z + 0.43, 0.044, 0.014, { seg: 16, coupe: 6 });
        rond(m, s * 0.52, 0.98, z + 0.17, 0.05, 0.02, 0.01, 14);
        boyau(m, [[s * 0.52, 0.98, z + 0.2], [s * 0.52, 0.94, z + 0.29], [s * 0.54, 0.99, z + 0.35], [s * 0.54, 1.03, z + 0.35]], 0.014, 7, 4);
        m.tour(s * 0.54, 1.02, z + 0.35, [[0.015, 0], [0.06, 0.02], [0.065, 0.035], [0.03, 0.035]], 14);
        bougie(m, s * 0.54, 1.045, z + 0.35, 0.15, 0.027);
        // les panneaux du bas
        m.laque(clair).bloc(s * 0.3, 0.33, z + 0.165, 0.25, 0.17, 0.015, 0.012, { seg: 1 });
        m.or(or).tube([[-0.21, -0.13], [0.21, -0.13], [0.21, 0.13], [-0.21, 0.13], [-0.21, -0.13]].map(([x, y]) => [s * 0.3 + x, 0.33 + y, z + 0.18]), 0.009, 5);
        m.boule(s * 0.09, 0.1, z + 0.32, 0.035, 0.018, 0.06, 10);
      }
      m.or(or).bloc(0, 1.145, z + 0.175, 0.7, 0.01, 0.01, 0.008, { seg: 1 }).bloc(0, 0.69, z + 0.13, 0.66, 0.012, 0.012, 0.008, { seg: 1 });
      // la partition
      m.laque(clair).poser(0, 0.96, z + 0.2, { rx: -0.16 }, () => void m.bloc(0, 0, 0, 0.3, 0.17, 0.014, 0.012));
      m.peindre("#fff8e6", { brille: 0.25 });
      for (const s of [-1, 1]) m.poser(s * 0.125, 0.985, z + 0.222, { rx: -0.16, ry: -s * 0.1 }, () => {
        m.peindre("#fff8e6", { brille: 0.25 }).bloc(0, 0, 0, 0.122, 0.16, 0.007, 0.005, { seg: 1 });
        m.peindre("#2a2530", { brille: 0.3 });
        for (let i = 0; i < 3; i++) {
          const y = 0.09 - i * 0.09;
          m.bloc(0, y, 0.009, 0.095, 0.003, 0.002, 0.001, { seg: 1 });
          for (let k = 0; k < 3; k++) { const X = -0.065 + k * 0.06 + (i % 2) * 0.015; m.boule(X, y + 0.008 * ((k + i) % 3), 0.011, 0.013, 0.01, 0.005, 7).bloc(X + 0.011, y + 0.025, 0.011, 0.0025, 0.022, 0.002, 0.001, { seg: 1 }); }
        }
      });
      m.or(or).bloc(0, 0.815, z + 0.24, 0.31, 0.014, 0.03, 0.012, { seg: 1 });
      // les touches qui ne bougent pas ici ; les autres sont des parties
      touches(m, 0);
      // le chat dort dessus, bien sûr
      chat(m, 0.36, 1.23, z + 0.02, 1);
      // le tabouret
      m.laque(a).tour(0, 0, 0.5, [[0, 0], [0.17, 0], [0.18, 0.02], [0.1, 0.05], [0.045, 0.09], [0.04, 0.16], [0.07, 0.22], [0.04, 0.28], [0.05, 0.34]], 20);
      m.or(or).anneau(0, 0.36, 0.5, 0.2, 0.022, { seg: 26, coupe: 7 });
      m.laque(a).fut(0, 0.33, 0.5, 0.2, 0.06, 0.02, 24);
      m.tissu(velours).tour(0, 0.38, 0.5, [[0.2, 0], [0.225, 0.035], [0.2, 0.08], [0.12, 0.105], [0.02, 0.095], [0, 0.093]], 26);
      m.or(or).boule(0, 0.475, 0.5, 0.022, 0.014, 0.022, 8);
      // le dos
      m.bois("#8a5232").bloc(0, 0.6, z - 0.235, 0.66, 0.5, 0.012, 0.01, { seg: 1 });
      for (const x of [-0.5, 0, 0.5]) m.bois("#6b3f28").bloc(x, 0.6, z - 0.255, 0.05, 0.5, 0.022, 0.018, { seg: 1 });
    },
    parties: [1, 2, 3].map((g) => ({
      id: `touches-${g}`,
      pivot: [0, 0.695, -0.27] as P3,
      faire: (m: Volume) => m.poser(0, -0.695, 0.27, {}, () => touches(m, g)) as unknown as void,
      bouger: (e: { occupe: boolean; depuis: number }) => ({ rx: e.occupe ? 0.075 * Math.max(0, Math.sin(e.depuis * 7 + g * 2.1)) : 0 }),
    })),
  },
  {
    id: "gramophone",
    nom: "Gramophone",
    rayon: "jeux",
    univers: "bal",
    pose: "objet",
    l: 0.6,
    p: 0.62,
    h: 0.92,
    geste: "danser",
    places: [{ x: -0.35, y: 0, z: 0.85 }, { x: 0.4, y: 0, z: 0.95 }],
    couleurs: [["#8a4a2a", "#f0b63a", "#b01a48"], ["#17191f", "#f0b63a", "#12a08c"], ["#c8a06a", "#e6ebf0", "#5b2ba8"]],
    corps(m, [bois, or, fleur]) {
      m.bois(nuance(bois, 0.75)).bloc(0, 0.03, 0, 0.27, 0.03, 0.27, 0.025).bloc(0, 0.225, 0, 0.26, 0.022, 0.26, 0.02);
      m.bois(bois).bloc(0, 0.13, 0, 0.235, 0.085, 0.235, 0.025);
      m.or(or);
      for (const s of [-1, 1]) for (const z of [-1, 1]) m.fut(s * 0.225, 0.05, z * 0.225, 0.028, 0.165, 0.01, 10);
      m.poser(0, 0.13, 0.237, {}, () => void m.etoile(0, 0, 0, 0.055, 0.02, { branches: 8, creux: 0.55 }));
      for (const s of [-1, 1]) boyau(m, [[s * 0.075, 0.13, 0.24], [s * 0.11, 0.155, 0.242], [s * 0.15, 0.13, 0.24], [s * 0.13, 0.11, 0.24]], 0.009, 6, 3);
      // le bras et le col
      m.fut(0.0, 0.24, -0.2, 0.045, 0.05, 0.012, 16);
      boyau(m, [[0, 0.28, -0.2], [0, 0.4, -0.215], [0, 0.5, -0.2], [0, 0.565, -0.13]], (u) => 0.03 + 0.012 * u, 12, 5);
      boyau(m, [[0.02, 0.29, -0.19], [0.13, 0.315, -0.13], [0.165, 0.305, -0.02], [0.115, 0.285, 0.05]], 0.016, 8, 4);
      m.boule(0.108, 0.28, 0.056, 0.034, 0.024, 0.034, 12);
      // le pavillon : une grande fleur
      const pav = (u: number, v: number, e: number): P3 => {
        const o = u * PI * 2;
        const q = (0.04 + 0.05 * v + 0.2 * Math.pow(v, 2.7)) * (1 + 0.075 * Math.pow(v, 2) * Math.abs(Math.cos(o * 4)) - 0.03 * v) - e;
        return [Math.cos(o) * q, v * 0.36 - 0.035 * Math.pow(v, 6), Math.sin(o) * q];
      };
      m.poser(0, 0.545, -0.15, { rx: 0.98 }, () => {
        m.or(or).nappe((u, v) => pav(-u, v, 0), 48, 8);
        m.laque(fleur).nappe((u, v) => pav(u, 0.03 + v * 0.965, 0.008), 48, 8);
        m.or(or).tube(Array.from({ length: 57 }, (_, i) => pav(i / 56, 1, 0.004)), 0.011, 6);
        m.anneau(0, 0.02, 0, 0.044, 0.014, { seg: 16, coupe: 6 });
      });
    },
    parties: [
      {
        id: "disque",
        pivot: [0, 0.247, 0.03],
        faire(m, [, or, fleur]) {
          m.acier().fut(0, 0, 0, 0.17, 0.014, 0.004, 28);
          m.peindre("#1a1822", { brille: 0.3 }).fut(0, 0.012, 0, 0.19, 0.014, 0.005, 32);
          for (const q of [0.1, 0.13, 0.16]) m.peindre("#45414f", { brille: 0.5 }).anneau(0, 0.026, 0, q, 0.0022, { seg: 28, coupe: 4 });
          m.laque(fleur).fut(0, 0.022, 0, 0.068, 0.007, 0.002, 20);
          m.or(or).fut(0, 0.026, 0, 0.012, 0.022, 0.004, 8).boule(0.045, 0.03, 0, 0.011, 0.004, 0.011, 7);
        },
        bouger: (e) => ({ ry: e.occupe ? e.depuis * 3.4 : 0 }),
      },
      {
        id: "manivelle",
        pivot: [0.26, 0.13, 0.05],
        faire(m, [bois, or]) {
          m.or(or).baton([-0.02, 0, 0], [0.045, 0, 0], 0.014, 8).baton([0.045, 0, 0], [0.045, -0.075, 0], 0.012, 8);
          m.bois(nuance(bois, 0.7)).baton([0.045, -0.075, 0], [0.095, -0.075, 0], 0.018, 10, 0.022);
        },
        bouger: (e) => ({ rx: e.occupe ? e.depuis * 2.2 : 0 }),
      },
    ],
  },
];
/** Les touches du piano, en quatre groupes : le 0 reste en place, les autres s'enfoncent. */
function touches(m: Volume, g: number) {
  const n = 15;
  const pas = 1.29 / n;
  for (let i = 0; i < n; i++) if (((i * 7) % 11) % 4 === g) m.peindre("#fffaf0", { brille: 0.8 }).bloc(-0.645 + (i + 0.5) * pas, 0.69, -0.13, pas / 2 - 0.004, 0.022, 0.155, 0.012, { seg: 1, sans: "y-z-" });
  for (let i = 0; i < n - 1; i++) if (![2, 6, 9, 13].includes(i) && ((i * 5) % 13) % 4 === g) m.laque("#15141a").bloc(-0.645 + (i + 1) * pas, 0.718, -0.185, 0.02, 0.022, 0.095, 0.01, { seg: 1, sans: "y-z-" });
}

/** Le tour d'un comptoir aux coins ronds, à pas égal : u de 0 à 1 → [x, z, vers dehors en x, en z]. */
function comptoir(u: number, hx: number, hz: number, r: number): [number, number, number, number] {
  const [a, b, q] = [2 * (hx - r), 2 * (hz - r), (PI / 2) * r];
  let d = (((u % 1) + 1) % 1) * (2 * a + 2 * b + 4 * q);
  // les quatre côtés, chacun suivi de son coin
  for (const [l, x, z, nx, nz] of [[b, hx, -hz + r, 1, 0], [a, hx - r, hz, 0, 1], [b, -hx, hz - r, -1, 0], [a, -hx + r, -hz, 0, -1]]) {
    if (d < l) return [x - nz * d, z + nx * d, nx, nz];
    d -= l;
    const [cx, cz] = [x - nz * l - nx * r, z + nx * l - nz * r];
    if (d < q) {
      const t = d / r;
      const [ex, ez] = [nx * Math.cos(t) - nz * Math.sin(t), nz * Math.cos(t) + nx * Math.sin(t)];
      return [cx + ex * r, cz + ez * r, ex, ez];
    }
    d -= q;
  }
  return [hx, -hz + r, 1, 0];
}

const ETAGE: readonly Meuble[] = [
  {
    id: "cadran-etage",
    nom: "Cadran d'ascenseur",
    rayon: "murs",
    univers: "etage",
    pose: "mur",
    l: 1.9,
    p: 0.24,
    h: 1.15,
    couleurs: [["#e8ab3c", "#fff3de", "#c01f3c"], ["#d6dde4", "#fff3de", "#1f6fc0"], ["#c97a45", "#fff3de", "#157a5c"]],
    corps(m, [or, creme, a]) {
      const y0 = -0.34;
      // les rayons, de part et d'autre, en laque et en or
      for (const s of [-1, 1]) for (let i = 0; i < 5; i++) {
        const t = 0.12 + i * 0.155;
        const [r0, r1] = [0.66, 0.98 - i * 0.045];
        m.laque(i % 2 ? a : nuance(a, 0.72)).poser(0, y0, 0.03, { rz: s > 0 ? t : PI - t }, () => void m.bloc((r0 + r1) / 2, 0, 0, (r1 - r0) / 2, 0.062, 0.025, 0.02, { seg: 1 }));
        m.or(or).boule(s * Math.cos(t) * r1, y0 + Math.sin(t) * r1, 0.045, 0.034, 0.034, 0.025, 10);
      }
      // les dents, comme une couronne
      m.or(or);
      for (let i = 0; i < 11; i++) {
        const t = 0.2 + (i / 10) * (PI - 0.4);
        m.poser(Math.cos(t) * 0.68, y0 + Math.sin(t) * 0.68, 0.08, { rz: t }, () => void m.bloc(0.015, 0, 0, i % 2 ? 0.05 : 0.075, 0.03, 0.035, 0.014, { seg: 1 }));
      }
      m.or(or).plaque(demi(0.67, y0, 36), 0, 0, 0.075, 0.15, 0.03);
      m.laque(a).plaque(demi(0.59, y0, 36), 0, 0, 0.09, 0.13, 0.008);
      m.or(or).plaque(demi(0.545, y0, 36), 0, 0, 0.095, 0.13, 0.008);
      m.peindre(creme, { brille: 0.5, braise: 0.12 }).plaque(demi(0.515, y0, 36), 0, 0, 0.1, 0.13, 0.006);
      m.laque("#3a1a1e");
      for (let i = 0; i <= 16; i++) {
        const t = 0.16 + (i / 16) * (PI - 0.32);
        const r = i % 4 ? 0.42 : 0.37;
        m.baton([Math.cos(t) * r, y0 + Math.sin(t) * r, 0.168], [Math.cos(t) * 0.475, y0 + Math.sin(t) * 0.475, 0.168], i % 4 ? 0.008 : 0.014, 6);
      }
      m.laque(a);
      part(m, 0, y0, 0.168, 0.0, 0.2, 0, PI, 18);
      // les marches du socle
      m.or(or).bloc(0, y0 - 0.045, 0.1, 0.72, 0.055, 0.1, 0.025).bloc(0, y0 - 0.125, 0.085, 0.56, 0.04, 0.085, 0.02).bloc(0, y0 - 0.19, 0.07, 0.38, 0.035, 0.07, 0.02);
      m.laque(a).bloc(0, y0 - 0.045, 0.2, 0.6, 0.02, 0.01, 0.008, { seg: 1 });
      for (const s of [-1, 1]) m.laque(a).boule(s * 0.66, y0 - 0.045, 0.2, 0.026, 0.026, 0.016, 10);
    },
    parties: [
      {
        id: "fleche",
        pivot: [0, -0.33, 0.19],
        faire(m, [or]) {
          m.laque("#e8282e").plaque([[-0.03, -0.02], [0.03, -0.02], [0.016, 0.36], [0.052, 0.35], [0, 0.46], [-0.052, 0.35], [-0.016, 0.36]], 0, 0, 0, 0.024, 0.007);
          m.or(or).boule(0, 0, 0.01, 0.078, 0.078, 0.05, 18);
        },
        // un étage, un arrêt, l'étage suivant ; puis tout en bas
        bouger: (e) => {
          const T = (e.t * 0.45) % 12;
          const k = T < 6 ? T : 12 - T;
          const f = k - Math.floor(k);
          const q = Math.floor(k) + (f < 0.6 ? 0 : (f - 0.6) / 0.4) ** 2 * (3 - (2 * Math.max(0, f - 0.6)) / 0.4);
          return { rz: 1.2 - q * 0.4 + 0.015 * Math.sin(e.t * 9) };
        },
      },
    ],
  },
  {
    id: "bar",
    nom: "Bar du dernier étage",
    rayon: "tables",
    univers: "etage",
    pose: "sol",
    l: 2.2,
    p: 0.95,
    h: 1.55,
    dessus: [{ y: 1.06, l: 0.9, p: 0.5, x: 0.4 }],
    couleurs: [["#b81a34", "#e8ab3c", "#1b1418"], ["#157a5c", "#e8ab3c", "#1b1418"], ["#1f3f8a", "#d6dde4", "#f6efe2"], ["#1b1418", "#e8ab3c", "#b81a34"]],
    corps(m, [a, or, marbre]) {
      const N = 36;
      // le corps cannelé, comme des tuyaux d'orgue
      m.laque(a).nappe((u, v) => {
        const [x, z, nx, nz] = comptoir(-u, 0.95, 0.35, 0.26);
        const c = 0.045 * Math.sqrt(Math.abs(Math.sin(u * PI * N)));
        return [x + nx * c, 0.1 + v * 0.86, z + nz * c];
      }, N * 8, 1);
      const tour = (y: number, hx: number, hz: number, r: number, c = 7) => m.tube(Array.from({ length: 49 }, (_, i) => { const [x, z] = comptoir(i / 48, hx, hz, 0.3); return [x, y, z]; }), r, c);
      const galette = (y: number, hx: number, hz: number, h: number) => {
        const P = Array.from({ length: 48 }, (_, i) => comptoir(i / 48, hx, hz, 0.3));
        m.poser(0, y, 0, { rx: -PI / 2 }, () => void m.plaque(P.map(([x, z]) => [x, -z] as [number, number]), 0, 0, 0, h, 0.02));
      };
      m.laque("#1b1418");
      galette(0.05, 0.94, 0.35, 0.1);
      m.or(or);
      tour(0.12, 1.0, 0.4, 0.028);
      tour(0.84, 1.0, 0.4, 0.016, 6);
      tour(0.92, 1.0, 0.4, 0.03);
      m.laque(marbre);
      galette(1.01, 1.08, 0.46, 0.09);
      m.or(or);
      tour(1.01, 1.085, 0.465, 0.018, 6);
      // le grand éventail doré, devant
      m.or(or).plaque(demi(0.35, 0.3, 24), 0, 0, 0.39, 0.06, 0.015);
      for (let i = 0; i < 7; i++) m.laque(i % 2 ? marbre : melange(a, "#ffffff", 0.08)), part(m, 0, 0.3, 0.424, 0.1, 0.325, (i * PI) / 7 + 0.035, ((i + 1) * PI) / 7 - 0.035, 4);
      m.or(or);
      arc(m, 0, 0.3, 0.42, 0.335, 0.018, 0, PI, 20, 6);
      m.boule(0, 0.32, 0.425, 0.085, 0.085, 0.045, 14);
      m.bloc(0, 0.285, 0.4, 0.42, 0.024, 0.045, 0.015, { seg: 1 });
      // le repose-pieds
      boyau(m, [[-0.9, 0.2, 0.36], [-0.8, 0.2, 0.52], [0, 0.2, 0.54], [0.8, 0.2, 0.52], [0.9, 0.2, 0.36]], 0.024, 8, 6);
      for (const x of [-0.6, 0, 0.6]) m.baton([x, 0.02, 0.53], [x, 0.2, 0.53], 0.018, 7);
      // les bouteilles, le shaker, la coupe
      const flacon = (x: number, z: number, c: string, bouchon: string, p: number[][]) => {
        m.laque(c).tour(x, 1.055, z, p, 16);
        const h = p[p.length - 1][1];
        m.laque(bouchon).fut(x, 1.055 + h - 0.01, z, 0.026, 0.05, 0.01, 10);
      };
      flacon(-0.78, -0.12, "#1f8a5a", "#3a1a1e", [[0, 0], [0.066, 0], [0.072, 0.02], [0.072, 0.22], [0.05, 0.28], [0.024, 0.32], [0.022, 0.42]]);
      flacon(-0.6, -0.2, "#e8791e", "#fff3de", [[0, 0], [0.085, 0], [0.09, 0.02], [0.09, 0.13], [0.07, 0.19], [0.024, 0.24], [0.022, 0.31]]);
      flacon(-0.42, -0.14, "#7a3ac8", or, [[0, 0], [0.04, 0], [0.085, 0.05], [0.09, 0.1], [0.07, 0.16], [0.024, 0.21], [0.02, 0.29]]);
      for (const [x, z, y, r] of [[-0.78, -0.12, 0.13, 0.0735], [-0.6, -0.2, 0.08, 0.0915]]) m.peindre("#fff3de", { brille: 0.3 }).tour(x, 1.055 + y - 0.05, z, [[r, 0], [r + 0.002, 0.005], [r + 0.002, 0.085], [r, 0.09]], 16);
      m.acier("#e8edf2").tour(-0.72, 1.055, 0.13, [[0, 0], [0.05, 0], [0.056, 0.01], [0.072, 0.15], [0.076, 0.16], [0.07, 0.175], [0.045, 0.22], [0.035, 0.225], [0.035, 0.26], [0.0, 0.27]], 18);
      m.or(or).anneau(-0.72, 1.215, 0.13, 0.075, 0.009, { seg: 18, coupe: 5 });
      m.laque("#ff5f7d").tour(-0.48, 1.055, 0.16, [[0, 0.115], [0.085, 0.165], [0, 0.166]], 18);
      m.laque("#c8102e").boule(-0.46, 1.235, 0.165, 0.026, 0.026, 0.026, 10);
      m.or(or).baton([-0.5, 1.21, 0.15], [-0.38, 1.29, 0.19], 0.005, 5);
    },
    verre(m) {
      m.peindre("#dff2ff", { brille: 1 }).tour(-0.48, 1.055, 0.16, [[0, 0], [0.055, 0.003], [0.05, 0.012], [0.01, 0.02], [0.008, 0.1], [0.095, 0.17], [0.112, 0.19]], 20);
    },
  },
  {
    id: "porte-bagages",
    nom: "Chariot de groom",
    rayon: "deco",
    univers: "etage",
    pose: "sol",
    l: 1.3,
    p: 0.8,
    h: 1.85,
    couleurs: [["#e8ab3c", "#b81a34", "#8a4a2a", "#157a8a"], ["#d6dde4", "#1f3f8a", "#c8643a", "#f0c050"], ["#e8ab3c", "#157a5c", "#5b2ba8", "#e8791e"]],
    corps(m, [or, tapis, v1, v2]) {
      m.or(or).bloc(0, 0.2, 0, 0.6, 0.05, 0.36, 0.045, { seg: 2 });
      m.tissu(tapis).bloc(0, 0.25, 0, 0.55, 0.02, 0.31, 0.015, { seg: 1 });
      for (const x of [-0.5, 0.5]) for (const z of [-0.27, 0.27]) {
        m.or(or).fut(x, 0.13, z, 0.03, 0.05, 0.006, 8);
        m.poser(x, 0.085, z, { rz: PI / 2 }, () => {
          m.laque("#2a2026").fut(0, -0.03, 0, 0.083, 0.06, 0.02, 16);
          m.or(or).fut(0, -0.036, 0, 0.035, 0.072, 0.008, 10);
        });
      }
      // la cage : quatre barres qui se rejoignent, une boule
      m.or(or);
      for (const x of [-1, 1]) for (const z of [-1, 1]) boyau(m, [[x * 0.52, 0.22, z * 0.29], [x * 0.52, 0.8, z * 0.29], [x * 0.52, 1.35, z * 0.29], [x * 0.44, 1.62, z * 0.24], [x * 0.2, 1.73, z * 0.11], [0, 1.74, 0]], 0.028, 9, 4);
      m.tour(0, 1.7, 0, [[0.05, 0], [0.09, 0.02], [0.09, 0.05], [0.04, 0.07], [0.03, 0.09]], 18).boule(0, 1.82, 0, 0.055, 0.055, 0.055, 14);
      m.baton([-0.52, 1.3, -0.29], [0.52, 1.3, -0.29], 0.02, 8);
      // les valises
      const valise = (x: number, y: number, z: number, hx: number, hy: number, hz: number, c: Couleur, coin: Couleur, ry: number) => m.poser(x, y, z, { ry }, () => {
        m.peindre(c, { brille: 0.5 }).bloc(0, 0, 0, hx, hy, hz, 0.045);
        m.peindre(nuance(c, 0.55), { brille: 0.4 }).bloc(0, 0.0, 0, hx + 0.004, 0.012, hz + 0.004, 0.01, { seg: 1 });
        for (const s of [-1, 1]) {
          m.peindre(coin, { brille: 0.4 }).bloc(s * hx * 0.58, 0, 0, 0.032, hy + 0.007, hz + 0.007, 0.03, { seg: 1 });
          m.or(or).bloc(s * hx * 0.58, 0.0, hz + 0.012, 0.026, 0.032, 0.008, 0.006, { seg: 1 });
        }
        m.peindre(coin, { brille: 0.4 });
        boyau(m, [[-0.07, 0, hz], [-0.06, 0.02, hz + 0.04], [0.06, 0.02, hz + 0.04], [0.07, 0, hz]], 0.015, 7, 3);
      });
      valise(-0.02, 0.4, 0, 0.44, 0.135, 0.26, v1, nuance(v1, 1.7), 0.03);
      valise(0.06, 0.635, 0.0, 0.34, 0.1, 0.22, v2, "#fff3de", -0.1);
      // le carton à chapeau rayé et son ruban
      for (let i = 0; i < 12; i++) m.peindre(i % 2 ? tapis : "#fff3de", { brille: 0.35 }).nappe((u, v) => { const o = -((i + u) / 12) * PI * 2; return [-0.06 + Math.cos(o) * 0.19, 0.735 + v * 0.2, Math.sin(o) * 0.19]; }, 3, 1);
      m.peindre(tapis, { brille: 0.35 }).fut(-0.06, 0.92, 0, 0.205, 0.05, 0.015, 26);
      m.or(or);
      for (const s of [-1, 1]) boyau(m, [[-0.06, 0.975, 0], [-0.06 + s * 0.08, 1.04, 0.02], [-0.06 + s * 0.13, 1.0, 0.03], [-0.06, 0.975, 0]], 0.018, 7, 4);
      // le canard en plastique d'un client important
      m.laque("#ffd21f").boule(0.3, 0.8, 0.06, 0.09, 0.065, 0.07, 14).boule(0.345, 0.89, 0.08, 0.052, 0.052, 0.052, 12).boule(0.215, 0.835, 0.04, 0.03, 0.03, 0.03, 8);
      m.laque("#ff7a1a").boule(0.395, 0.88, 0.1, 0.03, 0.013, 0.022, 8);
      m.laque("#1c1620");
      m.boule(0.375, 0.905, 0.12, 0.009, 0.011, 0.009, 6).boule(0.39, 0.905, 0.058, 0.009, 0.011, 0.009, 6);
      // l'étiquette
      m.or(or).baton([-0.32, 0.5, 0.28], [-0.36, 0.38, 0.31], 0.005, 5);
      m.peindre("#fff3de", { brille: 0.3 }).poser(-0.365, 0.33, 0.31, { rz: -0.15 }, () => void m.bloc(0, 0, 0, 0.04, 0.06, 0.006, 0.005, { seg: 1 }));
    },
  },
  {
    id: "lampe-evantail",
    nom: "Applique éventail",
    rayon: "lumieres",
    univers: "etage",
    pose: "mur",
    l: 0.95,
    p: 0.3,
    h: 0.85,
    allume: true,
    lampe: { x: 0, y: 0.15, z: 0.35, c: [1.0, 0.7, 0.36], portee: 3.8, force: 1.4 },
    couleurs: [["#ffe9bf", "#e8ab3c", "#b81a34"], ["#ffc9b0", "#e8ab3c", "#157a5c"], ["#cfeaff", "#d6dde4", "#1f3f8a"]],
    corps(m, [verre, or, a]) {
      const y0 = -0.26;
      // trois rangs de pétales de verre, du plus grand au plus petit
      for (const [rang, L, n, ouv, braise] of [[0, 0.64, 7, 2.5, 0.5], [1, 0.46, 5, 2.1, 0.62], [2, 0.29, 3, 1.4, 0.8]]) {
        const pas = ouv / n;
        for (let i = 0; i < n; i++) {
          const t = PI / 2 + (i - (n - 1) / 2) * pas;
          const l = L * (1 - 0.1 * Math.abs(i - (n - 1) / 2) / n);
          m.poser(0, y0, 0.05 + rang * 0.055, { rz: t - PI / 2 }, () => {
            const petale = (u: number, v0: number): P3 => {
              const o = Math.max(0, v0 - 0.45) / 0.55 * (PI / 2);
              const v = v0 < 0.45 ? (v0 / 0.45) * 0.72 : 0.72 + 0.28 * Math.sin(o);
              const s = (u - 0.5) * 2;
              const w = Math.tan(pas / 2) * l * 1.15 * Math.min(v, 0.76) * Math.cos(o);
              return [s * w, v * l, 0.03 + 0.05 * v * v + 0.045 * (1 - s * s) * Math.sin(Math.min(1, v * 1.1) * PI * 0.8)];
            };
            m.peindre(melange(verre, "#ffffff", rang * 0.2), { brille: 0.75, braise }).nappe(petale, 6, 14);
            m.or(or).tube(Array.from({ length: 11 }, (_, k) => petale(0, (k / 10) * 0.97)), 0.01, 5);
            m.tube(Array.from({ length: 11 }, (_, k) => petale(1, (k / 10) * 0.97)), 0.01, 5);
            m.boule(0, l, 0.084, 0.026, 0.024, 0.018, 8);
          });
        }
      }
      // la coupe étagée
      const profil = [[0, -0.2], [0.03, -0.19], [0.035, -0.17], [0.02, -0.15], [0.055, -0.13], [0.075, -0.1], [0.075, -0.07], [0.12, -0.055], [0.135, -0.03], [0.135, 0.0], [0.17, 0.01], [0.185, 0.035], [0.185, 0.06], [0.165, 0.07], [0.12, 0.05]];
      m.or(or);
      for (let k = 0; k < profil.length - 1; k++) {
        const [p, q] = [profil[k], profil[k + 1]];
        m.nappe((u, v) => { const o = PI - u * PI; const R = p[0] + (q[0] - p[0]) * v; return [Math.cos(o) * R * 1.25, y0 + p[1] + (q[1] - p[1]) * v, 0.01 + Math.sin(o) * R * 1.3]; }, 16, 1);
      }
      m.laque(a).boule(0, y0 - 0.015, 0.185, 0.05, 0.034, 0.02, 12);
      for (const k of [-1, 1]) m.laque(a).boule(k * 0.1, y0 - 0.015, 0.155, 0.03, 0.026, 0.02, 10);
    },
  },
  {
    id: "fauteuil-club",
    nom: "Fauteuil club",
    rayon: "assises",
    univers: "etage",
    pose: "sol",
    l: 1.42,
    p: 1.3,
    h: 1.12,
    geste: "asseoir",
    places: [{ x: 0, y: 0.5, z: 0.1 }],
    couleurs: [["#b81a34", "#e8ab3c", "#1b1418"], ["#157a5c", "#e8ab3c", "#1b1418"], ["#1f3f8a", "#d6dde4", "#1b1418"], ["#f0d9b0", "#e8ab3c", "#7a1a2c"]],
    corps(m, [a, or, noir]) {
      m.laque(noir).tour(0, 0, 0.0, [[0, 0], [0.47, 0], [0.48, 0.01], [0.48, 0.07]], 36);
      m.or(or).tour(0, 0, 0, [[0.47, 0.065], [0.545, 0.07], [0.555, 0.085], [0.555, 0.115], [0.54, 0.13], [0.4, 0.13]], 40);
      m.tissu(nuance(a, 0.82)).tour(0, 0, 0, [[0.4, 0.13], [0.52, 0.135], [0.54, 0.16], [0.54, 0.3], [0.5, 0.35], [0, 0.36]], 36);
      // la coquille en boudins, plus haute derrière
      const n = 15;
      const haut = (k: number) => 0.62 + 0.46 * Math.pow(Math.cos((k * PI) / 2.35), 1.15);
      for (let i = 0; i < n; i++) {
        const k = (i - (n - 1) / 2) / ((n - 1) / 2);
        const t = k * 2.05;
        const [s, c] = [Math.sin(t), Math.cos(t)];
        const H = haut(k) - 0.1;
        m.tissu(a);
        boyau(m, [[s * 0.5, 0.22, -c * 0.5], [s * 0.505, (0.22 + H) / 2, -c * 0.505], [s * 0.545, H, -c * 0.545]], (u) => 0.088 + 0.02 * u, 10, 3);
      }
      // la coque de dos, et son jonc doré
      const dos = (u: number, v: number, e = 0): P3 => {
        const k = 1 - u * 2;
        const t = k * 2.12;
        const q = 0.625 + 0.065 * v + e;
        return [Math.sin(t) * q, 0.12 + v * (haut(k * 0.99) - 0.2), -Math.cos(t) * q];
      };
      m.laque(noir).nappe(dos, 40, 4);
      m.or(or).tube(Array.from({ length: 41 }, (_, i) => dos(i / 40, 1)), 0.02, 6);
      for (const u of [0, 1]) m.tube([dos(u, 0), dos(u, 1)], 0.02, 6);
      // dans le dos, un soleil levant
      for (let i = 0; i < 9; i++) {
        const t = (i / 8) * PI;
        const p = (r: number): P3 => { const u = 0.5 - (Math.cos(t) * r) / 2.65; const h = haut((1 - u * 2) * 0.99) - 0.2; return dos(u, (0.12 + Math.sin(t) * r * 0.95) / h, 0.004); };
        m.tube([p(0.14), p(0.3), p(i % 2 ? 0.42 : 0.52)], 0.013, 5);
      }
      m.tube(Array.from({ length: 15 }, (_, i) => { const t = (i / 14) * PI; const u = 0.5 - (Math.cos(t) * 0.1) / 2.65; return dos(u, (0.12 + Math.sin(t) * 0.1) / 0.88, 0.004); }), 0.016, 6);
      // l'assise ronde et son galon
      m.tissu(nuance(a, 1.08)).tour(0, 0, 0.09, [[0.36, 0.34], [0.42, 0.36], [0.445, 0.42], [0.42, 0.48], [0.33, 0.515], [0.15, 0.525], [0, 0.522]], 36);
      m.or(or).anneau(0, 0.42, 0.09, 0.447, 0.013, { seg: 36, coupe: 5 });
      m.boule(0, 0.522, 0.09, 0.028, 0.014, 0.028, 10);
      m.poser(0, 0.235, 0.53, {}, () => void m.plaque(demi(0.09, -0.04, 14), 0, 0, 0, 0.05, 0.012));
    },
  },
];

/** Un continent posé sur une boule dont l'axe est z : son centre et son contour, en degrés. */
function continent(m: Volume, R: number, c: [number, number], contour: [number, number][]) {
  const n = contour.length;
  const sph = (lon: number, lat: number, r: number): P3 => {
    const [a, b] = [(lon * PI) / 180, (lat * PI) / 180];
    return [Math.cos(b) * Math.cos(a) * r, Math.cos(b) * Math.sin(a) * r, Math.sin(b) * r];
  };
  m.nappe((u, v) => {
    const w = ((u % 1) + 1) % 1 * n;
    const i = Math.floor(w) % n;
    const f = w - Math.floor(w);
    const g = f * f * (3 - 2 * f) * 0.5 + f * 0.5;
    const [p, q] = [contour[i], contour[(i + 1) % n]];
    const k = Math.min(1, v / 0.75) + Math.max(0, v - 0.75) * 0.02;
    return sph(c[0] + (p[0] + (q[0] - p[0]) * g - c[0]) * k, c[1] + (p[1] + (q[1] - p[1]) * g - c[1]) * k, R + (v >= 0.75 ? 0.017 - (v - 0.75) * 0.1 : 0.021 - 0.0053 * v));
  }, n * 4, 8);
}

const CLASSE: readonly Meuble[] = [
  {
    id: "ardoise",
    nom: "Ardoise",
    rayon: "murs",
    univers: "classe",
    pose: "mur",
    l: 2.35,
    p: 0.24,
    h: 1.75,
    ecrans: [{ x: 0, y: 0.0, z: 0.085, l: 1.98, h: 1.12, quoi: "ardoise" }],
    couleurs: [["#b5652c", "#23594a"], ["#e0b070", "#2a2d33"], ["#c8443a", "#1f4a78"]],
    corps(m, [bois, vert]) {
      m.peindre(vert, { brille: 0.22 }).bloc(0, 0, 0.045, 1.04, 0.6, 0.03, 0.01, { seg: 1 });
      const cadre = (x: number, y: number, hx: number, hy: number) => m.bois(bois).bloc(x, y, 0.06, hx, hy, 0.06, 0.035);
      cadre(0, 0.65, 1.14, 0.07);
      cadre(0, -0.65, 1.14, 0.07);
      cadre(-1.07, 0, 0.07, 0.7);
      cadre(1.07, 0, 0.07, 0.7);
      m.bois(nuance(bois, 1.3));
      for (const s of [-1, 1]) m.bloc(0, s * 0.585, 0.11, 0.99, 0.01, 0.008, 0.006, { seg: 1 }).bloc(s * 1.005, 0, 0.11, 0.01, 0.585, 0.008, 0.006, { seg: 1 });
      m.or();
      for (const x of [-1, 1]) for (const y of [-1, 1]) vis(m, x * 1.07, y * 0.65, 0.12, 0.026);
      // la gouttière, les craies, la brosse, la poussière
      m.bois(bois).bloc(0, -0.73, 0.12, 0.9, 0.03, 0.12, 0.025).bloc(0, -0.695, 0.225, 0.9, 0.03, 0.018, 0.015, { seg: 1 });
      const craies: [number, string, number][] = [[-0.66, "#fffdf6", 0.05], [-0.48, "#ff7d8a", -0.1], [-0.3, "#7fd0ff", 0.04], [-0.16, "#ffe27a", 0.3]];
      for (const [x, c, r] of craies) m.poser(x, -0.68, 0.14, { ry: r, rz: PI / 2 }, () => void m.tissu(c).fut(0, -0.07, 0, 0.022, 0.13, 0.006, 10));
      m.poser(0.52, -0.655, 0.13, { ry: 0.12 }, () => {
        m.tissu("#f4efe2").bloc(0, -0.015, 0, 0.13, 0.03, 0.05, 0.014, { seg: 1 });
        m.bois("#d8483a").bloc(0, 0.035, 0, 0.135, 0.025, 0.055, 0.02);
      });
      m.tissu("#fffdf6");
      for (let i = 0; i < 7; i++) m.boule(0.28 + i * 0.025, -0.698, 0.12 + (i % 3) * 0.02, 0.012 + (i % 2) * 0.008, 0.004, 0.012, 6);
      // le chat, au-dessus de tout ça
      chat(m, -0.32, 0.715, 0.09, 0.92);
    },
  },
  {
    id: "pupitre",
    nom: "Pupitre d'écolier",
    rayon: "tables",
    univers: "classe",
    pose: "sol",
    l: 1.05,
    p: 1.3,
    h: 1.0,
    geste: "asseoir",
    places: [{ x: 0, y: 0.48, z: -0.42 }],
    couleurs: [["#e6a552", "#2f8f5c", "#e8382e"], ["#c98f5a", "#2a62bd", "#ffc531"], ["#f0c98a", "#e8483a", "#2fa8e8"]],
    corps(m, [bois, fer, gomme]) {
      // le piètement en tube, d'un seul geste
      m.laque(fer);
      for (const s of [-1, 1]) {
        boyau(m, [[s * 0.4, 0.62, 0.38], [s * 0.42, 0.34, 0.42], [s * 0.42, 0.06, 0.48], [s * 0.42, 0.035, 0.35], [s * 0.42, 0.035, -0.1], [s * 0.42, 0.035, -0.48], [s * 0.42, 0.07, -0.58], [s * 0.4, 0.25, -0.54], [s * 0.36, 0.42, -0.48]], 0.032, 9, 4);
        boyau(m, [[s * 0.4, 0.62, 0.1], [s * 0.42, 0.34, 0.05], [s * 0.42, 0.05, 0.0]], 0.028, 8, 4);
        boyau(m, [[s * 0.34, 0.42, -0.5], [s * 0.34, 0.62, -0.6], [s * 0.33, 0.84, -0.63]], 0.026, 8, 4);
        for (const z of [0.42, -0.5]) m.laque("#2b2b33").boule(s * 0.42, 0.03, z, 0.044, 0.03, 0.05, 10), m.laque(fer);
      }
      m.baton([-0.42, 0.036, -0.1], [0.42, 0.036, -0.1], 0.024, 8);
      // le caisson et son plateau en pente
      m.bois(nuance(bois, 0.86)).bloc(0, 0.66, 0.24, 0.45, 0.07, 0.26, 0.03);
      m.poser(0, 0.765, 0.22, { rx: 0.14 }, () => {
        m.bois(bois).bloc(0, 0, 0, 0.51, 0.035, 0.31, 0.032, { seg: 3 });
        m.bois(nuance(bois, 0.7)).bloc(0, 0.034, 0.23, 0.36, 0.006, 0.018, 0.005, { seg: 1 });
        // le cahier ouvert, le crayon, le coeur gravé
        for (const s of [-1, 1]) m.peindre("#fffaf0", { brille: 0.2 }).nappe((u, v) => [s * (s > 0 ? u : 1 - u) * 0.19 - 0.08, 0.045 + 0.022 * Math.sin((s > 0 ? u : 1 - u) * 2.6), 0.13 - v * 0.27], 8, 1);
        m.laque(gomme).bloc(-0.08, 0.038, -0.005, 0.2, 0.005, 0.145, 0.004, { seg: 1 });
        m.peindre("#7fb8e8", { brille: 0.2 });
        for (const s of [-1, 1]) for (let i = 0; i < 4; i++) m.baton([-0.08 + s * 0.05, 0.066, -0.09 + i * 0.05], [-0.08 + s * 0.16, 0.06, -0.09 + i * 0.05], 0.0035, 4);
        m.laque("#ffc531").baton([0.16, 0.05, 0.22], [0.36, 0.05, 0.235], 0.014, 7);
        m.laque(gomme).boule(0.15, 0.05, 0.219, 0.017, 0.017, 0.017, 7);
        m.bois(nuance(bois, 0.6)).poser(0.33, 0.036, -0.13, { rx: -PI / 2, rz: 0.3 }, () => void m.plaque([[0, -0.05], [0.05, 0.005], [0.045, 0.035], [0.022, 0.045], [0, 0.025], [-0.022, 0.045], [-0.045, 0.035], [-0.05, 0.005]], 0, 0, 0, 0.006, 0.002));
      });
      // l'encrier, la pomme de la maîtresse
      m.laque("#2a2a5c").fut(-0.4, 0.74, 0.43, 0.045, 0.045, 0.012, 14);
      m.laque("#e8281e").tour(0.36, 0.735, 0.4, [[0, 0.012], [0.03, 0.0], [0.065, 0.02], [0.085, 0.07], [0.075, 0.12], [0.04, 0.138], [0.012, 0.122], [0, 0.118]], 16);
      m.bois("#5a3a26").baton([0.36, 0.855, 0.4], [0.372, 0.91, 0.4], 0.008, 6);
      m.laque("#4fae47").poser(0.395, 0.895, 0.4, { rz: -0.4 }, () => void m.boule(0, 0, 0, 0.036, 0.01, 0.02, 8));
      // les chewing-gums, collés là où ça se voit
      for (const [x, y, c] of [[-0.24, 0.64, "#ff8fb8"], [-0.15, 0.67, "#8fe0c0"], [0.27, 0.63, "#ff8fb8"]] as const) m.peindre(c, { brille: 0.5 }).boule(x, y, 0.503, 0.03, 0.024, 0.016, 9);
      // le banc et son dossier
      m.bois(bois).bloc(0, 0.44, -0.42, 0.45, 0.035, 0.18, 0.033, { seg: 3 });
      m.poser(0, 0.78, -0.61, { rx: -0.08 }, () => void m.bois(bois).bloc(0, 0, 0, 0.44, 0.1, 0.03, 0.03, { seg: 3 }));
      m.or();
      for (const s of [-1, 1]) vis(m, s * 0.33, 0.78, -0.578, 0.02), m.boule(s * 0.36, 0.477, -0.42, 0.018, 0.008, 0.018, 8);
    },
  },
  {
    id: "globe",
    nom: "Globe terrestre",
    rayon: "deco",
    univers: "classe",
    pose: "objet",
    l: 0.6,
    p: 0.6,
    h: 0.86,
    couleurs: [["#2f8fe0", "#6cbf4a", "#b5652c", "#f0b63a"], ["#7fd8e8", "#ff9a5c", "#fff4e6", "#e8483a"], ["#2a2d5c", "#f0b63a", "#5a3a26", "#d6dde4"]],
    corps(m, [, , bois, or]) {
      m.bois(bois).tour(0, 0, 0, [[0, 0], [0.19, 0], [0.205, 0.015], [0.2, 0.04], [0.12, 0.065], [0.06, 0.09], [0.04, 0.12]], 28);
      m.or(or).anneau(0, 0.04, 0, 0.19, 0.012, { seg: 28, coupe: 6 }).fut(0, 0.11, 0, 0.032, 0.05, 0.008, 14);
      // l'arc, penché comme la Terre
      m.poser(0, 0.49, 0, { rz: -0.41 }, () => {
        arc(m, 0, 0, 0, 0.32, 0.021, PI / 2, PI * 1.5, 26, 8);
        for (const s of [-1, 1]) m.or(or).fut(0, s * 0.3 - 0.03, 0, 0.026, 0.06, 0.008, 12).boule(0, s * 0.345, 0, 0.032, 0.026, 0.032, 10);
      });
    },
    parties: [
      {
        id: "terre",
        pivot: [0, 0.49, 0],
        faire(m, [mer, terre]) {
          const R = 0.27;
          m.laque(mer).boule(0, 0, 0, R, R, R, 30);
          const T: [[number, number], [number, number][]][] = [
            [[-100, 48], [[-165, 65], [-125, 72], [-80, 72], [-58, 52], [-78, 35], [-82, 26], [-97, 20], [-84, 10], [-108, 22], [-122, 38], [-135, 58]]],
            [[-60, -15], [[-78, 6], [-60, 10], [-36, -7], [-42, -23], [-57, -36], [-68, -54], [-74, -40], [-71, -18]]],
            [[18, 5], [[-16, 14], [-8, 33], [12, 36], [32, 31], [50, 11], [40, -10], [33, -28], [19, -35], [11, -15], [8, 4], [-8, 5]]],
            [[70, 48], [[-8, 40], [0, 50], [12, 64], [40, 70], [75, 74], [110, 76], [165, 68], [142, 52], [122, 34], [108, 14], [94, 22], [78, 9], [68, 24], [48, 18], [36, 36], [14, 40]]],
            [[134, -25], [[114, -22], [130, -12], [142, -12], [153, -28], [146, -39], [130, -32], [116, -34]]],
          ];
          for (const [i, [c, k]] of T.entries()) m.peindre(nuance(terre, 0.92 + (i % 3) * 0.12), { brille: 0.4 }), continent(m, R, c, k);
          m.peindre("#ffffff", { brille: 0.5 });
          for (const s of [-1, 1]) m.boule(0, 0, s * R * 0.955, 0.085, 0.08, 0.024, 14);
          m.boule(0.17, -0.17, 0.165, 0.03, 0.024, 0.018, 8);
          // un drapeau : c'est ici
          const p: P3 = [R * 0.75, R * 0.03, R * 0.67];
          m.or().baton(p, [p[0] * 1.32, p[1] * 1.32, p[2] * 1.32], 0.006, 6);
          m.laque("#ff2a4a").boule(p[0] * 1.36, p[1] * 1.36, p[2] * 1.36, 0.022, 0.022, 0.022, 10);
        },
        // l'axe de la boule est modelé couché, puis relevé et penché : elle tourne sur elle-même
        bouger: (e) => ({ rz: e.t * 0.5, rx: -PI / 2 + 0.41, ry: PI / 2 }),
      },
    ],
  },
  {
    id: "squelette",
    nom: "Squelette de la classe",
    rayon: "deco",
    univers: "classe",
    pose: "sol",
    l: 0.95,
    p: 0.7,
    h: 2.0,
    geste: "regarder",
    places: [{ x: 0, y: 0, z: 0.95, ry: PI }],
    couleurs: [["#fff6e2", "#2b2b38", "#e8382e"], ["#d8f7e4", "#5b2ba8", "#ff8a1f"], ["#ffe0ea", "#17264a", "#ffc531"]],
    corps(m, [os, noir, a]) {
      const ivoire = (k = 1) => m.peindre(nuance(os, k), { brille: 0.45 });
      const osse = (p: P3, q: P3, r = 0.03) => {
        ivoire();
        boyau(m, [p, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2], q], (u) => r * (0.8 + 0.7 * Math.pow(Math.abs(u - 0.5) * 2, 3)), 8, 3);
      };
      // le pied à roulettes et sa tige
      m.laque(noir).fut(0, 0.05, -0.1, 0.2, 0.04, 0.015, 26);
      for (let i = 0; i < 3; i++) m.boule(Math.cos(i * 2.09 + 0.5) * 0.17, 0.03, -0.1 + Math.sin(i * 2.09 + 0.5) * 0.17, 0.035, 0.03, 0.035, 9);
      m.acier().baton([0, 0.08, -0.1], [0, 1.25, -0.1], 0.018, 8);
      // le bassin, le dos, les côtes
      ivoire().boule(-0.075, 0.6, 0, 0.09, 0.07, 0.06, 12).boule(0.075, 0.6, 0, 0.09, 0.07, 0.06, 12);
      m.boule(0, 0.57, 0.01, 0.05, 0.05, 0.05, 10);
      for (let i = 0; i < 7; i++) ivoire(i % 2 ? 0.94 : 1).boule(0, 0.67 + i * 0.075, -0.02, 0.042, 0.032, 0.045, 9);
      for (let i = 0; i < 4; i++) {
        const y = 1.1 - i * 0.082;
        const R = 0.19 - Math.abs(i - 1) * 0.018;
        ivoire();
        m.tube(Array.from({ length: 17 }, (_, k) => { const t = -PI / 2 + 0.2 + (k / 16) * (PI * 2 - 0.4); return [Math.cos(t) * R, y - 0.03 * Math.sin(t), Math.sin(t) * R * 0.72]; }), 0.021, 7);
      }
      ivoire().bloc(0, 0.99, 0.135, 0.03, 0.14, 0.018, 0.016, { seg: 1 });
      osse([-0.24, 1.18, 0], [0.24, 1.18, 0], 0.028);
      // les jambes, les bras : un salut, une baguette
      for (const s of [-1, 1]) {
        osse([s * 0.09, 0.55, 0], [s * 0.115, 0.33, 0.02], 0.034);
        osse([s * 0.115, 0.32, 0.02], [s * 0.12, 0.09, 0], 0.03);
        ivoire().boule(s * 0.125, 0.05, 0.045, 0.055, 0.04, 0.095, 12);
      }
      osse([-0.25, 1.17, 0], [-0.4, 0.98, 0.04], 0.03);
      osse([-0.4, 0.98, 0.04], [-0.42, 1.24, 0.1], 0.027);
      ivoire().boule(-0.42, 1.3, 0.11, 0.045, 0.04, 0.025, 10);
      for (let i = 0; i < 4; i++) m.baton([-0.42 + (i - 1.5) * 0.024, 1.32, 0.11], [-0.42 + (i - 1.5) * 0.045, 1.4 - Math.abs(i - 1.5) * 0.012, 0.115], 0.012, 6);
      m.baton([-0.385, 1.29, 0.11], [-0.35, 1.33, 0.12], 0.012, 6);
      osse([0.25, 1.17, 0], [0.37, 0.93, 0.05], 0.03);
      osse([0.37, 0.93, 0.05], [0.33, 0.8, 0.24], 0.027);
      ivoire().boule(0.33, 0.8, 0.27, 0.04, 0.035, 0.045, 10);
      m.bois("#b5652c").baton([0.33, 0.7, 0.24], [0.38, 1.18, 0.44], 0.014, 8, 0.009);
      m.laque(a).boule(0.38, 1.18, 0.44, 0.02, 0.02, 0.02, 8);
      // le noeud papillon
      m.laque(a);
      for (const s of [-1, 1]) m.poser(s * 0.055, 1.215, 0.09, { rz: s > 0 ? -PI / 2 : PI / 2 }, () => void m.tour(0, -0.05, 0, [[0.012, 0], [0.05, 0.09], [0.045, 0.1], [0, 0.095]], 10));
      m.boule(0, 1.215, 0.095, 0.022, 0.024, 0.022, 8);
      // le crâne, trop gros, tout sourire
      ivoire().boule(0, 1.55, 0.0, 0.265, 0.235, 0.235, 22);
      m.bloc(0, 1.365, 0.055, 0.15, 0.075, 0.12, 0.06, { seg: 2 });
      m.laque("#241c2a");
      for (const s of [-1, 1]) m.poser(s * 0.1, 1.53, 0.205, { rz: s * 0.15, ry: s * 0.35 }, () => void m.boule(0, 0, 0, 0.07, 0.078, 0.03, 14));
      m.lueur("#ffffff", 0.3);
      for (const s of [-1, 1]) m.boule(s * 0.115, 1.55, 0.236, 0.015, 0.015, 0.01, 7);
      m.laque("#241c2a").poser(0, 1.445, 0.216, { rx: 0.1 }, () => void m.plaque([[0, 0.035], [0.028, -0.02], [0, -0.008], [-0.028, -0.02]], 0, 0, 0, 0.02, 0.005));
      m.bloc(0, 1.372, 0.164, 0.115, 0.036, 0.016, 0.012, { seg: 1 });
      for (let i = 0; i < 5; i++) for (const s of [-1, 1]) m.peindre("#ffffff", { brille: 0.7 }).bloc((i - 2) * 0.042, 1.372 + s * 0.017, 0.177, 0.018, 0.0145, 0.012, 0.008, { seg: 1 });
      // le chapeau de diplômé, de travers
      m.poser(0.02, 1.76, -0.01, { rx: -0.06, rz: -0.14 }, () => {
        m.tissu(noir).tour(0, -0.06, 0, [[0.2, 0], [0.205, 0.01], [0.19, 0.09]], 24);
        m.poser(0, 0.045, 0, { ry: 0.5 }, () => void m.bloc(0, 0, 0, 0.26, 0.016, 0.26, 0.014, { seg: 1 }));
        m.laque(a).boule(0, 0.066, 0, 0.026, 0.014, 0.026, 10);
        m.tissu(a);
        boyau(m, [[0, 0.066, 0], [0.12, 0.072, 0.12], [0.2, 0.05, 0.2], [0.215, -0.05, 0.215]], 0.01, 6, 4);
        m.tour(0.215, -0.15, 0.215, [[0.034, 0], [0.026, 0.07], [0.012, 0.1]], 10);
      });
    },
  },
  {
    id: "crayon-geant",
    nom: "Crayon géant",
    rayon: "deco",
    univers: "classe",
    pose: "sol",
    l: 0.75,
    p: 0.65,
    h: 2.15,
    couleurs: [["#ffc22e", "#ff8fa0", "#2b2b38"], ["#e8382e", "#fff4e6", "#2b2b38"], ["#2f8fe0", "#ff8fa0", "#e8382e"], ["#3fae5c", "#ffc22e", "#3fae5c"]],
    corps(m, [a, gomme, mine]) {
      const r = 0.2;
      const coin = (i: number, q = r): [number, number] => [Math.cos((i * PI) / 3) * q, Math.sin((i * PI) / 3) * q];
      // la gomme, usée, et sa virole
      m.peindre(gomme, { brille: 0.25 }).tour(0, 0, 0, [[0, 0], [0.2, 0], [0.225, 0.03], [0.215, 0.12], [0.2, 0.17]], 28);
      m.acier("#d6dde4").tour(0, 0.16, 0, [[0.2, 0], [0.222, 0.01], [0.222, 0.05], [0.205, 0.06], [0.205, 0.08], [0.222, 0.09], [0.222, 0.13], [0.205, 0.14], [0.205, 0.16], [0.222, 0.17], [0.222, 0.21], [0.19, 0.225]], 28);
      // les six pans, une rainure dorée
      const [b, h] = [0.36, 1.5];
      for (let i = 0; i < 6; i++) {
        const [p, q] = [coin(i), coin(i + 1)];
        m.laque(i % 2 ? nuance(a, 0.93) : a).nappe((u, v) => {
          const e = 0.05 + u * 0.9;
          return [q[0] + (p[0] - q[0]) * e, b + v * (h - b), q[1] + (p[1] - q[1]) * e];
        }, 1, 1);
        m.laque(a).tube([[p[0] * 0.93, b, p[1] * 0.93], [p[0] * 0.93, h, p[1] * 0.93]], 0.0175, 10);
        // le bois taillé, qui mord en vague sur la laque
        m.bois("#f0c890").nappe((u, v) => {
          const e = u;
          const [x, z] = [q[0] + (p[0] - q[0]) * e, q[1] + (p[1] - q[1]) * e];
          const t = -((i + 1 - u) * PI) / 3;
          const y0 = h - 0.13 * Math.sin(u * PI);
          const [cx, cz] = [Math.cos(t) * 0.066, -Math.sin(t) * 0.066];
          const k = v < 0.2 ? 0 : (v - 0.2) / 0.8;
          const l = 1.03 - 0.028 * k;
          return [(x * (1 - k) + cx * k) * l, v < 0.2 ? y0 + (h + 0.01 - y0) * (v / 0.2) : h + 0.01 + (1.93 - h) * k, (z * (1 - k) + cz * k) * l];
        }, 10, 10);
      }
      m.peindre(mine, { brille: 0.6 }).tour(0, 1.93, 0, [[0.069, 0], [0.074, 0.012], [0.03, 0.13], [0.018, 0.155], [0, 0.163]], 18);
      m.or();
      for (const s of [-1, 1]) m.poser(0, 1.0, s * (r * 0.866 + 0.004), {}, () => {
        m.etoile(0, 0.32, 0, 0.06, 0.018);
        m.bloc(0, 0.0, 0, 0.012, 0.2, 0.006, 0.005, { seg: 1 });
        m.etoile(0, -0.28, 0, 0.04, 0.018);
      });
      // deux épluchures en collerette
      for (const [x, z, e, o0] of [[0.27, 0.2, 1, 0.4], [-0.2, 0.27, 0.8, 2.6]]) m.poser(x, 0.02, z, { rx: 0.35, ry: o0, e }, () => {
        const co = (d: number) => (u: number, v: number): P3 => { const o = u * 5; const q = 0.025 + v * 0.12; return [Math.cos(o) * q, 0.025 + v * 0.07 + 0.016 * v * Math.sin(o * 6) + d, Math.sin(o) * q]; };
        m.bois("#f3cf9c").nappe(co(0), 44, 3);
        m.laque(a).tube(Array.from({ length: 45 }, (_, i) => co(0)(i / 44, 1)), 0.01, 5);
      });
    },
  },
  {
    id: "etagere-pots",
    nom: "Étagère aux pots",
    rayon: "deco",
    univers: "classe",
    pose: "sol",
    l: 1.25,
    p: 0.5,
    h: 1.5,
    couleurs: [["#e6a552", "#2f8f5c"], ["#fff4e6", "#e8483a"], ["#8a5232", "#2fa8e8"]],
    corps(m, [bois, a]) {
      for (const s of [-1, 1]) {
        m.bois(bois).bloc(s * 0.57, 0.57, 0, 0.035, 0.55, 0.22, 0.03);
        m.laque(a);
        for (const z of [-0.15, 0.15]) m.boule(s * 0.57, 0.03, z, 0.045, 0.03, 0.045, 10);
      }
      m.bois(nuance(bois, 0.8)).bloc(0, 0.6, -0.21, 0.55, 0.48, 0.018, 0.01, { seg: 1 });
      for (const y of [0.35, 0.85]) m.bois(bois).bloc(0, y, -0.232, 0.53, 0.04, 0.014, 0.012, { seg: 1 });
      for (const y of [0.13, 0.6, 1.09]) m.bois(nuance(bois, 1.06)).bloc(0, y, 0, y > 1 ? 0.62 : 0.55, 0.03, y > 1 ? 0.24 : 0.215, 0.025);
      const C = ["#e8382e", "#ff8a1f", "#ffc531", "#3fae5c", "#2f8fe0", "#7a3ac8", "#ff8fb8"];
      // en haut : trois pots à crayons bien remplis
      const R = hasard(9);
      const pot = (x: number, z: number, r: number, h: number, c: string, f: () => void) => {
        m.laque(c).tour(x, 1.115, z, [[0, 0], [r * 0.9, 0], [r, 0.02], [r * 1.04, h], [r * 0.9, h + 0.008], [r * 0.86, h - 0.03], [0, h - 0.04]], 20);
        m.peindre("#fffaf0", { brille: 0.4 }).tour(x, 1.115, z, [[r * 1.01, h * 0.35], [r * 1.035, h * 0.38], [r * 1.045, h * 0.62], [r * 1.02, h * 0.65]], 20);
        f();
      };
      pot(-0.38, 0.02, 0.095, 0.17, a, () => {
        for (let i = 0; i < 6; i++) {
          const o = i * 1.05;
          const [dx, dz] = [Math.cos(o), Math.sin(o)];
          const l = 0.28 + R() * 0.07;
          const b: P3 = [-0.38 + dx * 0.045, 1.2, 0.02 + dz * 0.045];
          const t: P3 = [-0.38 + dx * 0.105, 1.115 + l, 0.02 + dz * 0.1];
          m.laque(C[i]).baton(b, t, 0.018, 7);
          const u: P3 = [t[0] + dx * 0.013, t[1] + 0.05, t[2] + dz * 0.013];
          m.bois("#f0c890").tube([t, u], (k) => 0.017 - 0.012 * k, 7);
          m.laque(C[i]).boule(...u, 0.007, 0.011, 0.007, 6);
        }
      });
      pot(0.02, -0.03, 0.08, 0.13, "#ffc531", () => {
        for (let i = 0; i < 3; i++) {
          const o = i * 2.1 + 0.4;
          const [dx, dz] = [Math.cos(o), Math.sin(o)];
          const t: P3 = [0.02 + dx * 0.09, 1.4 + i * 0.02, -0.03 + dz * 0.07];
          m.bois("#b5652c").baton([0.02 + dx * 0.03, 1.2, -0.03 + dz * 0.03], t, 0.011, 6);
          m.acier().boule(t[0], t[1], t[2], 0.018, 0.024, 0.018, 8);
          m.peindre(C[(i * 2 + 4) % 7], { brille: 0.4 }).boule(t[0] + dx * 0.008, t[1] + 0.05, t[2] + dz * 0.008, 0.022, 0.045, 0.022, 10);
        }
      });
      // un cactus dans un pot de yaourt
      pot(0.38, 0.02, 0.1, 0.12, "#ff8fb8", () => {
        m.peindre("#3f9e54", { brille: 0.35 }).nappe((u, v) => { const o = -u * PI * 2; const q = 0.085 * Math.sin(Math.min(1, 0.22 + v * 0.8) * PI) ** 0.6 * (1 + 0.1 * Math.cos(o * 8)) * (v > 0.99 ? 0.1 : 1); return [0.38 + Math.cos(o) * q, 1.2 + v * 0.2, 0.02 + Math.sin(o) * q]; }, 40, 9);
        m.laque("#ff4f8a").boule(0.38, 1.405, 0.02, 0.035, 0.026, 0.035, 9);
      });
      // au milieu : les pots de peinture, qui ont débordé
      for (let i = 0; i < 5; i++) {
        const x = -0.42 + i * 0.21;
        m.peindre("#fffaf0", { brille: 0.6 }).fut(x, 0.63, 0.03, 0.078, 0.15, 0.015, 16);
        m.laque(C[i]).fut(x, 0.765, 0.03, 0.083, 0.045, 0.015, 16);
        m.laque(C[i]);
        boyau(m, [[x - 0.03 + (i % 3) * 0.03, 0.775, 0.112], [x - 0.03 + (i % 3) * 0.03, 0.7 - (i % 2) * 0.03, 0.111]], (u) => 0.013 + 0.006 * u, 7, 3);
      }
      // en bas : les livres, dont un qui s'endort, et une balle
      let x = -0.5;
      for (const [i, [w, h]] of [[0.045, 0.3], [0.06, 0.34], [0.04, 0.27], [0.055, 0.32]].entries()) {
        x += w;
        m.peindre(C[(i * 3 + 4) % 7], { brille: 0.4 }).bloc(x, 0.16 + h / 2, 0.01, w - 0.004, h / 2, 0.15, 0.015, { seg: 1 });
        m.or().bloc(x, 0.16 + h * 0.75, 0.162, w - 0.012, 0.012, 0.004, 0.003, { seg: 1 }).bloc(x, 0.16 + h * 0.25, 0.162, w - 0.012, 0.012, 0.004, 0.003, { seg: 1 });
        x += w;
      }
      m.poser(x + 0.1, 0.312, 0.01, { rz: 0.35 }, () => {
        m.peindre(C[2], { brille: 0.4 }).bloc(0, 0, 0, 0.042, 0.15, 0.145, 0.015, { seg: 1 });
        m.laque("#e8382e").bloc(0, 0.06, 0.15, 0.03, 0.02, 0.004, 0.003, { seg: 1 });
      });
      m.laque("#e8483a").boule(0.38, 0.27, 0.03, 0.11, 0.11, 0.11, 18);
      m.laque("#fffaf0").anneau(0.38, 0.27, 0.03, 0.109, 0.012, { seg: 22, coupe: 6 });
    },
  },
];

const VIOLON: Contour = Array.from({ length: 44 }, (_, i) => {
  // le contour d'un étui : large en bas, pincé, plus fin vers le manche
  const t = (i / 44) * PI * 2;
  const x = Math.cos(t);
  // le côté des charnières reste droit, l'autre est pincé
  const w = Math.sin(t) > 0 ? 0.14 : 0.18 - 0.065 * (x * 0.5 + 0.5) - 0.035 * Math.exp(-((x + 0.08) ** 2) * 22);
  return [Math.sign(x) * Math.pow(Math.abs(x), 0.75) * 0.44, Math.sign(Math.sin(t)) * Math.pow(Math.abs(Math.sin(t)), 0.62) * w];
});

const BUREAU: readonly Meuble[] = [
  {
    id: "bureau-parrain",
    nom: "Bureau du Parrain",
    rayon: "tables",
    univers: "bureau",
    pose: "sol",
    l: 2.35,
    p: 1.15,
    h: 1.35,
    allume: true,
    lampe: { x: -0.72, y: 1.02, z: 0.1, c: [0.75, 1.0, 0.55], portee: 3.0, force: 1.1 },
    dessus: [{ y: 0.85, l: 0.6, p: 0.5, x: 0.72, z: -0.1 }],
    couleurs: [["#8f3a1a", "#157a4e", "#f0b63a", "#a82a20"], ["#4a2a22", "#a82a20", "#f0b63a", "#17503a"], ["#26242c", "#157a4e", "#d6dde4", "#5b2ba8"]],
    corps(m, [bois, cuir, or, capiton]) {
      const clair = nuance(bois, 1.25);
      m.bois(nuance(bois, 0.72)).bloc(0, 0.055, 0, 1.07, 0.055, 0.46, 0.04);
      for (const s of [-1, 1]) {
        m.bois(bois).bloc(s * 0.7, 0.43, 0, 0.34, 0.34, 0.41, 0.04);
        // devant : un panneau mouluré, un losange ; derrière : les tiroirs
        m.bois(clair).bloc(s * 0.7, 0.43, 0.41, 0.24, 0.25, 0.02, 0.018);
        m.or(or).tube([[-0.19, -0.2], [0.19, -0.2], [0.19, 0.2], [-0.19, 0.2], [-0.19, -0.2]].map(([x, y]) => [s * 0.7 + x, 0.43 + y, 0.43]), 0.01, 6);
        m.bois(bois).poser(s * 0.7, 0.43, 0.43, {}, () => void m.plaque([[0.13, 0], [0, 0.14], [-0.13, 0], [0, -0.14]], 0, 0, 0, 0.04, 0.018));
        m.or(or).boule(s * 0.7, 0.43, 0.455, 0.032, 0.032, 0.02, 10);
        for (const y of [0.64, 0.43, 0.22]) {
          m.bois(clair).bloc(s * 0.7, y, -0.41, 0.28, 0.09, 0.022, 0.018, { seg: 1 });
          boyau(m.or(or), [[s * 0.7 - 0.07, y + 0.015, -0.43], [s * 0.7 - 0.05, y - 0.02, -0.465], [s * 0.7 + 0.05, y - 0.02, -0.465], [s * 0.7 + 0.07, y + 0.015, -0.43]], 0.011, 6, 3);
        }
        // les colonnes d'angle
        for (const z of [-1, 1]) {
          m.bois(clair).tour(s * 1.03, 0.1, z * 0.42, [[0.05, 0], [0.066, 0.02], [0.05, 0.06], [0.042, 0.1], [0.052, 0.3], [0.042, 0.5], [0.05, 0.56], [0.066, 0.6], [0.05, 0.65]], 14);
          m.or(or).anneau(s * 1.03, 0.2, z * 0.42, 0.045, 0.012, { seg: 14, coupe: 5 }).anneau(s * 1.03, 0.62, z * 0.42, 0.045, 0.012, { seg: 14, coupe: 5 });
        }
      }
      // au milieu, le cuir capitonné de son fauteuil
      m.peindre(capiton, { brille: 0.62 }).nappe((u, v) => {
        const c = Math.pow(Math.abs(Math.sin((u * 3 + v * 2) * PI) * Math.sin((u * 3 - v * 2) * PI)), 0.5);
        return [(u - 0.5) * 0.72, 0.12 + v * 0.64, 0.27 + 0.055 * c];
      }, 36, 24);
      m.bois(nuance(bois, 0.72)).bloc(0, 0.43, 0.24, 0.37, 0.33, 0.03, 0.01, { seg: 1 });
      m.or(or);
      for (let j = 0; j <= 4; j++) for (let i = 0; i <= 6; i++) if ((i + j) % 2 && i > 0 && i < 6 && j > 0 && j < 4) m.boule((i / 6 - 0.5) * 0.72, 0.12 + (j / 4) * 0.64, 0.285, 0.021, 0.021, 0.016, 8);
      // le plateau, son sous-main de cuir vert, son filet d'or
      m.bois(bois).bloc(0, 0.805, 0, 1.14, 0.045, 0.54, 0.042);
      m.bois(clair).bloc(0, 0.755, 0, 1.09, 0.018, 0.49, 0.015, { seg: 1 });
      m.peindre(cuir, { brille: 0.4 }).bloc(0, 0.852, 0.0, 0.98, 0.006, 0.42, 0.005, { seg: 1 });
      m.or(or).tube([[-0.95, -0.39], [0.95, -0.39], [0.95, 0.39], [-0.95, 0.39], [-0.95, -0.39]].map(([x, z]) => [x, 0.858, z]), 0.007, 5);
      // la lampe de banquier
      m.or(or).tour(-0.72, 0.855, -0.05, [[0, 0], [0.12, 0], [0.125, 0.012], [0.11, 0.03], [0.04, 0.045], [0.022, 0.07], [0.02, 0.36]], 22);
      m.boule(-0.72, 1.24, -0.05, 0.034, 0.034, 0.034, 10);
      boyau(m, [[-0.72, 1.18, -0.05], [-0.72, 1.23, 0.0], [-0.72, 1.225, 0.07]], 0.015, 6, 3);
      m.peindre("#18a565", { brille: 0.95, braise: 0.32 }).nappe((u, v) => {
        const t = -0.35 + v * (PI + 0.35);
        const x = Math.sin((u - 0.5) * PI);
        const b = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x), 5)), 0.5);
        return [-0.72 - x * 0.27, 1.13 + Math.sin(t) * 0.105 * b, 0.06 + Math.cos(t) * 0.13 * b];
      }, 20, 12);
      m.lueur("#fff6c8").poser(-0.72, 1.14, 0.06, { rz: PI / 2 }, () => void m.fut(0, -0.17, 0, 0.034, 0.34, 0.015, 10));
      m.or(or).baton([-0.6, 1.12, 0.08], [-0.6, 1.0, 0.08], 0.005, 5).boule(-0.6, 0.985, 0.08, 0.018, 0.022, 0.018, 8);
      // le contrat, son cachet, la plume
      for (const [i, r] of [0.14, 0.02, -0.07].entries()) m.peindre(i === 2 ? "#fff6de" : "#ecd9ae", { brille: 0.25 }).poser(0.05, 0.866 + i * 0.012, 0.12, { ry: r }, () => void m.bloc(0, 0, 0, 0.2, 0.005, 0.26, 0.004, { seg: 1 }));
      m.poser(0.05, 0.897, 0.12, { ry: -0.07 }, () => {
        m.peindre("#4a3a30", { brille: 0.2 });
        for (let i = 0; i < 6; i++) m.bloc(i === 5 ? -0.05 : 0, 0, -0.19 + i * 0.05, i === 5 ? 0.1 : 0.15, 0.002, 0.007, 0.001, { seg: 1 });
        m.laque("#d81a24").tour(0.1, 0, 0.17, [[0, 0], [0.055, 0], [0.062, 0.01], [0.05, 0.022], [0.034, 0.016], [0, 0.016]], 14);
      });
      m.laque("#1c1a24").tour(0.33, 0.855, -0.02, [[0, 0], [0.05, 0], [0.056, 0.012], [0.05, 0.05], [0.028, 0.065], [0.028, 0.08]], 14);
      m.poser(0.33, 0.9, -0.02, { rz: -0.32, ry: 0.4 }, () => {
        m.peindre("#fffaf0", { brille: 0.3 }).nappe((u, v) => { const w = 0.055 * Math.pow(Math.sin(Math.min(1, 0.08 + v * 0.92) * PI), 0.6); return [(u - 0.5) * 2 * w + 0.05 * v * v, 0.1 + v * 0.3, 0.05 * v * v]; }, 4, 14);
        m.or(or).baton([0, 0, 0], [0.01, 0.2, 0.01], 0.007, 5);
      });
      // son chapeau
      m.poser(-0.33, 0.862, 0.18, { ry: 0.3 }, () => {
        m.tissu("#1d2747").tour(0, 0, 0, [[0.12, 0.004], [0.2, 0.0], [0.235, 0.018], [0.228, 0.026], [0.19, 0.012], [0.14, 0.018], [0.135, 0.12], [0.118, 0.165], [0.08, 0.178], [0.035, 0.155], [0, 0.15]], 28);
        m.tissu("#d81a34").tour(0, 0, 0, [[0.139, 0.02], [0.143, 0.026], [0.141, 0.062], [0.136, 0.067]], 28);
      });
    },
  },
  {
    id: "coffre-fort",
    nom: "Coffre-fort",
    rayon: "deco",
    univers: "bureau",
    pose: "sol",
    l: 1.0,
    p: 0.95,
    h: 1.15,
    geste: "fouiller",
    places: [{ x: 0.1, y: 0, z: 1.05, ry: PI }],
    dessus: [{ y: 1.1, l: 0.8, p: 0.6 }],
    couleurs: [["#1f5a48", "#f0b63a", "#c9d2da"], ["#33363f", "#f0b63a", "#c9d2da"], ["#a82a20", "#f0b63a", "#e6ebf0"], ["#e8d8b8", "#c97a45", "#8a96a0"]],
    corps(m, [a, or, acier]) {
      // une vraie boîte : cinq parois épaisses
      m.laque(a).bloc(0, 0.6, -0.36, 0.48, 0.5, 0.06, 0.05).bloc(0, 1.045, 0, 0.48, 0.055, 0.42, 0.05).bloc(0, 0.155, 0, 0.48, 0.055, 0.42, 0.05);
      for (const s of [-1, 1]) m.laque(a).bloc(s * 0.425, 0.6, 0, 0.055, 0.5, 0.42, 0.05);
      for (const x of [-0.36, 0.36]) for (const z of [-0.3, 0.3]) m.or(or).tour(x, 0, z, [[0, 0], [0.05, 0], [0.07, 0.03], [0.065, 0.07], [0.045, 0.11]], 14);
      // filets dorés sur les flancs et rivets
      m.or(or);
      for (const s of [-1, 1]) {
        m.tube([[-0.3, 0.25], [0.3, 0.25], [0.3, 0.95], [-0.3, 0.95], [-0.3, 0.25]].map(([z, y]) => [s * 0.482, y, z]), 0.01, 5);
        m.poser(s * 0.485, 0.6, 0, { ry: PI / 2 }, () => void m.etoile(0, 0, 0, 0.11, 0.02, { branches: 8, creux: 0.6 }));
      }
      m.tube([[-0.36, 0.25], [0.36, 0.25], [0.36, 0.95], [-0.36, 0.95], [-0.36, 0.25]].map(([x, y]) => [x, y, -0.422]), 0.01, 5);
      m.poser(0, 0.6, -0.425, {}, () => void m.etoile(0, 0, 0, 0.15, 0.02, { branches: 8, creux: 0.6 }));
      m.acier(acier);
      for (const y of [0.32, 0.88]) m.fut(-0.44, y - 0.08, 0.44, 0.035, 0.16, 0.012, 12);
      // le trésor : des lingots, des billets, et le doudou qu'il ne faut dire à personne
      m.tissu("#a82a20").bloc(0, 0.215, 0, 0.37, 0.008, 0.34, 0.006, { seg: 1 });
      m.acier(acier).bloc(0, 0.62, -0.08, 0.37, 0.018, 0.21, 0.012, { seg: 1 });
      const lingot = (x: number, y: number, z: number, ry = 0) => m.poser(x, y, z, { ry }, () => void m.or("#ffc83a").bloc(0, 0, 0, 0.1, 0.035, 0.05, 0.018, { seg: 1 }));
      lingot(-0.22, 0.26, 0.12); lingot(0.0, 0.26, 0.12); lingot(0.22, 0.26, 0.12); lingot(-0.11, 0.332, 0.12); lingot(0.11, 0.332, 0.12); lingot(0, 0.404, 0.12, 0.1);
      for (const [x, y, r] of [[-0.24, 0.665, 0.1], [-0.24, 0.72, -0.08], [-0.22, 0.775, 0.05]]) m.poser(x, y, -0.04, { ry: r }, () => {
        m.peindre("#8fd08a", { brille: 0.2 }).bloc(0, 0, 0, 0.1, 0.025, 0.065, 0.006, { seg: 1 });
        m.peindre("#fff6de", { brille: 0.2 }).bloc(0, 0, 0, 0.026, 0.0265, 0.0665, 0.006, { seg: 1 });
      });
      const ours = "#a8683a";
      m.tissu(ours).boule(0.12, 0.72, -0.02, 0.085, 0.085, 0.07, 14).boule(0.12, 0.85, 0.0, 0.082, 0.074, 0.07, 14);
      for (const s of [-1, 1]) {
        m.tissu(ours).boule(0.12 + s * 0.065, 0.91, 0, 0.032, 0.032, 0.022, 9).boule(0.12 + s * 0.09, 0.735, 0.03, 0.03, 0.05, 0.03, 8).boule(0.12 + s * 0.055, 0.66, 0.06, 0.034, 0.034, 0.045, 9);
        m.laque("#1c1620").boule(0.12 + s * 0.03, 0.862, 0.066, 0.01, 0.012, 0.008, 6);
      }
      m.tissu("#f0c79a").boule(0.12, 0.83, 0.06, 0.034, 0.026, 0.022, 10);
      m.laque("#1c1620").boule(0.12, 0.84, 0.082, 0.012, 0.009, 0.007, 6);
    },
    parties: [
      {
        id: "porte",
        pivot: [-0.44, 0.6, 0.44],
        faire(m, [a, or, acier]) {
          const X = 0.44;
          m.laque(nuance(a, 1.12)).bloc(X, 0, 0, 0.42, 0.44, 0.045, 0.035, { seg: 3 });
          m.acier(acier).bloc(X, 0, -0.06, 0.34, 0.36, 0.03, 0.015);
          for (const y of [-0.22, 0, 0.22]) m.poser(X + 0.34, y, -0.06, { rz: PI / 2 }, () => void m.fut(0, -0.05, 0, 0.025, 0.06, 0.008, 10));
          m.or(or).tube([[-0.36, -0.37], [0.36, -0.37], [0.36, 0.37], [-0.36, 0.37], [-0.36, -0.37]].map(([x, y]) => [X + x, y, 0.045]), 0.011, 6);
          for (const x of [-1, 1]) for (const y of [-1, 1]) vis(m, X + x * 0.3, y * 0.31, 0.047, 0.022);
          // le cadran à chiffres, sans chiffres
          rond(m.or(or), X, 0.16, 0.04, 0.125, 0.03, 0.012, 26);
          rond(m.laque("#1b1a22"), X, 0.16, 0.06, 0.1, 0.025, 0.008, 26);
          m.peindre("#fff6de");
          for (let i = 0; i < 12; i++) { const t = (i / 12) * PI * 2; m.baton([X + Math.cos(t) * 0.075, 0.16 + Math.sin(t) * 0.075, 0.086], [X + Math.cos(t) * 0.09, 0.16 + Math.sin(t) * 0.09, 0.086], 0.004, 4); }
          rond(m.acier(acier), X, 0.16, 0.08, 0.045, 0.04, 0.012, 16);
          // le volant à cinq branches
          m.or(or);
          rond(m, X, -0.15, 0.04, 0.045, 0.08, 0.012, 14);
          for (let i = 0; i < 5; i++) {
            const t = PI / 2 + (i / 5) * PI * 2;
            m.baton([X, -0.15, 0.105], [X + Math.cos(t) * 0.14, -0.15 + Math.sin(t) * 0.14, 0.105], 0.016, 7);
            m.boule(X + Math.cos(t) * 0.155, -0.15 + Math.sin(t) * 0.155, 0.105, 0.032, 0.032, 0.032, 10);
          }
          m.boule(X, -0.15, 0.125, 0.042, 0.042, 0.03, 12);
        },
        bouger: (e) => {
          const t = e.occupe ? Math.min(1, Math.max(0, e.depuis - 0.3) * 1.1) : 0;
          return { ry: -1.95 * t * t * (3 - 2 * t) };
        },
      },
    ],
  },
  {
    id: "machine-a-ecrire",
    nom: "Machine à écrire",
    rayon: "deco",
    univers: "bureau",
    pose: "objet",
    l: 0.72,
    p: 0.62,
    h: 0.62,
    couleurs: [["#157a5c", "#f0b63a", "#fff6de"], ["#d8382e", "#e6ebf0", "#fff6de"], ["#26242c", "#f0b63a", "#fff6de"], ["#f0a7b5", "#f0b63a", "#fff6de"]],
    corps(m, [a, or, touche]) {
      // la carcasse, en gradins
      m.laque(nuance(a, 0.8)).bloc(0, 0.045, 0.02, 0.3, 0.035, 0.26, 0.03);
      for (const x of [-0.24, 0.24]) for (const z of [-0.18, 0.22]) m.laque("#1b1a22").fut(x, 0, z, 0.03, 0.025, 0.006, 8);
      m.laque(a).bloc(0, 0.16, -0.1, 0.28, 0.12, 0.13, 0.055, { seg: 3 });
      m.poser(0, 0.105, 0.13, { rx: 0.3 }, () => void m.laque(a).bloc(0, 0, 0, 0.285, 0.04, 0.15, 0.035));
      // la corbeille en éventail et les deux bobines
      m.laque("#1b1a22").poser(0, 0.262, -0.01, { rx: 0.25 }, () => void m.bloc(0, 0, 0, 0.12, 0.02, 0.055, 0.018));
      m.acier();
      for (let i = 0; i < 7; i++) { const t = PI / 2 + (i - 3) * 0.28; m.baton([Math.cos(t) * 0.03, 0.29, 0.03], [Math.cos(t) * 0.1, 0.288, 0.035 - Math.sin(t) * 0.075], 0.006, 5); }
      for (const s of [-1, 1]) {
        m.or(or).fut(s * 0.19, 0.27, -0.03, 0.068, 0.025, 0.008, 20);
        m.laque("#d8202c").fut(s * 0.19, 0.288, -0.03, 0.045, 0.014, 0.004, 16);
        m.or(or).fut(s * 0.19, 0.296, -0.03, 0.014, 0.02, 0.004, 8);
      }
      m.or(or).bloc(0, 0.215, 0.034, 0.1, 0.022, 0.008, 0.006, { seg: 1 });
      // trois rangs de touches rondes, et la barre
      for (let j = 0; j < 3; j++) for (let i = 0; i < 9 - j; i++) {
        const x = (i - (8 - j) / 2) * 0.058;
        const [y, z] = [0.185 - j * 0.026, 0.085 + j * 0.062];
        m.or(or).tour(x, y, z, [[0.0245, -0.03], [0.0255, 0.006], [0.0215, 0.012], [0.019, 0.008]], 10);
        m.laque(i === 0 && j === 1 ? "#e8382e" : touche).disque(x, y + 0.009, z, 0.0205, 1, 10);
      }
      m.laque(touche).bloc(0, 0.095, 0.262, 0.14, 0.014, 0.018, 0.012, { seg: 1 });
      // le chariot : rouleau, molettes, levier de retour
      m.poser(0, 0.33, -0.12, { rz: PI / 2 }, () => {
        m.laque("#1b1a22").fut(0, -0.29, 0, 0.05, 0.58, 0.01, 18);
        for (const s of [-1, 1]) m.or(or).fut(0, s * 0.31 - 0.02, 0, 0.058, 0.04, 0.012, 16);
      });
      boyau(m.acier(), [[-0.3, 0.345, -0.1], [-0.34, 0.38, -0.02], [-0.33, 0.4, 0.08]], 0.012, 7, 4);
      m.laque("#e8382e").boule(-0.33, 0.402, 0.09, 0.022, 0.022, 0.022, 8);
      // la feuille, enroulée, avec les aveux
      const feuille = (d: number) => (u: number, v: number): P3 => [(u - 0.5) * 0.36, 0.33 + (v < 0.2 ? -0.02 + v * 0.35 : 0.05 + (v - 0.2) * 0.3) , -0.12 + (v < 0.2 ? 0.054 : 0.054 - 0.24 * (v - 0.2) ** 1.6) + d];
      m.peindre("#fffaf0", { brille: 0.2 }).nappe(feuille(0), 2, 16);
      m.peindre("#3a3038", { brille: 0.2 });
      for (let i = 0; i < 5; i++) { const v = 0.88 - i * 0.12; const p = feuille(0.004)(0.5, v); m.baton([-0.13, p[1], p[2]], [i === 4 ? -0.01 : 0.13 - (i % 2) * 0.03, p[1], p[2]], 0.0055, 4); }
      m.acier().baton([-0.24, 0.392, -0.075], [0.24, 0.392, -0.075], 0.008, 6);
    },
  },
  {
    id: "etui-violon",
    nom: "Étui à violon suspect",
    rayon: "deco",
    univers: "bureau",
    pose: "objet",
    l: 1.0,
    p: 0.62,
    h: 0.52,
    couleurs: [["#2a2026", "#c01f34", "#f0b63a"], ["#6b3420", "#157a5c", "#f0b63a"], ["#1d2747", "#8a4ac0", "#d6dde4"]],
    corps(m, [a, velours, or]) {
      const etui = (k: number, z: number, ep: number, bord: number, s = 1) => m.plaque(VIOLON.map(([x, y]) => [x * (1 - (1 - k) * 0.38), y * k * s] as [number, number]), 0, 0, z, ep, bord);
      // le fond, à plat, doublé de velours
      m.poser(0, 0.065, 0.06, { rx: -PI / 2 }, () => {
        m.peindre(a, { brille: 0.5 }), etui(1, 0, 0.13, 0.03);
        m.or(or), etui(1.012, 0.04, 0.014, 0.004);
        m.tissu(velours), etui(0.88, 0.04, 0.06, 0.012);
      });
      // le couvercle, relevé derrière
      m.poser(0, 0.262, -0.14, { rx: -0.24 }, () => {
        m.peindre(a, { brille: 0.5 }), etui(1, -0.02, 0.09, 0.028, -1);
        m.or(or), etui(1.012, 0.018, 0.012, 0.004, -1);
        m.tissu(velours), etui(0.88, 0.01, 0.045, 0.01, -1);
        m.or(or);
        for (const x of [-0.22, 0, 0.2]) m.boule(x, 0, 0.036, 0.014, 0.014, 0.01, 8);
        m.poser(-0.02, 0, -0.067, {}, () => void m.etoile(0, 0, 0, 0.06, 0.02));
      });
      m.acier();
      for (const x of [-0.2, 0.2]) m.poser(x, 0.125, -0.11, { rz: PI / 2 }, () => void m.fut(0, -0.04, 0, 0.018, 0.08, 0.005, 8));
      // les fermoirs, la poignée
      m.or(or);
      for (const x of [-0.24, 0.22]) m.bloc(x, 0.085, 0.06 + (x < 0 ? 0.158 : 0.128), 0.028, 0.032, 0.012, 0.008, { seg: 1 });
      boyau(m.peindre(a, { brille: 0.4 }), [[-0.09, 0.07, 0.175], [-0.07, 0.07, 0.235], [0.05, 0.07, 0.235], [0.07, 0.07, 0.175]], 0.018, 8, 4);
      // l'arme du crime : trois bananes
      for (const [dz, dy, k] of [[-0.055, 0, 0.92], [0.0, 0.012, 1], [0.055, 0, 0.94]]) {
        const p = (t: number): P3 => [-0.03 + t * 0.27 * k, 0.175 + dy + 0.07 * t * t * k, 0.05 + dz * (1 - 0.6 * Math.max(0, t)) + 0.05 * (1 - t * t)];
        m.peindre("#ffd428", { brille: 0.5 });
        boyau(m, [-1, -0.6, -0.2, 0.2, 0.6, 0.95].map(p), (u) => 0.018 + 0.03 * Math.pow(Math.sin(Math.min(1, u * 0.94 + 0.03) * PI), 0.55), 7, 3);
        m.peindre("#8a9a30", { brille: 0.4 }).baton(p(0.97), [p(1.1)[0], p(1.1)[1] + 0.015, 0.055 + dz * 0.25], 0.016, 7);
        m.peindre("#4a3424").boule(...p(-1.05), 0.013, 0.013, 0.013, 7);
      }
      m.peindre("#6a7a28", { brille: 0.4 }).boule(0.275, 0.28, 0.058, 0.03, 0.026, 0.03, 9);
    },
  },
  {
    id: "tableau-cache",
    nom: "Tableau trop bien accroché",
    rayon: "murs",
    univers: "bureau",
    pose: "mur",
    l: 1.15,
    p: 0.3,
    h: 1.35,
    geste: "fouiller",
    places: [{ x: 0.1, y: 0, z: 0.95, ry: PI }],
    couleurs: [["#f0b63a", "#157a5c", "#c9d2da"], ["#d6dde4", "#7a2a4a", "#e8c880"], ["#8f3a1a", "#d99a2c", "#c9d2da"]],
    corps(m, [, , acier]) {
      // le coffre, dans le mur
      m.acier(nuance(acier, 0.72)).bloc(0, 0, 0.03, 0.42, 0.5, 0.03, 0.025);
      m.acier(acier).bloc(0, 0, 0.055, 0.35, 0.43, 0.03, 0.03);
      for (const x of [-1, 1]) for (const y of [-1, 1]) m.or().boule(x * 0.385, y * 0.465, 0.062, 0.022, 0.022, 0.014, 8);
      rond(m.laque("#1b1a22"), 0, 0.12, 0.08, 0.14, 0.025, 0.01, 26);
      m.peindre("#fff6de");
      for (let i = 0; i < 12; i++) { const t = (i / 12) * PI * 2; m.baton([Math.cos(t) * 0.1, 0.12 + Math.sin(t) * 0.1, 0.106], [Math.cos(t) * 0.125, 0.12 + Math.sin(t) * 0.125, 0.106], 0.005, 4); }
      rond(m.or(), 0, 0.12, 0.1, 0.06, 0.035, 0.012, 18);
      m.or().baton([-0.1, -0.2, 0.11], [0.1, -0.2, 0.11], 0.02, 8);
      rond(m, 0, -0.2, 0.08, 0.04, 0.05, 0.01, 14);
      for (const y of [-0.3, 0.3]) m.acier(acier).fut(-0.47, y - 0.06, 0.06, 0.024, 0.12, 0.008, 10);
    },
    parties: [
      {
        id: "toile",
        pivot: [-0.52, 0, 0.17],
        faire(m, [or, fond]) {
          const X = 0.52;
          const cadre = (x: number, y: number, hx: number, hy: number) => m.or(or).bloc(X + x, y, 0, hx, hy, 0.045, 0.04);
          cadre(0, 0.58, 0.54, 0.075); cadre(0, -0.58, 0.54, 0.075); cadre(-0.465, 0, 0.075, 0.6); cadre(0.465, 0, 0.075, 0.6);
          m.or(or);
          for (const x of [-1, 1]) for (const y of [-1, 1]) m.poser(X + x * 0.465, y * 0.58, 0.045, {}, () => void m.etoile(0, 0, 0, 0.074, 0.04, { branches: 8, creux: 0.68 })), m.boule(X + x * 0.465, y * 0.58, 0.07, 0.03, 0.03, 0.02, 10);
          for (const s of [-1, 1]) m.boule(X, s * 0.585, 0.045, 0.075, 0.045, 0.025, 12).boule(X + s * 0.47, 0, 0.045, 0.045, 0.075, 0.025, 12);
          m.bois("#6b4630").bloc(X, 0, -0.028, 0.42, 0.52, 0.012, 0.008, { seg: 1 });
          m.peindre(fond, { brille: 0.35 }).bloc(X, 0, 0.0, 0.41, 0.52, 0.015, 0.008, { seg: 1 });
          m.peindre(melange(fond, "#ffffff", 0.18), { brille: 0.3 }).boule(X, 0.1, 0.013, 0.34, 0.36, 0.008, 22);
          // le portrait : crâne, barbe, sourcils, et sa paille
          m.tissu("#1d2747").plaque(demi(0.32, 0, 20).map(([x, y]) => [x, y * 0.95] as [number, number]), X, -0.51, 0.03, 0.05, 0.02);
          m.peindre("#fffaf0").plaque([[-0.09, -0.2], [0.09, -0.2], [0.02, -0.42], [-0.02, -0.42]], X, 0, 0.055, 0.025, 0.006);
          m.laque("#d81a34").plaque([[-0.032, -0.2], [0.032, -0.2], [0.024, -0.27], [0.04, -0.4], [0, -0.45], [-0.04, -0.4], [-0.024, -0.27]], X, 0, 0.075, 0.02, 0.006);
          m.peindre("#e6ab82", { brille: 0.4 }).boule(X, 0.12, 0.03, 0.235, 0.25, 0.05, 24);
          for (const s of [-1, 1]) m.boule(X + s * 0.235, 0.08, 0.025, 0.045, 0.06, 0.03, 10);
          m.tissu("#241a1c").boule(X, -0.085, 0.05, 0.215, 0.145, 0.05, 20);
          for (const s of [-1, 1]) {
            m.boule(X + s * 0.2, 0.03, 0.045, 0.045, 0.1, 0.035, 10);
            boyau(m.tissu("#241a1c"), [[X + s * 0.15, 0.215, 0.072], [X + s * 0.09, 0.19, 0.084], [X + s * 0.035, 0.155, 0.088]], 0.018, 6, 3);
            m.laque("#ffffff").boule(X + s * 0.085, 0.12, 0.076, 0.036, 0.034, 0.012, 12);
            m.laque("#1c1620").boule(X + s * 0.078, 0.118, 0.087, 0.018, 0.02, 0.007, 9);
          }
          m.peindre("#dc9a70", { brille: 0.4 }).boule(X, 0.05, 0.09, 0.05, 0.045, 0.035, 12);
          m.peindre("#e6ab82").boule(X, -0.05, 0.095, 0.05, 0.014, 0.014, 10);
          m.peindre("#ffd98a", { brille: 0.3 }).baton([X + 0.02, -0.052, 0.11], [X + 0.19, -0.09, 0.13], 0.009, 6);
        },
        // toujours un peu de travers ; il s'ouvre quand on fouille
        bouger: (e) => {
          const t = e.occupe ? Math.min(1, Math.max(0, e.depuis - 0.3) * 1.2) : 0;
          return { ry: -0.16 - 1.75 * t * t * (3 - 2 * t) };
        },
      },
    ],
  },
];

/** La cloche des awards : un dôme et son pommeau. */
const dome = (R: number, H: number, n = 12) => Array.from({ length: n + 1 }, (_, i) => [Math.cos((i / n) * (PI / 2)) * R, Math.sin((i / n) * (PI / 2)) * H]);

const THEATRE: readonly Meuble[] = [
  {
    id: "cloche-table",
    nom: "Sonnette de réception",
    rayon: "jeux",
    univers: "theatre",
    pose: "objet",
    l: 0.5,
    p: 0.5,
    h: 0.46,
    geste: "sonner",
    places: [{ x: 0, y: 0, z: 0.8, ry: PI }],
    couleurs: [["#f7b92e", "#e8382e", "#2a2026"], ["#dfe6ec", "#e8382e", "#1f3f8a"], ["#f0a07a", "#157a5c", "#fff4e6"]],
    corps(m, [or, a, socle]) {
      m.laque(socle).tour(0, 0, 0, [[0, 0], [0.22, 0], [0.235, 0.015], [0.235, 0.045], [0.215, 0.065], [0.15, 0.07], [0, 0.07]], 34);
      m.or(or).anneau(0, 0.048, 0, 0.232, 0.013, { seg: 34, coupe: 6 }).fut(0, 0.06, 0, 0.045, 0.06, 0.01, 14);
      m.laque(a).anneau(0, 0.072, 0, 0.12, 0.012, { seg: 26, coupe: 5 });
      m.laque("#ffffff").poser(0, 0.044, 0.24, {}, () => void m.etoile(0, 0, 0, 0.022, 0.01));
    },
    parties: [
      {
        id: "timbre",
        pivot: [0, 0.3, 0],
        faire(m, [or]) {
          m.or(or).tour(0, -0.205, 0, [[0.19, 0.005], [0.205, 0.0], [0.212, 0.012], [0.205, 0.024], [0.192, 0.03], ...dome(0.188, 0.17).map(([x, y]) => [x, y + 0.035])], 36);
          m.peindre(nuance(or, 0.5)).disque(0, -0.196, 0, 0.19, -1, 30);
          m.or(nuance(or, 1.05)).anneau(0, -0.15, 0, 0.19, 0.006, { seg: 36, coupe: 5 });
        },
        bouger: (e) => {
          const q = (e.depuis % 1.1) / 1.1;
          return e.occupe ? { rz: 0.07 * Math.sin(q * 42) * (1 - q) ** 3, rx: 0.05 * Math.cos(q * 38) * (1 - q) ** 3 } : {};
        },
      },
      {
        id: "pommeau",
        pivot: [0, 0.3, 0],
        faire(m, [or, a]) {
          m.or(or).fut(0, -0.02, 0, 0.022, 0.07, 0.004, 12);
          m.laque(a).tour(0, 0.035, 0, [[0, 0], [0.036, 0], [0.042, 0.01], [0.032, 0.022], [0.03, 0.028], [0.052, 0.048], [0.06, 0.075], [0.052, 0.102], [0.03, 0.12], [0, 0.126]], 22);
        },
        bouger: (e) => ({ y: e.occupe ? -0.032 * Math.max(0, 1 - ((e.depuis % 1.1) / 1.1) * 5) : 0 }),
      },
    ],
  },
  {
    id: "rideau-scene",
    nom: "Petit théâtre",
    rayon: "deco",
    univers: "theatre",
    pose: "sol",
    l: 2.5,
    p: 1.1,
    h: 2.6,
    geste: "admirer",
    places: [{ x: 0, y: 0.2, z: 0.05 }],
    allume: true,
    lampe: { x: 0, y: 0.75, z: 0.3, c: [1.0, 0.78, 0.4], portee: 3.0, force: 1.2 },
    couleurs: [["#cf1f2e", "#ffc531", "#f0b63a", "#8a4a2a"], ["#5b2ba8", "#ff8fb8", "#f0b63a", "#4a3022"], ["#157a5c", "#fff0cf", "#f0b63a", "#8a4a2a"]],
    corps(m, [a, jaune, or, bois]) {
      // l'estrade à nez rond, ses lattes, sa rampe de coquilles
      const nez = (k: number): Contour => [[-1.2 * k, 0.42], [1.2 * k, 0.42], ...Array.from({ length: 21 }, (_, i) => { const t = (i / 20) * PI; return [Math.cos(t) * 1.2 * k, -0.18 - Math.sin(t) * 0.4 * k] as [number, number]; })];
      m.laque(nuance(a, 0.8)).poser(0, 0.09, 0, { rx: -PI / 2 }, () => void m.plaque(nez(1), 0, 0, 0, 0.18, 0.02));
      m.bois(bois).poser(0, 0.185, 0, { rx: -PI / 2 }, () => void m.plaque(nez(1.02), 0, 0, 0, 0.05, 0.02));
      m.or(or).tube(Array.from({ length: 25 }, (_, i) => { const t = (i / 24) * PI; return [Math.cos(t) * 1.225, 0.183, 0.18 + Math.sin(t) * 0.41]; }), 0.018, 6);
      for (let i = 0; i < 5; i++) {
        const t = PI * (0.24 + i * 0.13);
        m.poser(Math.cos(t) * 1.09, 0.21, 0.18 + Math.sin(t) * 0.345, { ry: PI / 2 - t }, () => {
          m.or(or).nappe((u, v) => { const o = u * PI; const q = 0.085 * v * (1 + 0.05 * Math.cos(o * 10)); return [Math.cos(o) * q, Math.sin(o) * q, 0.035 * v * v]; }, 20, 3);
          m.lueur("#fff0b0", 0.9).boule(0, 0.03, -0.005, 0.03, 0.03, 0.03, 8);
        });
      }
      // le fond jaune, plissé
      m.tissu(jaune).nappe((u, v) => [(u - 0.5) * 2.0, 0.2 + v * 1.95, -0.33 + 0.028 * Math.cos(u * PI * 2 * 11)], 88, 1);
      m.tissu(nuance(jaune, 0.7)).bloc(0, 1.18, -0.385, 1.02, 0.98, 0.012, 0.008, { seg: 1 });
      for (const y of [0.6, 1.18, 1.76]) m.bois(bois).bloc(0, y, -0.4, 0.97, 0.035, 0.018, 0.014, { seg: 1 });
      // les colonnes cannelées
      for (const s of [-1, 1]) {
        m.or(or).tour(s * 1.08, 0.2, -0.1, [[0.12, 0], [0.13, 0.02], [0.13, 0.06], [0.1, 0.09], [0.08, 0.12]], 20);
        m.laque("#fff4dc").nappe((u, v) => { const o = -u * PI * 2; const q = 0.075 * (1 + 0.09 * Math.cos(o * 9)); return [s * 1.08 + Math.cos(o) * q, 0.31 + v * 1.65, -0.1 + Math.sin(o) * q]; }, 54, 1);
        m.or(or).tour(s * 1.08, 1.94, -0.1, [[0.08, 0], [0.09, 0.03], [0.13, 0.08], [0.14, 0.1], [0.14, 0.14]], 20);
      }
      // les pans rouges, retenus sur les côtés
      const T = 0.6;
      for (const s of [-1, 1]) {
        const pan = (u: number, v: number): P3 => {
          const q = Math.min(1, v / T);
          const dedans = v < T ? 0.05 + 0.62 * Math.pow(q, 2.2) : 0.67 - 0.16 * (v - T) / (1 - T);
          const serre = Math.exp(-((v - T) ** 2) * 160);
          return [s * (1.0 + (dedans - 1.0) * u), 2.08 - v * 1.85, -0.06 + 0.042 * Math.cos(u * PI * 10) * (1 - serre * 0.3) + 0.03 * serre * Math.sin(u * PI)];
        };
        m.tissu(a).nappe((u, v) => pan(s > 0 ? 1 - u : u, 1 - v), 40, 16);
        m.or(or).tube(Array.from({ length: 17 }, (_, i) => pan(1, i / 16)), 0.016, 5);
        const y = 2.08 - T * 1.85;
        boyau(m, [[s * 0.64, y - 0.02, -0.06], [s * 0.7, y - 0.04, 0.03], [s * 0.86, y, 0.05], [s * 1.02, y + 0.06, -0.01]], 0.028, 7, 4);
        m.tour(s * 0.84, y - 0.24, 0.07, [[0.05, 0], [0.04, 0.1], [0.024, 0.17], [0.03, 0.2], [0.01, 0.23]], 12);
      }
      // le fronton et la cantonnière à festons
      m.laque(nuance(a, 0.8)).bloc(0, 2.15, -0.1, 1.24, 0.075, 0.16, 0.04);
      m.or(or).bloc(0, 2.235, -0.1, 1.27, 0.022, 0.18, 0.018).bloc(0, 2.07, -0.1, 1.26, 0.018, 0.17, 0.015, { seg: 1 });
      for (let i = 0; i < 5; i++) {
        const x0 = (i - 2) * 0.43;
        const f = (u: number, v: number): P3 => [x0 + (u - 0.5) * 0.45, 2.07 - v * (0.05 + 0.2 * Math.sin(u * PI)), 0.07 + 0.02 * Math.cos(u * PI * 8) * v + (i % 2) * 0.012];
        m.tissu(nuance(a, 1.12)).nappe((u, v) => f(u, 1 - v), 24, 4);
        m.or(or).tube(Array.from({ length: 17 }, (_, j) => f(j / 16, 1)), 0.017, 6);
        m.boule(x0, 1.8, 0.08, 0.026, 0.034, 0.026, 8);
      }
      for (let i = 0; i < 11; i++) m.or(or).boule((i - 5) * 0.21, 2.15, 0.06, 0.024, 0.024, 0.02, 8);
      // tout en haut, la cloche des awards
      m.or(or).tour(0, 2.255, -0.08, [[0, 0], [0.22, 0], [0.235, 0.015], [0.225, 0.03], [0.19, 0.04], ...dome(0.18, 0.17, 8).map(([x, y]) => [x, y + 0.045])], 28);
      m.laque("#e8382e").boule(0, 2.51, -0.08, 0.045, 0.045, 0.045, 12);
    },
  },
  {
    id: "pupitre-micro",
    nom: "Pupitre de discours",
    rayon: "deco",
    univers: "theatre",
    pose: "sol",
    l: 0.9,
    p: 0.7,
    h: 1.4,
    geste: "admirer",
    places: [{ x: 0, y: 0, z: -0.62 }],
    couleurs: [["#ffc531", "#cf1f2e", "#f0b63a"], ["#8a4a2a", "#157a5c", "#f0b63a"], ["#5b2ba8", "#ffc531", "#f0b63a"], ["#fff4e6", "#e8382e", "#f0b63a"]],
    corps(m, [a, b, or]) {
      m.laque(nuance(a, 0.75)).bloc(0, 0.04, 0, 0.36, 0.04, 0.27, 0.035);
      m.or(or).bloc(0, 0.09, 0, 0.325, 0.018, 0.235, 0.016, { seg: 1 });
      // la caisse s'évase vers le haut
      const Q = (t: number, k: number): [number, number] => { const [x, z] = comptoir(t, 0.3 * k, 0.21 * k, 0.07); return [x, z]; };
      m.laque(a).nappe((u, v) => { const k = 0.86 + 0.24 * v * v; const [x, z] = Q(-u, k); return [x, 0.1 + v * 0.72, z]; }, 56, 8);
      m.or(or).tube(Array.from({ length: 41 }, (_, i) => { const [x, z] = Q(i / 40, 1.1); return [x, 0.82, z]; }), 0.022, 6);
      // devant : un grand panneau rouge et son étoile
      m.poser(0, 0.46, 0.2, { rx: 0.06 }, () => {
        m.or(or).plaque(demi(0.2, 0.02, 20).concat([[-0.2, -0.24], [0.2, -0.24]]), 0, 0, 0, 0.04, 0.012);
        m.laque(b).plaque(demi(0.175, 0.02, 20).concat([[-0.175, -0.215], [0.175, -0.215]]), 0, 0, 0.012, 0.04, 0.01);
        m.or(or).etoile(0, 0.0, 0.045, 0.14, 0.035, { creux: 0.5 });
      });
      // la tablette inclinée, le discours, l'enveloppe
      m.poser(0, 0.92, 0, { rx: -0.32 }, () => {
        m.laque(a).bloc(0, 0, 0, 0.41, 0.04, 0.29, 0.038, { seg: 3 });
        m.or(or).bloc(0, 0.055, -0.265, 0.36, 0.02, 0.015, 0.012, { seg: 1 });
        m.peindre("#fffaf0", { brille: 0.2 }).poser(-0.08, 0.046, -0.02, { ry: 0.1 }, () => {
          m.bloc(0, 0, 0, 0.15, 0.005, 0.2, 0.004, { seg: 1 });
          m.peindre("#5a4a40", { brille: 0.2 });
          for (let i = 0; i < 6; i++) m.bloc(i ? 0 : 0.04, 0.006, 0.14 - i * 0.052, i ? 0.11 : 0.06, 0.002, 0.008, 0.001, { seg: 1 });
        });
        m.laque(b).poser(0.2, 0.05, 0.02, { ry: -0.25 }, () => {
          m.bloc(0, 0, 0, 0.12, 0.009, 0.08, 0.007, { seg: 1 });
          m.or(or).fut(0, 0.008, 0, 0.026, 0.008, 0.003, 12);
        });
      });
      m.laque(nuance(a, 0.8)).bloc(0, 0.8, 0, 0.31, 0.02, 0.21, 0.015, { seg: 1 });
      m.laque(b).poser(0, 0.86, 0, { rx: -0.2 }, () => void m.bloc(0, 0, 0, 0.27, 0.085, 0.175, 0.05));
      // le micro, un gros, à l'ancienne, tourné vers l'orateur
      boyau(m.acier(), [[0.0, 0.98, 0.24], [0.0, 1.1, 0.27], [0, 1.2, 0.24], [0, 1.26, 0.18]], 0.017, 8, 4);
      m.poser(0, 1.3, 0.13, { rx: -0.35 }, () => {
        m.acier("#dfe6ec").bloc(0, 0, 0, 0.085, 0.115, 0.07, 0.068, { seg: 3 });
        for (const x of [-0.045, 0, 0.045]) for (const s of [-1, 1]) m.peindre("#3a3f4a", { brille: 0.4 }).bloc(x, 0, s * 0.068, 0.011, 0.075, 0.008, 0.007, { seg: 1 });
        m.laque(b).bloc(0, -0.005, 0, 0.089, 0.018, 0.075, 0.016, { seg: 1 });
        m.or(or).fut(0, 0.105, 0, 0.022, 0.025, 0.008, 10);
      });
    },
  },
  {
    id: "lettres-etoile",
    nom: "Étoile à ampoules",
    rayon: "lumieres",
    univers: "theatre",
    pose: "sol",
    l: 1.55,
    p: 0.5,
    h: 1.6,
    allume: true,
    lampe: { x: 0, y: 0.85, z: 0.5, c: [1.0, 0.74, 0.32], portee: 4.4, force: 1.5 },
    couleurs: [["#ffc531", "#cf1f2e", "#fff1c4"], ["#ff8fb8", "#5b2ba8", "#fff1c4"], ["#fff4e6", "#1f6fc0", "#fff1c4"], ["#e8382e", "#ffc531", "#fff1c4"]],
    corps(m, [a, b, ampoule]) {
      const Y = 0.82;
      const pts = (R: number, creux = 0.5): Contour => Array.from({ length: 10 }, (_, i) => { const t = PI / 2 + (i / 10) * PI * 2; const r = i % 2 ? R * creux : R; return [Math.cos(t) * r, Y + Math.sin(t) * r]; });
      // un caisson : fond, rebord relevé, face claire
      m.poser(0, 0, -0.02, {}, () => {
        m.laque(b).poser(0, Y, 0, {}, () => void m.etoile(0, 0, 0, 0.8, 0.16, { creux: 0.52 }));
        m.peindre(a, { brille: 0.55, braise: 0.18 }).poser(0, Y, 0.055, {}, () => void m.etoile(0, 0, 0, 0.7, 0.08, { creux: 0.52 }));
        const bord = pts(0.765, 0.52);
        m.laque(nuance(b, 1.12));
        for (let i = 0; i < 10; i++) { const [p, q] = [bord[i], bord[(i + 1) % 10]]; m.baton([p[0], p[1], 0.1], [q[0], q[1], 0.1], 0.036, 8); }
      });
      // les ampoules, deux par arête, et le coeur
      const dedans = pts(0.6, 0.53);
      const lampe = (x: number, y: number, e = 1) => {
        rond(m.or(), x, y, 0.07, 0.05 * e, 0.025, 0.008, 12);
        m.lueur(ampoule).boule(x, y, 0.125, 0.045 * e, 0.045 * e, 0.048 * e, 10);
      };
      for (let i = 0; i < 10; i++) {
        const [p, q] = [dedans[i], dedans[(i + 1) % 10]];
        lampe(p[0], p[1]);
        lampe((p[0] + q[0]) / 2, (p[1] + q[1]) / 2);
      }
      lampe(0, Y, 1.5);
      // les pieds, et le fil qui traîne derrière
      m.laque("#2a2026");
      for (const s of [-1, 1]) boyau(m, [[s * 0.35, 0.5, -0.1], [s * 0.38, 0.2, -0.16], [s * 0.4, 0.03, -0.22]], 0.026, 8, 4), m.baton([s * 0.4, 0.03, -0.22], [s * 0.43, 0.03, 0.16], 0.026, 8);
      m.acier();
      for (const [x, y] of pts(0.55, 0.45)) m.boule(x, y, -0.105, 0.022, 0.022, 0.012, 7);
      m.laque(nuance(b, 0.8)).bloc(0, Y, -0.13, 0.14, 0.1, 0.035, 0.025);
      boyau(m.laque("#2a2026"), [[0.05, Y - 0.08, -0.15], [0.09, 0.4, -0.2], [0.04, 0.06, -0.2], [0.14, 0.02, -0.16], [0.26, 0.02, -0.21]], 0.014, 6, 5);
    },
  },
  {
    id: "camera",
    nom: "Vieille caméra",
    rayon: "deco",
    univers: "theatre",
    pose: "sol",
    l: 1.1,
    p: 1.15,
    h: 1.95,
    geste: "regarder",
    places: [{ x: 0, y: 0, z: -0.95 }],
    couleurs: [["#26242c", "#f0b63a", "#b5652c"], ["#cf1f2e", "#f0b63a", "#5a3a26"], ["#157a5c", "#d6dde4", "#b5652c"]],
    corps(m, [a, or, bois]) {
      // le trépied
      for (const t of [PI / 2, PI / 2 + 2.094, PI / 2 - 2.094]) {
        const [c, s] = [Math.cos(t), Math.sin(t)];
        m.bois(bois).baton([c * 0.09, 0.96, s * 0.09], [c * 0.3, 0.48, s * 0.3], 0.036, 9, 0.032);
        m.bois(nuance(bois, 0.75)).baton([c * 0.29, 0.5, s * 0.29], [c * 0.47, 0.07, s * 0.47], 0.026, 9, 0.022);
        m.or(or).boule(c * 0.295, 0.49, s * 0.295, 0.046, 0.046, 0.046, 10);
        m.laque("#26242c").boule(c * 0.485, 0.035, s * 0.485, 0.04, 0.035, 0.04, 10);
        m.acier().baton([c * 0.3, 0.44, s * 0.3], [0, 0.4, 0], 0.012, 6);
      }
      m.acier().boule(0, 0.4, 0, 0.03, 0.03, 0.03, 8);
      m.or(or).tour(0, 0.94, 0, [[0, 0], [0.09, 0], [0.13, 0.03], [0.13, 0.06], [0.06, 0.075], [0.06, 0.11]], 20);
      // le corps, cuir et laiton
      m.laque(a).bloc(0, 1.24, -0.02, 0.17, 0.2, 0.3, 0.045, { seg: 3 });
      m.or(or);
      for (const z of [-0.27, 0.23]) for (const y of [1.05, 1.43]) m.bloc(0, y, z, 0.176, 0.014, 0.02, 0.01, { seg: 1 });
      for (const s of [-1, 1]) {
        m.tube([[-0.23, 1.1], [0.19, 1.1], [0.19, 1.38], [-0.23, 1.38], [-0.23, 1.1]].map(([z, y]) => [s * 0.172, y, z]), 0.009, 5);
        m.poser(s * 0.175, 1.24, -0.02, { ry: PI / 2 }, () => void m.etoile(0, 0, 0, 0.09, 0.02));
      }
      // l'objectif, son pare-soleil, la petite lumière rouge
      m.poser(0, 1.22, 0.27, { rx: PI / 2 }, () => {
        m.acier("#5a6070").fut(0, 0, 0, 0.115, 0.09, 0.015, 24);
        m.or(or).fut(0, 0.08, 0, 0.1, 0.05, 0.01, 24);
        m.laque("#1b1a22").fut(0, 0.12, 0, 0.085, 0.05, 0.01, 22);
        m.laque("#3a6ad0").tour(0, 0.17, 0, [[0.066, 0], [0.05, 0.016], [0.025, 0.026], [0, 0.029]], 18);
        m.or(or).tour(0, 0.165, 0, [[0.085, 0], [0.085, 0.01], [0.064, 0.01], [0.064, 0]], 22);
      });
      m.laque("#1b1a22");
      const h = 0.53;
      for (const [x, y, hx, hy, rx, ry] of [[0, 1.385, 0.16, 0.012, -0.35, 0], [0, 1.055, 0.16, 0.012, 0.35, 0], [-0.165, 1.22, 0.012, 0.15, 0, -0.35], [0.165, 1.22, 0.012, 0.15, 0, 0.35]]) m.poser(x, y, h, { rx, ry }, () => void m.bloc(0, 0, 0, hx, hy, 0.09, 0.01, { seg: 1 }));
      m.lueur("#ff2a2a").boule(0.11, 1.4, 0.285, 0.024, 0.024, 0.02, 10);
      // le viseur, l'oeilleton, la manivelle
      m.laque("#1b1a22").poser(0.1, 1.33, -0.31, { rx: -PI / 2 }, () => void m.tour(0, 0, 0, [[0.035, 0], [0.035, 0.06], [0.055, 0.09], [0.05, 0.1], [0.03, 0.085], [0, 0.085]], 14));
      m.or(or).baton([-0.17, 1.2, -0.12], [-0.23, 1.2, -0.12], 0.02, 8).baton([-0.23, 1.2, -0.12], [-0.23, 1.09, -0.06], 0.014, 7);
      m.bois(bois).baton([-0.23, 1.09, -0.06], [-0.31, 1.09, -0.06], 0.022, 8);
      m.or(or).fut(0, 1.42, -0.02, 0.03, 0.09, 0.006, 10);
      // le bras des bobines
      m.laque(nuance(a, 0.85)).bloc(0, 1.52, -0.02, 0.035, 0.05, 0.2, 0.03);
    },
    parties: ([[0.2, 1.7, 0.2], [-0.22, 1.66, 0.17]] as const).map(([z, y, R], i) => ({
      id: `bobine-${i}`,
      pivot: [0, y, z - 0.01] as P3,
      faire(m: Volume, [, or]: readonly string[]) {
        m.poser(0, 0, 0, { rz: PI / 2 }, () => {
          m.peindre("#3a2a30", { brille: 0.7 }).fut(0, -0.03, 0, R * 0.86, 0.06, 0.006, 24);
          for (const s of [-1, 1]) {
            m.or(or).anneau(0, s * 0.042, 0, R, 0.019, { seg: 28, coupe: 6 });
            for (let k = 0; k < 5; k++) { const t = (k / 5) * PI * 2; m.baton([0, s * 0.045, 0], [Math.cos(t) * R, s * 0.045, Math.sin(t) * R], 0.018, 6); }
            m.boule(0, s * 0.05, 0, 0.05, 0.025, 0.05, 12);
          }
        });
      },
      bouger: (e: { t: number }) => ({ rx: e.t * (1.3 + i * 0.25) }),
    })),
  },
  {
    id: "clap",
    nom: "Clap",
    rayon: "deco",
    univers: "theatre",
    pose: "objet",
    l: 0.72,
    p: 0.3,
    h: 0.66,
    couleurs: [["#26242c", "#fff6e6", "#ffc531"], ["#cf1f2e", "#fff6e6", "#ffc531"], ["#1f3f8a", "#fff6e6", "#ff8fb8"]],
    corps(m, [a, b, c]) {
      m.poser(0, 0.0, 0.03, { rx: -0.16 }, () => {
        m.laque(a).bloc(0, 0.21, 0, 0.32, 0.2, 0.03, 0.022);
        rayures(m, 0, 0.45, 0, a, b);
        // les cases à la craie : une étoile, la cloche, trois traits
        m.peindre(b, { brille: 0.25 });
        for (const y of [0.29, 0.14]) m.baton([-0.29, y, 0.031], [0.29, y, 0.031], 0.006, 5);
        m.baton([0.02, 0.29, 0.031], [0.02, 0.14, 0.031], 0.006, 5);
        m.laque(c).etoile(-0.135, 0.215, 0.034, 0.055, 0.014);
        m.or().plaque(demi(0.05, 0.19, 12), 0.155, 0, 0.034, 0.014, 0.004);
        m.bloc(0.155, 0.188, 0.034, 0.062, 0.007, 0.008, 0.004, { seg: 1 });
        m.laque("#e8382e").boule(0.155, 0.252, 0.034, 0.013, 0.013, 0.009, 8);
        m.peindre(b, { brille: 0.25 });
        for (const [y, l] of [[0.1, 0.2], [0.06, 0.13]]) m.baton([-0.25, y, 0.031], [-0.25 + l * 2, y, 0.031], 0.008, 5);
        m.or();
        for (const x of [-0.29, 0.29]) vis(m, x, 0.035, 0.032, 0.012);
        rond(m, -0.285, 0.455, 0.02, 0.026, 0.025, 0.006, 12);
      });
      // la béquille
      for (const s of [-1, 1]) m.bois("#b5652c").baton([s * 0.13, 0.32, -0.05], [s * 0.17, 0.018, -0.13], 0.017, 7);
    },
    parties: [
      {
        id: "claquette",
        pivot: [-0.285, 0.455, -0.043],
        faire: (m, [a, b]) => {
          m.poser(0, 0, 0, { rx: -0.16 }, () => void rayures(m, 0.285, 0.055, 0, b, a));
        },
        // il claque tout seul de temps en temps
        bouger: (e) => {
          const q = e.t % 5;
          return { rz: q < 0.12 ? 0.42 * (1 - q / 0.12) : 0.42 * Math.min(1, (q - 0.12) / 0.9) ** 2 };
        },
      },
    ],
  },
  {
    id: "fauteuil-realisateur",
    nom: "Fauteuil de réalisateur",
    rayon: "assises",
    univers: "theatre",
    pose: "sol",
    l: 1.1,
    p: 0.85,
    h: 1.3,
    geste: "asseoir",
    places: [{ x: 0, y: 0.52, z: 0.04 }],
    couleurs: [["#ffc531", "#2a2026", "#cf1f2e"], ["#cf1f2e", "#c98246", "#ffc531"], ["#1f6fc0", "#c98246", "#fff4e6"], ["#157a5c", "#5a3a26", "#ffc531"]],
    corps(m, [a, bois, b]) {
      m.bois(bois);
      for (const z of [-0.27, 0.27]) {
        // la croix
        m.poser(0, 0.27, z + 0.018, { rz: 0.52 }, () => void m.bloc(0, 0, 0, 0.47, 0.034, 0.018, 0.016, { seg: 1 }));
        m.poser(0, 0.27, z - 0.02, { rz: -0.52 }, () => void m.bloc(0, 0, 0, 0.47, 0.034, 0.018, 0.016, { seg: 1 }));
        m.or().boule(0, 0.27, z + (z > 0 ? 0.042 : -0.044), 0.026, 0.026, 0.014, 8);
        m.bois(bois);
      }
      for (const s of [-1, 1]) {
        m.bloc(s * 0.42, 0.03, 0, 0.045, 0.03, 0.36, 0.025);
        m.bloc(s * 0.42, 0.5, 0, 0.034, 0.036, 0.33, 0.025);
        m.bloc(s * 0.43, 0.63, 0.27, 0.03, 0.13, 0.03, 0.02, { seg: 1 });
        m.bloc(s * 0.43, 0.85, -0.29, 0.032, 0.43, 0.034, 0.025);
        m.bloc(s * 0.44, 0.775, 0.02, 0.065, 0.03, 0.35, 0.028);
        m.or().boule(s * 0.43, 1.285, -0.29, 0.04, 0.034, 0.04, 10);
        m.bois(bois);
      }
      // la toile de l'assise, qui ploie
      const siege = (d: number) => (u: number, v: number): P3 => { const x = (u - 0.5) * 2; return [x * 0.44, 0.535 - 0.06 * (1 - x * x) + d, 0.29 - v * 0.58]; };
      m.tissu(a).nappe(siege(0.012), 14, 2).nappe((u, v) => siege(-0.016)(1 - u, v), 14, 2);
      for (const v of [0, 1]) m.tube(Array.from({ length: 15 }, (_, i) => siege(-0.002)(i / 14, v)), 0.017, 6);
      // le dossier et son étoile
      const dos = (d: number) => (u: number, v: number): P3 => { const x = (u - 0.5) * 2; return [x * 0.465, 0.93 + v * 0.31, -0.29 - 0.05 * (1 - x * x) + d]; };
      m.tissu(a).nappe(dos(0.016), 14, 2).nappe((u, v) => dos(-0.016)(1 - u, v), 14, 2);
      for (const v of [0, 1]) m.tube(Array.from({ length: 15 }, (_, i) => dos(0)(i / 14, v)), 0.019, 6);
      for (const s of [-1, 1]) m.tissu(a).bloc(s * 0.435, 1.085, -0.29, 0.05, 0.16, 0.055, 0.03);
      m.laque(b);
      for (const d of [0.028, -0.028]) m.etoile(0, 1.085, -0.34 + d, 0.12, 0.02, { creux: 0.5 });
      m.tissu(b);
      for (const s of [-1, 1]) for (const d of [0.02, -0.02]) m.tube(Array.from({ length: 5 }, (_, i) => dos(d)(0.5 + s * 0.32, i / 4)), 0.008, 5);
      // le porte-voix, pendu à l'accoudoir
      m.poser(0.545, 0.62, 0.12, { rz: 0.12 }, () => {
        m.laque(b).tour(0, 0, 0, [[0.035, 0.13], [0.03, 0.11], [0.04, 0.05], [0.085, -0.1], [0.1, -0.13]].reverse(), 20);
        m.peindre(nuance(b, 0.45)).tour(0, 0, 0, [[0.024, 0.11], [0.034, 0.05], [0.079, -0.1], [0.095, -0.13]], 20);
        m.or().anneau(0, -0.13, 0, 0.1, 0.012, { seg: 20, coupe: 5 }).anneau(0, 0.13, 0, 0.034, 0.012, { seg: 12, coupe: 5 });
        boyau(m, [[0.0, 0.1, 0.03], [-0.02, 0.2, 0.03], [-0.09, 0.2, 0.01]], 0.01, 6, 3);
      });
    },
  },
];
/** La barre rayée du clap : cinq biais clairs sur fond sombre. */
function rayures(m: Volume, x: number, y: number, z: number, a: Couleur, b: Couleur) {
  m.laque(a).bloc(x, y, z, 0.32, 0.034, 0.03, 0.012, { seg: 1 });
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) m.laque(b).plaque([[-0.045, -0.033], [0.015, -0.033], [0.045, 0.033], [-0.015, 0.033]], x + (i - 2) * 0.122, y, z + s * 0.03, 0.006, 0.001);
}

const SANS_UNIVERS: readonly Meuble[] = [
  {
    id: "bouton-inutile",
    nom: "Bouton inutile",
    rayon: "jeux",
    pose: "objet",
    l: 0.56,
    p: 0.56,
    h: 0.36,
    geste: "sonner",
    places: [{ x: 0, y: 0, z: 0.8, ry: PI }],
    couleurs: [["#7a3ae0", "#1b1922", "#f0b63a"], ["#e8242c", "#1b1922", "#e6ebf0"], ["#18b07a", "#fff4e6", "#f0b63a"], ["#ff5fa0", "#2a2d5c", "#f0b63a"]],
    corps(m, [, noir, or]) {
      m.laque(noir).tour(0, 0, 0, [[0, 0], [0.25, 0], [0.272, 0.02], [0.272, 0.07], [0.25, 0.105], [0.215, 0.12], [0.205, 0.118]], 40);
      m.or(or).anneau(0, 0.028, 0, 0.27, 0.014, { seg: 40, coupe: 7 }).anneau(0, 0.12, 0, 0.207, 0.022, { seg: 40, coupe: 9 });
      m.peindre(nuance(noir, 0.6), { brille: 0.4 }).disque(0, 0.105, 0, 0.2, 1, 32);
      for (let i = 0; i < 8; i++) m.or(or).poser(Math.cos(i * 0.785 + 0.39) * 0.266, 0.075, Math.sin(i * 0.785 + 0.39) * 0.266, {}, () => void m.boule(0, 0, 0, 0.015, 0.015, 0.015, 7));
    },
    parties: [
      {
        id: "dome",
        pivot: [0, 0.11, 0],
        faire(m, [a]) {
          m.laque(a).tour(0, 0, 0, [[0.182, -0.03], [0.184, 0.0], [0.184, 0.035], ...Array.from({ length: 10 }, (_, i) => { const t = ((i + 1) / 10) * (PI / 2); return [Math.cos(t) * 0.184, 0.04 + Math.sin(t) * 0.17]; })], 40);
        },
        // il s'enfonce d'un coup, remonte en rebondissant, et ne fait rien d'autre
        bouger: (e) => {
          if (!e.occupe) return {};
          const q = e.depuis % 1.4;
          return { y: q < 0.35 ? -0.085 * Math.min(1, q / 0.07) : -0.085 * Math.exp(-(q - 0.35) * 7) * Math.cos((q - 0.35) * 22) };
        },
      },
    ],
  },
];

export const UNIVERS_B: readonly Meuble[] = [...POSTE, ...MANEGE, ...BAL, ...ETAGE, ...CLASSE, ...BUREAU, ...THEATRE, ...SANS_UNIVERS];
