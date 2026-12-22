/**
 * Maquette jouable : La course du rat descend dans les égouts (proposition au PO, 22/12).
 * Le PO : « est-ce que ce serait pas mieux de descendre plutôt que monter ? ». Une plaque ouverte dans la rue, rare :
 * on passe dessus, on plonge. En bas, le monde louche du rat : un tunnel voûté en briques, des rigoles d'eau, des lampes,
 * et ses obstacles (bonneteau à sauter, écran de crypto à glisser dessous, vendeur à l'imperméable et machine à sous
 * à éviter), des billets qui valent double. Au bout, l'échelle : on remonte dans la rue.
 * Retouche du PO (18h39) : « des trucs shady », « beaucoup moins d'égouts », « quelques bus en haut pour la hauteur » :
 * de temps en temps, une rampe monte sur une file de bus garés.
 * Tout le reste vient du jeu : la rue 3D, ses obstacles, les billets, le rat articulé.
 * Construite par construire.mjs (un seul fichier JS, à côté de rat.corps).
 */
import { creerRue3D, type Objet3D, type Ombre } from "../../../../src/components/jeux/decor3d/rue";
import { Maillage, hex, melange } from "../../../../src/components/jeux/decor3d/maillage";
import { creerFigurinesArticulees, RAT, type Articulee, type Mouvement } from "../../../../src/components/jeux/figurines-articulees";

/* ---------- Réglages ---------- */
const VOIE = 1.3,
  ROUTE = 2.05,
  FACADE = 3.0;
const CAM_H = 3.2,
  CAM_D = 5,
  PIEDS = 0.8;
const R = {
  vitesseDepart: 11,
  vitesseMax: 17,
  rampe: 90,
  gravite: 32,
  saut: 9,
  glisse: 0.62,
  loin: 70,
  egout: 190, // longueur d'un passage sous terre (environ 15 s)
  iris: 0.42, // durée de la fermeture (puis de l'ouverture) du rond noir
};
const TAILLE = 0.7,
  TUNNEL = 12,
  TOIT = 1.8, // le toit des bus, où l'on court
  BUS = 7,
  RAMPE = 4,
  ENTRE_PLAQUES = 380; // au moins ça de rue entre deux plaques ouvertes (environ 25 s)

/* ---------- Les modèles des égouts ---------- */
const C = {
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
  creme2: hex("#e9d9b4"),
  verre: hex("#3a6184"),
  gris: hex("#8d98a0"),
  vert: hex("#2f9e6e"),
  or: hex("#e8b23a"),
  kraft: hex("#c99a5b"),
  peau: hex("#d9a57a"),
};
const rond = (r: number, n = 16, cx = 0, cy = 0) => Array.from({ length: n }, (_, i) => [cx + r * Math.cos((i / n) * Math.PI * 2), cy + r * Math.sin((i / n) * Math.PI * 2)] as const);
const lacet = (a: number) =>
  [
    [Math.cos(a), 0, -Math.sin(a)],
    [0, 1, 0],
    [Math.sin(a), 0, Math.cos(a)],
  ] as const;
const roulis = (a: number) =>
  [
    [Math.cos(a), Math.sin(a), 0],
    [-Math.sin(a), Math.cos(a), 0],
    [0, 0, 1],
  ] as const;

/** Un morceau de tunnel de 12 : sol de pierre, rigoles, murs et voûte en briques, arcs clairs, tuyaux, lampes. */
function tunnel(): Maillage {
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
/** Le fond du passage : un mur, et trois échelles sous la lumière de trois plaques. */
function sortie(): Maillage {
  const m = new Maillage();
  m.boite([0, 2.2, 0.3], [2.6, 2.6, 0.3], C.brique2, 0.02);
  for (const x of [-1.3, 0, 1.3]) {
    m.boite([x, 2.0, -0.06], [0.42, 2.0, 0.05], melange(C.lampe, C.blanc, 0.4), 0.02, { lum: 0.9 });
    for (const s of [-0.24, 0.24]) m.boite([x + s, 1.9, -0.14], [0.035, 1.9, 0.035], C.rouille, 0.02);
    for (let k = 0; k < 9; k++) m.boite([x, 0.25 + k * 0.42, -0.14], [0.24, 0.022, 0.022], C.rouille, 0.01);
  }
  return m;
}
/** Le bonneteau, à sauter : un carton retourné, un tapis vert, trois gobelets, la bille, les billets misés. */
function bonneteau(): Maillage {
  const m = new Maillage();
  m.boite([0, 0.24, 0.32], [0.44, 0.24, 0.3], C.kraft, 0.03);
  m.boite([0, 0.24, 0.015], [0.44, 0.03, 0.006], melange(C.kraft, C.creme, 0.5), 0.005);
  m.boite([0, 0.495, 0.32], [0.46, 0.012, 0.32], hex("#2f8a5a"), 0.008);
  for (const [x, z] of [
    [-0.25, 0.36],
    [0, 0.3],
    [0.25, 0.36],
  ] as const) {
    m.prisme(rond(0.095, 14, x, z), 0.505, 0.62, C.rouge, C.rouge, { g: 0.7 }, "y");
    m.prisme(rond(0.08, 14, x, z), 0.62, 0.67, melange(C.rouge, C.blanc, 0.15), C.rouge, { g: 0.7 }, "y");
  }
  m.boule([0.12, 0.54, 0.16], 0.035, C.blanc, { g: 0.8 });
  // les billets misés, en éventail, et une pile de jetons
  for (let i = 0; i < 3; i++) m.boite([-0.27 + i * 0.03, 0.51 + i * 0.004, 0.12], [0.11, 0.004, 0.05], hex("#7cc48e"), 0.003, { axes: lacet(-0.3 + i * 0.25) });
  for (let i = 0; i < 4; i++) m.prisme(rond(0.045, 12, 0.32, 0.14), 0.507 + i * 0.022, 0.525 + i * 0.022, i % 2 ? C.jaune : C.noir, i % 2 ? C.jaune : C.noir, { g: 0.6 }, "y");
  return m;
}
/** L'écran de crypto qui pend au travers du couloir, à glisser dessous : la courbe monte, monte, puis s'effondre. */
function crypto(): Maillage {
  const m = new Maillage();
  for (const x of [-0.6, 0.6]) m.boite([x, 0.88, 0.1], [0.035, 0.88, 0.035], C.gris, 0.02);
  m.boite([0, 1.32, 0.1], [0.62, 0.3, 0.05], C.noir, 0.04);
  m.boite([0, 1.32, 0.045], [0.56, 0.25, 0.004], hex("#0d1a24"), 0.01, { lum: 1.6 });
  // les bougies vertes qui montent, la rouge qui tombe
  const haut = [0.08, 0.12, 0.1, 0.18, 0.24, 0.32];
  haut.forEach((h, i) => m.boite([-0.46 + i * 0.13, 1.12 + h / 2 + i * 0.035, 0.038], [0.04, h / 2, 0.006], hex("#3fd17a"), 0.01, { g: 0.9, lum: 2 }));
  m.boite([0.36, 1.3, 0.038], [0.05, 0.2, 0.006], hex("#ff4a3a"), 0.01, { g: 0.9, lum: 2 });
  // la pièce dorée, au-dessus
  m.prisme(rond(0.17, 24, 0, 1.82), 0.06, 0.12, C.or, hex("#ffd45c"), { g: 0.9, lum: 1.45 }, "z");
  m.prisme(rond(0.1, 6, 0, 1.82), 0.05, 0.06, melange(C.or, C.rouille, 0.3), melange(C.or, C.rouille, 0.3), { g: 0.8 }, "z");
  return m;
}
/** Le vendeur à l'imperméable, à éviter : chapeau, lunettes noires, col relevé, l'imperméable ouvert plein de montres en or. */
function vendeur(): Maillage {
  const m = new Maillage();
  const beige = hex("#c8a878"),
    doublure = hex("#8c2f3a");
  for (const x of [-0.11, 0.11]) m.boite([x, 0.28, 0.3], [0.08, 0.28, 0.08], C.noir, 0.04);
  for (const x of [-0.11, 0.11]) m.boite([x, 0.05, 0.26], [0.09, 0.05, 0.12], hex("#3b2a22"), 0.04);
  m.boite([0, 1.0, 0.32], [0.17, 0.42, 0.12], hex("#5b3f7a"), 0.08); // le pull en velours
  m.boite([0, 1.0, 0.42], [0.2, 0.44, 0.06], beige, 0.06); // le dos de l'imperméable
  for (let i = 0; i < 7; i++) {
    const a = (i / 6) * Math.PI;
    m.boule([Math.cos(a) * 0.1, 1.32 - Math.sin(a) * 0.14, 0.195], 0.018, C.or, { g: 0.9, lum: 1.4 });
  }
  // les deux pans ouverts, doublure et montres face au joueur
  const ang = 0.55;
  for (const s of [-1, 1]) {
    const ax = lacet(-s * ang);
    const cx = s * (0.15 + 0.2 * Math.cos(ang)),
      cz = 0.24 + 0.2 * Math.sin(ang);
    m.boite([cx, 0.92, cz], [0.2, 0.5, 0.025], beige, 0.03, { axes: ax });
    const devant = (u: number, v: number, e: number) => [cx + ax[0][0] * u + ax[2][0] * e, 0.92 + v, cz + ax[0][2] * u + ax[2][2] * e] as const;
    m.boite(devant(0, 0, -0.026), [0.18, 0.47, 0.003], doublure, 0.01, { axes: ax });
    for (let r = 0; r < 3; r++)
      for (let k = 0; k < 2; k++) {
        const p = devant(-0.06 + k * 0.12, 0.25 - r * 0.22, -0.034);
        m.boite([p[0], p[1] + 0.06, p[2]], [0.012, 0.05, 0.004], C.or, 0.004, { axes: ax });
        m.boite(p, [0.045, 0.045, 0.008], C.or, 0.02, { axes: ax, g: 0.9, lum: 1.4 });
        m.boite(devant(-0.06 + k * 0.12, 0.25 - r * 0.22, -0.043), [0.03, 0.03, 0.003], C.blanc, 0.012, { axes: ax });
      }
  }
  // la tête : col relevé, lunettes noires, chapeau
  for (const s of [-1, 1]) m.boite([s * 0.13, 1.5, 0.3], [0.05, 0.1, 0.1], beige, 0.03);
  m.boule([0, 1.6, 0.3], 0.17, C.peau, { g: 0.5 }, 3);
  m.boite([0, 1.63, 0.15], [0.15, 0.035, 0.02], C.noir, 0.02, { g: 0.9 });
  m.prisme(rond(0.3, 24, 0, 0.3), 1.72, 1.745, hex("#3a3a40"), hex("#3a3a40"), { g: 0.4 }, "y");
  m.prisme(rond(0.17, 20, 0, 0.3), 1.745, 1.9, hex("#3a3a40"), hex("#45454c"), { g: 0.4 }, "y");
  m.prisme(rond(0.175, 20, 0, 0.3), 1.745, 1.79, C.rouge, C.rouge, { g: 0.4 }, "y");
  return m;
}
/** La machine à sous des paris clandestins, à éviter : trois fenêtres, la manette, le gyrophare. */
function machine(): Maillage {
  const m = new Maillage();
  m.boite([0, 0.78, 0.35], [0.42, 0.78, 0.3], C.rouge, 0.08);
  m.boite([0, 0.12, 0.04], [0.44, 0.12, 0.04], melange(C.rouge, C.noir, 0.3), 0.04);
  m.boite([0, 1.04, 0.04], [0.36, 0.2, 0.012], C.or, 0.03);
  const fenetres: ((x: number) => void)[] = [
    (x) => {
      for (const d of [-0.04, 0.04]) m.boule([x + d, 0.99, 0.015], 0.035, C.rouge, { g: 0.9 });
      m.boite([x, 1.07, 0.02], [0.012, 0.05, 0.004], C.vert, 0.004);
    },
    (x) => m.boite([x, 1.04, 0.018], [0.07, 0.035, 0.008], C.or, 0.01, { g: 0.9 }),
    (x) => {
      for (const d of [-0.04, 0.04]) m.boule([x + d, 0.99, 0.015], 0.035, C.rouge, { g: 0.9 });
      m.boite([x, 1.07, 0.02], [0.012, 0.05, 0.004], C.vert, 0.004);
    },
  ];
  fenetres.forEach((f, i) => {
    const x = -0.22 + i * 0.22;
    m.boite([x, 1.04, 0.03], [0.095, 0.15, 0.004], C.blanc, 0.02, { lum: 0.6 });
    f(x);
  });
  m.boite([0, 0.62, 0.04], [0.3, 0.06, 0.012], melange(C.rouge, C.noir, 0.4), 0.02);
  m.boite([0, 0.62, 0.025], [0.08, 0.012, 0.004], C.noir, 0.004);
  m.boite([0, 1.42, 0.04], [0.4, 0.07, 0.014], C.jaune, 0.03, { lum: 0.7 });
  m.boule([0, 1.62, 0.35], 0.14, hex("#ffb23a"), { g: 0.9, lum: 2 }, 3);
  // la manette sur le côté
  m.boite([0.48, 0.95, 0.35], [0.05, 0.08, 0.06], C.gris, 0.03);
  m.boite([0.52, 1.2, 0.35], [0.018, 0.25, 0.018], C.gris, 0.01);
  m.boule([0.52, 1.47, 0.35], 0.065, C.rouge, { g: 0.9 });
  return m;
}
function roue(m: Maillage, x: number, y: number, z: number, r: number) {
  m.prisme(rond(r, 16, z, y), x - 0.07, x + 0.07, C.noir, C.noir, { g: 0.2 }, "x");
  const s = Math.sign(x);
  m.prisme(rond(r * 0.45, 10, z, y), x + s * 0.07 - 0.005, x + s * 0.07 + s * 0.012, C.gris, hex("#d9dee2"), { g: 0.6 }, "x");
}
/** Le bus garé, vu de l'arrière ; toit plat à 1,8 où l'on court. */
function bus(corps: ReturnType<typeof hex>, bande: ReturnType<typeof hex>): Maillage {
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
function rampe(): Maillage {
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
function plaqueOuverte(): Maillage {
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
/* ---------- Le monde ---------- */
type Sorte = "factures" | "peage" | "guichet" | "billet" | "trou" | "bonneteau" | "crypto" | "vendeur" | "machine" | "sortie" | "bus" | "rampe";
type Chose = { s: Sorte; l: number; z: number; y?: number; v?: number; pris?: boolean; touche?: boolean };
const LONG: Partial<Record<Sorte, number>> = { guichet: 0.9, factures: 0.6, peage: 0.15, bonneteau: 0.62, crypto: 0.2, vendeur: 0.5, machine: 0.65, bus: BUS };
/** Ce qui se saute, ce qui se glisse dessous, ce qui s'évite. */
const SAUTER = new Set<Sorte>(["factures", "bonneteau"]),
  GLISSER = new Set<Sorte>(["peage", "crypto"]),
  EVITER = new Set<Sorte>(["guichet", "vendeur", "machine"]);

const toile = document.querySelector<HTMLCanvasElement>("canvas")!;
const rue3d = creerRue3D(toile, { facade: FACADE, voie: VOIE, route: ROUTE, forcer: true });
const ecran = (id: string) => document.getElementById(id)!;
if (!rue3d) {
  ecran("sans-3d").hidden = false;
  throw new Error("WebGL2 indisponible");
}
const M = rue3d.modeles;
const P = {
  tunnel: rue3d.poser(tunnel()),
  sortie: rue3d.poser(sortie()),
  bonneteau: rue3d.poser(bonneteau()),
  crypto: rue3d.poser(crypto()),
  vendeur: rue3d.poser(vendeur()),
  machine: rue3d.poser(machine()),
  trou: rue3d.poser(plaqueOuverte()),
  bus: [bus(hex("#7fc4b0"), C.creme), bus(hex("#f2c230"), C.rouge), bus(hex("#f6c3bb"), hex("#22396b"))].map(rue3d.poser),
  rampe: rue3d.poser(rampe()),
};
const figs = creerFigurinesArticulees(rue3d.gl)!;
let ratM: Articulee | null = null;
void figs.charger("rat.corps", RAT).then((m) => (ratM = m));

let graine = Number(new URLSearchParams(location.search).get("graine") ?? 7) || 7;
const alea = () => {
  graine = (graine * 16807) % 2147483647;
  return graine / 2147483647;
};
const pioche = <T,>(l: readonly T[]) => l[Math.floor(alea() * l.length)];

/* ---------- État ---------- */
let W = 0,
  H = 0,
  F = 0,
  HZ = 0;
function taille() {
  W = innerWidth;
  H = innerHeight;
  const dpr = Math.min(2, devicePixelRatio || 1);
  toile.width = Math.round(W * dpr);
  toile.height = Math.round(H * dpr);
  F = Math.min(H * 0.8, (W * 0.94 * CAM_D) / 4.1);
  HZ = H * PIEDS - (CAM_H * F) / CAM_D;
}
addEventListener("resize", taille);
taille();

let etat: "menu" | "jeu" | "fin" = "menu";
let monde: "rue" | "egout" = "rue";
/** Le passage d'un monde à l'autre : le rond noir se ferme sur le rat, puis s'ouvre ailleurs. */
let passage: { vers: "rue" | "egout"; t: number } | null = null;
let dist = 0,
  t = 0,
  vit = 0,
  pts = 0,
  billets = 0,
  prochain = 0,
  finEgout = 0,
  dernierTrou = 0,
  sansBus = 0,
  camY = 0,
  camCible = 0,
  secousse = 0,
  tAff = 0;
let choses: Chose[] = [];
const rat = { couloir: 0, x: 0, y: 0, vy: 0, appui: 0, glisse: 0, pas: 0, tombe: 0, penche: 0, plonge: 0 };
const rue = { g: [] as { z0: number; v: number }[], d: [] as { z0: number; v: number }[], zg: -8, zd: -6.7 };

/* ---------- Ce qui porte le rat : sol, rampe ou toit de bus ---------- */
/** La hauteur du dessus de ce qui est sous le couloir l, à la distance z du rat (0 = le sol). */
function appuiSous(l: number, z: number) {
  let h = 0;
  for (const c of choses) {
    if (c.l !== l) continue;
    const z0 = c.z - dist;
    if (c.s === "bus" && z >= z0 - 0.05 && z <= z0 + BUS) h = Math.max(h, TOIT);
    else if (c.s === "rampe" && z >= z0 && z <= z0 + RAMPE) h = Math.max(h, (TOIT * (z - z0)) / RAMPE);
  }
  return h;
}
/** Un bus dans le couloir l à hauteur du rat : on ne peut pas y passer de côté. */
function busA(l: number, y: number) {
  return choses.some((c) => c.s === "bus" && c.l === l && c.z - dist < 0.3 && c.z - dist + BUS > -0.3 && y < TOIT - 0.3);
}

/* ---------- Ce qui arrive ---------- */
function rangee(s: number, sortes: readonly Sorte[], libre: number, proba: number) {
  for (const l of [-1, 0, 1].filter((c) => c !== libre)) if (alea() < proba) choses.push({ s: pioche(sortes), l, z: s, v: Math.floor(alea() * 4) });
}
function motifRue(s: number) {
  const couloirs = [-1, 0, 1];
  // rarement, une plaque ouverte au bout d'une file de billets
  if (s - dernierTrou > ENTRE_PLAQUES) {
    dernierTrou = s;
    const libre = pioche(couloirs);
    rangee(s, ["factures", "peage", "guichet"], libre, 0.75);
    for (let k = 0; k < 3; k++) choses.push({ s: "billet", l: libre, z: s - 6 + k * 1.6, y: 0.45 });
    choses.push({ s: "trou", l: libre, z: s + 1 });
    return s + vit * 1.2;
  }
  // de temps en temps, une rampe et une file de bus garés : on court sur les toits
  if (++sansBus >= 4 && alea() < 0.45 && s > 50 && s - dernierTrou > 40 && dernierTrou + ENTRE_PLAQUES - s > 40) {
    sansBus = 0;
    const L = pioche(couloirs);
    const nb = alea() < 0.5 ? 2 : 3;
    choses.push({ s: "rampe", l: L, z: s });
    let z = s + RAMPE;
    for (let i = 0; i < nb; i++) {
      choses.push({ s: "bus", l: L, z, v: Math.floor(alea() * 3) });
      for (let k = 0; k < 4; k++) choses.push({ s: "billet", l: L, z: z + 1 + k * 1.6, y: TOIT + 0.5 });
      z += BUS + (i < nb - 1 ? 3 : 0);
    }
    // à côté : un bus seul (sans rampe) ou des obstacles au sol, toujours un passage en bas
    const passe = pioche(couloirs.filter((c) => c !== L));
    for (const l of couloirs.filter((c) => c !== L && c !== passe)) {
      if (alea() < 0.5) choses.push({ s: "bus", l, z: s + 5 + alea() * 6, v: Math.floor(alea() * 3) });
      else choses.push({ s: pioche(["factures", "peage", "guichet"] as const), l, z: s + 6 + alea() * 8, v: Math.floor(alea() * 4) });
    }
    for (let k = 0; k < 4; k++) choses.push({ s: "billet", l: passe, z: s + 8 + k * 1.6, y: 0.45 });
    return z + 10;
  }
  const libre = pioche(couloirs);
  rangee(s, ["factures", "peage", "guichet", "factures"], libre, 0.75);
  for (let k = 0; k < 4; k++) choses.push({ s: "billet", l: libre, z: s - 2 + k * 1.6, y: 0.45 });
  return s + vit * 0.95;
}
function motifEgout(s: number) {
  if (s > finEgout - 14) return finEgout + 999;
  const libre = pioche([-1, 0, 1]);
  rangee(s, ["bonneteau", "crypto", "vendeur", "machine", "bonneteau", "crypto"], libre, 0.7);
  // sous terre, plus de billets : le magot du rat
  for (let k = 0; k < 6; k++) choses.push({ s: "billet", l: libre, z: s - 3 + k * 1.4, y: 0.45 });
  return s + vit * 0.9;
}

function nouvellePartie() {
  dist = 0;
  t = 0;
  pts = 0;
  billets = 0;
  dernierTrou = 150 - ENTRE_PLAQUES; // la première plaque vers 150 m
  sansBus = 2;
  camY = camCible = 0;
  choses = [];
  monde = "rue";
  passage = null;
  Object.assign(rat, { couloir: 0, x: 0, y: 0, vy: 0, appui: 0, glisse: 0, tombe: 0, penche: 0, plonge: 0 });
  vit = R.vitesseDepart;
  prochain = 24;
  if (new URLSearchParams(location.search).has("trou")) choses.push({ s: "trou", l: 0, z: 9 });
  hud();
}
function changerDeMonde(vers: "rue" | "egout") {
  monde = vers;
  choses = [];
  rat.y = vers === "egout" ? 1.6 : 0;
  rat.vy = vers === "egout" ? -2 : 7;
  rat.plonge = 0;
  rat.glisse = 0;
  rat.appui = 0;
  camY = camCible = 0;
  if (vers === "egout") {
    finEgout = dist + R.egout;
    prochain = dist + 18;
    choses.push({ s: "sortie", l: 0, z: finEgout });
  } else {
    prochain = dist + 22;
    dernierTrou = dist; // pas d'autre plaque avant un bon moment
    // la rue a continué sans nous : on la reconstruit devant
    rue.zg = rue.zd = dist - 8;
    rue.g = [];
    rue.d = [];
  }
}

/* ---------- Gestes ---------- */
function geste(g: "gauche" | "droite" | "haut" | "bas") {
  if (etat !== "jeu" || rat.tombe > 0 || passage) return;
  if (g === "gauche" || g === "droite") {
    const n = rat.couloir + (g === "gauche" ? -1 : 1);
    if (n < -1 || n > 1) return;
    if (busA(n, rat.y)) {
      // contre le flanc d'un bus : on rebondit dans son couloir
      secousse = 0.15;
      rat.penche = g === "gauche" ? -1 : 1;
      return;
    }
    rat.couloir = n;
    rat.penche = g === "gauche" ? -1 : 1;
  } else if (g === "haut") {
    if (rat.y <= rat.appui + 0.02) {
      rat.vy = R.saut;
      rat.glisse = 0;
    }
  } else {
    if (rat.y > rat.appui + 0.02) rat.vy = Math.min(rat.vy, -18);
    rat.glisse = R.glisse;
  }
}
addEventListener("keydown", (e) => {
  const k = { ArrowLeft: "gauche", KeyA: "gauche", KeyQ: "gauche", ArrowRight: "droite", KeyD: "droite", ArrowUp: "haut", KeyW: "haut", KeyZ: "haut", Space: "haut", ArrowDown: "bas", KeyS: "bas" }[e.code] as Parameters<typeof geste>[0] | undefined;
  if (k) {
    e.preventDefault();
    geste(k);
  }
});
let doigt: { x: number; y: number } | null = null;
toile.addEventListener("pointerdown", (e) => (doigt = { x: e.clientX, y: e.clientY }));
toile.addEventListener("pointermove", (e) => {
  if (!doigt) return;
  const dx = e.clientX - doigt.x,
    dy = e.clientY - doigt.y;
  if (Math.hypot(dx, dy) < 28) return;
  geste(Math.abs(dx) > Math.abs(dy) ? (dx < 0 ? "gauche" : "droite") : dy < 0 ? "haut" : "bas");
  doigt = null;
});
addEventListener("pointerup", () => (doigt = null));

/* ---------- Le pilote (?auto, pour filmer) : prend les plaques ouvertes et les rampes, évite le reste ---------- */
const pilote = new URLSearchParams(location.search).has("auto");
function piloter() {
  const devant = (l: number, a: number, b: number) => choses.filter((c) => c.l === l && c.z - dist > a && c.z - dist < b && !c.pris);
  const surRampe = (l: number, c: Chose) => choses.some((r) => r.s === "rampe" && r.l === l && Math.abs(r.z + RAMPE - c.z) < 0.01);
  const mur = (l: number) =>
    busA(l, rat.y) ||
    devant(l, -0.6, 8).some((c) => EVITER.has(c.s) || (c.s === "bus" && rat.y < TOIT - 0.4 && !surRampe(l, c)) || ((SAUTER.has(c.s) || GLISSER.has(c.s)) && c.z - dist < 2.5));
  const sol = rat.y <= rat.appui + 0.02;
  // au bout d'un toit, au-dessus d'un trou entre deux bus : sauter
  if (rat.y > TOIT - 0.1 && sol && appuiSous(rat.couloir, 1.2) < TOIT - 0.1 && appuiSous(rat.couloir, 3.5) > TOIT - 0.1) return geste("haut");
  for (const c of devant(Math.round(rat.x), -0.3, 3)) {
    if (SAUTER.has(c.s) && sol && c.z - dist < 2.9) return geste("haut");
    if (GLISSER.has(c.s) && rat.glisse <= 0 && c.z - dist < 2.4) return geste("bas");
  }
  if (Math.abs(rat.x - rat.couloir) > 0.1) return;
  const but = choses.find((c) => (c.s === "trou" || c.s === "rampe") && c.z - dist > 1 && c.z - dist < 22 && rat.y < 0.2);
  if (but && but.l !== rat.couloir) {
    const n = rat.couloir + Math.sign(but.l - rat.couloir);
    if (!mur(n)) return geste(n < rat.couloir ? "gauche" : "droite");
  }
  if (devant(rat.couloir, -0.6, 8).some((c) => EVITER.has(c.s) || (c.s === "bus" && rat.y < TOIT - 0.4 && !surRampe(rat.couloir, c))))
    for (const n of [rat.couloir - 1, rat.couloir + 1]) if (n >= -1 && n <= 1 && !mur(n)) return geste(n < rat.couloir ? "gauche" : "droite");
}

/* ---------- La partie ---------- */
function perdre(raison: string) {
  etat = "fin";
  rat.tombe = 0.001;
  secousse = 0.35;
  ecran("raison").textContent = raison;
  setTimeout(() => {
    ecran("score-fin").textContent = `${Math.floor(pts)} €`;
    ecran("fin").hidden = false;
  }, 900);
}
const RAISONS: Partial<Record<Sorte, string>> = { guichet: "Contre le guichet", factures: "Dans les factures", peage: "Bloqué au péage", bonneteau: "Pris au bonneteau", crypto: "Ruiné par la crypto", vendeur: "Contre le vendeur", machine: "Contre la machine à sous", bus: "Contre le bus" };
function maj(dt: number) {
  if (monde === "rue")
    for (const [k, zk] of [
      ["g", "zg"],
      ["d", "zd"],
    ] as const) {
      while (rue[zk] < dist + R.loin + 12) {
        const v = Math.floor(alea() * rue3d!.largeurs.length);
        rue[k].push({ z0: rue[zk], v });
        rue[zk] += rue3d!.largeurs[v] + (alea() < 0.18 ? 1.1 : 0);
      }
      rue[k] = rue[k].filter((b) => b.z0 + 8 - dist > -CAM_D - 6);
    }
  if (etat === "menu") {
    dist += 6 * dt;
    rat.pas += dt * 10;
    return;
  }
  if (etat === "fin") {
    rat.tombe += dt;
    rat.y = Math.max(rat.appui, rat.y + rat.vy * dt);
    rat.vy -= R.gravite * dt;
    return;
  }
  t += dt;
  vit = R.vitesseDepart + (R.vitesseMax - R.vitesseDepart) * Math.min(1, t / R.rampe);
  const d = vit * dt;
  const avant = dist;
  dist += d;
  pts += d;
  rat.pas += dt * (8 + vit * 0.55);

  // le passage : le rond se ferme sur le rat, on change de monde, il se rouvre
  if (passage) {
    passage.t += dt;
    if (passage.vers === "egout" && monde === "rue") rat.plonge = Math.min(1, rat.plonge + dt * 3);
    if (passage.t >= R.iris && monde !== passage.vers) changerDeMonde(passage.vers);
    if (passage.t >= R.iris * 2) passage = null;
  }
  if (!passage) while (prochain < dist + R.loin) prochain = monde === "rue" ? motifRue(prochain) : motifEgout(prochain);
  if (pilote) piloter();

  rat.x += (rat.couloir - rat.x) * Math.min(1, dt * 14);
  rat.penche *= Math.max(0, 1 - dt * 8);
  if (rat.glisse > 0) rat.glisse -= dt;
  // le front d'un bus qui arrive : trop bas, c'est le choc
  for (const c of choses) {
    if (c.s !== "bus" || c.touche || passage) continue;
    if (c.z - avant > 0.25 && c.z - dist <= 0.25 && Math.abs(c.l - rat.x) < 0.5 && rat.y < TOIT - 0.45) {
      c.touche = true;
      if (pilote) continue;
      perdre(RAISONS.bus!);
      return;
    }
  }
  if (rat.plonge > 0) rat.y = -rat.plonge * 1.4;
  else {
    // ce qui porte le rat : le sol, une rampe, un toit
    const sous = monde === "rue" ? appuiSous(Math.round(rat.x), 0) : 0;
    rat.vy -= R.gravite * dt;
    rat.y += rat.vy * dt;
    if (rat.y <= sous) {
      rat.y = sous;
      rat.vy = 0;
      camCible = sous;
    }
    rat.appui = sous;
  }
  camY += (camCible - camY) * Math.min(1, dt * 3);

  if (passage) return hud();
  // la sortie : le mur du fond arrive, on monte à l'échelle
  if (monde === "egout" && finEgout - dist < 1.5) {
    passage = { vers: "rue", t: 0 };
    return hud();
  }
  const hRat = rat.glisse > 0 ? 0.62 : 1.25;
  for (const c of choses) {
    if (c.pris || c.s === "sortie") continue;
    const z = c.z - dist;
    const long = LONG[c.s] ?? 0;
    if (z > 0.45 || z + long < -0.45) continue;
    const dx = Math.abs(c.l - rat.x);
    if (c.s === "billet") {
      if (dx < 0.55 && Math.abs((c.y ?? 0) - (rat.y + 0.5)) < 0.75) {
        c.pris = true;
        billets++;
        pts += 10 * (monde === "egout" ? 2 : 1);
      }
      continue;
    }
    if (c.s === "trou") {
      // on passe dessus en courant (pas en sautant) : on plonge
      if (dx < 0.3 && Math.abs(z) < 0.3 && rat.y < 0.1) {
        c.pris = true;
        passage = { vers: "egout", t: 0 };
      }
      continue;
    }
    if (dx > 0.5 || c.touche || c.s === "bus" || c.s === "rampe") continue;
    const heurte = EVITER.has(c.s) ? rat.y < 1.8 : c.s === "factures" ? rat.y < 0.55 : c.s === "bonneteau" ? rat.y < 0.62 : GLISSER.has(c.s) && rat.y + hRat > 0.98 && rat.y < 1.6;
    if (heurte) {
      c.touche = true;
      if (pilote) continue; // le pilote filme : il ne perd jamais
      perdre(RAISONS[c.s] ?? "");
      return;
    }
  }
  choses = choses.filter((c) => c.z + (LONG[c.s] ?? 0) - dist > -CAM_D - 1 && !c.pris);
  hud();
}

/* ---------- Affichage ---------- */
let affiche = "";
function hud() {
  const s = `${Math.floor(pts)} €|${billets}`;
  if (s === affiche) return;
  affiche = s;
  ecran("pts").textContent = `${Math.floor(pts)} €`;
  ecran("billets").textContent = String(billets);
}
const voile = ecran("iris");
function iris() {
  // le rond, de tout l'écran à rien (fermeture sur le rat), puis l'inverse (ouverture)
  if (!passage) {
    voile.style.opacity = "0";
    return;
  }
  const k = passage.t < R.iris ? 1 - passage.t / R.iris : (passage.t - R.iris) / R.iris;
  const r = Math.max(0, k * k * Math.hypot(W, H) * 0.75);
  voile.style.opacity = "1";
  voile.style.background = `radial-gradient(circle at 50% ${H * PIEDS - 40}px, transparent ${r}px, #0d0f10 ${r + 1}px)`;
}
const objets: Objet3D[] = [],
  ombres: Ombre[] = [],
  lampes: [number, number, number][] = [];
function rendu(dt: number) {
  tAff += dt;
  const sous = monde === "egout";
  document.body.classList.toggle("sous", sous);
  const cam = { W, H, dpr: Math.min(2, devicePixelRatio || 1), F, HZ, camH: CAM_H + camY * 0.85, camD: CAM_D };
  objets.length = ombres.length = lampes.length = 0;
  if (sous) {
    // le tunnel, par morceaux de 12 qui se répètent, jusqu'au mur du fond
    const reste = dist % TUNNEL;
    for (let z = -reste - TUNNEL; z < 66 && z + dist < finEgout; z += TUNNEL) {
      objets.push({ m: P.tunnel, x: 0, y: 0, z });
      for (const [lx, lz] of [
        [-2.2, 3],
        [2.2, 9],
      ])
        if (z + lz > -3 && lampes.length < 7) lampes.push([lx, 1.86, z + lz]);
    }
  }
  // une lumière juste devant le rat : ce qui arrive sort de l'ombre
  if (sous) lampes.push([0, 2.3, 3.5]);
  for (const c of choses) {
    const z = c.z - dist;
    if (z > 64 || z + (LONG[c.s] ?? 0) < -CAM_D) continue;
    const x = c.l * VOIE;
    if (c.s === "billet") {
      if (z < -0.7) continue;
      objets.push({ m: M.billet, x, y: (c.y ?? 0) + Math.sin(tAff * 5 + c.z) * 0.05, z, a: tAff * 3.5 + c.z * 0.3, e: 1.3 });
    } else if (c.s === "sortie") objets.push({ m: P.sortie, x: 0, y: 0, z });
    else if (c.s === "trou") objets.push({ m: P.trou, x, y: 0, z });
    else if (c.s === "bus") {
      objets.push({ m: P.bus[c.v ?? 0], x, y: 0, z });
      for (const zz of [1, 3.5, 6]) ombres.push({ x, z: z + zz, r: 0.8, a: 0.24 });
    } else if (c.s === "rampe") {
      objets.push({ m: P.rampe, x, y: 0, z: z + RAMPE });
      ombres.push({ x, z: z + RAMPE * 0.6, r: 0.6, a: 0.18 });
    } else if (c.s === "bonneteau" || c.s === "crypto" || c.s === "vendeur" || c.s === "machine") {
      objets.push({ m: P[c.s], x, y: 0, z, a: c.s === "vendeur" ? Math.sin(tAff * 1.5 + c.z) * 0.12 : 0 });
      ombres.push({ x, z: z + 0.3, r: 0.55, a: 0.3 });
    } else {
      const l = M[c.s];
      objets.push({ m: l[(c.v ?? 0) % l.length], x, y: 0, z });
      ombres.push({ x, z: z + 0.3, r: 0.62, a: 0.24 });
    }
  }
  if (rat.plonge <= 0) ombres.push({ x: rat.x * VOIE, z: 0.05, r: 0.42 * Math.max(0.4, 1 - (rat.y - rat.appui) / 2.2), a: 0.32, y: rat.appui });
  const immeubles = sous ? [] : [...rue.g.map((b) => ({ cote: -1, z0: b.z0, v: b.v })), ...rue.d.map((b) => ({ cote: 1, z0: b.z0, v: b.v }))];
  let dx = 0,
    dy = 0;
  if (secousse > 0) {
    secousse -= dt;
    dx = (Math.random() - 0.5) * secousse * 22;
    dy = (Math.random() - 0.5) * secousse * 22;
  }
  const noir = [0.06, 0.07, 0.065] as const;
  const ambiance = sous ? { nuit: true, fond: noir, ciel: noir, sol: noir, decalage: [dx, dy] as const } : { nuit: false, fond: [0.894, 0.91, 0.918] as const, ciel: [0.81, 0.85, 0.87] as const, sol: [0.82, 0.84, 0.86] as const, decalage: [dx, dy] as const };
  rue3d!.dessiner(cam, dist, { immeubles, objets, ombres, lampes, sansRue: sous }, ambiance);
  if (ratM && rat.plonge < 1) {
    let glisse = 0;
    if (rat.glisse > 0) glisse = Math.min(1, (R.glisse - rat.glisse) / 0.1, rat.glisse / 0.1);
    const m: Mouvement = {
      phi: rat.pas * (Math.PI / 4),
      foulee: rat.tombe > 0 ? Math.max(0, 1 - rat.tombe * 3) : 1,
      groupe: Math.min(1, Math.max(rat.plonge, (rat.y - rat.appui) / 0.45)),
      glisse,
      chute: rat.tombe > 0 ? Math.min(1.25, rat.tombe * 3.2) : 0.1,
      regard: 0,
    };
    figs.dessiner(ratM, { x: rat.x * VOIE, y: rat.y, z: 0, taille: TAILLE, roulis: -rat.penche * 0.3, lacet: -rat.penche * 0.2, mouvement: m }, cam, sous, ambiance.decalage);
  }
  iris();
}

let avant = performance.now();
function boucle(maintenant: number) {
  const dt = Math.min(0.05, (maintenant - avant) / 1000);
  avant = maintenant;
  maj(dt);
  rendu(dt);
  requestAnimationFrame(boucle);
}
requestAnimationFrame(boucle);

const egoutTout = new URLSearchParams(location.search).has("egout");
for (const id of ["courir", "rejouer"])
  ecran(id).addEventListener("click", () => {
    ecran("menu").hidden = true;
    ecran("fin").hidden = true;
    nouvellePartie();
    etat = "jeu";
    // ?egout : la partie commence sous terre (pour regarder les égouts tout de suite)
    if (egoutTout) passage = { vers: "egout", t: R.iris };
    toile.focus();
  });
