/** La pâtisserie en volumes : parts de gâteau, murs en sucre, gelées, fouet, trou en donut, et le décor géant autour. Rien n'est une image. */
import { Maille, melange, nuance, type Couleur } from "@/components/jeux/ville3d/briques";
import { CHOCOLAT, hauteur, type Gateau, type Mur, type Part, type V2 } from "./physique";

type Gout = { dessus: string; creme: string; genoise: string; coulis: string };
/** Un parfum par gâteau : fraise, pistache, dragée, vanille, chocolat, myrtille, caramel, anniversaire, framboise. */
export const GOUTS: Gout[] = [
  { dessus: "#f0a35e", creme: "#ffe6c4", genoise: "#d98a45", coulis: "#d8374f" },
  { dessus: "#a9cf72", creme: "#fff0d2", genoise: "#7fa84a", coulis: "#e24c63" },
  { dessus: "#f58fae", creme: "#fff0ea", genoise: "#e2a45c", coulis: "#c42f62" },
  { dessus: "#f5cf6b", creme: "#fff3d6", genoise: "#d99a45", coulis: "#8a4524" },
  { dessus: "#8f5231", creme: "#ffe1bd", genoise: "#6b3820", coulis: "#e8973c" },
  { dessus: "#a7a0ec", creme: "#f3edff", genoise: "#d9a05c", coulis: "#5a48b8" },
  { dessus: "#efb768", creme: "#ffeccb", genoise: "#c9813c", coulis: "#a4501c" },
  { dessus: "#7fd0cd", creme: "#fff2ea", genoise: "#e3a868", coulis: "#ee6a86" },
  { dessus: "#f58a7a", creme: "#fff0e2", genoise: "#dc9a55", coulis: "#b72c45" },
];
const SOLS = { glacage: "#c9c2ff", caramel: "#d9791a", chantilly: "#fff8ee" } as const;
const FOND = -3.2;

const air = (pts: readonly V2[]) => pts.reduce((s, [x, z], i) => s + x * pts[(i + 1) % pts.length][1] - pts[(i + 1) % pts.length][0] * z, 0) / 2;

/** Une part extrudée : le dessus au bord arrondi, puis des étages de crème, de génoise et de coulis jusqu'au chocolat. */
function part(m: Maille, p: Part, g: Gout) {
  const pts = air(p.pts) > 0 ? [...p.pts].reverse() : p.pts;
  const n = pts.length;
  const mince = p.sol !== "biscuit" && p.sol !== "glacage" ? p.y > 0 : false;
  const petite = p.y > 0 && p.y < 0.05;
  const cx = pts.reduce((s, q) => s + q[0], 0) / n;
  const cz = pts.reduce((s, q) => s + q[1], 0) / n;
  const nor = pts.map((a, i): V2 => {
    const b = pts[(i + 1) % n];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    let k: V2 = [(b[1] - a[1]) / l, -(b[0] - a[0]) / l];
    if (k[0] * ((a[0] + b[0]) / 2 - cx) + k[1] * ((a[1] + b[1]) / 2 - cz) < 0) k = [-k[0], -k[1]];
    return k;
  });
  /** Un anneau : les sommets rentrés de `retrait`, à `dy` sous le dessus. */
  const anneau = (retrait: number) =>
    pts.map((q, i): V2 => {
      const a = nor[(i + n - 1) % n];
      const b = nor[i];
      const k = 1 + a[0] * b[0] + a[1] * b[1];
      return [q[0] - ((a[0] + b[0]) / k) * retrait, q[1] - ((a[1] + b[1]) / k) * retrait];
    });
  const h = ([x, z]: V2) => hauteur(p, x, z);
  const [px, pz] = p.pente ?? [0, 0];
  const l = Math.hypot(px, 1, pz);
  const haut: [number, number, number] = [-px / l, 1 / l, -pz / l];
  const r = petite ? 0.02 : 0.1;
  const couleur: Couleur = p.sol === "biscuit" ? g.dessus : p.sol === "glacage" ? SOLS.glacage : SOLS[p.sol];
  const brille = p.sol === "glacage" || p.sol === "caramel" ? 1 : p.sol === "chantilly" ? 0.15 : 0.4;
  m.peindre(couleur, { brille });
  const dedans = anneau(r);
  // Le dessus, en éventail depuis le milieu : assez de points pour que la lumière reste douce.
  const c = m.som(cx, h([cx, cz]), cz, ...haut);
  const bord = dedans.map((q) => m.som(q[0], h(q), q[1], ...haut));
  for (let i = 0; i < n; i++) m.tri(c, bord[i], bord[(i + 1) % n]);
  // Le bord arrondi, puis la descente par étages.
  const etages: [Couleur, number, number][] = petite || mince ? [[couleur, r, FOND]] : [];
  if (!etages.length) {
    let y = 0.34;
    etages.push([couleur, r, -y]);
    const pile: [Couleur, number][] = [
      [g.genoise, 0.5],
      [g.creme, 0.2],
      [g.coulis, 0.14],
      [g.genoise, 0.55],
      [g.creme, 0.2],
      [g.genoise, 9],
    ];
    for (const [k, e] of pile) {
      etages.push([k, -y, -(y + e)]);
      y += e;
    }
  }
  if (petite) return;
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    const [nx, nz] = nor[i];
    m.peindre(couleur, { brille });
    let avant: [number, number] | null = null;
    for (let k = 0; k <= 4; k++) {
      const a = (k / 4) * (Math.PI / 2);
      const d = r - Math.sin(a) * r;
      const dy = r - Math.cos(a) * r;
      const A = anneau(d);
      const N: [number, number, number] = [nx * Math.sin(a), Math.cos(a), nz * Math.sin(a)];
      const s: [number, number] = [m.som(A[i][0], h(A[i]) - dy, A[i][1], ...N), m.som(A[j][0], h(A[j]) - dy, A[j][1], ...N)];
      if (avant) {
        m.quad(avant[0], s[0], s[1], avant[1]);
      }
      avant = s;
    }
    etages.forEach(([k, y0, y1], e) => {
      const deborde = e === 0 ? 0 : -0.07 + (k === g.creme ? 0.05 : k === g.coulis ? 0.06 : 0);
      const A = anneau(-deborde);
      const ya = e === 0 ? -r : y0;
      m.peindre(k, { brille: k === g.coulis ? 0.9 : e === 0 ? brille : 0.12, ao: e === 0 ? 1 : 0.9 });
      const q = [A[i], A[j]].map(([x, z]) => [x, h([x, z]), z]);
      const bas = (y: number) => Math.max(FOND, y);
      const v = [m.som(q[0][0], q[0][1] + ya, q[0][2], nx, 0, nz), m.som(q[1][0], q[1][1] + ya, q[1][2], nx, 0, nz), m.som(q[1][0], bas(q[1][1] + y1), q[1][2], nx, 0, nz, 0.8), m.som(q[0][0], bas(q[0][1] + y1), q[0][2], nx, 0, nz, 0.8)];
      m.quad(v[0], v[3], v[2], v[1]);
    });
    // Le nappage qui coule.
    const long = Math.hypot(pts[j][0] - pts[i][0], pts[j][1] - pts[i][1]);
    m.peindre(couleur, { brille: Math.max(0.6, brille) });
    for (let u = 0.35; u < long - 0.2; u += 0.55 + 0.35 * Math.abs(Math.sin(u * 7 + i * 3))) {
      const x = pts[i][0] + ((pts[j][0] - pts[i][0]) * u) / long;
      const z = pts[i][1] + ((pts[j][1] - pts[i][1]) * u) / long;
      const g2 = 0.16 + 0.32 * Math.abs(Math.sin(u * 5.3 + i));
      m.boule(x - nx * 0.08, h([x, z]) - 0.32 - g2 * 0.4, z - nz * 0.08, 0.17, g2 + 0.1, 0.17, 8);
    }
  }
}

/** Une canne de sucre d'orge : des bandes qui tournent. */
function canne(m: Maille, a: V2, b: V2, y: number, r: number, couleurs: [Couleur, Couleur]) {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (l < 0.01) return;
  const d: V2 = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
  const SEG = 14;
  // Des bandes en hélice : la maille suit la torsade, le bord des couleurs reste net.
  const large = 0.42;
  const pt = (k: number, i: number) => {
    const o = (i / SEG) * Math.PI * 2;
    const c = Math.cos(o);
    const s = Math.sin(o);
    const n: [number, number, number] = [-d[1] * c, s, d[0] * c];
    const u = Math.max(0, Math.min(l, (k - (i / SEG) * 2) * large));
    return [a[0] + d[0] * u + n[0] * r, y + n[1] * r, a[1] + d[1] * u + n[2] * r, ...n] as const;
  };
  for (let k = 0; k < l / large + 2; k++) {
    m.peindre(couleurs[k % 2], { brille: 0.95 });
    for (let i = 0; i < SEG; i++) {
      const s = [pt(k, i), pt(k, i + 1), pt(k + 1, i + 1), pt(k + 1, i)].map((q) => m.som(q[0], q[1], q[2], q[3], q[4], q[5]));
      m.quad(s[0], s[3], s[2], s[1]);
    }
  }
  m.peindre(couleurs[1], { brille: 0.95 });
  m.boule(a[0], y, a[1], r * 1.06, r * 1.06, r * 1.06, 12).boule(b[0], y, b[1], r * 1.06, r * 1.06, r * 1.06, 12);
}

const CONFISERIE = ["#ef4056", "#ffc531", "#35b8a6", "#7a6bea", "#ff7fb0", "#ff8b2e"];
function mur(m: Maille, q: Mur, i: number) {
  const haut = q.haut;
  const rond = q.a[0] === q.b[0] && q.a[1] === q.b[1];
  const [x, z] = q.a;
  if (q.genre === "bougie") {
    const c = CONFISERIE[i % CONFISERIE.length];
    m.peindre("#fff6ea", { brille: 0.6 }).tour(x, q.bas, z, [[0.2, 0], [0.2, q.haut - q.bas - 0.05], [0.12, q.haut - q.bas], [0, q.haut - q.bas]], 14);
    m.peindre(c, { brille: 0.7 });
    for (let k = 0; k < 4; k++) m.tour(x, q.bas + 0.25 + k * 0.38, z, [[0.2, 0], [0.225, 0.05], [0.225, 0.13], [0.2, 0.18]], 14);
    m.peindre("#4a3328").tube([[x, q.haut, z], [x + 0.02, q.haut + 0.16, z]], 0.025, 5);
    m.peindre("#ffb52e", { braise: 1 }).boule(x, q.haut + 0.32, z, 0.11, 0.2, 0.11, 10);
    m.peindre("#fff2b0", { braise: 1 }).boule(x, q.haut + 0.27, z + 0.03, 0.06, 0.11, 0.09, 8);
    return;
  }
  if (rond && q.genre === "meringue") {
    m.peindre("#fff4e6", { brille: 0.2 });
    const e = q.r / 0.6;
    m.tour(x, 0, z, [[0.62 * e, -0.05], [0.66 * e, 0.1], [0.56 * e, 0.28], [0.5 * e, 0.3], [0.5 * e, 0.42], [0.38 * e, 0.56], [0.3 * e, 0.58], [0.28 * e, 0.68], [0.12 * e, 0.88], [0, 0.98]], 20);
    m.peindre("#e2314a", { brille: 1 }).boule(x, 1.02, z, 0.17, 0.17, 0.17, 12);
    return;
  }
  if (rond) {
    const c = CONFISERIE[i % CONFISERIE.length];
    m.peindre(c, { brille: 1, braise: 0.1 }).tour(x, 0, z, [[q.r * 1.02, -0.05], [q.r * 1.06, 0.08], [q.r, 0.35], [q.r * 0.86, 0.68], [q.r * 0.6, haut - 0.06], [q.r * 0.3, haut], [0, haut]], 20);
    m.peindre(nuance(c, 1.25), { brille: 1, braise: 0.15 }).boule(x - q.r * 0.2, haut - 0.05, z + q.r * 0.15, q.r * 0.3, 0.06, q.r * 0.24, 10);
    return;
  }
  if (q.gelee) {
    const l = Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]);
    m.poser((q.a[0] + q.b[0]) / 2, 0, (q.a[1] + q.b[1]) / 2, { ry: -Math.atan2(q.b[1] - q.a[1], q.b[0] - q.a[0]) }, () => {
      m.peindre("#ef2f52", { brille: 1, braise: 0.14 }).boite(0, haut / 2 - 0.05, 0, l / 2 + q.r, haut / 2 + 0.05, q.r, 0.26, "y-");
      m.peindre("#ff7d8f", { brille: 1, braise: 0.25 });
      for (let u = -l / 2 + 0.3; u < l / 2; u += 0.62) m.boule(u, haut - 0.03, 0, 0.17, 0.07, 0.17, 8);
    });
    return;
  }
  const y = haut - 0.26;
  if (haut > 1) {
    // Le long d'une rampe : une rangée de petits choux.
    const l = Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]);
    const nb = Math.max(1, Math.round(l / 0.5));
    for (let k = 0; k <= nb; k++) {
      const px = q.a[0] + ((q.b[0] - q.a[0]) * k) / nb;
      const pz = q.a[1] + ((q.b[1] - q.a[1]) * k) / nb;
      const sol = q.bas >= 1 ? 1.5 : Math.max(0, Math.min(1.5, ((-17 - pz) / 4.4) * 1.5));
      m.peindre("#dc9240", { brille: 0.35 }).boule(px, sol + 0.24, pz, 0.31, 0.3, 0.31, 12);
      m.peindre(k % 2 ? "#ff8fb1" : "#fff0df", { brille: 0.9 }).boule(px, sol + 0.42, pz, 0.24, 0.16, 0.24, 12);
    }
    return;
  }
  canne(m, q.a, q.b, y, 0.26, ["#ffffff", i % 2 ? "#ea3b52" : "#ea3b52"]);
}

/** Tout ce qui ne bouge pas sur un gâteau, en une seule maille. */
export function gateau(g: Gateau, n: number): Maille {
  const m = new Maille();
  const gout = GOUTS[n];
  for (const p of g.parts) if (!p.bouge) part(m, p, gout);
  // La rampe de gaufre : ses croisillons, et une arête qui la porte.
  for (const p of g.parts)
    if (p.pente) {
      const xs = p.pts.map((q) => q[0]);
      const zs = p.pts.map((q) => q[1]);
      const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
      const inc = Math.atan(p.pente[1]);
      m.peindre("#ffce7d", { brille: 0.5 });
      for (let z = z0 + 0.35; z < z1; z += 0.6) m.poser((x0 + x1) / 2, hauteur(p, 0, z) + 0.015, z, { rx: -inc }, () => m.boite(0, 0, 0, (x1 - x0) / 2 - 0.12, 0.02, 0.06, 0, "y-"));
      for (let x = x0 + 0.35; x < x1; x += 0.58) m.poser(x, hauteur(p, 0, (z0 + z1) / 2) + 0.015, (z0 + z1) / 2, { rx: -inc }, () => m.boite(0, 0, 0, 0.05, 0.02, (z1 - z0) / 2 / Math.cos(inc) - 0.12, 0, "y-"));
    }
  g.murs.forEach((q, i) => mur(m, q, i));
  vermicelles(m, g);
  trou(m, g);
  return m;
}
/** Une part qui bouge (un plateau de petits fours). */
export function plateau(p: Part, n: number): Maille {
  const m = new Maille();
  part(m, p, { ...GOUTS[n], dessus: "#ffd9a0" });
  return m;
}

function vermicelles(m: Maille, g: Gateau) {
  let s = g.nom.length * 97 + 13;
  const h = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (const p of g.parts) {
    if (p.bouge || p.pente || p.sol === "caramel" || p.sol === "chantilly" || p.y === 0.01) continue;
    const xs = p.pts.map((q) => q[0]);
    const zs = p.pts.map((q) => q[1]);
    const [x0, x1, z0, z1] = [Math.min(...xs) + 0.5, Math.max(...xs) - 0.5, Math.min(...zs) + 0.5, Math.max(...zs) - 0.5];
    const nb = Math.min(70, Math.round((x1 - x0) * (z1 - z0) * 0.5));
    const ovale = p.pts.length > 12;
    for (let i = 0; i < nb; i++) {
      const x = x0 + h() * (x1 - x0);
      const z = z0 + h() * (z1 - z0);
      if (ovale && Math.hypot((x - (x0 + x1) / 2) / (x1 - x0), (z - (z0 + z1) / 2) / (z1 - z0)) > 0.46) continue;
      if (Math.hypot(x - g.trou.x, z - g.trou.z) < 1.5) continue;
      const a = h() * 3.14;
      m.peindre(CONFISERIE[Math.floor(h() * 6)], { brille: 0.8 });
      m.poser(x, p.y + 0.02, z, { ry: a }, () => m.boule(0, 0, 0, 0.13, 0.035, 0.04, 6));
    }
  }
}

/** Le trou : un donut glacé enfoncé dans le gâteau, et son puits de chocolat. */
function trou(m: Maille, g: Gateau) {
  const { x, z, y } = g.trou;
  m.peindre("#2a1009", { brille: 0.1, ao: 0.4 }).tour(x, y + 0.012, z, [[0.78, 0], [0, 0.001]], 30);
  m.peindre("#4a2010", { brille: 0.6, ao: 0.6 }).tour(x, y + 0.014, z, [[0.8, 0], [0.66, 0.002]], 30);
  m.peindre("#fff6ee", { brille: 0.9 }).tour(x, y, z, [[1.08, -0.02], [1.06, 0.06], [0.96, 0.11], [0.86, 0.1], [0.78, 0.02]], 34);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2 + 0.2;
    m.peindre(CONFISERIE[i % 6], { brille: 0.8 }).poser(x + Math.cos(a) * 0.94, y + 0.115, z + Math.sin(a) * 0.94, { ry: a * 2.3 }, () => m.boule(0, 0, 0, 0.09, 0.03, 0.03, 6));
  }
}
/** Le bouchon de chantilly sur le cou du corps, avec sa cerise. */
export function bouchon(): Maille {
  const m = new Maille();
  m.peindre("#fff7ec", { brille: 0.25 }).tour(0, 0, 0, [[0.2, -0.06], [0.3, 0.02], [0.29, 0.12], [0.2, 0.17], [0.21, 0.24], [0.13, 0.31], [0.1, 0.36], [0, 0.46]], 18);
  m.peindre("#e2314a", { brille: 1 }).boule(0, 0.5, 0, 0.12, 0.12, 0.12, 12);
  m.peindre("#5b7a2c").tube([[0, 0.6, 0], [0.04, 0.72, 0], [0.13, 0.82, 0]], 0.018, 5);
  return m;
}
/** Le fouet : manche au milieu, deux ballons de fil d'acier. */
export function fouetMaille(long: number): Maille {
  const m = new Maille();
  m.peindre("#ea3b52", { brille: 0.8 }).tour(0, -0.1, 0, [[0.34, 0], [0.36, 0.2], [0.34, 0.95], [0.2, 1.1], [0, 1.14]], 18);
  m.peindre("#fff3e2", { brille: 0.7 }).tour(0, 0.2, 0, [[0.36, 0], [0.4, 0.05], [0.4, 0.14], [0.36, 0.2]], 18);
  for (const s of [1, -1]) {
    m.peindre("#dfe6ee", { brille: 1 });
    m.tube([[s * 0.2, 0.42, 0], [s * long * 0.4, 0.42, 0]], 0.09, 8);
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI;
      const pts = Array.from({ length: 17 }, (_, i) => {
        const u = i / 16;
        const o = u * Math.PI * 2;
        const large = Math.sin(o) * 0.3 * (0.75 + 0.35 * (1 - Math.cos(o)) * 0.5);
        const lx = long * 0.36 + (long + 0.24 - long * 0.36) * (1 - Math.cos(o)) * 0.5;
        return [s * lx, 0.42 + Math.sin(a) * large, Math.cos(a) * large];
      });
      m.tube(pts, 0.032, 5);
    }
  }
  return m;
}

/** Une bille de sucre, pour la visée. */
export const perle = (c: Couleur) => new Maille().peindre(c, { brille: 0.9, braise: 0.4 }).boule(0, 0, 0, 1, 1, 1, 10);
/** L'éclaboussure : une couronne de chocolat. */
export function couronne(): Maille {
  const m = new Maille().peindre("#5d2c17", { brille: 1 });
  for (let i = 0; i < 9; i++) {
    const a = (i / 9) * Math.PI * 2;
    m.tube([[Math.cos(a) * 0.5, -0.2, Math.sin(a) * 0.5], [Math.cos(a) * 0.72, 0.35, Math.sin(a) * 0.72], [Math.cos(a) * 1.05, 0.7, Math.sin(a) * 1.05]], (u) => 0.16 * (1 - u * 0.6), 7);
    m.boule(Math.cos(a) * 1.08, 0.75, Math.sin(a) * 1.08, 0.12, 0.12, 0.12, 8);
  }
  return m;
}
export const riviere = () => new Maille().peindre("#422a20", { brille: 1 }).nappe((u, v) => [(u - 0.5) * 120, 0, (0.5 - v) * 120], 130, 130);

/** Le décor géant autour du gâteau, posé une fois pour toutes ; `x` et `z` évitent la piste. */
export function decor(n: number, longueur: number, parts: readonly Part[]): Maille {
  const m = new Maille();
  let s = n * 7919 + 101;
  const h = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const y = -2.6;
  const cupcake = (x: number, z: number, e: number, c: string, d: string) =>
    m.poser(x, y, z, { e }, () => {
      const plis = 22;
      m.peindre(d, { brille: 0.4 });
      for (let i = 0; i < plis; i++) {
        const a = (i / plis) * Math.PI * 2;
        m.tube([[Math.cos(a) * 1.25, 0, Math.sin(a) * 1.25], [Math.cos(a) * 1.72, 1.7, Math.sin(a) * 1.72]], 0.25, 6);
      }
      m.peindre(c, { brille: 0.55 });
      for (let k = 0; k < 4; k++) m.tour(0, 1.6 + k * 0.62, 0, [[1.9 - k * 0.45, 0], [2.02 - k * 0.45, 0.3], [1.8 - k * 0.45, 0.62], [1.2 - k * 0.3, 0.75]], 24);
      m.boule(0, 4.05, 0, 0.42, 0.5, 0.42, 12);
      m.peindre("#e2314a", { brille: 1 }).boule(0, 4.75, 0, 0.5, 0.5, 0.5, 16);
      for (let i = 0; i < 26; i++) {
        const a = h() * 6.28;
        const k = h();
        m.peindre(CONFISERIE[Math.floor(h() * 6)], { brille: 0.8 }).poser(Math.cos(a) * (2.02 - k * 1.4), 1.95 + k * 1.9, Math.sin(a) * (2.02 - k * 1.4), { ry: h() * 3, rz: h() * 3 }, () => m.boule(0, 0, 0, 0.17, 0.05, 0.05, 6));
      }
    });
  const macarons = (x: number, z: number, e: number) =>
    m.poser(x, y, z, { e }, () => {
      for (let k = 0; k < 4; k++) {
        const c = ["#f58fae", "#a9cf72", "#a7a0ec", "#f5cf6b"][(k + n) % 4];
        m.poser((h() - 0.5) * 0.35, k * 1.02, (h() - 0.5) * 0.35, {}, () => {
          m.peindre(c, { brille: 0.5 }).tour(0, 0, 0, [[1.1, 0.02], [1.35, 0.1], [1.35, 0.26], [1.24, 0.34], [0, 0.34]], 26);
          m.peindre("#fff3e2", { brille: 0.3 }).tour(0, 0.32, 0, [[1.12, 0], [1.2, 0.1], [1.12, 0.22]], 26);
          m.peindre(c, { brille: 0.5 }).tour(0, 0.52, 0, [[1.24, 0], [1.35, 0.06], [1.35, 0.2], [1.12, 0.4], [0.6, 0.47], [0, 0.48]], 26);
        });
      }
    });
  const sucette = (x: number, z: number, e: number, c: string) =>
    m.poser(x, y, z, { e, rz: (h() - 0.5) * 0.24, ry: (h() - 0.5) * 0.7 }, () => {
      m.peindre("#fff6ec", { brille: 0.5 }).tube([[0, 0, 0], [0, 4.6, 0]], 0.13, 10);
      m.peindre("#fff2ea", { brille: 1 }).poser(0, 5.6, 0, { rx: Math.PI / 2 }, () => m.tour(0, -0.22, 0, [[0, 0], [1.2, 0.02], [1.42, 0.12], [1.42, 0.32], [1.2, 0.42], [0, 0.44]], 28));
      m.peindre(c, { brille: 1 });
      for (const f of [0.23, -0.23]) m.tube(Array.from({ length: 46 }, (_, i) => {
        const a = i * 0.36;
        const r = 0.08 + i * 0.027;
        return [Math.cos(a) * r, 5.6 + Math.sin(a) * r, f];
      }), 0.1, 6);
    });
  const donut = (x: number, z: number, e: number, c: string) =>
    m.poser(x, y + 1.5 * e, z, { e, rx: Math.PI / 2 - 0.25, ry: (h() - 0.5) * 1.2 }, () => {
      const anneau = (r: number, dy: number, dessus: boolean) => m.tour(0, dy, 0, Array.from({ length: 13 }, (_, i) => {
        const a = dessus ? -0.4 + (i / 12) * (Math.PI + 0.8) : (i / 12) * Math.PI * 2;
        return [1.3 + Math.cos(a) * r, Math.sin(a) * r];
      }), 30);
      m.peindre("#dd9a4c", { brille: 0.3 });
      anneau(0.62, 0, false);
      m.peindre(c, { brille: 1 });
      anneau(0.67, 0.05, true);
      for (let i = 0; i < 30; i++) {
        const a = h() * 6.28;
        const b = 0.5 + h() * 2.1;
        m.peindre(CONFISERIE[Math.floor(h() * 6)], { brille: 0.8 }).poser(Math.cos(a) * (1.3 + Math.cos(b) * 0.72), 0.05 + Math.sin(b) * 0.72, Math.sin(a) * (1.3 + Math.cos(b) * 0.72), { ry: h() * 3 }, () => m.boule(0, 0, 0, 0.13, 0.045, 0.045, 6));
      }
    });
  const fraise = (x: number, z: number, e: number) =>
    m.poser(x, y, z, { e }, () => {
      m.peindre("#e8283f", { brille: 0.9 }).tour(0, 0, 0, [[0, 0], [0.5, 0.1], [1.1, 0.9], [1.3, 1.7], [1.05, 2.25], [0.5, 2.45], [0, 2.4]], 22);
      m.peindre("#ffe28a", { brille: 0.5 });
      for (let i = 0; i < 40; i++) {
        const v = 0.15 + h() * 0.75;
        const a = h() * 6.28;
        const r = v < 0.65 ? 0.45 + v * 1.36 : 1.33 - (v - 0.65) * 1.1;
        m.boule(Math.cos(a) * r, v * 2.35, Math.sin(a) * r, 0.05, 0.09, 0.05, 6);
      }
      m.peindre("#5fa042", { brille: 0.4 });
      for (let i = 0; i < 7; i++) {
        const a = (i / 7) * 6.28;
        m.tube([[0, 2.42, 0], [Math.cos(a) * 0.6, 2.6, Math.sin(a) * 0.6], [Math.cos(a) * 1.1, 2.35, Math.sin(a) * 1.1]], (u) => 0.2 * (1 - u * 0.8), 6);
      }
    });
  const quoi = [
    (x: number, z: number, e: number) => cupcake(x, z, e, ["#f58fae", "#a9cf72", "#fff0e2", "#a7a0ec"][Math.floor(h() * 4)], ["#35b8a6", "#ea3b52", "#ffc531"][Math.floor(h() * 3)]),
    macarons,
    (x: number, z: number, e: number) => sucette(x, z, e, CONFISERIE[Math.floor(h() * 6)]),
    (x: number, z: number, e: number) => donut(x, z, e, ["#f58fae", "#8a4a2a", "#7fd0cd", "#ffc531"][Math.floor(h() * 4)]),
    fraise,
  ];
  /** Où finit la piste de ce côté, vers ce `z`. */
  const borde = (z: number, cote: number) => {
    const ici = parts.filter((p) => {
      const zs = p.pts.map((q) => q[1]);
      return Math.min(...zs) - 6 < z && Math.max(...zs) + 6 > z;
    });
    return Math.max(2.6, ...ici.flatMap((p) => p.pts.map((q) => q[0] * cote + (p.bouge?.x ?? 0))));
  };
  let k = n;
  for (let z = 2; z > -longueur - 26; z -= 5.6) {
    for (const cote of [-1, 1]) {
      // Au plus près de la piste, sans jamais la toucher.
      const loin = borde(z, cote) + 3.9 + h() * 2;
      quoi[k++ % quoi.length](cote * loin, z + (h() - 0.5) * 3, 0.8 + h() * 0.55);
      if (h() < 0.7) quoi[(k + 2) % quoi.length](cote * (loin + 7 + h() * 5), z + (h() - 0.5) * 4, 1.2 + h() * 0.9);
    }
  }
  // Au ras de la piste, des guimauves et des biscuits qui flottent dans le chocolat.
  for (let z = 3.5; z > -longueur - 6; z -= 2.3) {
    for (const cote of [-1, 1]) {
      const x = cote * (borde(z, cote) + 1.1 + h() * 1.8);
      const quoi2 = h();
      m.poser(x, CHOCOLAT + 0.05, z + h(), { ry: h() * 3, rx: (h() - 0.5) * 0.5, rz: (h() - 0.5) * 0.5 }, () => {
        if (quoi2 < 0.5) m.peindre(["#ffd3dd", "#fff6ec", "#d9f0c8"][Math.floor(h() * 3)], { brille: 0.15 }).boite(0, 0, 0, 0.36, 0.3, 0.36, 0.16, "");
        else if (quoi2 < 0.8) m.peindre("#e0a050", { brille: 0.2 }).tour(0, -0.1, 0, [[0.55, 0], [0.6, 0.1], [0.55, 0.2], [0, 0.22]], 18);
        else m.peindre("#e8283f", { brille: 0.9 }).tour(0, -0.2, 0, [[0, 0], [0.24, 0.1], [0.4, 0.4], [0.3, 0.62], [0, 0.66]], 14);
      });
    }
  }
  // Le fond : de gros gâteaux dans la brume.
  for (let i = -3; i <= 3; i++) {
    const r = 5 + h() * 3;
    const c = melange(["#f7b3c4", "#c8e0a4", "#cdc8f7"][(i + 9) % 3], "#ffe0d2", 0.2);
    m.peindre(c, { brille: 0.4 }).tour(i * 11, y, -longueur - 34 - Math.abs(i) * 2, [[r, 0], [r, 5], [r * 0.95, 5.4], [r * 0.62, 5.5], [r * 0.62, 9.5], [r * 0.56, 9.9], [r * 0.3, 10], [r * 0.3, 13], [0, 13.3]], 26);
  }
  return m;
}
