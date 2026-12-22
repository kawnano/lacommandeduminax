/**
 * La vieille ville la nuit : les maisons empilées, les prises où l'on se pose (balcons, tuiles, stores, linge…) et les petits
 * habitants (chats, pigeons, sardines, savate). Tout est sculpté ici avec les briques, sans aucune image, au hasard d'une graine.
 * Mode d'emploi : docs/design/modeles/LISEZMOI.md.
 */
import { alea, type Genre } from "@/lib/neuf-vies/parcours";
import { Maille, melange, nuance, type Couleur, type P3 } from "./briques";
import type { Lampe, Rond } from "./moteur";

type Tirage = () => number;
/** La place d'une maison : ses bords, sa graine, sa palette (0 à 3). plat : pas de toit, une autre se pose dessus. */
export type Place = { x0: number; x1: number; y0: number; y1: number; graine: number; q: number; plat?: boolean };
/** Ce qui éclaire, rempli en bâtissant : les lueurs et les lampes. */
type Eclairage = { feux: Rond[]; lampes: Lampe[] };

const PALETTES = [
  { murs: ["#d9925a", "#cf7f78", "#6d8fc4", "#d8b37a", "#7fa391"], volets: ["#2f7f8c", "#3f6fb0", "#c24d3f", "#4f8a62", "#e0b04a"], toit: "#c8553a" },
  { murs: ["#c4785a", "#d3a35c", "#8d74ad", "#b9695f", "#c9a98a"], volets: ["#2f7f8c", "#5a4a9a", "#e0b04a", "#3f7a5c"], toit: "#d0603c" },
  { murs: ["#d8d2c8", "#a9c0de", "#e3c9a8", "#9fb0d6", "#d9b7b0"], volets: ["#2f58b8", "#2f7f8c", "#c9973b", "#7a4fa0"], toit: "#3f64c4" },
  { murs: ["#e6d6d8", "#cdb6dc", "#f0d2b6", "#b9b8e6"], volets: ["#b8567f", "#5a5fc0", "#e0a24a"], toit: "#c0607f" },
];
const PIERRE = "#efe2c4",
  FER = "#2c2a3a",
  BOIS = "#8d5a34";

/** Un contour (points dans le plan de face, sens direct) extrudé de z0 à z1. */
function prisme(m: Maille, pts: number[][], z0: number, z1: number) {
  const b = m.n,
    n = pts.length;
  let cx = 0,
    cy = 0;
  for (const p of pts) {
    cx += p[0] / n;
    cy += p[1] / n;
  }
  m.som(cx, cy, z1, 0, 0, 1);
  for (const p of pts) m.som(p[0], p[1], z1, 0, 0, 1);
  for (let i = 0; i < n; i++) m.tri(b, b + 1 + i, b + 1 + ((i + 1) % n));
  for (let i = 0; i < n; i++) {
    const a = pts[i],
      c = pts[(i + 1) % n],
      l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1,
      nx = (c[1] - a[1]) / l,
      ny = -(c[0] - a[0]) / l,
      k = m.n;
    m.som(a[0], a[1], z1, nx, ny, 0);
    m.som(a[0], a[1], z0, nx, ny, 0);
    m.som(c[0], c[1], z0, nx, ny, 0);
    m.som(c[0], c[1], z1, nx, ny, 0);
    m.quad(k, k + 1, k + 2, k + 3);
  }
}
const arcade = (x: number, y: number, l: number, h: number, seg = 8) => {
  const r = l / 2,
    p = [
      [x - r, y],
      [x + r, y],
    ];
  for (let i = 0; i <= seg; i++) {
    const a = (i / seg) * Math.PI;
    p.push([x + Math.cos(a) * r, y + h - r + Math.sin(a) * r]);
  }
  return p;
};

/** Un pan de tuiles rondes : du faîte (y0, z0) au bord (y1, z1), qui descend vers nous. */
function tuiles(m: Maille, x: number, l: number, [y0, z0]: number[], [y1, z1]: number[], couleur: Couleur, h: Tirage, brille = 0.4) {
  const pas = 0.3,
    nb = Math.max(2, Math.round(l / pas)),
    e = l / nb,
    long = Math.hypot(y1 - y0, z1 - z0),
    rangs = Math.max(2, Math.round(long / 0.42)),
    dy = (y1 - y0) / long,
    dz = (z1 - z0) / long;
  m.peindre(nuance(couleur, 0.55), { brille: 0.1 });
  m.nappe((u, v) => [x - l / 2 + u * l, y0 + (y1 - y0) * v - 0.05, z0 + (z1 - z0) * v], 1, 1);
  for (let r = 0; r < rangs; r++)
    for (let i = 0; i < nb; i++) {
      const cx = x - l / 2 + (i + 0.5) * e,
        s0 = (r / rangs) * long,
        s1 = ((r + 1.12) / rangs) * long,
        ray = e * 0.5;
      m.peindre(nuance(couleur, 0.86 + h() * 0.3), { brille });
      const b = m.n,
        seg = 5;
      for (let k = 0; k < 2; k++)
        for (let j = 0; j <= seg; j++) {
          const o = (j / seg) * Math.PI,
            c = Math.cos(o),
            s = Math.sin(o),
            q = k ? Math.min(s1, long + 0.05) : s0,
            rr = ray * (k ? 1.04 : 0.86),
            lev = k ? 0.05 : 0.0;
          // la normale du pan : perpendiculaire à la pente, vers le haut
          const nx = c,
            ny = s * dz,
            nz = -s * dy;
          m.som(cx + c * rr, y0 + dy * q + dz * (s * rr + lev), z0 + dz * q - dy * (s * rr + lev), nx, ny, nz);
        }
      for (let j = 0; j < seg; j++) m.quad(b + j, b + j + 1, b + seg + 2 + j, b + seg + 1 + j);
      if (r === rangs - 1) {
        const f = m.n;
        m.som(cx, y0 + dy * long, z0 + dz * long + 0.05, 0, 0, 1, 0.35);
        for (let j = 0; j <= seg; j++) {
          const o = (j / seg) * Math.PI;
          m.som(cx + Math.cos(o) * ray, y0 + dy * (long + 0.05) + dz * (Math.sin(o) * ray + 0.05), z0 + dz * (long + 0.05) - dy * Math.sin(o) * ray, 0, 0, 1, 0.35);
        }
        for (let j = 0; j < seg; j++) m.tri(f, f + 1 + j, f + 2 + j);
      }
    }
}

function pot(m: Maille, x: number, y: number, z: number, h: Tirage, taille = 1) {
  m.peindre("#c8623f", { brille: 0.4 });
  m.tour(
    x,
    y,
    z,
    [
      [0.0, 0],
      [0.13 * taille, 0],
      [0.18 * taille, 0.26 * taille],
      [0.21 * taille, 0.26 * taille],
      [0.21 * taille, 0.33 * taille],
      [0.0, 0.32 * taille],
    ],
    10,
  );
  const f = ["#e5566f", "#f2c14b", "#f4f0ff", "#ef8a4c"][Math.floor(h() * 4)];
  for (let i = 0; i < 5; i++) {
    m.peindre(nuance("#4f9a58", 0.75 + h() * 0.5), { brille: 0.3, souple: 0.12 });
    m.boule(x + (h() - 0.5) * 0.3 * taille, y + (0.42 + h() * 0.22) * taille, z + (h() - 0.5) * 0.24 * taille, 0.15 * taille, 0.14 * taille, 0.14 * taille, 7);
  }
  for (let i = 0; i < 4; i++) {
    m.peindre(f, { brille: 0.3, souple: 0.12 });
    m.boule(x + (h() - 0.5) * 0.4 * taille, y + (0.55 + h() * 0.22) * taille, z + 0.06 + h() * 0.16 * taille, 0.055 * taille, 0.055 * taille, 0.055 * taille, 6);
  }
}
/** Une lanterne sur son bras de fer. Rend l'endroit de la flamme. */
function lanterne(m: Maille, x: number, y: number, z: number, bras = 0.55) {
  m.peindre(FER, { brille: 0.7 });
  m.tube(
    [
      [x, y, z],
      [x, y + 0.12, z + bras * 0.5],
      [x, y, z + bras],
    ],
    0.03,
    5,
  );
  m.tour(
    x,
    y - 0.14,
    z + bras,
    [
      [0.16, 0],
      [0.1, 0.1],
      [0.02, 0.16],
    ],
    6,
  );
  m.tour(
    x,
    y - 0.5,
    z + bras,
    [
      [0.02, -0.06],
      [0.09, 0],
      [0.1, 0.02],
    ],
    6,
  );
  m.peindre("#ffcf7a", { braise: 1, brille: 0.1 });
  m.tour(
    x,
    y - 0.48,
    z + bras,
    [
      [0.08, 0],
      [0.13, 0.34],
    ],
    6,
  );
  return { x, y: y - 0.3, z: z + bras };
}

type Fenetre = { cadre: Couleur; arc: boolean; lit: boolean; volet: Couleur | null; fleurs: Couleur | null };
function fenetre(m: Maille, x: number, y: number, z: number, l: number, h: number, o: Fenetre, r: Tirage) {
  const cadre = o.cadre,
    arc = o.arc;
  m.peindre(cadre, { brille: 0.25 });
  if (arc) {
    prisme(m, arcade(x, y - 0.06, l + 0.26, h + 0.2), z, z + 0.09);
  } else m.boite(x, y + h / 2, z + 0.04, l / 2 + 0.13, h / 2 + 0.13, 0.06, 0.03);
  m.peindre(o.lit ? melange("#ffb648", "#ffe0a0", r()) : "#1c2140", { braise: o.lit ? 0.36 : 0, brille: o.lit ? 0.1 : 0.9 });
  if (arc) prisme(m, arcade(x, y, l, h), z + 0.05, z + 0.105);
  else m.boite(x, y + h / 2, z + 0.08, l / 2, h / 2, 0.03, 0);
  if (o.lit && r() < 0.45) {
    m.peindre("#e8913a", { braise: 0.25 });
    const c = r() < 0.5 ? -1 : 1;
    m.boite(x + c * l * 0.3, y + h * 0.5, z + 0.1, l * 0.17, h * 0.46, 0.02, 0.02);
  }
  m.peindre(o.lit ? "#6d4327" : nuance(cadre, 0.8), { brille: 0.3 });
  m.boite(x, y + h / 2, z + 0.12, 0.03, h / 2, 0.025, 0);
  m.boite(x, y + h * 0.55, z + 0.12, l / 2, 0.028, 0.025, 0);
  m.peindre(cadre, { brille: 0.3 });
  m.boite(x, y - 0.1, z + 0.12, l / 2 + 0.2, 0.055, 0.15, 0.04);
  if (o.volet) {
    const lv = l * 0.5,
      ouvert = r() < 0.8;
    for (const c of [-1, 1]) {
      const vx = ouvert ? x + c * (l / 2 + lv / 2 + 0.05) : x + c * lv * 0.5;
      m.peindre(o.volet, { brille: 0.4 });
      m.boite(vx, y + h * 0.48, z + (ouvert ? 0.08 : 0.16), lv / 2, h * 0.5, 0.045, 0.03);
      m.peindre(nuance(o.volet, 0.72), { brille: 0.3 });
      for (let k = 0; k < 5; k++) m.boite(vx, y + h * (0.14 + k * 0.17), z + (ouvert ? 0.13 : 0.21), lv / 2 - 0.05, 0.03, 0.015, 0);
    }
  }
  if (o.fleurs) {
    m.peindre("#9a5a38", { brille: 0.3 });
    m.boite(x, y - 0.0, z + 0.26, l / 2, 0.1, 0.1, 0.04);
    for (let k = 0; k < 6; k++) {
      m.peindre(nuance("#4f9a58", 0.7 + r() * 0.5), { souple: 0.1 });
      m.boule(x + (k / 5 - 0.5) * l * 0.9, y + 0.14 + r() * 0.05, z + 0.28, 0.11, 0.1, 0.1, 6);
      m.peindre(o.fleurs, { souple: 0.1 });
      m.boule(x + (k / 5 - 0.5) * l * 0.9 + 0.04, y + 0.23, z + 0.32, 0.05, 0.05, 0.05, 5);
    }
  }
}

export type FaconMaison = {
  /** Une simple boîte peu profonde, pour le lointain. */
  brut?: boolean;
  /** La force de la couleur : le fond reste discret. */
  s?: number;
  lanternes?: boolean;
  /** Pas de fenêtre autour de ces points : il y a déjà quelque chose. */
  eviter?: { x: number; y: number }[];
  /** Derrière le parcours : rien de clair ni d'avancé, pour que seul ce qui porte ressemble à une prise. */
  sage?: boolean;
};
/** Une maison entière, façade à la profondeur z. */
export function maison(b: Place, z: number, { feux, lampes }: Eclairage, { brut = false, s = 0.74, lanternes = true, eviter = [], sage = false }: FaconMaison = {}) {
  const m = new Maille(),
    r = alea(b.graine),
    pal = PALETTES[Math.min(3, b.q)],
    L = b.x1 - b.x0,
    H = b.y1 - b.y0,
    x = (b.x0 + b.x1) / 2;
  const mur = nuance(pal.murs[Math.floor(r() * pal.murs.length)], s),
    cadre = sage ? melange(mur, PIERRE, 0.16) : melange(mur, PIERRE, 0.55),
    volet = nuance(pal.volets[Math.floor(r() * pal.volets.length)], s + 0.05);
  const p = brut ? 1.2 : 2.5;
  // Le corps s'arrête un peu sous la corniche : deux dessus à la même hauteur clignoteraient.
  const sous = 0.05;
  m.peindre(mur, { brille: 0.12 });
  m.boite(x, (b.y0 + b.y1 - sous) / 2, z - p, L / 2, (H - sous) / 2, p, 0.14);
  // Le bas dans l'ombre, la corniche, les bandeaux de pierre entre les étages, les pierres d'angle
  m.peindre(nuance(mur, 0.62), { brille: 0.1 });
  m.boite(x, b.y0 + 0.22, z + 0.01, L / 2 - 0.02, 0.22, 0.05, 0.04);
  // Derrière le parcours (sage), rien de clair ni d'avancé : seul ce qui porte le Chat ressemble à une prise.
  if (sage) {
    m.peindre(nuance(mur, 0.7), { brille: 0.1 });
    m.boite(x, b.y1 - 0.1, z - 0.55, L / 2 + 0.03, 0.1, 0.6, 0.05);
  } else {
    m.peindre(cadre, { brille: 0.25 });
    m.boite(x, b.y1 - 0.12, z - 0.4, L / 2 + 0.12, 0.12, 0.62, 0.06);
    m.peindre(nuance(cadre, 0.8));
    m.boite(x, b.y1 - 0.34, z - 0.5, L / 2 + 0.05, 0.1, 0.6, 0.05);
  }
  const angle = (c: number) => {
    for (let k = 0; k * 0.62 < H - 1; k++) {
      m.peindre(nuance(cadre, 0.86 + r() * 0.16), { brille: 0.2 });
      const l = k % 2 ? 0.2 : 0.3;
      m.boite(c < 0 ? b.x0 + l : b.x1 - l, b.y0 + 0.8 + k * 0.62, z + 0.01, l, 0.24, 0.05, 0.04);
    }
  };
  if (r() < 0.5) {
    angle(-1);
    angle(1);
  }
  // Des briques qui affleurent, là où l'enduit est tombé
  for (let k = 0; k < 3 + L * 0.4; k++) {
    const bx = b.x0 + 0.8 + r() * (L - 1.6),
      by = b.y0 + 1 + r() * (H - 2.4);
    for (let i = 0; i < 4; i++) {
      m.peindre(nuance(melange(mur, "#a8553c", 0.55), 0.8 + r() * 0.3), { brille: 0.15 });
      m.boite(bx + (i % 2) * 0.36 + ((i >> 1) % 2) * 0.17, by + (i >> 1) * 0.2, z, 0.15, 0.075, 0.035, 0.025);
    }
  }
  const etages = Math.max(1, Math.floor((H - 0.9) / 2.7)),
    pas = (H - 0.7) / etages,
    nf = Math.max(1, Math.round(L / 1.95)),
    arc = r() < 0.45,
    volets = r() < 0.8,
    fleurs = r() < 0.5 ? nuance(["#e5566f", "#f2c14b", "#f0e8ff"][Math.floor(r() * 3)], 0.85) : null;
  for (let e = 0; e < etages; e++) {
    const y = b.y0 + 0.85 + e * pas;
    if (e) {
      m.peindre(nuance(cadre, 0.85), { brille: 0.2 });
      m.boite(x, y - 0.55, z + 0.01, L / 2 - 0.02, 0.06, 0.05, 0.03);
    }
    for (let i = 0; i < nf; i++) {
      const fx = b.x0 + (i + 0.5) * (L / nf),
        lit = r() < 0.15,
        hf = 1.35,
        lf = 0.78;
      if (r() < 0.12) continue;
      if (eviter.some((q) => Math.abs(q.x - fx) < 1.75 && y + hf > q.y - 0.7 && y < q.y + 2.6)) continue;
      fenetre(m, fx, y, z, lf, hf, { cadre, arc, lit, volet: volets ? volet : null, fleurs: fleurs && r() < 0.6 ? fleurs : null }, r);
      if (lit) feux.push({ x: fx, y: y + hf / 2, z: z + 0.4, r: 1.7, c: [0.2, 0.115, 0.035], a: 0 });
    }
  }
  // Une gouttière, du lierre
  if (r() < 0.6) {
    const gx = r() < 0.5 ? b.x0 + 0.42 : b.x1 - 0.42;
    m.peindre(nuance("#5f7f86", s), { brille: 0.6 });
    m.tube(
      [
        [gx, b.y0, z + 0.1],
        [gx, b.y1 - 0.5, z + 0.1],
      ],
      0.07,
      6,
    );
    for (let k = 0; k < H / 2.6; k++) m.boite(gx, b.y0 + 1 + k * 2.6, z + 0.08, 0.12, 0.05, 0.12, 0.03);
  }
  if (r() < 0.45) {
    const lx = r() < 0.5 ? b.x0 + 0.5 : b.x1 - 0.5;
    for (let k = 0; k < 34; k++) {
      const v = k / 34;
      m.peindre(nuance("#3f8055", (0.55 + r() * 0.5) * s * 1.25), { brille: 0.25, souple: 0.05 });
      m.boule(lx + (r() - 0.5) * (1.3 - v * 0.7), b.y0 + 0.3 + v * H * 0.5, z + 0.06, 0.2 + r() * 0.14, 0.16 + r() * 0.1, 0.1, 6);
    }
  }
  if (lanternes && r() < 0.75) {
    const f = lanterne(m, b.x0 + 0.9 + r() * (L - 1.8), b.y0 + 1.2 + pas * Math.floor(r() * etages) + 1.15, z);
    lampes.push({ ...f, r: 5.2, c: [2.1, 1.05, 0.34] });
    feux.push({ ...f, r: 1.15, c: [0.75, 0.4, 0.12], a: 0 });
  }
  // Le toit : des tuiles qui descendent vers nous, une cheminée, une girouette
  if (!b.plat) {
    tuiles(m, x, L + 0.3, [b.y1 + 1.25, z - 1.6], [b.y1 - 0.02, z + 0.3], nuance(pal.toit, s + 0.02), r);
    m.peindre(nuance(BOIS, 0.8));
    m.boite(x, b.y1 - 0.06, z + 0.2, L / 2 + 0.1, 0.05, 0.08, 0.02);
  }
  return m;
}

/** Un griffoir : un poteau de corde le long d'un mur. Il dit « ici, on s'accroche ». */
function griffoir(m: Maille, x: number, y0: number, y1: number, z: number) {
  const p = [],
    n = Math.ceil((y1 - y0) / 0.075);
  for (let i = 0; i <= n; i++) p.push([i % 2 ? 0.2 : 0.165, (i / n) * (y1 - y0)]);
  m.peindre("#f0b860", { brille: 0.15 });
  m.tour(x, y0, z, p, 9);
  m.peindre("#e5383f", { brille: 0.5 });
  for (const y of [y0 - 0.1, y1])
    m.tour(
      x,
      y,
      z,
      [
        [0, 0],
        [0.25, 0.01],
        [0.25, 0.12],
        [0, 0.13],
      ],
      12,
    );
}
/** Un bâtiment plein, dans le parcours : pierre claire comme les prises, console dessous, griffoirs des deux côtés du passage. */
export function donjon(b: Place & { c: number }, z: number, { feux }: Eclairage) {
  const m = new Maille(),
    r = alea(b.graine),
    L = b.x1 - b.x0,
    H = b.y1 - b.y0,
    x = (b.x0 + b.x1) / 2,
    mur = "#d99c56",
    p = 1.3;
  // Le corps s'arrête sous la dalle du toit : deux dessus à la même hauteur se battraient à l'image et clignoteraient.
  const sous = 0.24;
  m.peindre(mur, { brille: 0.2 });
  m.boite(x, (b.y0 + b.y1 - sous) / 2, z - p, L / 2, (H - sous) / 2, p, 0.1);
  for (let k = 0, y = b.y0 + 0.5; y < b.y1 - 0.75; k++, y += 0.62)
    for (let i = 0; i < 4; i++) {
      if (r() < 0.45) continue;
      const l = L / 4,
        cx = b.x0 + (i + (k % 2 ? 0.5 : 0.75)) * l;
      if (cx > b.x1 - 0.5) continue;
      m.peindre(nuance(mur, 0.78 + r() * 0.4), { brille: 0.2 });
      m.boite(cx, y, z, l * 0.36, 0.2, 0.035, 0.05);
    }
  m.peindre("#c08a50", { brille: 0.25 });
  m.boite(x, b.y0 + 0.1, z - p + 0.06, L / 2 + 0.05, 0.13, p, 0.05);
  m.peindre("#9a6436", { brille: 0.25 });
  for (let i = 0; i < 4; i++) m.boite(x + (i / 3 - 0.5) * (L - 0.6), b.y0 - 0.12, z - 1.0, 0.13, 0.13, 0.9, 0.05);
  const fy = b.y0 + H * 0.5;
  fenetre(m, x, fy, z, 0.85, 1.3, { cadre: "#fff1cf", arc: true, lit: true, volet: null, fleurs: null }, r);
  feux.push({ x, y: fy + 0.65, z: z + 0.4, r: 1.9, c: [0.24, 0.14, 0.045], a: 0 });
  griffoir(m, b.c > 0 ? b.x1 + 0.02 : b.x0 - 0.02, b.y0 + 0.35, b.y1 - 0.75, 0);
  griffoir(m, b.c * 5.02, b.y0 - 0.9, b.y1 + 0.4, 0);
  return m;
}

// --- Les prises : leur dessus est en y = 0, le mur du fond en z = -1,6 ----------------------------
const corbeaux = (m: Maille, w: number, c: Couleur, y = -0.6) => {
  const n = Math.max(2, Math.round(w / 1.3));
  for (let i = 0; i < n; i++) {
    const x = (i / (n - 1) - 0.5) * (w - 0.7);
    m.peindre(c, { brille: 0.3 });
    m.boite(x, y + 0.12, -1.0, 0.12, 0.17, 0.62, 0.08);
    m.boite(x, y - 0.12, -1.25, 0.11, 0.2, 0.36, 0.09);
  }
};
export const PRISES: Record<Genre, (m: Maille, w: number, r: Tirage, v: number) => void> = {
  balcon(m, w, r, v) {
    m.peindre("#fff1cf", { brille: 0.4 });
    m.boite(0, -0.1, -0.4, w / 2, 0.1, 1.2, 0.07);
    m.peindre("#d9bd8c", { brille: 0.3 });
    m.boite(0, -0.27, -0.45, w / 2 - 0.12, 0.09, 1.02, 0.06);
    corbeaux(m, w, "#c9a878");
    // La rambarde passe derrière le Chat, jamais devant
    if (v % 3 !== 1) {
      m.peindre("#3d4a78", { brille: 0.7 });
      m.boite(0, 0.78, -1.18, w / 2 - 0.08, 0.035, 0.035, 0.02);
      for (let k = 0; k <= w / 0.28; k++) {
        const x = -w / 2 + 0.14 + k * 0.28;
        if (x < w / 2) m.boite(x, 0.38, -1.18, 0.018, 0.4, 0.018, 0);
      }
    }
    if (v % 4 < 2) pot(m, -w / 2 + 0.32, 0, -0.85, r, 1.1);
    if (v % 4 === 2) {
      pot(m, w / 2 - 0.35, 0, -0.85, r, 1.25);
      pot(m, w / 2 - 0.85, 0, -0.95, r, 0.8);
    }
  },
  tuile(m, w, r) {
    // Presque à plat : ce qu'on voit est exactement là où l'on se pose
    tuiles(m, 0, w, [-0.16, -1.5], [-0.24, 0.9], "#f0641e", r, 0.05);
    m.peindre(BOIS, { brille: 0.3 });
    m.boite(0, -0.36, 0.72, w / 2 - 0.02, 0.07, 0.08, 0.03);
    m.boite(0, -0.36, -0.4, w / 2 - 0.1, 0.05, 1.1, 0.04);
    for (const c of [-1, 1]) m.poser(c * (w / 2 - 0.35), -0.75, -0.75, { rx: -0.75 }, () => m.boite(0, 0, 0, 0.07, 0.07, 0.85, 0.03));
  },
  planche(m, w, r) {
    for (let i = 0; i < 3; i++) {
      m.peindre(nuance("#e2a961", 0.88 + r() * 0.2), { brille: 0.3 });
      m.boite((r() - 0.5) * 0.12, -0.08, -0.75 + i * 0.55, w / 2, 0.08, 0.255, 0.04, "");
    }
    m.peindre("#9a6436", { brille: 0.3 });
    for (const c of [-1, 1]) m.boite(c * (w / 2 - 0.3), -0.22, -0.2, 0.09, 0.07, 0.8, 0.03);
    m.peindre("#e8d3a0", { brille: 0.1 });
    for (const c of [-1, 1]) {
      const x = c * (w / 2 - 0.3);
      m.tube(
        [
          [x, -0.2, -0.9],
          [x + c * 0.02, 1.8, -1.05],
          [x, 3.4, -1.2],
        ],
        0.035,
        5,
      );
      m.boule(x, -0.33, -0.9, 0.09, 0.09, 0.09, 7);
    }
  },
  store(m, w) {
    const ray = (u: number) => (Math.floor(u * 9.99) % 2 ? "#fff4df" : "#e5383f"),
      f = (u: number, v: number): P3 => [(-0.5 + u) * w, 0.46 - 0.74 * v + 0.12 * Math.sin(v * Math.PI), -1.5 + 2.45 * v];
    m.peindre("#fff", { brille: 0.35 });
    for (let k = 0; k < 10; k++) {
      m.peindre(ray(k / 10 + 0.01), { brille: 0.35 });
      m.nappe((u, v) => f((k + u) / 10, v), 1, 7);
      const x0 = (-0.5 + k / 10) * w,
        x1 = x0 + w / 10;
      m.nappe(
        (u, v) => {
          const x = x0 + (x1 - x0) * u;
          return [x, -0.27 - v * (0.13 + 0.12 * Math.sin(u * Math.PI)), 0.96 + 0.02 * v];
        },
        6,
        2,
      );
    }
    m.peindre(FER, { brille: 0.7 });
    for (const c of [-1, 1])
      m.tube(
        [
          [c * (w / 2 - 0.03), -0.32, 0.92],
          [c * (w / 2 - 0.03), -0.75, -1.5],
        ],
        0.035,
        5,
      );
    m.tube(
      [
        [-w / 2, -0.28, 0.94],
        [w / 2, -0.28, 0.94],
      ],
      0.035,
      5,
    );
  },
  corde(m, w, r, v) {
    m.peindre("#fff3d2", { brille: 0.2 });
    const pts = [];
    for (let i = 0; i <= 14; i++) pts.push([(-0.5 + i / 14) * w, -0.045, 0]);
    m.tube(pts, 0.05, 6);
    for (const c of [-1, 1]) {
      m.peindre(BOIS, { brille: 0.4 });
      m.tube(
        [
          [(c * w) / 2, -0.35, -1.6],
          [(c * w) / 2, 0.04, 0.1],
        ],
        0.06,
        6,
      );
      m.peindre("#e0b04a", { brille: 0.7 });
      m.tour(
        (c * w) / 2,
        -0.12,
        0.0,
        [
          [0.02, 0],
          [0.13, 0.02],
          [0.08, 0.08],
          [0.13, 0.14],
          [0.02, 0.16],
        ],
        10,
      );
    }
    const couleurs = ["#f7f2ff", "#ffd76a", "#8fc3ea", "#f29aa8", "#f7f2ff", "#a9dcc0"],
      n = Math.round(w / 1.05);
    let k = v;
    for (let i = 0; i < n; i++) {
      const x = (-0.5 + (i + 0.5) / n) * (w - 0.3),
        c = couleurs[k++ % 6],
        genre = (v + i * 2) % 4,
        onde = (u: number, q: number) => Math.sin(u * 5 + x * 3) * 0.05 * (0.3 + q);
      m.peindre(c, { brille: 0.12, souple: 0.55 });
      if (genre === 0) {
        m.nappe((u, q) => [x + (u - 0.5) * 0.92, -0.07 - q * 1.25, onde(u, q)], 7, 5);
        m.peindre(nuance(c, 0.8), { souple: 0.55 });
        m.nappe((u, q) => [x + (u - 0.5) * 0.92, -1.14 - q * 0.06, onde(u, 0.9) + 0.012], 7, 1);
      } else if (genre === 1) {
        m.nappe((u, q) => [x + (u - 0.5) * (0.52 + 0.06 * q), -0.07 - q * 0.8, onde(u, q)], 6, 4);
        for (const s of [-1, 1]) m.nappe((u, q) => [x + s * (0.24 + u * 0.24), -0.07 - q * 0.26 - u * 0.2, onde(u, 0.4)], 3, 2);
      } else if (genre === 2) {
        for (const s of [-0.2, 0.2]) {
          m.nappe((u, q) => [x + s + (u - 0.5) * 0.2, -0.07 - q * 0.5, onde(u, q)], 3, 3);
          m.nappe((u, q) => [x + s + 0.02 + (u - 0.5) * 0.28, -0.55 - q * 0.14, onde(u, 1)], 3, 1);
        }
      } else {
        m.nappe((u, q) => [x + (u - 0.5) * 0.62, -0.07 - q * 0.26, onde(u, q)], 5, 2);
        for (const s of [-1, 1]) m.nappe((u, q) => [x + s * (0.17 + q * 0.03) + (u - 0.5) * 0.27, -0.3 - q * 0.72, onde(u, q)], 3, 4);
      }
      m.peindre("#e0a04a", { brille: 0.4 });
      for (const s of [-0.24, 0.24]) m.boite(x + s, -0.06, 0.02, 0.03, 0.09, 0.05, 0.015, "");
    }
  },
  fragile(m, w, r) {
    const n = 4;
    for (let i = 0; i < n; i++)
      m.poser((-0.5 + (i + 0.5) / n) * w, -0.09, -0.25, { rz: (r() - 0.5) * 0.1, ry: (r() - 0.5) * 0.12 }, () => {
        m.peindre(nuance("#a99bb8", 0.85 + r() * 0.25), { brille: 0.2 });
        m.boite(0, 0, 0, w / n / 2 - 0.025, 0.09, 0.95, 0.04, "");
        m.peindre("#3b3150");
        m.boite(0.02, 0.0, 0.952, 0.012, 0.08, 0.006, 0);
        m.poser(0.03, 0.03, 0.952, { rz: 0.8 }, () => m.boite(0, 0, 0, 0.01, 0.07, 0.006, 0));
      });
    m.peindre("#6f5a3a", { brille: 0.2 });
    m.boite(0, -0.24, -0.9, w / 2 - 0.2, 0.06, 0.08, 0.02, "");
  },
  panier(m, w) {
    m.peindre("#ffe2a6", { brille: 0.35 });
    m.boite(0, -0.07, 0, w / 2 + 0.06, 0.07, 0.72, 0.06, "");
    for (let i = 0; i < 3; i++) {
      m.peindre(i % 2 ? "#d99a4c" : "#c27f36", { brille: 0.3 });
      m.boite(0, -0.24 - i * 0.2, 0, w / 2 - 0.02 - i * 0.07, 0.1, 0.62 - i * 0.05, 0.08, "");
    }
    m.peindre("#e8d3a0", { brille: 0.1 });
    for (const c of [-1, 1])
      m.tube(
        [
          [c * (w / 2 - 0.05), -0.05, -0.55],
          [c * 0.12, 3.05, -0.75],
        ],
        0.035,
        5,
      );
    m.peindre(FER, { brille: 0.8 });
    m.boule(0, 3.12, -0.75, 0.2, 0.2, 0.09, 10);
  },
  cheminee(m, w, r) {
    PRISES.balcon(m, w, r, 1);
  },
  terrasse(m, w) {
    m.peindre("#fff1cf", { brille: 0.4 });
    m.boite(0, -0.1, -0.35, w / 2, 0.1, 1.32, 0.05);
    m.peindre("#d9bd8c", { brille: 0.3 });
    m.boite(0, -0.42, -0.35, w / 2 - 0.02, 0.24, 1.22, 0.04);
    // Une frise de carreaux peints
    const n = Math.round(w / 0.42);
    for (let i = 0; i < n; i++) {
      const x = (-0.5 + (i + 0.5) / n) * w;
      m.peindre(i % 2 ? "#f6efe0" : "#2f6fc0", { brille: 0.7 });
      m.boite(x, -0.42, 0.88, 0.185, 0.17, 0.025, 0.02);
      m.poser(x, -0.42, 0.91, { rz: Math.PI / 4 }, () => {
        m.peindre(i % 2 ? "#2f6fc0" : "#f2c14b", { brille: 0.7 });
        m.boite(0, 0, 0, 0.075, 0.075, 0.012, 0.01);
      });
    }
    corbeaux(m, w, "#c9a878", -0.9);
  },
  toit(m, w, r) {
    m.peindre("#fff1cf", { brille: 0.4 });
    m.boite(0, -0.1, -0.3, w / 2 + 0.06, 0.1, 1.22, 0.07);
    m.peindre("#d9bd8c");
    m.boite(0, -0.28, -0.3, w / 2 + 0.01, 0.09, 1.17, 0.05);
    pot(m, w / 2 - 0.4, 0, -0.95, r, 1.2);
  },
};

// --- Les petits habitants -------------------------------------------------------------------------
/** Un chat, le même en trois poses : assis, endormi, ou fantôme volant. */
export function chat(m: Maille, pose: "assis" | "dort" | "vole", corps: Couleur, clair: Couleur, braise = 0) {
  const p = { brille: 0.4, braise };
  const tete = (x: number, y: number, z: number, dort = false) => {
    m.peindre(corps, p);
    m.boule(x, y, z, 0.27, 0.225, 0.22, 14);
    for (const c of [-1, 1]) {
      m.poser(x + c * 0.155, y + 0.2, z, { rz: -c * 0.28 }, () => {
        m.peindre(corps, p);
        m.tour(
          0,
          -0.06,
          0,
          [
            [0.1, 0],
            [0.06, 0.11],
            [0.012, 0.19],
          ],
          8,
        );
        m.peindre("#f3a3a0", p);
        m.tour(
          0,
          -0.05,
          0.035,
          [
            [0.06, 0],
            [0.036, 0.08],
            [0.008, 0.14],
          ],
          6,
        );
      });
    }
    m.peindre(clair, p);
    for (const c of [-1, 1]) m.boule(x + c * 0.05, y - 0.065, z + 0.19, 0.07, 0.052, 0.045, 8);
    m.peindre("#e8868c", p);
    m.boule(x, y - 0.025, z + 0.235, 0.026, 0.018, 0.016, 6);
    m.peindre("#15121f", { brille: 1 });
    for (const c of [-1, 1]) {
      if (dort)
        m.tube(
          [
            [x + c * 0.15, y + 0.03, z + 0.19],
            [x + c * 0.105, y + 0.0, z + 0.215],
            [x + c * 0.06, y + 0.03, z + 0.22],
          ],
          0.011,
          4,
        );
      else {
        m.boule(x + c * 0.105, y + 0.03, z + 0.2, 0.034, 0.045, 0.02, 8);
        m.peindre("#fff", { braise: 0.3 });
        m.boule(x + c * 0.105 + 0.012, y + 0.05, z + 0.22, 0.011, 0.011, 0.008, 5);
        m.peindre("#15121f", { brille: 1 });
      }
    }
  };
  m.peindre(corps, p);
  if (pose === "assis") {
    m.boule(0, 0.3, 0, 0.22, 0.32, 0.2, 12);
    m.peindre(clair, p);
    m.boule(0, 0.28, 0.1, 0.13, 0.22, 0.12, 10);
    for (const c of [-1, 1]) m.boule(c * 0.1, 0.05, 0.16, 0.075, 0.06, 0.1, 8);
    m.peindre(corps, p);
    m.tube(
      [
        [0.16, 0.08, -0.05],
        [0.42, 0.08, 0.02],
        [0.5, 0.28, 0.05],
        [0.42, 0.44, 0.05],
      ],
      (u) => 0.06 - u * 0.015,
      7,
    );
    tete(0, 0.74, 0.03);
  }
  if (pose === "dort") {
    m.boule(0, 0.18, 0, 0.42, 0.2, 0.26, 12);
    m.tube(
      [
        [0.38, 0.1, 0.02],
        [0.5, 0.08, 0.2],
        [0.24, 0.07, 0.34],
        [-0.02, 0.07, 0.34],
      ],
      (u) => 0.065 - u * 0.02,
      7,
    );
    tete(-0.34, 0.22, 0.1, true);
  }
  if (pose === "vole") {
    m.boule(0, 0, 0, 0.44, 0.24, 0.26, 12);
    for (const x of [0.28, 0.12])
      for (const c of [-1, 1])
        m.tube(
          [
            [x, -0.1, c * 0.12],
            [x + 0.2, -0.28, c * 0.13],
          ],
          0.06,
          6,
        );
    m.tube(
      [
        [-0.38, 0.05, 0],
        [-0.62, 0.16, 0],
        [-0.72, 0.38, 0],
      ],
      (u) => 0.065 - u * 0.03,
      7,
    );
    tete(0.42, 0.2, 0.06);
    m.peindre("#ffe9a8", { braise: 1 });
    const a = [];
    for (let i = 0; i <= 16; i++) {
      const o = (i / 16) * Math.PI * 2;
      a.push([0.42 + Math.cos(o) * 0.2, 0.66 + Math.sin(o) * 0.03, 0.06 + Math.sin(o) * 0.2]);
    }
    m.tube(a, 0.022, 5);
  }
}
export function sardine(m: Maille) {
  m.peindre("#bfe6ff", { brille: 1, braise: 0.32 });
  m.boule(0, 0, 0, 0.27, 0.125, 0.09, 12);
  m.peindre("#5fa8e0", { brille: 1, braise: 0.25 });
  m.boule(-0.01, 0.045, 0, 0.255, 0.1, 0.094, 12);
  m.peindre("#8fd0ff", { brille: 0.8, braise: 0.3 });
  for (const c of [-1, 1]) m.poser(-0.3, c * 0.06, 0, { rz: c * -0.6 }, () => m.boule(0, 0, 0, 0.12, 0.05, 0.03, 8));
  m.peindre("#fff", { braise: 0.4 });
  m.boule(0.16, 0.025, 0.075, 0.035, 0.035, 0.02, 8);
  m.peindre("#10152a");
  m.boule(0.17, 0.025, 0.092, 0.017, 0.017, 0.012, 6);
}
export function savate(m: Maille) {
  m.peindre("#c9a27a", { brille: 0.2 });
  m.boite(0, 0, 0, 0.36, 0.045, 0.14, 0.045, "");
  m.peindre("#d64f86", { brille: 0.3 });
  m.boule(0.13, 0.07, 0, 0.2, 0.13, 0.16, 10);
  m.peindre("#ffe28a", { brille: 0.4 });
  m.boule(0.2, 0.2, 0, 0.07, 0.07, 0.07, 8);
}
export function pigeon(m: Maille, vole = false) {
  m.peindre("#8d95b8", { brille: 0.35 });
  m.boule(0, 0.17, 0, 0.21, 0.15, 0.14, 10);
  m.boule(0.17, 0.33, 0, 0.095, 0.1, 0.09, 8);
  m.peindre("#5f8f86", { brille: 0.7 });
  m.boule(0.13, 0.25, 0, 0.1, 0.09, 0.095, 8);
  m.peindre("#f0a24a");
  m.boule(0.27, 0.32, 0, 0.05, 0.022, 0.022, 6);
  m.peindre("#14121e");
  m.boule(0.2, 0.35, 0.075, 0.017, 0.017, 0.012, 5);
  m.peindre("#6b7298", { brille: 0.3 });
  if (vole) for (const c of [-1, 1]) m.poser(-0.02, 0.24, c * 0.1, { rx: c * -0.6 }, () => m.boule(0, 0.0, c * 0.2, 0.13, 0.025, 0.24, 8));
  else m.boule(-0.05, 0.19, 0.09, 0.17, 0.095, 0.06, 8);
  m.poser(-0.24, 0.16, 0, { rz: 0.25 }, () => m.boite(0, 0, 0, 0.12, 0.02, 0.07, 0.015, ""));
}
/** La fenêtre du voisin réveillé : éteinte ou allumée selon la braise donnée par la scène. */
export function fenetreVoisin(m: Maille) {
  m.peindre("#f3dcae", { brille: 0.3 });
  prisme(m, arcade(0, -0.12, 1.94, 2.38, 12), 0, 0.14);
  m.peindre("#ffc65e", { braise: 0.8 });
  prisme(m, arcade(0, 0, 1.6, 2.1, 12), 0.05, 0.16);
  m.peindre("#f3dcae", { brille: 0.4 });
  m.boite(0, -0.1, 0.42, 1.08, 0.09, 0.46, 0.06);
  for (const c of [-1, 1]) {
    m.peindre("#c24d3f", { brille: 0.4 });
    m.boite(c * 1.22, 0.92, 0.1, 0.36, 0.95, 0.05, 0.04);
    m.peindre("#8f342c");
    for (let k = 0; k < 7; k++) m.boite(c * 1.22, 0.2 + k * 0.24, 0.155, 0.28, 0.04, 0.015, 0);
  }
}
export function porte(m: Maille) {
  m.peindre("#f3dcae", { brille: 0.3 });
  prisme(m, arcade(0, 0, 2.5, 3.1, 14), 0, 0.2);
  m.peindre("#ffb85a", { braise: 0.3 });
  prisme(m, arcade(0, 0, 2.05, 2.8, 14), 0.05, 0.22);
  for (const c of [-1, 1]) {
    m.peindre("#2f7f8c", { brille: 0.4 });
    m.poser(c * 1.05, 0, 0.2, { ry: c * -0.35 }, () => {
      m.boite(c * 0.42, 1.2, 0, 0.42, 1.2, 0.05, 0.04);
      m.peindre("#205a66");
      m.boite(c * 0.42, 1.7, 0.05, 0.28, 0.42, 0.02, 0.02);
      m.boite(c * 0.42, 0.65, 0.05, 0.28, 0.42, 0.02, 0.02);
    });
  }
}
export function souche(m: Maille, r: Tirage) {
  // Une vraie cheminée de brique, avec ses deux mitres
  for (let j = 0; j < 5; j++)
    for (let i = 0; i < 4; i++) {
      m.peindre(nuance("#c8553a", 0.8 + r() * 0.35), { brille: 0.25 });
      m.boite(-0.45 + i * 0.3 + (j % 2) * 0.0, 0.1 + j * 0.2, -0.95, 0.145, 0.092, 0.3, 0.025);
    }
  m.peindre("#f3dcae", { brille: 0.3 });
  m.boite(0, 1.08, -0.95, 0.7, 0.07, 0.38, 0.04);
  m.peindre("#e58a55", { brille: 0.4 });
  for (const x of [-0.28, 0.28])
    m.tour(
      x,
      1.12,
      -0.95,
      [
        [0.17, 0],
        [0.14, 0.12],
        [0.13, 0.34],
        [0.18, 0.36],
        [0.18, 0.42],
        [0.1, 0.42],
      ],
      12,
    );
  m.peindre("#ff9a4a", { braise: 0.9 });
  for (const x of [-0.28, 0.28])
    m.tour(
      x,
      1.5,
      -0.95,
      [
        [0.1, 0],
        [0.0, 0.01],
      ],
      10,
    );
}
export function fanions(m: Maille, w: number) {
  const c = ["#e5383f", "#ffd76a", "#f7f2ff", "#57b6c9"],
    n = Math.round(w / 0.55),
    y = (u: number) => -Math.sin(u * Math.PI) * 0.5,
    pts = [];
  for (let i = 0; i <= 16; i++) pts.push([(i / 16 - 0.5) * w, y(i / 16), 0]);
  m.peindre("#fff3d2");
  m.tube(pts, 0.02, 4);
  for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n;
    m.peindre(c[i % 4], { brille: 0.2, souple: 0.5, braise: 0.12 });
    m.nappe((a, b) => [(u - 0.5) * w + (a - 0.5) * 0.34 * (1 - b), y(u) - b * 0.42, 0.01], 2, 3);
  }
}
