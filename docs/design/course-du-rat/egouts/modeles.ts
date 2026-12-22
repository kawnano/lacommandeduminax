/**
 * Les modèles de la maquette des égouts (course du rat) : le tunnel, le geyser de la remontée, les obstacles louches,
 * les bus, la plaque ouverte et les bonus. Matière jouet des figurines : boîtes arrondies, pièces tournées, couleurs franches.
 * Ce qui sera gardé rejoindra src/components/jeux/decor3d/ (modèles communs à tous les jeux).
 */
import { Maillage, hex, melange, type Couleur, type Vec3 } from "../../../../src/components/jeux/decor3d/maillage";

export { hex };

export const TUNNEL = 12,
  TOIT = 1.8, // le toit des bus, où l'on court
  BUS = 7,
  RAMPE = 4;

export const C = {
  blanc: hex("#f7f4ec"),
  creme: hex("#efe4cc"),
  rouge: hex("#d63a2a"),
  jaune: hex("#f2c230"),
  orange: hex("#ec8a2a"),
  noir: hex("#1d2733"),
  brique: hex("#c9744f"),
  brique2: hex("#b8623f"),
  pierre: hex("#a79c8a"),
  eau: hex("#5fc2b4"),
  rouille: hex("#8a4f33"),
  lampe: hex("#ffd98a"),
  verre: hex("#3a6184"),
  gris: hex("#8d98a0"),
  chrome: hex("#dfe4e8"),
  vert: hex("#2f9e6e"),
  or: hex("#e8b23a"),
  kraft: hex("#c99a5b"),
  peau: hex("#d9a57a"),
};
type Axes = readonly [Vec3, Vec3, Vec3];
export const rond = (r: number, n = 16, cx = 0, cy = 0) => Array.from({ length: n }, (_, i) => [cx + r * Math.cos((i / n) * Math.PI * 2), cy + r * Math.sin((i / n) * Math.PI * 2)] as const);
/** Tourné autour de la verticale. */
const lacet = (a: number): Axes => [
  [Math.cos(a), 0, -Math.sin(a)],
  [0, 1, 0],
  [Math.sin(a), 0, Math.cos(a)],
];
/** Penché sur le côté (autour de l'axe du couloir). */
const roulis = (a: number): Axes => [
  [Math.cos(a), Math.sin(a), 0],
  [-Math.sin(a), Math.cos(a), 0],
  [0, 0, 1],
];
/** Penché vers l'avant ou l'arrière. */
const tangage = (a: number): Axes => [
  [1, 0, 0],
  [0, Math.cos(a), Math.sin(a)],
  [0, -Math.sin(a), Math.cos(a)],
];
/** Pour une pièce tournée couchée face au joueur (son axe vers la caméra). */
const FACE: Axes = [
  [1, 0, 0],
  [0, 0, -1],
  [0, 1, 0],
];
/** Pour une pièce tournée couchée en travers du couloir (son axe selon x). */
const TRAVERS: Axes = [
  [0, 1, 0],
  [1, 0, 0],
  [0, 0, 1],
];
const norme = (v: Vec3): Vec3 => {
  const l = Math.hypot(v[0], v[1], v[2]) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};
const croix = (a: Vec3, b: Vec3): Vec3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** Un bâton arrondi de a à b (bras, pied de table, manette). */
function baton(m: Maillage, a: Vec3, b: Vec3, r: number, couleur: Couleur, g = 0.4) {
  const d: Vec3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const l = Math.hypot(d[0], d[1], d[2]);
  const y = norme(d);
  const x = norme(Math.abs(y[2]) > 0.9 ? croix(y, [1, 0, 0]) : croix(y, [0, 0, 1]));
  const z = croix(x, y);
  m.boite([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], [r, l / 2 + r * 0.6, r], couleur, r * 0.95, { axes: [x, y, z], g });
}
/** Un pan à la verticale entre deux points du sol (x, z), de y0 à y1 ; sa face avant regarde le joueur. */
function pan(m: Maillage, p: readonly [number, number], q: readonly [number, number], y0: number, y1: number, e: number, couleur: Couleur) {
  const [g, d] = p[0] <= q[0] ? [p, q] : [q, p];
  const x = norme([d[0] - g[0], 0, d[1] - g[1]]);
  const y: Vec3 = [0, 1, 0];
  const z = croix(x, y);
  const l = Math.hypot(d[0] - g[0], d[1] - g[1]);
  m.boite([(g[0] + d[0]) / 2, (y0 + y1) / 2, (g[1] + d[1]) / 2], [l / 2, (y1 - y0) / 2, e], couleur, Math.min(0.03, e), { axes: [x, y, z] });
  /** Un point posé sur la face avant du pan : u le long (de -l/2 à l/2), v en hauteur depuis le milieu. */
  return {
    axes: [x, y, z] as Axes,
    sur: (u: number, v: number, avance: number): Vec3 => [(g[0] + d[0]) / 2 + x[0] * u - z[0] * (e + avance), (y0 + y1) / 2 + v, (g[1] + d[1]) / 2 + x[2] * u - z[2] * (e + avance)],
  };
}

/** Un morceau de tunnel de 12 : sol de pierre, rigoles, murs et voûte en briques, arcs clairs, tuyaux, lampes. */
export function tunnel(): Maillage {
  const m = new Maillage();
  const L = TUNNEL,
    X = 2.45,
    BAS = 1.6,
    RV = X; // voûte en plein cintre posée sur les murs
  // le sol en dalles, deux rigoles d'eau entre les couloirs
  for (let i = 0; i < 8; i++) m.boite([0, -0.05, i * 1.5 + 0.75], [X, 0.05, 0.74], i % 2 ? C.pierre : melange(C.pierre, C.blanc, 0.12), 0.02);
  for (const x of [-0.65, 0.65]) m.boite([x, 0.004, L / 2], [0.11, 0.006, L / 2], C.eau, 0.004, { g: 0.95 });
  // les murs et la voûte, en bandes de briques
  for (const s of [-1, 1]) {
    for (let k = 0; k < 4; k++) m.boite([s * (X + 0.1), k * 0.4 + 0.2, L / 2], [0.1, 0.2, L / 2], k % 2 ? C.brique : C.brique2, 0.01);
    m.boite([s * (X - 0.12), 0.12, L / 2], [0.12, 0.12, L / 2], melange(C.pierre, C.noir, 0.15), 0.03);
  }
  const n = 12;
  const arc = (rayon: number, z: number, dz: number, couleur: (i: number) => readonly [number, number, number], r: number) => {
    for (let i = 0; i < n; i++) {
      const a0 = (i / n) * Math.PI,
        a1 = ((i + 1) / n) * Math.PI,
        am = (a0 + a1) / 2;
      const c = 2 * rayon * Math.sin((a1 - a0) / 2);
      m.boite([Math.cos(am) * rayon, BAS + Math.sin(am) * rayon, z], [0.1, c / 2 + 0.015, dz], couleur(i), r, { axes: roulis(am) });
    }
  };
  arc(RV + 0.1, L / 2, L / 2, (i) => (i % 2 ? C.brique : C.brique2), 0.01);
  // les arcs de pierre claire, deux par morceau : ils défilent et donnent la vitesse
  for (const z of [0.2, 6.2]) {
    for (const s of [-1, 1]) m.boite([s * (X - 0.02), BAS / 2, z], [0.1, BAS / 2, 0.18], C.creme, 0.03);
    arc(RV - 0.02, z, 0.18, () => C.creme, 0.03);
  }
  // les tuyaux le long des murs (rouge, jaune) et au plafond (vert d'eau), avec leurs colliers
  for (const [x, y, r, coul] of [
    [X - 0.2, 1.25, 0.13, C.rouge],
    [-X + 0.18, 0.8, 0.1, C.jaune],
    [0.9, BAS + RV - 0.3, 0.12, hex("#5aa9a0")],
  ] as const) {
    m.prisme(rond(r, 14, x, y), 0, L, coul, coul, { g: 0.6 });
    const sombre = melange(coul, C.noir, 0.35);
    for (const z of [3, 9]) m.prisme(rond(r + 0.025, 14, x, y), z - 0.05, z + 0.05, sombre, sombre, { g: 0.4 });
  }
  // les lampes grillagées, une à gauche, une à droite
  for (const [s, z] of [
    [-1, 3],
    [1, 9],
  ] as const) {
    m.boite([s * (X - 0.08), 1.95, z], [0.08, 0.05, 0.08], C.noir, 0.02);
    m.boule([s * (X - 0.22), 1.86, z], 0.12, C.lampe, { g: 0.6, lum: 1 });
    for (const dz of [-0.13, 0.13]) m.boite([s * (X - 0.22), 1.86, z + dz], [0.13, 0.13, 0.008], C.noir, 0.004);
  }
  return m;
}

/** Le geyser de la remontée : trois grilles au sol d'où jaillissent des colonnes d'eau, un rond de lumière au-dessus de chacune. */
export function geyser(phase: number): Maillage {
  const m = new Maillage();
  m.boite([0, 2.2, 2.6], [2.6, 2.6, 0.3], C.brique2, 0.02); // le mur du fond
  for (const x of [-1.3, 0, 1.3]) {
    m.tour([[0, 0], [0.42, 0], [0.42, 0.04], [0, 0.04]], [x, 0, 0.3], C.rouille, { g: 0.5 }, 24);
    for (const dz of [-0.24, -0.08, 0.08, 0.24]) m.boite([x, 0.045, 0.3 + dz], [Math.sqrt(0.38 ** 2 - dz * dz), 0.012, 0.03], melange(C.rouille, C.noir, 0.3), 0.01);
    // la colonne d'eau, qui ondule (deux phases qui alternent)
    const prof: [number, number][] = [[0, 0.02]];
    for (let k = 0; k <= 12; k++) prof.push([0.2 + 0.035 * Math.sin(k * 1.3 + phase * Math.PI + x), 0.04 + k * 0.33]);
    prof.push([0, 4.05]);
    m.tour(prof, [x, 0, 0.3], hex("#7fe0d2"), { g: 0.95, lum: 1.55 }, 18);
    // l'écume au pied et en haut
    for (let i = 0; i < 9; i++) {
      const a = (i / 9) * Math.PI * 2 + phase;
      m.boule([x + Math.cos(a) * 0.3, 0.1, 0.3 + Math.sin(a) * 0.3], 0.08 + 0.03 * ((i + phase * 3) % 2), C.blanc, { g: 0.6, lum: 1.25 }, 2);
    }
    // le rond de la plaque, là-haut, plein de jour
    m.tour([[0, 0], [0.5, 0], [0.5, 0.02], [0, 0.02]], [x, 4.0, 0.3], hex("#fff3cf"), { lum: 2 }, 24);
  }
  return m;
}

/** Le bonneteau, à sauter : une table pliante au tapis vert, trois gobelets (l'un soulevé sur la bille), mises et jetons. */
export function bonneteau(): Maillage {
  const m = new Maillage();
  const bois = hex("#6e4329"),
    tapis = hex("#2f8a5a");
  for (const x of [-0.4, 0.4]) for (const s of [-1, 1]) m.boite([x, 0.25, 0.32], [0.018, 0.27, 0.018], C.chrome, 0.015, { axes: tangage(s * 0.55), g: 0.85 });
  m.boite([0, 0.5, 0.32], [0.5, 0.03, 0.3], bois, 0.025);
  m.boite([0, 0.532, 0.32], [0.45, 0.004, 0.26], tapis, 0.003, { g: 0.1 });
  for (const z of [0.055, 0.585]) m.boite([0, 0.535, z], [0.46, 0.005, 0.01], C.or, 0.004, { g: 0.9 });
  // la jupe du tapis devant, et ses pompons dorés
  m.boite([0, 0.41, 0.015], [0.5, 0.1, 0.008], tapis, 0.008, { g: 0.1 });
  for (let i = 0; i < 10; i++) m.boule([-0.45 + i * 0.1, 0.305, 0.012], 0.022, C.or, { g: 0.9 }, 2);
  // les trois gobelets
  const gobelet: [number, number][] = [[0.1, 0], [0.1, 0], [0.096, 0.025], [0.08, 0.15], [0.07, 0.165], [0.07, 0.165], [0, 0.168]];
  for (const x of [-0.27, 0.27]) {
    m.tour(gobelet, [x, 0.536, 0.36], C.rouge, { g: 0.7 }, 18);
    m.tour([[0.103, 0.014], [0.1, 0.036]], [x, 0.536, 0.36], C.blanc, { g: 0.6 }, 18);
  }
  m.tour(gobelet, [-0.02, 0.63, 0.34], C.rouge, { g: 0.7, axes: roulis(-0.35) }, 18);
  m.tour([[0.103, 0.014], [0.1, 0.036]], [-0.02, 0.63, 0.34], C.blanc, { g: 0.6, axes: roulis(-0.35) }, 18);
  m.boule([0.03, 0.57, 0.34], 0.035, C.blanc, { g: 0.9, lum: 0.3 });
  // la mise : un éventail de billets, et des piles de jetons
  for (let i = 0; i < 4; i++) m.boite([-0.3 + i * 0.025, 0.54 + i * 0.003, 0.13], [0.1, 0.003, 0.045], hex("#7cc48e"), 0.003, { axes: lacet(-0.35 + i * 0.22) });
  for (const [x, z, n] of [[0.3, 0.14, 5], [0.38, 0.2, 3]] as const)
    for (let i = 0; i < n; i++) m.tour([[0, 0], [0.04, 0], [0.04, 0.016], [0, 0.016]], [x, 0.536 + i * 0.017, z], i % 2 ? C.blanc : i % 3 ? C.noir : C.rouge, { g: 0.6 }, 14);
  return m;
}

/** L'écran de crypto, à glisser dessous : sur deux pieds, la courbe monte, monte, puis s'effondre ; un bandeau de cours dessous. */
export function crypto(): Maillage {
  const m = new Maillage();
  for (const x of [-0.62, 0.62]) {
    m.tour([[0, 0], [0.14, 0], [0.14, 0.025], [0.05, 0.06], [0, 0.06]], [x, 0, 0.12], hex("#2b3038"), { g: 0.7 }, 20);
    m.tour([[0.028, 0.05], [0.028, 1.62], [0, 1.64]], [x, 0, 0.12], C.chrome, { g: 0.9 }, 12);
  }
  m.boite([0, 1.36, 0.12], [0.66, 0.3, 0.045], hex("#20242a"), 0.05, { g: 0.8 });
  m.boite([0, 1.37, 0.072], [0.6, 0.25, 0.003], hex("#0b1620"), 0.01, { lum: 1.5 });
  for (let k = 0; k < 4; k++) m.boite([0, 1.2 + k * 0.11, 0.067], [0.58, 0.0025, 0.002], hex("#1d4055"), 0, { lum: 2 });
  // les bougies, avec leurs mèches : ça monte…
  const vert = hex("#3fd17a"),
    rouge = hex("#ff4a3a");
  const bougies: [number, number][] = [[0.0, 0.07], [0.04, 0.09], [0.08, 0.06], [0.1, 0.12], [0.18, 0.08], [0.22, 0.13], [0.3, 0.1]];
  bougies.forEach(([bas, h], i) => {
    const x = -0.5 + i * 0.11,
      y = 1.16 + bas;
    m.boite([x, y + h / 2, 0.063], [0.032, h / 2, 0.004], vert, 0.006, { lum: 2 });
    m.boite([x, y + h / 2, 0.064], [0.005, h / 2 + 0.025, 0.002], vert, 0, { lum: 2 });
  });
  // …et la grande rouge qui s'effondre
  m.boite([0.32, 1.38, 0.063], [0.04, 0.2, 0.004], rouge, 0.006, { lum: 2 });
  m.boite([0.32, 1.38, 0.064], [0.005, 0.23, 0.002], rouge, 0, { lum: 2 });
  m.boite([0.44, 1.2, 0.063], [0.035, 0.035, 0.004], rouge, 0.006, { lum: 2 });
  // le bandeau des cours
  m.boite([0, 1.0, 0.11], [0.52, 0.04, 0.03], hex("#15181c"), 0.02);
  for (let i = 0; i < 10; i++) m.boite([-0.45 + i * 0.1, 1.0, 0.078], [0.028, 0.01, 0.002], i % 3 ? vert : rouge, 0.003, { lum: 2 });
  return m;
}
/** La pièce de crypto qui tourne au-dessus de l'écran (dessinée à part pour tourner). */
export function piece(): Maillage {
  const m = new Maillage();
  m.tour([[0, -0.03], [0.15, -0.03], [0.17, -0.015], [0.17, 0.015], [0.15, 0.03], [0, 0.03]], [0, 0, 0], C.or, { g: 0.9, lum: 1.35, axes: FACE }, 28);
  for (const s of [-1, 1]) {
    const z = s * 0.031;
    const h = -s * 0.008;
    m.tour([[0.105, 0], [0.105, h], [0.08, h], [0.08, 0]], [0, 0, z], hex("#fff0b0"), { g: 0.9, lum: 1.5, axes: FACE }, 6);
    m.boite([0, 0, z], [0.022, 0.06, 0.006], hex("#fff0b0"), 0.006, { lum: 1.5 });
  }
  return m;
}

/** Le vendeur à l'imperméable, à éviter : il tient son imperméable ouvert, la doublure pleine de montres en or. */
export function vendeur(): Maillage {
  const m = new Maillage();
  const beige = hex("#c9a676"),
    beigeF = melange(beige, C.noir, 0.18),
    doublure = hex("#9b2335"),
    velours = hex("#5b3f7a"),
    pantalon = hex("#2b2f38"),
    cuir = hex("#4a2e20");
  for (const s of [-1, 1]) {
    m.boite([s * 0.1, 0.06, 0.25], [0.08, 0.06, 0.13], cuir, 0.05, { g: 0.85 });
    m.boite([s * 0.1, 0.44, 0.3], [0.072, 0.34, 0.075], pantalon, 0.05);
  }
  m.boite([0, 1.0, 0.3], [0.2, 0.33, 0.13], velours, 0.1, { g: 0.35 });
  m.boite([0, 1.0, 0.41], [0.25, 0.4, 0.07], beige, 0.07);
  m.boite([0, 1.3, 0.33], [0.29, 0.09, 0.14], beige, 0.08);
  m.boite([0, 0.68, 0.33], [0.2, 0.025, 0.12], beigeF, 0.02); // la ceinture
  for (let i = 0; i < 9; i++) {
    const a = (i / 8) * Math.PI;
    m.boule([Math.cos(a) * 0.11, 1.33 - Math.sin(a) * 0.16, 0.17], 0.017, C.or, { g: 0.9, lum: 1.4 }, 2);
  }
  // les deux pans ouverts, tenus à bout de bras
  for (const s of [-1, 1]) {
    const p = pan(m, [s * 0.2, 0.24], [s * 0.64, 0.04], 0.46, 1.32, 0.022, beige);
    const l = Math.hypot(0.44, 0.2);
    m.boite(p.sur(0, 0, 0.002), [l / 2 - 0.03, 0.4, 0.003], doublure, 0.01, { axes: p.axes });
    for (let r = 0; r < 4; r++)
      for (let k = 0; k < 2; k++) {
        const u = (k - 0.5) * 0.18,
          v = 0.27 - r * 0.18;
        m.boite(p.sur(u, v, 0.006), [0.012, 0.065, 0.003], C.or, 0.005, { axes: p.axes, lum: 1.3 });
        m.tour([[0, 0], [0.045, 0], [0.048, 0.012], [0.04, 0.02], [0, 0.02]], p.sur(u, v, 0.006), C.or, { g: 0.95, lum: 1.35, axes: [p.axes[0], [-p.axes[2][0], 0, -p.axes[2][2]], p.axes[1]] }, 16);
        m.boite(p.sur(u, v, 0.028), [0.03, 0.03, 0.002], C.blanc, 0.028, { axes: p.axes });
        m.boite(p.sur(u + 0.008, v + 0.01, 0.031), [0.004, 0.02, 0.001], C.noir, 0, { axes: p.axes });
      }
    // le bras qui tient le pan
    baton(m, [s * 0.27, 1.3, 0.33], [s * 0.5, 1.12, 0.2], 0.065, beige);
    baton(m, [s * 0.5, 1.12, 0.2], [s * 0.62, 1.12, 0.05], 0.058, beige);
    m.boule([s * 0.63, 1.1, 0.03], 0.055, C.peau, { g: 0.4 }, 2);
  }
  // la tête : col relevé, lunettes noires, moustache, chapeau
  m.boite([0, 1.42, 0.31], [0.07, 0.06, 0.07], C.peau, 0.05);
  for (const s of [-1, 1]) m.boite([s * 0.13, 1.47, 0.3], [0.045, 0.11, 0.11], beige, 0.03, { axes: roulis(-s * 0.25) });
  m.boule([0, 1.6, 0.3], 0.175, C.peau, { g: 0.45 }, 4);
  for (const s of [-1, 1]) m.boite([s * 0.068, 1.63, 0.142], [0.058, 0.038, 0.012], hex("#111418"), 0.03, { g: 0.98 });
  m.boite([0, 1.645, 0.14], [0.02, 0.008, 0.008], hex("#111418"), 0.004);
  m.boite([0, 1.555, 0.135], [0.07, 0.014, 0.012], hex("#3b2a22"), 0.012, { axes: roulis(0.06) });
  m.boite([0.03, 1.515, 0.142], [0.035, 0.006, 0.006], hex("#7a3b2e"), 0.005, { axes: roulis(0.18) });
  const fedora = hex("#3a3a42");
  m.tour([[0, 0], [0.31, 0], [0.315, 0.012], [0.29, 0.022], [0, 0.022]], [0, 1.74, 0.3], fedora, { g: 0.3, axes: tangage(-0.08) }, 28);
  m.tour([[0.175, 0], [0.17, 0.12], [0.13, 0.16], [0.06, 0.145], [0, 0.155]], [0, 1.75, 0.3], fedora, { g: 0.3, axes: tangage(-0.08) }, 24);
  m.tour([[0.178, 0.005], [0.174, 0.045]], [0, 1.75, 0.3], C.rouge, { g: 0.5, axes: tangage(-0.08) }, 24);
  return m;
}

/** La machine à sous, à éviter : dôme, trois rouleaux (cerise, sept, cloche), manette, plateau de pièces ; ampoules qui clignotent. */
export function machine(allumees: 0 | 1): Maillage {
  const m = new Maillage();
  const rouge = C.rouge,
    fonce = melange(C.rouge, C.noir, 0.38);
  m.boite([0, 0.2, 0.42], [0.47, 0.2, 0.36], fonce, 0.06);
  m.boite([0, 0.95, 0.42], [0.42, 0.56, 0.3], rouge, 0.08, { g: 0.7 });
  const dome = Array.from({ length: 17 }, (_, i) => [0.42 * Math.cos((i / 16) * Math.PI), 1.5 + 0.24 * Math.sin((i / 16) * Math.PI)] as const);
  m.prisme(dome, 0.14, 0.7, rouge, rouge, { g: 0.7 });
  for (const x of [-0.43, 0.43]) m.boite([x, 0.95, 0.12], [0.02, 0.56, 0.02], C.chrome, 0.015, { g: 0.95 });
  m.boite([0, 1.505, 0.125], [0.42, 0.018, 0.02], C.chrome, 0.012, { g: 0.95 });
  // les ampoules sur l'arrondi du dôme
  for (let i = 0; i <= 10; i++) {
    const a = (i / 10) * Math.PI,
      on = (i + allumees) % 2 === 0;
    m.boule([0.4 * Math.cos(a), 1.5 + 0.23 * Math.sin(a), 0.125], 0.03, on ? hex("#ffe27a") : hex("#8a6a3a"), { g: 0.9, lum: on ? 2 : 0 }, 2);
  }
  m.tour([[0, 0], [0.1, 0], [0.11, 0.04], [0.09, 0.14], [0.05, 0.19], [0, 0.2]], [0, 1.73, 0.42], allumees ? hex("#ffb23a") : hex("#ff7a2a"), { g: 0.9, lum: 2 }, 18);
  // le fronton doré
  m.boite([0, 1.36, 0.125], [0.34, 0.07, 0.012], C.or, 0.03, { g: 0.9, lum: 1.25 });
  for (const x of [-0.2, 0, 0.2]) for (const a of [0, Math.PI / 4]) m.boite([x, 1.36, 0.11], [0.032, 0.032, 0.006], rouge, 0.004, { axes: roulis(a) });
  // les rouleaux, dans leur cadre
  const yR = 1.08;
  for (const [x, w] of [[0, 0.37], [-0.37, 0.015], [0.37, 0.015], [-0.123, 0.012], [0.123, 0.012]] as const) {
    if (w > 0.3) {
      m.boite([0, yR + 0.2, 0.115], [w, 0.02, 0.02], C.chrome, 0.01, { g: 0.95 });
      m.boite([0, yR - 0.2, 0.115], [w, 0.02, 0.02], C.chrome, 0.01, { g: 0.95 });
    } else m.boite([x, yR, 0.115], [w, 0.2, 0.02], C.chrome, 0.008, { g: 0.95 });
  }
  m.boite([0, yR, 0.3], [0.36, 0.19, 0.16], hex("#1d2733"), 0.02);
  for (const x of [-0.245, 0, 0.245]) m.tour([[0, -0.1], [0.2, -0.1], [0.2, 0.1], [0, 0.1]], [x, yR, 0.31], C.blanc, { g: 0.5, lum: 0.35, axes: TRAVERS }, 24);
  // cerise
  for (const d of [-0.035, 0.035]) m.boule([-0.245 + d, yR - 0.03, 0.108], 0.034, rouge, { g: 0.9 }, 2);
  baton(m, [-0.28, yR + 0.0, 0.1], [-0.25, yR + 0.08, 0.1], 0.007, C.vert);
  baton(m, [-0.21, yR + 0.0, 0.1], [-0.25, yR + 0.08, 0.1], 0.007, C.vert);
  m.boite([-0.235, yR + 0.085, 0.1], [0.025, 0.01, 0.004], C.vert, 0.008, { axes: roulis(-0.4) });
  // sept
  m.boite([0, yR + 0.07, 0.105], [0.055, 0.016, 0.006], rouge, 0.006);
  baton(m, [0.045, yR + 0.07, 0.105], [-0.015, yR - 0.08, 0.105], 0.017, rouge);
  // cloche
  m.tour([[0.055, -0.05], [0.05, -0.04], [0.04, 0.0], [0.03, 0.04], [0.015, 0.055], [0, 0.058]], [0.245, yR, 0.11], C.or, { g: 0.9, lum: 1.2 }, 16);
  m.boule([0.245, yR - 0.06, 0.11], 0.014, C.or, { g: 0.9 }, 2);
  // la fente, le plateau et les pièces gagnées
  m.boite([0, 0.78, 0.115], [0.06, 0.012, 0.006], C.noir, 0.004);
  m.boite([0, 0.5, 0.05], [0.3, 0.035, 0.08], C.chrome, 0.03, { g: 0.95 });
  for (const [x, z, y] of [[-0.15, 0.03, 0], [-0.05, 0.06, 0], [0.08, 0.02, 0], [0.18, 0.05, 0], [0.0, 0.04, 0.012], [0.12, 0.05, 0.012]] as const)
    m.tour([[0, 0], [0.04, 0], [0.04, 0.01], [0, 0.01]], [x, 0.537 + y, z], C.or, { g: 0.9, lum: 1.25 }, 14);
  // la manette
  m.boite([0.47, 0.95, 0.42], [0.05, 0.09, 0.07], C.chrome, 0.03, { g: 0.95 });
  baton(m, [0.5, 0.97, 0.42], [0.56, 1.45, 0.32], 0.018, C.chrome, 0.95);
  m.boule([0.565, 1.48, 0.315], 0.07, rouge, { g: 0.95 }, 3);
  return m;
}

/** La plaque arrachée dans la rue, d'où le rat ressort : le trou, sans flèches. */
export function bouche(): Maillage {
  const m = new Maillage();
  m.prisme(rond(0.52, 24), 0, 0.025, hex("#59636a"), hex("#6d777e"), { g: 0.4 }, "y");
  m.prisme(rond(0.43, 24), 0.025, 0.03, hex("#101315"), hex("#101315"), {}, "y");
  m.prisme(rond(0.3, 24), 0.03, 0.034, hex("#2f8a80"), hex("#3fa596"), { g: 0.8, lum: 0.6 }, "y");
  return m;
}
/** Le couvercle, qui saute en l'air quand le rat ressort ; `a` : son basculement (on en prépare plusieurs pour le faire tourner). */
export function couvercle(a = 0): Maillage {
  const m = new Maillage();
  const ax = tangage(a);
  const t = (v: Vec3): Vec3 => [ax[0][0] * v[0] + ax[1][0] * v[1] + ax[2][0] * v[2], ax[0][1] * v[0] + ax[1][1] * v[1] + ax[2][1] * v[2], ax[0][2] * v[0] + ax[1][2] * v[1] + ax[2][2] * v[2]];
  m.tour([[0, -0.025], [0.42, -0.025], [0.43, 0], [0.41, 0.025], [0, 0.025]], [0, 0, 0], hex("#69737a"), { g: 0.5, axes: ax }, 26);
  for (const s of [-1, 1])
    for (const z of [-0.2, -0.07, 0.07, 0.2]) m.boite(t([0, s * 0.03, z]), [Math.sqrt(0.36 ** 2 - z * z), 0.008, 0.025], hex("#4c555b"), 0.006, { axes: ax });
  return m;
}

/* ---------- Les bonus : petits, dorés ou vifs, ils brillent (le halo et les étincelles sont dessinés par-dessus) ---------- */
/** L'aimant : attire les billets. */
export function aimant(): Maillage {
  const m = new Maillage();
  const n = 9,
    R = 0.13;
  for (let i = 0; i < n; i++) {
    const a = Math.PI + (i / (n - 1)) * Math.PI,
      am = a;
    m.boite([Math.cos(am) * R, 0.05 + Math.sin(am) * R, 0], [0.05, 0.03, 0.05], C.rouge, 0.02, { axes: roulis(am + Math.PI / 2), g: 0.85, lum: 1.15 });
  }
  for (const s of [-1, 1]) {
    m.boite([s * R, 0.13, 0], [0.05, 0.08, 0.05], C.rouge, 0.02, { g: 0.85, lum: 1.15 });
    m.boite([s * R, 0.25, 0], [0.05, 0.04, 0.05], C.chrome, 0.02, { g: 0.95, lum: 1.3 });
  }
  return m;
}
/** La cote x2 : un ticket doré, « x2 » en relief. */
export function cote(): Maillage {
  const m = new Maillage();
  m.boite([0, 0.12, 0], [0.15, 0.2, 0.02], C.or, 0.04, { g: 0.95, lum: 1.3 });
  m.boite([0, 0.12, 0], [0.12, 0.17, 0.024], hex("#c2442e"), 0.03, { g: 0.7, lum: 1.15 });
  const blanc = hex("#fff4d6");
  for (const z of [-0.027, 0.027]) {
    // x
    for (const a of [0.75, -0.75]) m.boite([-0.05, 0.1, z], [0.012, 0.055, 0.005], blanc, 0.005, { axes: roulis(a), lum: 1.6 });
    // 2, à sept segments
    const seg = (x: number, y: number, w: number, h: number) => m.boite([x, y, z], [w, h, 0.005], blanc, 0.004, { lum: 1.6 });
    seg(0.05, 0.19, 0.035, 0.011);
    seg(0.085, 0.155, 0.011, 0.035);
    seg(0.05, 0.12, 0.035, 0.011);
    seg(0.015, 0.085, 0.011, 0.035);
    seg(0.05, 0.05, 0.035, 0.011);
  }
  return m;
}
/** Le pot-de-vin : une enveloppe d'où dépassent des billets ; elle te sauve d'un choc. */
export function potDeVin(): Maillage {
  const m = new Maillage();
  const kraft = hex("#e0b36a");
  for (const [x, a] of [[-0.05, 0.15], [0.05, -0.12]] as const) m.boite([x, 0.24, 0], [0.11, 0.06, 0.008], hex("#7cc48e"), 0.006, { axes: roulis(a), lum: 1.2 });
  m.boite([0, 0.12, 0], [0.19, 0.12, 0.025], kraft, 0.02, { g: 0.6, lum: 1.15 });
  m.prisme([[-0.19, 0.24], [0, 0.11], [0.19, 0.24]], -0.03, -0.024, melange(kraft, C.noir, 0.15), melange(kraft, C.noir, 0.15), { lum: 1.1 });
  m.tour([[0, 0], [0.04, 0], [0.04, 0.012], [0, 0.012]], [0, 0.12, -0.03], C.rouge, { g: 0.8, lum: 1.3, axes: FACE }, 14);
  return m;
}

function roue(m: Maillage, x: number, y: number, z: number, r: number) {
  m.prisme(rond(r, 16, z, y), x - 0.07, x + 0.07, C.noir, C.noir, { g: 0.2 }, "x");
  const s = Math.sign(x);
  m.prisme(rond(r * 0.45, 10, z, y), x + s * 0.07 - 0.005, x + s * 0.07 + s * 0.012, C.gris, hex("#d9dee2"), { g: 0.6 }, "x");
}
/** Le bus garé, vu de l'arrière ; toit plat à 1,8 où l'on court. */
export function bus(corps: Couleur, bande: Couleur): Maillage {
  const m = new Maillage();
  const L = BUS;
  m.boite([0, 1.02, L / 2], [0.56, 0.7, L / 2], corps, 0.12);
  m.boite([0, TOIT - 0.04, L / 2], [0.53, 0.05, L / 2 - 0.08], melange(corps, C.blanc, 0.55), 0.05);
  for (const z of [2, 4.8]) m.boite([0, TOIT + 0.03, z], [0.22, 0.03, 0.3], melange(corps, C.noir, 0.15), 0.02);
  for (const s of [-1, 1]) {
    m.boite([s * 0.565, 0.72, L / 2], [0.01, 0.07, L / 2 - 0.15], bande, 0.01);
    for (let i = 0; i < 6; i++) m.boite([s * 0.565, 1.28, 0.55 + i * 1.08], [0.012, 0.22, 0.42], C.verre, 0.04, { g: 0.9, lum: 0.5 });
  }
  m.boite([0, 1.33, -0.005], [0.42, 0.2, 0.012], C.verre, 0.05, { g: 0.9, lum: 0.5 });
  m.boite([0, 0.72, -0.005], [0.5, 0.07, 0.012], bande, 0.02);
  for (const x of [-0.44, 0.44]) m.boite([x, 0.95, -0.005], [0.06, 0.1, 0.014], C.rouge, 0.03, { g: 0.8, lum: 0.7 });
  m.boite([0, 0.36, -0.03], [0.58, 0.07, 0.05], C.noir, 0.03);
  for (let i = 0; i < 4; i++) m.boite([0, 0.52 + i * 0.045, -0.01], [0.26, 0.012, 0.012], melange(corps, C.noir, 0.4), 0.004);
  for (const z of [1.1, 5.6]) for (const x of [-0.5, 0.5]) roue(m, x, 0.3, z, 0.28);
  return m;
}
/** La rampe : une planche de chantier sur des caisses, rayée jaune et noir, de 0 à 1,8 sur 4 (repère : z de -4 à 0). */
export function rampe(): Maillage {
  const m = new Maillage();
  const a = Math.atan2(TOIT, RAMPE),
    l = Math.hypot(TOIT, RAMPE);
  const axes = [
    [1, 0, 0],
    [0, Math.cos(a), -Math.sin(a)],
    [0, Math.sin(a), Math.cos(a)],
  ] as const;
  m.boite([0, TOIT / 2 - 0.05, -RAMPE / 2], [0.52, 0.05, l / 2], C.kraft, 0.03, { axes });
  for (let i = 0; i < 7; i++) {
    const t = (i + 0.5) / 7;
    m.boite([0, t * TOIT + 0.005, -RAMPE + t * RAMPE], [0.5, 0.012, 0.09], i % 2 ? C.noir : C.jaune, 0.008, { axes });
  }
  for (const [z, h] of [
    [-1, 1.2],
    [-2.3, 0.7],
  ] as const)
    m.boite([0, h / 2, z], [0.42, h / 2, 0.4], hex("#b98a4c"), 0.03);
  return m;
}
/** La plaque d'égout ouverte dans la rue : le trou qui luit, le couvercle poussé de côté, des flèches qui y mènent. */
export function plaqueOuverte(): Maillage {
  const m = new Maillage();
  m.prisme(rond(0.52, 24), 0, 0.025, hex("#59636a"), hex("#6d777e"), { g: 0.4 }, "y");
  m.prisme(rond(0.43, 24), 0.025, 0.03, hex("#101315"), hex("#101315"), {}, "y");
  m.prisme(rond(0.3, 24), 0.03, 0.034, hex("#2f8a80"), hex("#3fa596"), { g: 0.8 }, "y");
  // le couvercle relevé, appuyé sur le bord du trou
  m.prisme(rond(0.42, 24, 0, 0.4), 0.56, 0.61, hex("#69737a"), hex("#7c868c"), { g: 0.4 }, "z");
  for (const z of [-0.12, 0, 0.12]) m.boite([z, 0.4, 0.55], [0.035, 0.3, 0.01], hex("#4c555b"), 0.005);
  // trois flèches jaunes au sol qui y mènent
  for (let k = 0; k < 3; k++) {
    const z = -1.0 - k * 0.8;
    const pts = [
      [-0.26, z - 0.28],
      [-0.26, z - 0.42],
      [0, z - 0.14],
      [0.26, z - 0.42],
      [0.26, z - 0.28],
      [0, z],
    ] as const;
    m.prisme(pts, 0.005, 0.014, C.jaune, C.jaune, {}, "y");
  }
  return m;
}
