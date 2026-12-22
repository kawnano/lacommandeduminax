/**
 * Les objets de la rue en jouet, construits par le code comme les immeubles : obstacles, billets, mobilier, route.
 * Même matière que les figurines (plastique lisse, bords arrondis, couleurs franches) et plusieurs variantes par famille,
 * pour que deux obstacles du même genre ne se ressemblent pas, tout en se reconnaissant d'un coup d'œil :
 * bas (à sauter), barre en hauteur (à passer dessous), bloc (à éviter), long véhicule (à éviter).
 *
 * Repère d'un objet : x en travers de la rue (droite +), y vers le haut, z le long de la rue (vers le fond).
 * L'avant de l'objet, face au joueur, est en z = 0 ; il s'étend vers z > 0. Unités du jeu.
 * `texte(nom, rapport)` donne la zone de la texture des lettres (./rue.ts) où est écrit ce mot.
 */
import { hex, Maillage, melange, type Couleur, type Vec3 } from "./maillage";
import type { Hasard } from "./immeubles";

export type Texte = (nom: string, rapport: number) => readonly [number, number, number, number];
/** Les mots écrits sur les objets (ajoutés à la texture des enseignes), avec le rapport largeur / hauteur de leur bandeau. */
// Peu de mots : quatre obstacles seulement portent le leur, les autres se lisent à leur forme (le PO, 22/12 : « pas trop en mettre »).
export const ETIQUETTES: Readonly<Record<string, number>> = { "À PAYER": 0.82 / 0.15, CONTRÔLE: 1.06 / 0.4, IMPÔTS: 1.04 / 0.18, FISC: 0.88 / 0.24, "10": 0.4 / 0.2, "€": 1 };

const C = {
  blanc: hex("#f7f4ec"),
  creme: hex("#efe4cc"),
  rouge: hex("#d63a2a"),
  jaune: hex("#f2c230"),
  marine: hex("#22396b"),
  vert: hex("#2f9e6e"),
  noir: hex("#1d2733"),
  gris: hex("#8d98a0"),
  kraft: hex("#c99a5b"),
  orange: hex("#ec8a2a"),
  verre: hex("#3a6184"),
  bois: hex("#8a5a3a"),
};
const ROSE = hex("#f6c3bb"),
  BLEU_PALE = hex("#cfe5f2"),
  PAILLE = hex("#fff0b0");

/** Un repère tourné autour de l'axe vertical (pour un objet posé de travers). */
function lacet(a: number): readonly [Vec3, Vec3, Vec3] {
  const c = Math.cos(a),
    s = Math.sin(a);
  return [
    [c, 0, -s],
    [0, 1, 0],
    [s, 0, c],
  ];
}
function tangage(a: number): readonly [Vec3, Vec3, Vec3] {
  const c = Math.cos(a),
    s = Math.sin(a);
  return [
    [1, 0, 0],
    [0, c, -s],
    [0, s, c],
  ];
}
function roulis(a: number): readonly [Vec3, Vec3, Vec3] {
  const c = Math.cos(a),
    s = Math.sin(a);
  return [
    [c, s, 0],
    [-s, c, 0],
    [0, 0, 1],
  ];
}
/** Un cercle de n côtés, dans le sens inverse des aiguilles d'une montre. */
const cercle = (r: number, n = 14, cx = 0, cy = 0) => Array.from({ length: n }, (_, i) => [cx + r * Math.cos((i / n) * Math.PI * 2), cy + r * Math.sin((i / n) * Math.PI * 2)] as const);
/** Une roue : un cylindre couché le long de x, pneu sombre et jante claire. */
function roue(m: Maillage, x: number, y: number, z: number, r: number, l: number) {
  m.prisme(cercle(r, 14, z, y), x - l / 2, x + l / 2, C.noir, C.noir, { g: 0.2 }, "x");
  const s = Math.sign(x) || 1;
  m.prisme(cercle(r * 0.5, 10, z, y), x + (s * l) / 2 - 0.005, x + (s * l) / 2 + s * 0.012, C.gris, hex("#d9dee2"), { g: 0.6 }, "x");
}
/** Des rayures le long de x : une planche faite de morceaux de deux couleurs. */
function rayures(m: Maillage, x0: number, x1: number, y0: number, y1: number, z: number, d: number, n: number, a: Couleur, b: Couleur, r = 0.012) {
  const w = (x1 - x0) / n;
  for (let i = 0; i < n; i++) m.boite([x0 + w * (i + 0.5), (y0 + y1) / 2, z + d / 2], [w / 2, (y1 - y0) / 2, d / 2], i % 2 ? b : a, i === 0 || i === n - 1 ? r : 0.002);
}

/* ---------- À sauter : bas (moins de 0,5) ---------- */
function factures(h: Hasard, texte: Texte, v: number): Maillage {
  const m = new Maillage();
  const choix = <T>(l: readonly T[]) => l[Math.floor(h() * l.length)];
  if (v === 0) {
    // la pile de factures, bandeau rouge « À PAYER »
    const papiers = [C.blanc, PAILLE, BLEU_PALE, ROSE, C.blanc, C.creme];
    for (let i = 0; i < 6; i++) m.boite([(h() - 0.5) * 0.06, 0.035 + i * 0.068, 0.3 + (h() - 0.5) * 0.05], [0.4, 0.03, 0.27], papiers[i], 0.012, { axes: lacet((h() - 0.5) * 0.16) });
    m.boite([0, 0.2, -0.005], [0.41, 0.075, 0.012], C.rouge, 0.01, { uv: texte("À PAYER", 0.82 / 0.15), encre: 3 });
    // une enveloppe sur le dessus, et une facture qui s'envole
    m.boite([0.08, 0.44, 0.28], [0.2, 0.015, 0.13], C.blanc, 0.01, { axes: lacet(0.3) });
    m.boite([0.12, 0.46, 0.25], [0.05, 0.008, 0.03], C.rouge, 0.005, { axes: lacet(0.3) });
  } else if (v === 1) {
    // la caisse de dossiers « URGENT », rabats ouverts, chemises de couleur
    const kraft = melange(C.kraft, hex(choix(["#b98a4c", "#d4a96a"])), 0.5);
    m.boite([0, 0.21, 0.31], [0.4, 0.21, 0.3], kraft, 0.025);
    m.boite([0, 0.43, -0.02], [0.4, 0.012, 0.12], melange(kraft, C.noir, 0.08), 0.008, { axes: tangage(-0.9) });
    m.boite([0, 0.43, 0.64], [0.4, 0.012, 0.12], melange(kraft, C.noir, 0.08), 0.008, { axes: tangage(0.9) });
    const chemises = [C.jaune, C.marine, C.rouge, C.vert, C.orange];
    for (let i = 0; i < 5; i++) m.boite([-0.3 + i * 0.15, 0.44 + h() * 0.05, 0.31 + (h() - 0.5) * 0.2], [0.05, 0.06, 0.24], chemises[i], 0.01, { axes: roulis((h() - 0.5) * 0.3) });
    // l'étiquette rouge, sans mot
    m.boite([0, 0.24, -0.003], [0.2, 0.06, 0.01], C.rouge, 0.008);
  } else if (v === 2) {
    // la barrière basse de chantier, rayée, sur deux tréteaux
    for (const x of [-0.4, 0.4]) {
      m.boite([x, 0.19, 0.12], [0.03, 0.2, 0.025], C.blanc, 0.02, { axes: tangage(0.35) });
      m.boite([x, 0.19, 0.36], [0.03, 0.2, 0.025], C.blanc, 0.02, { axes: tangage(-0.35) });
    }
    rayures(m, -0.5, 0.5, 0.3, 0.46, 0.22, 0.05, 7, C.rouge, C.blanc);
    m.boule([0.44, 0.52, 0.245], 0.045, C.orange, { g: 0.7, lum: 1 });
  } else {
    // les cartons empilés, ruban adhésif
    m.boite([-0.04, 0.17, 0.32], [0.38, 0.17, 0.28], C.kraft, 0.02, { axes: lacet(0.05) });
    m.boite([-0.04, 0.345, 0.32], [0.07, 0.006, 0.285], hex("#e0c896"), 0.003, { axes: lacet(0.05) });
    m.boite([0.08, 0.42, 0.3], [0.22, 0.08, 0.17], melange(C.kraft, C.blanc, 0.2), 0.02, { axes: lacet(-0.2) });
    m.boite([0.08, 0.5, 0.3], [0.05, 0.005, 0.175], hex("#e0c896"), 0.003, { axes: lacet(-0.2) });
  }
  return m;
}

/* ---------- À passer dessous : une barre à partir de 1 ---------- */
function peage(h: Hasard, texte: Texte, v: number): Maillage {
  const m = new Maillage();
  if (v === 0) {
    // la barrière de péage : poteaux rayés, bras rouge et blanc, panneau « PÉAGE »
    for (const x of [-0.54, 0.54]) {
      m.boite([x, 0.04, 0.06], [0.1, 0.04, 0.1], C.noir, 0.02);
      for (let i = 0; i < 6; i++) m.boite([x, 0.08 + i * 0.25 + 0.125, 0.06], [0.06, 0.125, 0.06], i % 2 ? C.noir : C.jaune, i === 5 ? 0.04 : 0.003);
      m.boule([x, 1.63, 0.06], 0.06, C.rouge, { g: 0.8, lum: 1 });
    }
    rayures(m, -0.6, 0.6, 1.0, 1.14, 0.03, 0.06, 8, C.rouge, C.blanc, 0.03);
    // le feu du péage, rouge, au milieu
    m.boite([0, 1.33, 0.06], [0.12, 0.13, 0.05], C.noir, 0.04);
    m.boule([0, 1.33, 0.0], 0.07, C.rouge, { g: 0.8, lum: 1 });
  } else if (v === 1) {
    // la banderole « CONTRÔLE » tendue entre deux mâts
    const toile = h() < 0.5 ? C.marine : hex("#a8322a");
    for (const x of [-0.56, 0.56]) {
      m.boite([x, 0.83, 0.05], [0.035, 0.83, 0.035], C.blanc, 0.034);
      m.boule([x, 1.69, 0.05], 0.06, C.jaune, { g: 0.8 });
      m.boite([x, 0.04, 0.05], [0.09, 0.04, 0.09], C.noir, 0.03);
    }
    m.boite([0, 1.24, 0.05], [0.53, 0.2, 0.012], toile, 0.01, { uv: texte("CONTRÔLE", 1.06 / 0.4), encre: 1 });
    rayures(m, -0.53, 0.53, 1.02, 1.05, 0.04, 0.02, 9, C.jaune, toile, 0.005);
  } else {
    // le portique de chantier : cadre jaune, poutre à chevrons, gyrophare
    for (const x of [-0.56, 0.56]) {
      m.boite([x, 0.8, 0.08], [0.06, 0.8, 0.06], C.jaune, 0.04);
      m.boite([x, 0.03, 0.08], [0.14, 0.03, 0.14], C.noir, 0.02);
    }
    rayures(m, -0.62, 0.62, 1.0, 1.2, 0.02, 0.12, 10, C.jaune, C.noir, 0.04);
    m.boite([0, 1.24, 0.08], [0.1, 0.04, 0.06], C.noir, 0.02);
    m.boule([0, 1.33, 0.08], 0.07, C.orange, { g: 0.8, lum: 1 });
  }
  return m;
}

/* ---------- À éviter : un bloc (1,8 de haut) ---------- */
function guichet(h: Hasard, texte: Texte, v: number): Maillage {
  const m = new Maillage();
  if (v === 0) {
    // le guichet des impôts, fermé
    const corps = h() < 0.5 ? C.creme : hex("#e8d8bd");
    m.boite([0, 0.8, 0.45], [0.46, 0.8, 0.42], corps, 0.07);
    m.boite([0, 1.68, 0.43], [0.52, 0.09, 0.47], C.marine, 0.05, { uv: texte("IMPÔTS", 1.04 / 0.18), encre: 1 });
    m.boite([0, 1.06, 0.02], [0.34, 0.26, 0.02], C.verre, 0.03, { g: 0.9 });
    for (let i = 1; i < 5; i++) m.boite([-0.34 + i * 0.136, 1.06, -0.005], [0.012, 0.26, 0.012], C.noir, 0.006);
    m.boite([0, 0.76, -0.04], [0.42, 0.03, 0.08], melange(corps, C.noir, 0.25), 0.02);
    // le rideau tiré derrière la vitre
    m.boite([0, 1.0, 0.035], [0.32, 0.2, 0.008], melange(corps, C.noir, 0.35), 0.006);
    m.boite([0, 0.38, -0.002], [0.3, 0.26, 0.02], melange(corps, C.noir, 0.12), 0.03);
  } else if (v === 1) {
    // le kiosque à journaux, toit en dôme, revues en vitrine
    const vert = h() < 0.6 ? hex("#2f7a55") : hex("#2b5d8a");
    m.boite([0, 0.75, 0.45], [0.46, 0.75, 0.42], vert, 0.08);
    m.prisme(
      [
        [-0.54, 1.5],
        [0.54, 1.5],
        [0.36, 1.72],
        [-0.36, 1.72],
      ],
      -0.06,
      0.96,
      hex("#c62a1b"),
      hex("#c62a1b"),
      { g: 0.5 },
    );
    m.boule([0, 1.78, 0.45], 0.08, C.jaune, { g: 0.8 });
    m.boite([0, 1.36, -0.002], [0.4, 0.06, 0.015], C.creme, 0.02);
    const revues = [C.rouge, C.jaune, hex("#7b5cff"), C.blanc, hex("#3b6fb6"), C.orange, ROSE, C.vert];
    for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) m.boite([-0.3 + i * 0.2, 0.55 + r * 0.24, -0.01], [0.075, 0.1, 0.012], revues[(r * 4 + i + Math.floor(h() * 8)) % revues.length], 0.01, { axes: roulis((h() - 0.5) * 0.12) });
  } else {
    // le distributeur de billets de la banque
    const corps = h() < 0.5 ? hex("#7f97b8") : hex("#a7b4be");
    m.boite([0, 0.82, 0.4], [0.4, 0.82, 0.38], corps, 0.06);
    m.boite([0, 1.7, 0.38], [0.46, 0.07, 0.44], C.marine, 0.05);
    // le sigle : une pièce d'or frappée de l'euro
    m.prisme(cercle(0.15, 20, 0, 1.42), -0.03, 0.0, C.jaune, C.jaune, { g: 0.7 });
    m.boite([0, 1.42, -0.031], [0.105, 0.105, 0.004], C.jaune, 0.004, { uv: texte("€", 1), encre: 2 });
    m.boite([0, 1.12, 0.005], [0.22, 0.15, 0.015], hex("#2c4e63"), 0.02, { g: 0.9, lum: 0.35 });
    for (let r = 0; r < 3; r++) for (let i = 0; i < 3; i++) m.boite([-0.08 + i * 0.08, 0.86 - r * 0.06, -0.01], [0.03, 0.022, 0.012], r === 2 && i === 2 ? C.vert : C.blanc, 0.01);
    m.boite([0, 0.62, -0.01], [0.16, 0.015, 0.015], C.noir, 0.008);
  }
  return m;
}

/* ---------- À éviter : un long véhicule (2,6) ---------- */
function fourgon(h: Hasard, texte: Texte, v: number): Maillage {
  const m = new Maillage();
  const L = 2.6;
  const [corps, bande, mot, encre, phare] =
    v === 0
      ? [hex(h() < 0.5 ? "#3d464c" : "#4a4f63"), C.jaune, "FISC", 2, hex("#3b7bff")]
      : v === 1
        ? [C.blanc, C.marine, "", 1, C.orange]
        : [hex("#2f7a55"), C.jaune, "€", 2, C.orange];
  // caisse arrière (face au joueur), cabine au fond, plus basse
  m.boite([0, 0.86, 0.95], [0.5, 0.6, 0.87], corps, 0.1);
  m.boite([0, 0.7, 2.18], [0.48, 0.42, 0.42], corps, 0.12);
  m.boite([0, 0.98, 2.42], [0.42, 0.16, 0.16], C.verre, 0.06, { g: 0.9 });
  m.boite([0, 0.36, 1.3], [0.52, 0.08, 1.3], C.noir, 0.04);
  // portes arrière, vitres, bandeau, feux, plaque
  m.boite([0, 0.95, 0.07], [0.006, 0.5, 0.01], melange(corps, C.noir, 0.35), 0.003);
  for (const x of [-0.24, 0.24]) m.boite([x, 1.22, 0.07], [0.16, 0.13, 0.012], C.verre, 0.03, { g: 0.9 });
  // un mot (FISC), un sigle (€) ou rien : la bande seule
  if (mot === "€") m.boite([0, 0.8, 0.065], [0.12, 0.12, 0.012], bande, 0.02, { uv: texte(mot, 1), encre });
  else m.boite([0, 0.8, 0.065], [0.44, 0.12, 0.012], bande, 0.02, mot ? { uv: texte(mot, 0.88 / 0.24), encre } : {});
  if (mot === "€") m.boite([0, 0.8, 0.068], [0.44, 0.04, 0.008], bande, 0.01);
  for (const x of [-0.42, 0.42]) m.boite([x, 0.55, 0.07], [0.05, 0.09, 0.015], C.rouge, 0.02, { g: 0.8, lum: 0.6 });
  m.boite([0, 0.36, 0.0], [0.5, 0.06, 0.05], C.noir, 0.03);
  m.boite([0, 0.5, 0.06], [0.12, 0.04, 0.012], C.blanc, 0.01);
  // gyrophare sur le toit
  m.boite([0, 1.48, 0.5], [0.12, 0.03, 0.08], C.noir, 0.02);
  m.boule([0, 1.55, 0.5], 0.07, phare, { g: 0.8, lum: 1 });
  for (const z of [0.55, 2.15]) for (const x of [-0.46, 0.46]) roue(m, x, 0.22, z, 0.2, 0.14);
  void L;
  return m;
}

/* ---------- À ramasser ---------- */
function billet(texte: Texte): Maillage {
  const m = new Maillage();
  m.boite([0, 0, 0], [0.25, 0.135, 0.012], hex("#8cc49a"), 0.012, { g: 0.4 });
  // le « 10 » des deux côtés : le billet tourne sur lui-même
  m.boite([0, 0, -0.004], [0.2, 0.1, 0.01], hex("#bfe3c6"), 0.01, { uv: texte("10", 0.4 / 0.2), encre: 2 });
  m.boite([0, 0, 0.004], [0.2, 0.1, 0.01], hex("#bfe3c6"), 0.01, { uv: texte("10", 0.4 / 0.2), encre: 2, axes: lacet(Math.PI) });
  return m;
}
function carte(texte: Texte): Maillage {
  const m = new Maillage();
  m.boite([0, 0, 0], [0.25, 0.2, 0.015], C.blanc, 0.02, { g: 0.5 });
  m.boite([0, 0, 0.004], [0.27, 0.22, 0.012], C.jaune, 0.02, { g: 0.8 });
  // la flèche qui monte, en relief
  const f: [number, number][] = [
    [-0.18, -0.1],
    [-0.05, 0.02],
    [0.03, -0.04],
    [0.13, 0.07],
    [0.09, 0.1],
    [0.19, 0.14],
    [0.18, 0.03],
    [0.15, 0.06],
    [0.03, -0.08],
    [-0.05, -0.02],
    [-0.16, -0.13],
  ];
  m.prisme(f, -0.03, -0.012, C.rouge, C.rouge, { g: 0.6 });
  void texte;
  return m;
}

/* ---------- Le mobilier ---------- */
/** Le lampadaire, bras tourné vers -x (vers la route quand il est à droite). */
function lampadaire(couleur: Couleur): Maillage {
  const m = new Maillage();
  m.boite([0, 0.1, 0], [0.1, 0.1, 0.1], couleur, 0.04);
  m.boite([0, 1.55, 0], [0.045, 1.45, 0.045], couleur, 0.044);
  m.boule([0, 3.0, 0], 0.07, couleur);
  for (let i = 0; i < 4; i++) {
    const a = (i / 3) * 1.2;
    m.boite([-0.08 - Math.sin(a) * 0.22, 2.98 + Math.cos(a) * 0.08 - 0.02 * i, 0], [0.04, 0.035, 0.035], couleur, 0.03);
  }
  m.boite([-0.42, 2.9, 0], [0.13, 0.05, 0.13], couleur, 0.05);
  m.boite([-0.42, 2.82, 0], [0.09, 0.05, 0.09], hex("#fff3cf"), 0.04, { g: 0.6, lum: 1 });
  return m;
}
/** L'arbre d'alignement, au bord du trottoir : feuillage haut et penché vers -x (la route quand il est à droite), pour ne jamais entrer dans les stores ni les balcons. */
function arbre(h: Hasard): Maillage {
  const m = new Maillage();
  m.boite([0, 0.02, 0], [0.34, 0.02, 0.34], hex("#5b646a"), 0.02);
  m.boite([0, 0.03, 0], [0.24, 0.02, 0.24], hex("#7a5a3d"), 0.02);
  m.boite([0, 0.85, 0], [0.06, 0.85, 0.06], hex("#7a5236"), 0.055);
  const fleuri = h() < 0.25;
  const verts = fleuri ? [hex("#f3b3c2"), hex("#f7c9d4"), hex("#eda0b4")] : [hex("#5d9a56"), hex("#6fb064"), hex("#4e8a4d")];
  for (const [x, y, z, r, c] of [
    [-0.12, 2.3, 0, 0.44, 0],
    [-0.42, 2.02, 0.05, 0.32, 1],
    [0.1, 2.05, -0.05, 0.3, 2],
    [-0.12, 1.98, -0.3, 0.3, 1],
    [-0.14, 2.0, 0.3, 0.3, 2],
  ] as const)
    m.boule([x, y, z], r, verts[c], { g: 0.25 }, 3);
  return m;
}
/** La plaque d'égout : le monde du rat, sous la route. */
function plaque(): Maillage {
  const m = new Maillage();
  m.prisme(cercle(0.32, 18), 0, 0.012, hex("#59636a"), hex("#69737a"), { g: 0.5 }, "y");
  for (const z of [-0.14, -0.05, 0.04, 0.13]) m.boite([0, 0.016, z], [Math.sqrt(0.28 ** 2 - z * z), 0.006, 0.018], hex("#4c555b"), 0.004);
  return m;
}

/**
 * Un morceau de rue de 12 de long (de z = 0 à 12), qui se répète sans couture : chaussée, pointillés entre les couloirs,
 * bordures et trottoirs en dalles. `voie` : écart entre deux couloirs ; `route` : demi-largeur de la chaussée.
 */
export const LONGUEUR_ROUTE = 12;
function route(voie: number, demi: number, facade: number): Maillage {
  const m = new Maillage();
  const L = LONGUEUR_ROUTE;
  m.boite([0, -0.05, L / 2], [demi, 0.05, L / 2 + 0.002], hex("#8b969d"), 0, { g: 0.12 });
  for (const x of [-voie / 2, voie / 2]) for (let k = 0; k < 4; k++) m.boite([x, 0.004, k * 3 + 0.85], [0.05, 0.004, 0.65], hex("#f4f6f6"), 0.004, { g: 0.2 });
  for (const s of [-1, 1]) {
    m.boite([s * (demi + 0.07), 0.07, L / 2], [0.07, 0.07, L / 2 + 0.002], hex("#c3cbd0"), 0.02, { g: 0.2 });
    const w = facade - demi - 0.14;
    // le trottoir : dalles légèrement inégales, comme des pièces de jeu de construction
    m.boite([s * (demi + 0.14 + w / 2), 0.05, L / 2], [w / 2 + 0.01, 0.05, L / 2 + 0.002], hex("#aab3b8"), 0, { g: 0.1 });
    for (let k = 0; k < 8; k++) {
      const teinte = k % 3 === 0 ? hex("#dfe4e7") : k % 3 === 1 ? hex("#d6dce0") : hex("#dbe1e4");
      m.boite([s * (demi + 0.14 + w / 2), 0.11, k * 1.5 + 0.75], [w / 2 - 0.02, 0.022, 0.73], teinte, 0.018, { g: 0.15 });
    }
  }
  return m;
}

export type Modeles = {
  factures: Maillage[];
  peage: Maillage[];
  guichet: Maillage[];
  fourgon: Maillage[];
  billet: Maillage;
  carte: Maillage;
  lampadaire: Maillage;
  arbres: Maillage[];
  plaque: Maillage;
  route: Maillage;
};
/** Tous les objets de la rue, avec leurs variantes. */
export function modeles(h: Hasard, texte: Texte, rue: { voie: number; route: number; facade: number }): Modeles {
  return {
    factures: [0, 1, 2, 3, 0, 1].map((v) => factures(h, texte, v)),
    peage: [0, 1, 2, 1].map((v) => peage(h, texte, v)),
    guichet: [0, 1, 2, 1, 0].map((v) => guichet(h, texte, v)),
    fourgon: [0, 1, 2, 0].map((v) => fourgon(h, texte, v)),
    billet: billet(texte),
    carte: carte(texte),
    lampadaire: lampadaire(hex("#2f4a3a")),
    arbres: [0, 1, 2].map(() => arbre(h)),
    plaque: plaque(),
    route: route(rue.voie, rue.route, rue.facade),
  };
}
