/**
 * Le visage qui bouge, modelé dans la figurine elle-même.
 *
 * Les modèles de `public/bande/visages/` sont les figurines d'origine sans leurs yeux, leurs sourcils ni leur bouche
 * (docs/design/expressions/nus.mjs). Ici, la peau se plie (joues qui montent, mâchoire qui descend, paupières qui gonflent),
 * la bouche s'y ouvre pour de bon, et les traits sont de vrais volumes ajoutés au même maillage : même lumière, même matière,
 * même dessin que le reste de la figurine. Au repos, elle est identique à la sculpture.
 *
 * Tout se passe en nombres, sans carte graphique : n'importe quel moteur qui lit les `.corps` peut l'afficher
 * (il suffit d'effacer les points dont la dernière case de `reste` est négative : l'intérieur de la bouche).
 * Les nombres d'une expression viennent de src/lib/expressions.ts, la place des traits de src/lib/visages.ts.
 */
import type { Couleur, Visage } from "@/lib/visages";

/** Un modèle relu (`deballer` de src/components/site/tetes3d.ts). */
export type Maillage = { n: number; echelle: number; portee: number; indices: Uint16Array; points: Int16Array; reste: Int8Array; couleurs: Uint8Array };
/** Comment le repère de la tête est passé dans le fichier : `(p - centre) / k`. */
export type Cadrage = { centre: number; k: number };
/** Les figurines entières (cuire-corps.mjs). */
export const CADRAGE_CORPS: Cadrage = { centre: 1.15 / 0.9, k: 0.8 / 0.9 };

export type VisagePret = Maillage & {
  /** Les points qui bougent sont rangés au début : seuls ceux-là sont à renvoyer à la carte graphique. */
  mobiles: number;
  /** Donne au visage les traits d'une expression. Rend le premier point qui a changé (tout est à renvoyer de là à `mobiles`), ou -1. */
  modeler: (traits: Float32Array) => number;
};

type V3 = [number, number, number];
const { abs, cos, exp, hypot, max, min, PI, pow, sign, sin, sqrt } = Math;
const borne = (x: number, a: number, b: number) => min(b, max(a, x));
const pente = (a: number, b: number, x: number) => {
  const t = borne((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const mele = (a: number, b: number, t: number) => a + (b - a) * t;
const bosse = (x: number, y: number, rx: number, ry: number) => {
  const d = (x * x) / (rx * rx) + (y * y) / (ry * ry);
  return d > 7 ? 0 : exp(-d);
};

/** Le visage dans le repère de la tête : ce qui peut se plier. */
const ZONE = { x: 0.5, bas: 0.8, haut: 1.76, z: 0.08 };
const ROSE = [0.78, 0.2, 0.2] as const;
/** Le relevé de la peau, pour poser les traits dessus. */
const CARTE = { x: 0.46, bas: 0.86, haut: 1.74, n: 112 };
/** Plus de finesse dans les nombres que dans le fichier : les petits volumes (reflets, cils) en ont besoin. */
const FINESSE = 15;

/** Les pièces du visage : des petites nappes de points, `large` sur `haut`. */
const PIECES = {
  bouche: [44, 15], levre: [64, 11], dentsHaut: [33, 8], dentsBas: [33, 8], langue: [29, 13], langueTiree: [25, 24], croc0: [13, 11], croc1: [13, 11],
  sourcil0: [19, 13], sourcil1: [19, 13], veine0: [9, 9], veine1: [9, 9], veine2: [9, 9], veine3: [9, 9],
  // À partir d'ici, ce qui bouge souvent sans que la peau se plie : un regard, un clignement.
  oeil0: [25, 9], oeil1: [25, 9], pupille0: [21, 6], pupille1: [21, 6],
  reflet0: [11, 5], reflet1: [11, 5], reflet2: [9, 4], reflet3: [9, 4],
  paupiere0: [19, 11], paupiere1: [19, 11], paupiere2: [19, 9], paupiere3: [19, 9],
  cil0: [9, 9], cil1: [9, 9], cil2: [9, 9], cil3: [9, 9],
  forme0: [49, 9], forme1: [49, 9], trait0: [11, 11], trait1: [11, 11], trait2: [11, 11], trait3: [11, 11],
  goutte0: [13, 9], goutte1: [13, 9], goutte2: [13, 9], goutte3: [13, 9], goutte4: [13, 9],
} as const;
type Piece = keyof typeof PIECES;
/** Les nappes parcourues à l'envers : leur dehors est de l'autre côté. */
const ENVERS = new Set<Piece>(["levre", "dentsHaut", "paupiere0", "paupiere1", "langue", "oeil0", "oeil1", "pupille0", "pupille1", "reflet0", "reflet1", "reflet2", "reflet3"]);

const proche = (a: readonly number[], b: readonly number[], e: number) => hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) < e;

/** Prépare une figurine : range ses points, relève sa peau, ajoute les pièces du visage. */
export function creerVisage3d(m: Maillage, v: Visage, cadrage?: Cadrage): VisagePret {
  const etapes = preparer(m, v, cadrage);
  for (;;) {
    const e = etapes.next();
    if (e.done) return e.value;
  }
}

/** La même chose, par petits morceaux : sur un téléphone, la page garde la main entre deux étapes. */
export async function creerVisage3dDoucement(m: Maillage, v: Visage, cadrage?: Cadrage): Promise<VisagePret> {
  const etapes = preparer(m, v, cadrage);
  for (;;) {
    const e = etapes.next();
    if (e.done) return e.value;
    await new Promise((suite) => setTimeout(suite, 0));
  }
}

function* preparer(m: Maillage, v: Visage, cadrage: Cadrage = CADRAGE_CORPS): Generator<undefined, VisagePret> {
  const [pe, px, py, pz] = v.place ?? [1, 0, 0, 0];
  const pas = m.echelle / 2047;
  // --- 1. Les points, en nombres simples ; et les morceaux dont la figurine est faite.
  const xs = new Float64Array(m.n), ys = new Float64Array(m.n), zs = new Float64Array(m.n);
  const parent = new Int32Array(m.n);
  for (let i = 0; i < m.n; i++) {
    xs[i] = (m.points[i * 4] * pas * cadrage.k - px) / pe;
    ys[i] = (m.points[i * 4 + 1] * pas * cadrage.k + cadrage.centre - py) / pe;
    zs[i] = (m.points[i * 4 + 2] * pas * cadrage.k - pz) / pe;
    parent[i] = i;
  }
  /** La normale d'un point, rangée dans `U`. */
  const U: V3 = [0, 0, 0];
  const normale = (i: number) => {
    let x = m.reste[i * 12] / 127, y = m.reste[i * 12 + 1] / 127;
    const z = 1 - abs(x) - abs(y);
    if (z < 0) [x, y] = [(1 - abs(y)) * (x < 0 ? -1 : 1), (1 - abs(x)) * (y < 0 ? -1 : 1)];
    const l = sqrt(x * x + y * y + z * z);
    U[0] = x / l; U[1] = y / l; U[2] = z / l;
    return U;
  };
  const chef = (i: number) => {
    while (parent[i] !== i) i = parent[i] = parent[parent[i]];
    return i;
  };
  for (let f = 0; f < m.indices.length; f += 3) {
    parent[chef(m.indices[f])] = chef(m.indices[f + 1]);
    parent[chef(m.indices[f + 1])] = chef(m.indices[f + 2]);
  }
  type Morceau = { n: number; bas: number; haut: number; large: number; devant: number; couleur: number[] };
  const morceaux = new Map<number, Morceau>();
  for (let i = 0; i < m.n; i++) {
    const c = chef(i);
    let o = morceaux.get(c);
    if (!o) morceaux.set(c, (o = { n: 0, bas: 9, haut: -9, large: 0, devant: -9, couleur: [0, 0, 0] }));
    o.n++;
    o.bas = min(o.bas, ys[i]);
    o.haut = max(o.haut, ys[i]);
    o.large = max(o.large, abs(xs[i]));
    o.devant = max(o.devant, zs[i]);
    for (let k = 0; k < 3; k++) o.couleur[k] += (m.couleurs[i * 4 + k] / 255) ** 2;
  }
  for (const o of morceaux.values()) o.couleur = o.couleur.map((x) => x / o.n);

  yield;
  const [bcx, bcy] = v.bouche;
  // La peau : le morceau le plus en avant entre les yeux et la bouche, à côté du nez. La barbe : ce qui la couvre autour de la bouche.
  const menton = v.menton ?? 1.045;
  const sousPoint = (x: number, y: number) => {
    let mieux = -1, z = -9;
    for (let i = 0; i < m.n; i++)
      if (zs[i] > z && (xs[i] - x) ** 2 + (ys[i] - y) ** 2 < 0.045 ** 2 && normale(i)[2] > 0.2 && !(v.devant ?? []).some((d) => proche(morceaux.get(chef(i))!.couleur, d, 0.06))) {
        mieux = chef(i);
        z = zs[i];
      }
    return mieux;
  };
  const peau = sousPoint(v.oeil[0] * 0.98, v.oeil[1]);
  const molle = (c: number) => {
    const o = morceaux.get(c)!;
    if (c === peau) return true;
    if (o.haut < max(menton + 0.02, bcy + 0.03) || o.bas < 0.72 || o.devant < 0.25) return false;
    return !(v.devant ?? []).some((d) => proche(o.couleur, d, 0.06));
  };
  const fendue = (c: number) => {
    const o = morceaux.get(c)!;
    return c === peau || !!(v.fourrure && proche(o.couleur, v.fourrure, 0.06)) || (molle(c) && o.large > 0.3 && o.bas < bcy - 0.02 && o.haut < v.oeil[1] + 0.12);
  };
  const etats = new Map([...morceaux.keys()].map((c) => [c, { molle: molle(c), fendue: fendue(c) }]));

  // La suite ne regarde que les pièces qui bougent avec le visage : le reste de la figurine est recopié tel quel à la fin.
  /** Points et normales (3 nombres), couleurs (4), lumière (9), les uns à la suite des autres ; et pour chacun, sa pièce. */
  const P: number[] = [], N: number[] = [], C: number[] = [], S: number[] = [], piece: number[] = [];
  /** Sa pièce bouge avec le visage, sa pièce peut s'ouvrir. */
  const estMolle: boolean[] = [], estFendue: boolean[] = [];
  const ici = new Int32Array(m.n).fill(-1), fixes: number[] = [];
  for (let i = 0; i < m.n; i++) {
    const c = chef(i), e = etats.get(c)!;
    if (!e.molle && !e.fendue) { ici[i] = -1 - fixes.length; fixes.push(i); continue; }
    ici[i] = piece.length;
    piece.push(c);
    estMolle.push(e.molle);
    estFendue.push(e.fendue);
    P.push(xs[i], ys[i], zs[i]);
    normale(i);
    N.push(U[0], U[1], U[2]);
    for (let k = 0; k < 4; k++) C.push(m.couleurs[i * 4 + k] / 255);
    for (let k = 2; k < 11; k++) S.push(m.reste[i * 12 + k] / 127);
  }
  let T: number[] = [];
  const fixesT: number[] = [];
  for (let f = 0; f < m.indices.length; f++) {
    const i = ici[m.indices[f]];
    if (i < 0) fixesT.push(-1 - i);
    else T.push(i);
  }

  yield;
  const zoneLisse = (i: number) => abs(P[i * 3]) < 0.46 && P[i * 3 + 1] > menton - 0.05 && P[i * 3 + 1] < v.sourcil[1] + 0.12 && P[i * 3 + 2] > 0.1;
  // --- 2. Autour de la bouche, la peau est redécoupée plus fin : le bord de la bouche y est net.
  let maille = 0.022;
  let zoneFine = (i: number) => abs(P[i * 3]) < 0.44 && P[i * 3 + 1] < v.sourcil[1] + 0.1 && P[i * 3 + 1] > bcy - 0.3 && P[i * 3 + 2] > 0.12;
  const milieux = new Map<number, number>();
  const couper = (a: number, b: number) => {
    if (!estFendue[a] || !zoneFine(a) || !zoneFine(b)) return -1;
    const a3 = a * 3, b3 = b * 3, ax = P[a3], ay = P[a3 + 1], az = P[a3 + 2], bx = P[b3], by = P[b3 + 1], bz = P[b3 + 2];
    if ((ax - bx) ** 2 + (ay - by) ** 2 + (az - bz) ** 2 < maille * maille) return -1;
    const cle = min(a, b) * 65536 + max(a, b);
    let i = milieux.get(cle);
    if (i === undefined) {
      i = piece.length;
      milieux.set(cle, i);
      const qx = (ax + bx) / 2, qy = (ay + by) / 2, qz = (az + bz) / 2;
      const nax = N[a3], nay = N[a3 + 1], naz = N[a3 + 2], nbx = N[b3], nby = N[b3 + 1], nbz = N[b3 + 2];
      // Le milieu suit la courbe de la peau, pas la corde.
      const da = nax * (ax - qx) + nay * (ay - qy) + naz * (az - qz), db = nbx * (bx - qx) + nby * (by - qy) + nbz * (bz - qz);
      P.push(qx + (nax * da + nbx * db) * 0.5, qy + (nay * da + nby * db) * 0.5, qz + (naz * da + nbz * db) * 0.5);
      const nx = nax + nbx, ny = nay + nby, nz = naz + nbz, l = sqrt(nx * nx + ny * ny + nz * nz) || 1;
      N.push(nx / l, ny / l, nz / l);
      for (let k = 0; k < 4; k++) C.push((C[a * 4 + k] + C[b * 4 + k]) / 2);
      for (let k = 0; k < 9; k++) S.push((S[a * 9 + k] + S[b * 9 + k]) / 2);
      piece.push(piece[a]);
      estMolle.push(estMolle[a]);
      estFendue.push(estFendue[a]);
    }
    return i;
  };
  for (let tour = 0; tour < 2; tour++) {
    const suite: number[] = [];
    milieux.clear();
    if (tour) maille = 0.013;
    if (tour) zoneFine = (i: number) => abs(P[i * 3] - bcx) < 0.27 && P[i * 3 + 1] < bcy + 0.13 && P[i * 3 + 1] > bcy - 0.27 && P[i * 3 + 2] > 0.12;
    for (let f = 0; f < T.length; f += 3) {
      const a = T[f], b = T[f + 1], c = T[f + 2];
      const ab = couper(a, b), bc = couper(b, c), ca = couper(c, a);
      const nb = +(ab >= 0) + +(bc >= 0) + +(ca >= 0);
      if (!nb) suite.push(a, b, c);
      else if (nb === 3) suite.push(a, ab, ca, ab, b, bc, ca, bc, c, ab, bc, ca);
      else {
        // Un ou deux côtés coupés : on tourne le triangle pour que le premier côté coupé soit a-b.
        const [x, y, z, xy, yz] = ab >= 0 && ca < 0 ? [a, b, c, ab, bc] : bc >= 0 && ab < 0 ? [b, c, a, bc, ca] : [c, a, b, ca, ab];
        if (yz < 0) suite.push(x, xy, z, xy, y, z);
        else suite.push(xy, y, yz, x, xy, yz, x, yz, z);
      }
    }
    T = suite;
    yield;
  }
  const nb = piece.length;

  // Le grain du calcul de la lumière se lisse d'un point à ses voisins : la peau est unie.
  // Les voisins de chaque point à lisser, rangés à la suite : ceux du point `i` vont de `debut[i]` à `debut[i + 1]`.
  const debut = new Int32Array(nb + 1), lisses: number[] = [];
  const lisse = new Uint8Array(nb);
  for (let i = 0; i < nb; i++) if (estMolle[i] && zoneLisse(i)) lisse[i] = 1;
  for (let f = 0; f < T.length; f++) if (lisse[T[f]]) debut[T[f] + 1]++;
  for (let i = 0; i < nb; i++) {
    if (debut[i + 1]) lisses.push(i);
    debut[i + 1] += debut[i];
  }
  const voisins = new Int32Array(debut[nb]), rang = debut.slice();
  for (let f = 0; f < T.length; f += 3) for (let k = 0; k < 3; k++) if (lisse[T[f + k]]) voisins[rang[T[f + k]]++] = T[f + ((k + 1) % 3)];
  /** La moyenne d'un point (`n` nombres) et de ses voisins, plusieurs fois de suite. */
  const lisser = (V: number[], n: number, tours: number, meler: (o: number, moyenne: Float64Array) => void) => {
    const moyenne = new Float64Array(n);
    for (let tour = 0; tour < tours; tour++) {
      const avantLissage = Float64Array.from(V);
      for (const i of lisses) {
        const de = debut[i], a = debut[i + 1];
        for (let k = 0; k < n; k++) {
          let q = 0;
          for (let j = de; j < a; j++) q += avantLissage[voisins[j] * n + k];
          moyenne[k] = q / (a - de);
        }
        meler(i * n, moyenne);
      }
    }
  };
  lisser(S, 9, 4, (o, q) => { for (let k = 0; k < 9; k++) S[o + k] = S[o + k] * 0.4 + q[k] * 0.6; });
  // Les cassures de la sculpture (l'arête du nez) s'adoucissent un peu : leurs reflets étaient hachés.
  lisser(N, 3, 3, (o, q) => {
    const x = N[o] + q[0], y = N[o + 1] + q[1], z = N[o + 2] + q[2], t = sqrt(x * x + y * y + z * z) || 1;
    N[o] = x / t; N[o + 1] = y / t; N[o + 2] = z / t;
  });

  yield;
  // --- 3. Le relevé de la peau, vu de face : hauteur, ombre et couleur en chaque point.
  const G = CARTE.n;
  const Z = new Float32Array(G * G).fill(-9), O = new Float32Array(G * G), K = new Float32Array(G * G * 3), NU = new Float32Array(G * G);
  const gx = (x: number) => ((x + CARTE.x) / (2 * CARTE.x)) * (G - 1);
  const gy = (y: number) => ((y - CARTE.bas) / (CARTE.haut - CARTE.bas)) * (G - 1);
  for (let f = 0; f < T.length; f += 3) {
    const i0 = T[f], i1 = T[f + 1], i2 = T[f + 2], z0 = P[i0 * 3 + 2], z1 = P[i1 * 3 + 2], z2 = P[i2 * 3 + 2];
    if (!estFendue[i0] || z0 < 0 || z1 < 0 || z2 < 0) continue;
    const ax = gx(P[i0 * 3]), ay = gy(P[i0 * 3 + 1]), bx = gx(P[i1 * 3]), by = gy(P[i1 * 3 + 1]), cx = gx(P[i2 * 3]), cy = gy(P[i2 * 3 + 1]);
    const d = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
    if (d <= 1e-9) continue;
    const nue = piece[i0] === peau ? 1 : 0;
    const y1 = min(G - 1, max(ay, by, cy)), x0 = max(0, Math.ceil(min(ax, bx, cx))), x1 = min(G - 1, max(ax, bx, cx));
    for (let y = max(0, Math.ceil(min(ay, by, cy))); y <= y1; y++)
      for (let x = x0; x <= x1; x++) {
        const u = ((x - ax) * (cy - ay) - (cx - ax) * (y - ay)) / d;
        const w = ((bx - ax) * (y - ay) - (x - ax) * (by - ay)) / d;
        if (u < -1e-4 || w < -1e-4 || u + w > 1.0001) continue;
        const r = 1 - u - w, z = z0 * r + z1 * u + z2 * w, i = y * G + x;
        if (z <= Z[i]) continue;
        Z[i] = z;
        NU[i] = nue;
        O[i] = borne(((S[i0 * 9] * r + S[i1 * 9] * u + S[i2 * 9] * w) * m.portee * 127) / 63 / 0.282095, 0, 1);
        for (let k = 0; k < 3; k++) K[i * 3 + k] = C[i0 * 4 + k] ** 2 * r + C[i1 * 4 + k] ** 2 * u + C[i2 * 4 + k] ** 2 * w;
      }
  }
  yield;
  // Là où il n'y a pas de peau (bord de la tête), le relevé se prolonge.
  let bord: number[] = [];
  for (let i = 0; i < G * G; i++) if (Z[i] < -8) bord.push(i);
  while (bord.length) {
    const vides: [number, number][] = [], apres: number[] = [];
    for (const i of bord) {
      const x = i % G, j = x > 0 && Z[i - 1] > -8 ? i - 1 : x < G - 1 && Z[i + 1] > -8 ? i + 1 : i >= G && Z[i - G] > -8 ? i - G : i < G * G - G && Z[i + G] > -8 ? i + G : -1;
      if (j < 0) apres.push(i);
      else vides.push([i, j]);
    }
    if (!vides.length) break;
    for (const [i, j] of vides) {
      Z[i] = Z[j] - 0.012;
      O[i] = O[j];
      NU[i] = NU[j];
      for (let k = 0; k < 3; k++) K[i * 3 + k] = K[j * 3 + k];
    }
    bord = apres;
  }
  // Une barbe est faite de mèches : la bouche s'y pose sur une surface lissée.
  const barbe = [...etats].some(([c, e]) => e.fendue && c !== peau);
  // Le creux de la bouche, lui, part d'une surface toute lisse : sinon les mèches s'y voient de l'intérieur.
  const ZL = barbe ? Z.slice() : Z;
  for (const [A, tours] of barbe ? [[Z, 14], [ZL, 60]] as const : [])
    for (let tour = 0; tour < tours; tour++) {
      const Z0 = A.slice();
      for (let j = 1; j < G - 1 && CARTE.bas + (j / (G - 1)) * (CARTE.haut - CARTE.bas) < bcy + 0.13; j++)
        for (let i = 1; i < G - 1; i++) {
          const q = j * G + i;
          A[q] = Z0[q] * 0.4 + (Z0[q - 1] + Z0[q + 1] + Z0[q - G] + Z0[q + G]) * 0.15;
        }
    }
  const relever = (A: Float32Array, x: number, y: number, pasA = 1, k = 0) => {
    const u = borne(gx(x), 0, G - 1.001), w = borne(gy(y), 0, G - 1.001);
    const i = Math.floor(u), j = Math.floor(w), a = u - i, b = w - j, q = (j * G + i) * pasA + k;
    return (A[q] * (1 - a) + A[q + pasA] * a) * (1 - b) + (A[q + G * pasA] * (1 - a) + A[q + G * pasA + pasA] * a) * b;
  };

  yield;
  // Sa pente, en largeur et en hauteur.
  const PX = new Float32Array(G * G), PY = new Float32Array(G * G);
  for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) {
    const x = (i / (G - 1)) * 2 * CARTE.x - CARTE.x, y = CARTE.bas + (j / (G - 1)) * (CARTE.haut - CARTE.bas), e = barbe ? 0.055 : 0.012;
    PX[j * G + i] = (relever(ZL, x - e, y) - relever(ZL, x + e, y)) / (2 * e);
    PY[j * G + i] = (relever(ZL, x, y - e) - relever(ZL, x, y + e)) / (2 * e);
  }
  // Le dessous du nez : la bouche grande ouverte s'arrête là.
  let nez = 9;
  for (let y = bcy + 0.02; y < v.oeil[1]; y += 0.004) if (relever(Z, bcx, y) - (relever(Z, bcx - 0.13, y) + relever(Z, bcx + 0.13, y)) / 2 > 0.055) { nez = y; break; }
  if (v.moustache) nez = min(nez, v.moustache);

  yield;
  // --- 4. On range tout : d'abord ce qui bouge, puis les pièces du visage, puis le reste de la figurine.
  const ordre: number[] = [], immobiles: number[] = [];
  for (let i = 0; i < nb; i++) (estMolle[i] && abs(P[i * 3]) < ZONE.x && P[i * 3 + 1] > ZONE.bas && P[i * 3 + 1] < ZONE.haut && P[i * 3 + 2] > ZONE.z ? ordre : immobiles).push(i);
  const place = new Int32Array(nb);
  ordre.forEach((i, j) => (place[i] = j));
  const nPeau = ordre.length;
  const debuts = {} as Record<Piece, number>;
  let total = nPeau;
  for (const [nom, [a, b]] of Object.entries(PIECES) as [Piece, readonly [number, number]][]) {
    debuts[nom] = total;
    total += a * b;
  }
  const mobiles = total;
  for (const i of immobiles) place[i] = total++;
  const suite = total;
  total += fixes.length;
  const points = new Int16Array(total * 4), reste = new Int8Array(total * 12).fill(127), couleurs = new Uint8Array(total * 4);
  const nPieces = Object.values(PIECES).reduce((n, [a, b]) => n + (a - 1) * (b - 1) * 6, 0);
  const triangles = new Uint16Array(T.length + nPieces + fixesT.length);
  let nT = 0;
  for (let f = 0; f < T.length; f++) triangles[nT++] = place[T[f]];
  for (const [nom, [a, b]] of Object.entries(PIECES) as [Piece, readonly [number, number]][])
    for (let j = 0; j < b - 1; j++)
      for (let i = 0; i < a - 1; i++) {
        const q = debuts[nom] + j * a + i;
        triangles.set(ENVERS.has(nom) ? [q, q + a, q + 1, q + 1, q + a, q + a + 1] : [q, q + 1, q + a, q + 1, q + a + 1, q + a], nT);
        nT += 6;
      }
  for (let f = 0; f < fixesT.length; f++) triangles[nT++] = suite + fixesT[f];
  const portee = (m.portee * 127) / 63; // comme `charger` dans tetes3d.ts
  const deTete = pe / cadrage.k / (pas / FINESSE);
  const dx = px / pe, dy = (py - cadrage.centre) / pe, dz = pz / pe;
  const octets = (i: number, n: V3) => {
    const a = abs(n[0]) + abs(n[1]) + abs(n[2]) || 1;
    let x = n[0] / a, y = n[1] / a;
    if (n[2] < 0) [x, y] = [(1 - abs(y)) * (x < 0 ? -1 : 1), (1 - abs(x)) * (y < 0 ? -1 : 1)];
    reste[i * 12] = Math.round(x * 127);
    reste[i * 12 + 1] = Math.round(y * 127);
  };
  const poser = (i: number, x: number, y: number, z: number) => {
    points[i * 4] = Math.round((x + dx) * deTete);
    points[i * 4 + 1] = Math.round((y + dy) * deTete);
    points[i * 4 + 2] = Math.round((z + dz) * deTete);
  };
  for (let i = 0; i < nb; i++) {
    const j = place[i];
    poser(j, P[i * 3], P[i * 3 + 1], P[i * 3 + 2]);
    U[0] = N[i * 3]; U[1] = N[i * 3 + 1]; U[2] = N[i * 3 + 2];
    octets(j, U);
    for (let k = 0; k < 9; k++) reste[j * 12 + 2 + k] = Math.round(borne(S[i * 9 + k], -1, 1) * 127);
    for (let k = 0; k < 4; k++) couleurs[j * 4 + k] = Math.round(C[i * 4 + k] * 255);
  }
  fixes.forEach((i, n) => {
    const j = suite + n;
    for (let k = 0; k < 3; k++) points[j * 4 + k] = m.points[i * 4 + k] * FINESSE;
    for (let k = 0; k < 11; k++) reste[j * 12 + k] = m.reste[i * 12 + k];
    for (let k = 0; k < 4; k++) couleurs[j * 4 + k] = m.couleurs[i * 4 + k];
  });

  yield;
  /** La lumière reçue par une surface tournée vers `n`, plus ou moins à l'abri : comme la cuisson, sans rien autour. */
  const eclairer = (i: number, n: V3, ombre: number) => {
    const [x, y, z] = n, a = (ombre / portee) * 127, b = 0.6667 * 0.488603 * a, c = 0.25 * a;
    const o = i * 12 + 2;
    const q = (k: number, w: number) => { reste[o + k] = borne(Math.round(w), -127, 127); };
    q(0, 0.282095 * a); q(1, b * y); q(2, b * z); q(3, b * x);
    q(4, c * 1.092548 * x * y); q(5, c * 1.092548 * y * z); q(6, c * 0.315392 * (3 * z * z - 1)); q(7, c * 1.092548 * x * z); q(8, c * 0.546274 * (x * x - y * y));
  };

  // --- 5. Les réglages du moment, relus une fois par image.
  let X = new Float32Array(60);
  const calcul = new Float32Array(60);
  const avant = new Float32Array(60).fill(NaN);
  let joue = 0, joie = 0, peine = 0, machoire = 0, leve = 0, ouverte = 0, coinX = 0, coinY = 0, fronce = 0, ferme0 = 0, ferme1 = 0;
  const reposY = v.sourcil[1];

  /** Comment la peau se plie autour d'un point au repos : calculé une fois par image sur un quadrillage, relu partout ensuite. */
  const D: V3 = [0, 0, 0];
  const M = 54, champ = new Float32Array(M * M * 3);
  const pasX = (2 * ZONE.x) / (M - 1), pasY = (ZONE.haut - ZONE.bas) / (M - 1);
  const plier = (x: number, y: number, z: number) => {
    const u = borne((x + ZONE.x) / pasX, 0, M - 1.001), w = borne((y - ZONE.bas) / pasY, 0, M - 1.001), i = u | 0, j = w | 0, a = u - i, b = w - j;
    const q = (j * M + i) * 3, l = q + M * 3, k = pente(ZONE.z, 0.24, z), c0 = (1 - a) * (1 - b) * k, c1 = a * (1 - b) * k, c2 = (1 - a) * b * k, c3 = a * b * k;
    D[0] = champ[q] * c0 + champ[q + 3] * c1 + champ[l] * c2 + champ[l + 3] * c3;
    D[1] = champ[q + 1] * c0 + champ[q + 4] * c1 + champ[l + 1] * c2 + champ[l + 4] * c3;
    D[2] = champ[q + 2] * c0 + champ[q + 5] * c1 + champ[l + 2] * c2 + champ[l + 5] * c3;
    return D;
  };
  const quadriller = () => {
    if (v.ecran || (!joue && !machoire && !ferme0 && !ferme1)) return void champ.fill(0);
    for (let j = 0, q = 0; j < M; j++) for (let i = 0; i < M; i++, q += 3) {
      pli(i * pasX - ZONE.x, ZONE.bas + j * pasY);
      champ[q] = D[0]; champ[q + 1] = D[1]; champ[q + 2] = D[2];
    }
  };
  const pli = (x: number, y: number) => {
    const cote = x < 0 ? -1 : 1, ax = abs(x);
    let ox = 0, oy = 0, oz = 0;
    {
      // Les joues montent et se gonflent quand il sourit ; un pli léger se creuse au coin de la bouche.
      const jx = max(0.2, coinX + 0.07), jy = v.bouche[1] + 0.085;
      const j = bosse(ax - jx, y - jy, 0.105, 0.085) * joie;
      oz += j * 0.034; oy += j * 0.03; ox += cote * j * 0.012;
      oz -= bosse(ax - coinX - 0.026, y - coinY - 0.004, 0.024, 0.034) * 0.016 * max(joie, peine * 0.7);
      if (v.fossettes) oz -= bosse(ax - v.fossettes[0], y - v.fossettes[1], v.fossettes[2], v.fossettes[2] * 1.25) * v.fossettes[3] * joie;
      // Il est triste : le bas des joues tombe.
      oy -= bosse(ax - coinX - 0.04, y - coinY + 0.02, 0.09, 0.08) * peine * 0.016;
      // La mâchoire descend, le menton avec.
      const b = pente(X[37] + 0.02, X[37] - 0.13, y) * pente(0.46, 0.2, ax) * pente(menton - 0.24, menton - 0.06, y);
      oy -= b * machoire; oz -= b * machoire * 0.12;
      ox -= cote * b * machoire * 0.18 * min(1, ax / 0.2);
      oy += bosse(x - X[36], y - X[37] - 0.08, 0.13, 0.05) * leve;
      // Les sourcils tirent le front ; froncés, ils le plissent entre les deux.
      for (let i = 0; i < 2; i++) {
        const s = i ? -1 : 1, q = X.subarray(i * 4, i * 4 + 4);
        const h = ((q[1] + q[3]) - (v.sourcil[1] + v.sourcil[3])) / 2;
        const g = bosse(x - s * (q[0] + q[2]) * 0.5, y - (q[1] + q[3]) * 0.5, 0.13, 0.07);
        oy += g * h * 0.45; oz += g * (0.006 + abs(h) * 0.12) * joue;
        const f = i ? ferme1 : ferme0;
        const [ex, ey] = [X[12 + i * 4], X[13 + i * 4]];
        // Une paupière fermée reste ronde : l'œil est toujours derrière.
        oz += bosse(x - ex, y - ey - 0.012, 0.075, 0.06) * f * 0.02;
        oz += bosse(x - ex, y - ey + 0.075, 0.085, 0.03) * joie * f * 0.012;
      }
      oz += bosse(x, y - reposY + 0.01, 0.045, 0.05) * fronce * 0.016;
    }
    D[0] = ox; D[1] = oy; D[2] = oz;
  };
  /** La hauteur de la peau pliée, à un endroit du visage. */
  const peauEn = (x: number, y: number) => {
    let a = x, b = y;
    for (let k = 0; k < 2; k++) {
      plier(a, b, 0.4);
      a = x - D[0]; b = y - D[1];
    }
    const z = relever(Z, a, b);
    plier(a, b, z);
    return z + D[2];
  };
  const R: V3 = [0, 0, 0];
  /** Un point posé sur la peau, à `h` au-dessus. */
  const surPeau = (x: number, y: number, h: number) => {
    const a = relever(PX, x, y), b = relever(PY, x, y), l = h / hypot(a, b, 1);
    R[0] = x + a * l; R[1] = y + b * l; R[2] = peauEn(x, y) + l;
    if (barbe && h < 0) R[2] += (relever(ZL, x, y) - relever(Z, x, y)) * pente(0, 0.02, -h);
    return R;
  };

  /** Écrit une nappe : sa forme, puis ses normales, sa couleur et sa lumière. */
  const tampon = new Float64Array(64 * 17 * 3);
  type Matiere = { c: Couleur | ((i: number, j: number, x: number, y: number) => Couleur); g: number; ombre?: number | ((i: number, j: number) => number); clair?: number };
  function nappe(nom: Piece, forme: ((i: number, j: number, nx: number, ny: number) => readonly number[]) | null, mat?: Matiere) {
    const [a, b] = PIECES[nom], o = debuts[nom];
    if (!forme || !mat) {
      // Une pièce absente se replie en un point, derrière la peau.
      for (let q = o; q < o + a * b; q++) { points[q * 4] = 0; points[q * 4 + 1] = 0; points[q * 4 + 2] = 0; }
      return;
    }
    for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) {
      const p = forme(i, j, a, b), q = (j * a + i) * 3;
      tampon[q] = p[0]; tampon[q + 1] = p[1]; tampon[q + 2] = p[2];
    }
    const boucle = hypot(tampon[0] - tampon[(a - 1) * 3], tampon[1] - tampon[(a - 1) * 3 + 1], tampon[2] - tampon[(a - 1) * 3 + 2]) < 1e-6 && hypot(tampon[(b >> 1) * a * 3] - tampon[((b >> 1) * a + a - 1) * 3], tampon[(b >> 1) * a * 3 + 1] - tampon[((b >> 1) * a + a - 1) * 3 + 1]) < 1e-6;
    const n: V3 = [0, 0, 0];
    for (let j = 0; j < b; j++) for (let i = 0; i < a; i++) {
      const i0 = i ? i - 1 : boucle ? a - 2 : 0, i1 = i < a - 1 ? i + 1 : boucle ? 1 : a - 1;
      const j0 = j ? j - 1 : 0, j1 = j < b - 1 ? j + 1 : b - 1;
      let l = 0;
      for (let essai = 0; essai < 3 && l < 1e-12; essai++) {
        // Au bout d'une pièce, les points se touchent : la normale se prend sur la rangée d'à côté.
        const jj = essai ? (j < b / 2 ? min(b - 1, j + essai) : max(0, j - essai)) : j;
        const A = (jj * a + i0) * 3, B = (jj * a + i1) * 3;
        const E = (j0 * a + i) * 3, F = (j1 * a + i) * 3;
        const ux = tampon[B] - tampon[A], uy = tampon[B + 1] - tampon[A + 1], uz = tampon[B + 2] - tampon[A + 2];
        const wx = tampon[F] - tampon[E], wy = tampon[F + 1] - tampon[E + 1], wz = tampon[F + 2] - tampon[E + 2];
        n[0] = uy * wz - uz * wy; n[1] = uz * wx - ux * wz; n[2] = ux * wy - uy * wx;
        l = hypot(...n);
      }
      if (l < 1e-12) { n[0] = 0; n[1] = 0; n[2] = 1; l = 1; }
      const s = (ENVERS.has(nom) ? -1 : 1) / l;
      n[0] *= s; n[1] *= s; n[2] *= s;
      const t = (j * a + i) * 3, q = o + j * a + i;
      poser(q, tampon[t], tampon[t + 1], tampon[t + 2]);
      octets(q, n);
      const abri = mat.ombre === undefined ? 1 : typeof mat.ombre === "number" ? mat.ombre : mat.ombre(i, j);
      eclairer(q, n, abri * mele(mat.clair ?? 0.55, 1, relever(O, tampon[t], tampon[t + 1])));
      const c = typeof mat.c === "function" ? mat.c(i, j, tampon[t], tampon[t + 1]) : mat.c;
      for (let k = 0; k < 3; k++) couleurs[q * 4 + k] = Math.round(sqrt(borne(c[k], 0, 1)) * 255);
      couleurs[q * 4 + 3] = Math.round(borne(mat.g, 0, 2) * 127);
    }
  }
  const teinter = (c: readonly number[], w = 1): Couleur => {
    const t = X[55];
    if (!t) return c as Couleur;
    const vers = t > 0 ? [0.62, 0.05, 0.03] : [0.24, 0.42, 0.1], k = min(1, abs(t)) * 0.36 * w;
    return [mele(c[0], vers[0], k), mele(c[1], vers[1], k), mele(c[2], vers[2], k)];
  };
  const peauDe = (x: number, y: number): Couleur => teinter([relever(K, x, y, 3, 0), relever(K, x, y, 3, 1), relever(K, x, y, 3, 2)], relever(NU, x, y));
  const gPeau = v.peau ?? 0.5;

  // --- La bouche : une ligne qui se courbe, et s'ouvre.
  const [NB] = PIECES.bouche;
  const contour = new Float64Array(PIECES.levre[0] * 2);
  /** L'arc de cercle de la sculpture, large de `w` de chaque côté et creux de `k` : hauteur et pente. */
  const arc = (u: number, w: number, k: number): [number, number] => {
    const W = w * 0.92;
    if (abs(k) < 0.004 || abs(k) > W) return [k * u * u, (2 * k * u) / max(w, 1e-3)];
    const r = (W * W + k * k) / (2 * k), s = sqrt(max(1e-9, r * r - u * u * W * W));
    return [r - sign(r) * s, (sign(r) * u * W * 0.92) / s];
  };
  /** Le milieu de la lèvre pour u de -1 à 1. */
  const ligne = (u: number): [number, number, number, number] => {
    const w = X[38];
    let [y, p] = arc(u, w, X[39]);
    y += X[44] * u; p += X[44] / max(w, 1e-3);
    if (X[54]) y += X[54] * 0.011 * sin(u * w * 62 + X[53] * 9) * (1 - 0.5 * u * u);
    const l = hypot(p, 1);
    return [X[36] + u * w, X[37] + y, -p / l, 1 / l];
  };
  /** De petites lèvres dans une barbe (l'Ours, le Parrain) : une amande, pas un trait. */
  const charnue = v.bouche[4] > 0.3 * v.bouche[2];
  /** Un point de la bouche, u le long, t du bas (-1) vers le haut (1). */
  const dansBouche = (u: number, t: number): [number, number, number] => {
    const [x, y, nx, ny] = ligne(u);
    const o = pow(max(0, 1 - u * u), X[42]), h = X[40] * o;
    const rond = max(0, 1 - ((1 - abs(u)) * X[38]) / max(X[43], 1e-4)); // les derniers points d'un boudin suivent un demi-cercle
    const e = X[43] * (v.boutsRonds ? sqrt(max(0, 1 - rond * rond)) : charnue ? sqrt(max(0, 1 - u * u)) : mele(1, pow(max(0, 1 - pow(abs(u), 14)), 0.4), X[39] > 0.02 ? ouverte : max(ouverte, joue)));
    // Fermée, elle finit par un bord franc, coupé à l'horizontale comme sur la sculpture.
    const franc = !charnue && !v.boutsRonds && X[39] > 0.02 && abs(nx) > 0.35 ? (1 - ouverte) * pente(0.7, 1, abs(u)) : 0;
    const pousse = t > 0 ? h * (1 - X[41]) * t : h * X[41] * t;
    return [x + mele(nx, franc ? 1 / nx : 0, franc) * e * t, y + ny * (1 - franc) * e * t + pousse, h];
  };

  function bouche() {
    const e = X[43], neon = v.ecran;
    if (e < 0.0005) { for (const p of ["bouche", "levre", "dentsHaut", "dentsBas", "langue"] as const) nappe(p, null); return; }
    const u = (i: number) => sin(((i / (NB - 1)) * 2 - 1) * PI * 0.5) * 0.5 + ((i / (NB - 1)) * 2 - 1) * 0.5;
    const nv = PIECES.bouche[1];
    const t = (j: number) => { const q = (j / (nv - 1)) * 2 - 1; return sin(q * PI * 0.5); };
    const fond = min(0.085, 0.012 + X[40] * 0.75);
    const creux = (i: number, j: number) => { const h = dansBouche(u(i), 0)[2]; return pente(0.006, 0.035, h) * ouverte * (1 - pow(abs(t(j)), 5)); };
    nappe("bouche", (i, j) => {
      const [x, y, h] = dansBouche(u(i), t(j)), o = pente(0.006, 0.035, h) * ouverte;
      const relief = (charnue ? 0.024 : 0.0125) * sqrt(max(0, 1 - pow(abs(t(j)), 5))) * pow(max(0, 1 - pow(abs(u(i)), 40)), 0.5);
      const z = neon ? relief : mele(relief, -min(fond, h * 1.1) * (1 - pow(abs(t(j)), 5)), o);
      return surPeau(x, y, z);
    }, {
      c: neon ? neon : (i, j) => { const k = creux(i, j); return [mele(v.trait[0], 0.13, k), mele(v.trait[1], 0.012, k), mele(v.trait[2], 0.014, k)]; },
      g: neon ? 0.2 : ouverte > 0.5 ? 0.6 : 1, ombre: (i, j) => 1 - (neon ? 0 : 0.72) * creux(i, j),
    });
    // La lèvre : la peau s'arrondit et rentre dans la bouche.
    const nl = PIECES.levre[0], moitie = (nl - 2) / 2;
    for (let i = 0; i < nl; i++) {
      const q = i % (nl - 1), haut = q <= moitie, a = haut ? q / moitie : (q - moitie) / (nl - 1 - moitie);
      const c = haut ? -cos(a * PI) : cos(a * PI);
      const [x, y] = dansBouche(borne(c, -0.9995, 0.9995), haut ? 1 : -1);
      contour[i * 2] = x; contour[i * 2 + 1] = y;
    }
    if (ouverte < 0.02 || neon) nappe("levre", null);
    else {
      const nj = PIECES.levre[1];
      nappe("levre", (i, j) => {
        const q = i % (nl - 1), p = (q + nl - 2) % (nl - 1), s = (q + 1) % (nl - 1);
        let tx = contour[s * 2] - contour[p * 2], ty = contour[s * 2 + 1] - contour[p * 2 + 1];
        const l = hypot(tx, ty) || 1; tx /= l; ty /= l;
        // Dehors est à gauche du sens de parcours (du coin gauche vers le droit par le haut).
        const nx = -ty, ny = tx;
        // Dehors, elle naît de la peau sans marche ; au bord, elle s'enroule et rentre.
        const a = (j / (nj - 1)) * 1.12 * PI, r = 0.0085 * (v.levre ?? 1) * ouverte, dehors = a < PI / 2;
        const l0 = r * (dehors ? 1.9 : 1.2) * cos(a), x = contour[q * 2] + nx * l0, y = contour[q * 2 + 1] + ny * l0;
        return surPeau(x, y, r * (dehors ? 0.62 * sin(a) ** 2 : 0.62 * sin(a) - 0.6 * (1 - sin(a))) - (j ? 0 : 0.001));
      }, {
        c: (_i, j, x, y) => { const p = peauDe(x, y), k = pente(5, 9, j) * 0.45; return [mele(p[0], p[0] * 0.8, k), mele(p[1], p[1] * 0.45, k), mele(p[2], p[2] * 0.45, k)]; },
        g: gPeau, ombre: (_i, j) => 1 - 0.45 * pente(5, 10, j),
      });
    }
    // Les dents : un arc blanc, juste derrière la lèvre.
    const dents = (nom: "dentsHaut" | "dentsBas", taille: number, s: 1 | -1) => {
      // Au-delà de 1 (le Gorille au repos), les dents du haut remplissent toute la bouche, bien séparées.
      const serrees = s > 0 ? borne(X[45] - 1, 0, 1) : 0;
      const h = mele(min(s > 0 ? 0.058 : 0.046, X[40] * (s > 0 ? 0.6 : 0.42)) * taille, X[40] * 1.12, serrees);
      if (h < 0.004 || ouverte < 0.3 || neon) return nappe(nom, null);
      const [na, nb] = PIECES[nom];
      nappe(nom, (i, j) => {
        const c = ((i / (na - 1)) * 2 - 1) * 0.93, [x, y0, o] = dansBouche(c, s);
        const b = j / (nb - 1), l = min(h, o * mele(0.8, 1.12, serrees));
        const joint = pow(abs(sin(((i / (na - 1)) * 2 - 1) * PI * 4)), 0.25);
        const y = y0 + s * 0.012 - s * (0.012 + l) * min(1, b * 1.25) + (b > 0.8 ? s * 0.004 * (b - 0.8) * 5 : 0);
        const z = -0.013 - mele(0.004, 0.016, serrees) * (1 - joint) - (1 - serrees) * (b > 0.7 ? pow((b - 0.7) / 0.3, 2) * 0.026 : 0);
        const p = surPeau(x, borne(y, X[37] - 0.4, X[37] + 0.4), 0);
        return [p[0], p[1], p[2] + z];
      }, { c: [0.9, 0.88, 0.83], g: 0.8, ombre: (i, j) => mele(0.8, 1.05, min(1, j / 3)) * (1 - serrees * 0.45 * (1 - pow(abs(sin(((i / (na - 1)) * 2 - 1) * PI * 4)), 0.5))) });
    };
    dents("dentsHaut", min(1, X[45]), 1);
    // Une lèvre fine ne cache pas la racine des dents du bas : devant une langue, on n'en verrait que des miettes.
    dents("dentsBas", v.levre && X[47] > 0.05 ? 0 : X[46], -1);
    const la = X[47];
    if (la < 0.05 || ouverte < 0.3 || X[48] > 0.05 || neon) nappe("langue", null);
    else {
      // Un coussin rond, couché derrière la lèvre du bas : seul son dessus dépasse.
      const [na, nb] = PIECES.langue, [bx, by, o] = dansBouche(0, -1), rx = X[38] * mele(0.5, 0.6, la), haut = o * mele(0.26, 0.4, la), ry = haut * 1.25;
      const creux = min(0.034, 0.012 + o * 0.2);
      const q = (i: number, j: number) => [(i / (na - 1)) * PI * 2, (j / (nb - 1)) * PI * 0.5];
      const milieu = (x: number) => exp(-pow(x / (rx * 0.3), 2));
      nappe("langue", (i, j) => {
        const [a, r] = q(i, j), x = cos(a) * sin(r) * rx, y = sin(a) * sin(r) * ry;
        const fente = milieu(x) * pente(-0.4, 0.8, sin(a) * sin(r));
        const h = by + haut - ry + y - fente * ry * 0.07;
        return surPeau(bx + x, h, -0.006 - creux * (1 - cos(r)) ** 2 - 0.004 * milieu(x) - 0.05 * pente(0, -0.03, h - by));
      }, { c: ROSE, g: 0.7, ombre: (i, j) => { const [a, r] = q(i, j); return mele(0.9, 0.62, pente(0.2, 1, sin(r)) * pente(-0.2, 0.9, sin(a))); } });
    }
  }
  /** Les crocs suivent la lèvre du bas, les dents de lapin celle du haut. */
  function crocs() {
    for (const i of [0, 1] as const) {
      const nom = i ? "croc1" : "croc0", s = i ? -1 : 1, c = v.dent ?? [0.85, 0.83, 0.78];
      /** De combien la lèvre a bougé, là où la dent est plantée. */
      const suivre = (x: number, t: 1 | -1): [number, number] => {
        if (v.boucheDiscrete) return [bcx + s * x, leve];
        const u = borne(x / v.bouche[2], -1, 1), [bx, by] = dansBouche(u, t);
        return [X[36] + s * max(abs(bx - X[36]), x * 0.6), by - arc(u, v.bouche[2], v.bouche[3])[0] - v.bouche[1] - t * v.bouche[4]];
      };
      if (v.crocs) {
        const [x1, y1, x2, y2, r1, r2] = v.crocs, [x, dy] = suivre(x1, -1), penche = s * (x2 - x1), long = y2 - y1;
        const z = peauEn(x, y1 + dy);
        boudin(nom, (t) => [x + mele(-r1, long + r2, t) * (penche / long), y1 + dy + mele(-r1, long + r2, t), z + 0.008 + 0.018 * t], (t) => mele(r1 * 1.12, r2, borne(t * 1.25 - 0.18, 0, 1)), { c, g: 0.6, clair: 0.9 });
      } else if (v.lapin) {
        const [ecart, bas, lx, ly] = v.lapin, [, dy] = suivre(ecart, 1), x0 = X[36] + s * ecart;
        const y0 = v.bouche[1] + bas + dy, z = peauEn(x0, y0 + ly * 0.3), [na, nb] = PIECES[nom];
        nappe(nom, (a, b) => {
          const q = (a / (na - 1)) * PI * 2, r = min(1, (b / (nb - 1)) * 1.15), k = 1 / pow(pow(abs(cos(q)), 5) + pow(abs(sin(q)), 5), 0.2);
          return [x0 - cos(q) * k * r * lx, y0 + sin(q) * k * r * ly, z + (b === nb - 1 ? -0.02 : 0.02 * sqrt(max(0, 1 - pow(r, 6))))];
        }, { c, g: 0.6, clair: 0.9 });
      } else nappe(nom, null);
    }
  }
  function langueTiree() {
    const lt = X[48];
    if (lt < 0.04 || X[43] < 0.0005) return nappe("langueTiree", null);
    // Une langue ronde et dodue : elle sort de la bouche, passe par-dessus la lèvre et se pose sur le menton.
    const [na, nb] = PIECES.langueTiree, [bx, by] = dansBouche(0, -1), dedans = dansBouche(0, 0)[1];
    const r = borne(X[38] * 0.47, 0.024, 0.052) * mele(0.8, 1, lt), long = max(r * (v.ecran ? 0.8 : 1.05), min(r * 0.75 + 0.062 * lt, by - menton + (v.ecran ? 0.004 : 0.036))), leve0 = 0.012 * (1 - ouverte), e = r * (v.ecran ? 0.14 : 0.36), z0 = peauEn(bx, by);
    const bout = mele(z0, peauEn(bx, max(by - long, menton)), 0.55) + e * 0.9;
    const Y = [mele(by, dedans, 0.3) + leve0, mele(by, dedans, 0.8) + 0.008 + leve0, by - long * 0.25, by - long], Q = [z0 - 0.085, z0 + e * 1.5 + 0.012, z0 + e * 1.7 + 0.014, bout];
    const courbe = (P: number[], t: number) => { const u = 1 - t; return u * u * u * P[0] + 3 * u * u * t * P[1] + 3 * u * t * t * P[2] + t * t * t * P[3]; };
    const pas = [0];
    for (let k = 1; k <= 24; k++) pas.push(pas[k - 1] + hypot(courbe(Y, k / 24) - courbe(Y, (k - 1) / 24), courbe(Q, k / 24) - courbe(Q, (k - 1) / 24)));
    const total = pas[24], droit = max(total * 0.3, total - r), rangsBout = 12;
    const anneaux = Array.from({ length: nb }, (_, j) => {
      // Des rangs réguliers, puis serrés vers le bout : une demi-lune, pas une pointe.
      const k = nb - 1 - rangsBout, a = j > k ? ((j - k) / rangsBout) * PI * 0.5 : 0, s = j <= k ? (j / k) * droit : droit + sin(a) * (total - droit);
      let i = 1;
      while (i < 24 && pas[i] < s) i++;
      const t = (i - 1 + borne((s - pas[i - 1]) / (pas[i] - pas[i - 1] || 1), 0, 1)) / 24, d = 0.02;
      const ty = courbe(Y, min(1, t + d)) - courbe(Y, max(0, t - d)), tz = courbe(Q, min(1, t + d)) - courbe(Q, max(0, t - d)), l = hypot(ty, tz) || 1;
      const large = cos(a), f = s / total;
      return { y: courbe(Y, t), z: courbe(Q, t), ny: tz / l, nz: -ty / l, w: r * large * mele(0.62, 1, pente(0, 0.42, f)) * mele(0.97, 1.06, pente(0.45, 0.8, f)), h: e * pow(large, 0.8), f };
    });
    const penche = X[36] > bcx + 0.005 ? 0.1 : 0.06;
    nappe("langueTiree", (i, j) => {
      const a = (i / (na - 1)) * PI * 2, k = anneaux[j], c = cos(a), sn = sin(a), x = c * k.w;
      const sillon = sn > 0 ? 0.2 * e * exp(-pow(x / (r * 0.2), 2)) * pente(0, 0.35, k.h / e) * pente(0.4, 0.6, k.f) * (1 - pente(0.62, 0.95, k.f)) : 0;
      const h = sn * k.h - sillon;
      return [bx + x + penche * max(0, by - k.y), k.y + k.ny * h, k.z + k.nz * h];
    }, { c: v.ecran ? [0.9, 0.2, 0.36] : ROSE, g: v.ecran ? 0.2 : 0.75, ombre: (_i, j) => mele(v.ecran ? 1 : 0.3, 1, pente(0.2, 0.55, anneaux[j].f)) });
  }

  // --- Les yeux et leurs paupières.
  const disque = (na: number, nb: number, i: number, j: number) => { const a = (i / (na - 1)) * PI * 2, r = sin((j / (nb - 1)) * PI * 0.5); return [cos(a), sin(a), r]; };
  function yeux(i: 0 | 1) {
    const c = i ? -1 : 1, E = 12 + i * 4, B = 20 + i * 4;
    const [cx, cy, rx] = [X[E], X[E + 1], X[E + 2]], [plie, lh, lp, lb] = [X[B], X[B + 1], X[B + 2], X[B + 3]];
    let ry = X[E + 3];
    const forme = X[35], ok = v.oeil[3], blanc = X[31];
    const noms = { oeil: i ? "oeil1" : "oeil0", pupille: i ? "pupille1" : "pupille0", r1: i ? "reflet1" : "reflet0", r2: i ? "reflet3" : "reflet2", haut: i ? "paupiere1" : "paupiere0", bas: i ? "paupiere3" : "paupiere2" } as const;
    formes(i, cx, cy, rx / (v.iris ? v.iris[0] * 0.92 : 0.052), forme, c);
    if (forme > 0.5) { for (const n of Object.values(noms)) nappe(n, null); cils(i, 0, 0, 0, 0, 0); return; }
    const plat = 1 - pente(0.02 * ok, 0.05 * ok, ry);
    plier(cx, cy, 0.4);
    const oz = X[28] + D[2] * (1 - plat), rz = mele(X[29] * (v.iris ? 1.3 : 1), 0.0165, plat);
    const base = mele(oz, peauEn(cx, cy), plat);
    ry = mele(ry, max(ry, 0.02 * ok), plat);
    /** Le devant de l'œil, en x et y comptés du milieu. */
    const arrondi = max(0.05, 1 - ry / rx), profil = (a: number) => (abs(a) < arrondi ? 1 : sqrt(max(0, 1 - ((abs(a) - arrondi) / (1 - arrondi)) ** 2)));
    const surface = (x: number, y: number) => rz * sqrt(max(0, 1 - (x * x) / (rx * rx) - (y * y) / (ry * ry)));
    const courbe = (x: number) => -plie * (min((x * x) / (rx * rx), 1.5) - 0.45);
    const surOeil = (x0: number, y: number, h: number): V3 => {
      // Un trait courbé garde son épaisseur : on s'en écarte à angle droit.
      const p = (-2 * plie * x0) / (rx * rx), l = mele(1, hypot(1, p), plat), x = x0 - (plat * p * y) / l;
      const Y = y / l + courbe(x0);
      return [cx + x, cy + Y, (plat > 0.5 ? mele(base, peauEn(cx + x, cy + Y), (plat - 0.5) * 2) : base) + h];
    };
    const [na, nb] = PIECES.oeil0;
    // Quand l'œil s'écarquille, le blanc apparaît autour de la pupille.
    const nuit: Couleur = [0.008, 0.008, 0.008], bl = v.blanc ?? [0.92, 0.9, 0.87], k = pente(0.02, 0.5, blanc) * (1 - plat);
    nappe(noms.oeil, (a, b) => {
      // Ouvert, une boule ; fermé, un trait en relief aux bouts ronds, comme la bouche.
      const [x, y, r] = disque(na, nb, a, b), h = profil(x), l = sqrt(max(0, 1 - r * r));
      return surOeil(mele(x * r, x, plat) * rx, mele(y * r, sign(y) * h * r, plat) * ry, r > 0.9999 ? -0.004 : rz * l * mele(1, h, plat));
    }, { c: v.ecran ?? [mele(nuit[0], bl[0], k), mele(nuit[1], bl[1], k), mele(nuit[2], bl[2], k)], g: v.ecran ? 0.2 : mele(1, 0.85, k), clair: 0.9 });
    const px0 = X[34] * (blanc > 0.02 ? 1 : 0), visible = pente(0.018, 0.034, X[E + 3]);
    if (blanc > 0.02 && visible > 0 && plat < 0.8 && !v.ecran) {
      const [pa, pb] = PIECES.pupille0, qx = min(X[32], rx * 0.98), qy = min(X[33], ry * 0.98);
      nappe(noms.pupille, (a, b) => {
        const [x, y, r] = disque(pa, pb, a, b), X0 = borne(px0 + x * r * qx, -rx * 0.97, rx * 0.97), Y0 = y * r * qy;
        return surOeil(X0, Y0, surface(X0, Y0) + mele(-0.003, 0.007, sqrt(max(0, 1 - r * r))));
      }, { c: nuit, g: 1 });
    } else nappe(noms.pupille, null);
    // Les reflets : toujours en haut à droite de l'image, comme sur les sculptures.
    const eclat = X[30], pu = blanc > 0.02 ? borne(X[32] / (0.052 * ok), 0.4, 1) : 1;
    const reflet = (nom: Piece, x: number, y: number, r: number) => {
      if (r * visible < 0.002 || v.ecran || y + r * 0.6 > lh + lp * x * c) return nappe(nom, null);
      const [ra, rb] = [PIECES[nom][0], PIECES[nom][1]], h = surface(x, y) + (blanc > 0.02 ? 0.006 : 0);
      nappe(nom, (a, b) => { const [p, q, s] = disque(ra, rb, a, b), l = r * visible; const o = surOeil(x + p * s * l, y + q * s * l, h - l * 0.25 + l * sqrt(max(0, 1 - s * s))); return o; }, { c: [0.95, 0.95, 0.95], g: 1 });
    };
    reflet(noms.r1, px0 + 0.02 * ok * pu, 0.03 * ok * min(pu, ry / (0.07 * ok)), 0.0135 * mele(1, eclat / ok, 0.85) * ok * mele(0.7, 1, pu));
    reflet(noms.r2, px0 - 0.02 * ok * pu, -0.026 * ok * pu, eclat / ok > 1.35 ? 0.0085 * ok : 0);

    // Les paupières : de la peau, posée sur la boule de l'œil.
    const paupiere = (nom: Piece, bord: number, s: 1 | -1) => {
      if ((s > 0 ? bord > 8 : bord < -8) || plat > 0.9 || v.ecran) return nappe(nom, null);
      const [pa, pb] = [PIECES[nom][0], PIECES[nom][1]], gx0 = rx + 0.0085, gy0 = ry + 0.0085, gz = rz + 0.0115;
      nappe(nom, (a, b) => {
        const u = sin(((a / (pa - 1)) * 2 - 1) * PI * 0.5), x = u * gx0, haut = gy0 * sqrt(max(0, 1 - u * u));
        const y1 = borne(bord + (s > 0 ? lp * x * c : 0), -haut, haut), f = min(1, b / (pb - 3));
        const y = s > 0 ? mele(haut, y1, sin(f * PI * 0.5)) : mele(-haut, y1, sin(f * PI * 0.5));
        let z = gz * sqrt(max(0, 1 - u * u - (y / gy0) ** 2));
        let yy = y;
        // Le bord est épais et rond.
        if (b === pb - 3) z += 0.001;
        if (b === pb - 2) { yy -= s * 0.0045; z -= 0.0035; }
        if (b === pb - 1) { yy -= s * 0.002; z -= 0.016; }
        const o = surOeil(x, yy, z - 0.002);
        return o;
      }, { c: (_a, _b, x, y) => { const p = peauDe(x, y); return [p[0] * 0.93, p[1] * 0.9, p[2] * 0.9]; }, g: gPeau, ombre: 0.95 });
    };
    paupiere(noms.haut, lh, 1);
    paupiere(noms.bas, lb, -1);
    cils(i, cx, cy, ry, min(lh, ry), courbe(rx * 0.7));
  }
  /** Un petit boudin d'un point à un autre, qui s'affine. */
  const boudin = (nom: Piece, chemin: (t: number) => readonly number[], rayon: (t: number) => number, mat: Matiere, ecrase = 1) => {
    const [na, nb] = PIECES[nom];
    const debut = [...chemin(0)], fin = [...chemin(1)], long = hypot(fin[0] - debut[0], fin[1] - debut[1]) || 1;
    // Un anneau par étape du chemin : son centre, son travers (dans le plan du visage), sa hauteur (vers l'avant).
    const anneaux = Array.from({ length: nb }, (_, j) => {
      const t = (1 - cos((j / (nb - 1)) * PI)) / 2, p = [...chemin(t)], q = [...chemin(min(1, t + 0.02))], o = [...chemin(max(0, t - 0.02))];
      const x = q[0] - o[0], y = q[1] - o[1], z = q[2] - o[2], l = hypot(x, y, z) || 1, tz = z / l, ls = hypot(x, y) || 1, sx = -y / ls, sy = x / ls;
      // Les deux bouts sont des demi-boules.
      const r0 = rayon(t), d = min(t, 1 - t) * long, r = r0 * (d < r0 ? sqrt(max(0, 1 - (1 - d / r0) ** 2)) : 1);
      return [p[0], p[1], p[2], sx * r, sy * r, -sy * tz * r * ecrase, sx * tz * r * ecrase, abs((sy * x - sx * y) / l) * r * ecrase];
    });
    nappe(nom, (i, j) => {
      const a = (i / (na - 1)) * PI * 2, c = cos(a), s = sin(a), k = anneaux[j];
      return [k[0] + k[3] * c + k[5] * s, k[1] + k[4] * c + k[6] * s, k[2] + k[7] * s];
    }, mat);
  };
  function cils(i: 0 | 1, cx: number, cy: number, ry: number, haut: number, plie: number) {
    const noms = i ? (["cil2", "cil3"] as const) : (["cil0", "cil1"] as const);
    if (!v.cils || !ry) { noms.forEach((n) => nappe(n, null)); return; }
    const c = i ? -1 : 1, f = borne(ry / (0.07 * v.oeil[3]), 0.12, 1.2), y = cy + plie + (haut - ry) * 0.8;
    const trace = (n: Piece, a: V3, b: V3, r: number) => {
      const za = mele(peauEn(cx + c * a[0], y + a[1]), X[28], min(1, f)) + a[2], zb = peauEn(cx + c * b[0], y + b[1]) + b[2];
      boudin(n, (t) => [cx + c * mele(a[0], b[0], t), y + mele(a[1], b[1], t), mele(za, zb, t)], () => r, { c: [0.008, 0.008, 0.008], g: 1 });
    };
    trace(noms[0], [0.04, 0.055 * f, 0.025 * f], [0.1, 0.02 + 0.07 * f, 0.004], 0.012);
    trace(noms[1], [0.02, 0.065 * f, 0.03 * f], [0.06, 0.022 + 0.088 * f, 0.006], 0.011);
  }

  // --- Les yeux de bande dessinée : cœurs, étoiles, croix, yeux serrés.
  function formes(i: 0 | 1, cx: number, cy: number, taille: number, forme: number, c: number) {
    const nom = i ? "forme1" : "forme0", noms = i ? (["trait2", "trait3"] as const) : (["trait0", "trait1"] as const);
    const f = Math.round(forme), k = 0.088 * taille;
    if (f === 1 || f === 2) {
      const [na, nb] = PIECES[nom], base = peauEn(cx, cy) + (v.ecran ? 0 : 0.006), bat = 1 + (f === 1 ? 0.06 * sin(X[53] * 7) : 0);
      nappe(nom, (a, b) => {
        const q = (a / (na - 1)) * PI * 2, r = sin((b / (nb - 1)) * PI * 0.5);
        let x: number, y: number;
        if (f === 1) { const s = sin(q); x = s * s * s; y = (13 * cos(q) - 5 * cos(2 * q) - 2 * cos(3 * q) - cos(4 * q)) / 16 + 0.12; x = -x; }
        else { const e = 0.7 + 0.34 * pow(0.5 + 0.5 * cos(5 * q), 1.25) - 0.09, s = PI / 2 - q; x = cos(s) * e * 1.12; y = sin(s) * e * 1.12; }
        const X0 = cx + x * r * k * bat, Y0 = cy + y * r * k * bat;
        return [X0, Y0, mele(base, peauEn(X0, Y0), 0.6) + (r > 0.9999 ? -0.01 : (v.ecran ? 0.012 : 0.034) * pow(max(0, 1 - pow(r, 3)), 0.5))];
      }, { c: f === 1 ? (v.ecran ? [1, 0.2, 0.36] : [0.74, 0.015, 0.05]) : v.ecran ? [1, 0.75, 0.2] : [0.95, 0.56, 0.05], g: v.ecran ? 0.3 : 1 });
    } else nappe(nom, null);
    if (f === 3 || f === 4) {
      const trace = (n: Piece, x1: number, y1: number, x2: number, y2: number) => {
        const chemin = (t: number) => { const x = cx + c * mele(x1, x2, t) * k, y = cy + mele(y1, y2, t) * k; return [x, y, peauEn(x, y) + 0.004]; };
        boudin(n, chemin, () => 0.0175 * taille, { c: v.ecran ?? [0.008, 0.008, 0.008], g: v.ecran ? 0.2 : 1 }, 0.9);
      };
      if (f === 3) { trace(noms[0], -0.62, -0.62, 0.62, 0.62); trace(noms[1], -0.62, 0.62, 0.62, -0.62); }
      else { trace(noms[0], 0.76, 0.74, -0.62, 0); trace(noms[1], 0.76, -0.74, -0.62, 0); }
    } else noms.forEach((n) => nappe(n, null));
  }

  function sourcils() {
    for (const i of [0, 1] as const) {
      const nom = i ? "sourcil1" : "sourcil0", s = i ? -1 : 1, q = i * 4;
      if (X[10] < 0.002) { nappe(nom, null); continue; }
      const lg = hypot(X[q + 2] - X[q], X[q + 3] - X[q + 1]);
      const chemin = (u: number) => {
        const t = mele(X[q] > 0.001 ? -X[10] / lg : 0, 1 + X[11] / lg, u); // les bouts ronds dépassent des deux points
        const x = s * mele(X[q], X[q + 2], t), y = mele(X[q + 1], X[q + 3], t) + X[8 + i] * 4 * t * (1 - t);
        return [x, y, peauEn(x, y)];
      };
      boudin(nom, chemin, (t) => mele(X[10], X[11], t), { c: v.ecran ?? v.poils, g: v.ecran ? 0.2 : 0.45 });
    }
  }

  // --- Ce qui coule et ce qui bout.
  function gouttes() {
    const goutte = (nom: Piece, x: number, y: number, r: number) => {
      if (r < 0.003) return nappe(nom, null);
      const [na, nb] = PIECES[nom];
      nappe(nom, (i, j) => {
        const a = (i / (na - 1)) * PI * 2, t = j / (nb - 1), b = t * PI, l = sin(b) * r * (1 - 0.55 * pow(1 - t, 1.5)), yy = y + (t < 0.5 ? 1.9 : 1.1) * r * cos(b);
        return [x + cos(a) * l, yy, peauEn(x, y) + 0.3 * r + sin(a) * l * 0.85];
      }, { c: [0.36, 0.68, 0.95], g: 1 });
    };
    const n = X[50];
    for (const i of [0, 1] as const) for (const k of [0, 1] as const) {
      const nom = `goutte${i * 2 + k}` as Piece;
      if (n < 0.01 || (k && n < 1.01)) { nappe(nom, null); continue; }
      const c = i ? -1 : 1, t = X[53], f = n < 0.99 ? 0.12 + 0.06 * sin(t * 2) : (t * 0.75 + 0.5 * k + 0.23 * i) % 1;
      goutte(nom, X[12 + i * 4] + c * (0.035 + 0.045 * f), X[13 + i * 4] - 0.07 - 0.25 * f, min(1, n) * 0.026 * pente(0, 0.12, f) * pente(1, 0.85, f));
    }
    goutte("goutte4", -0.315, 1.56 - 0.035 * (0.5 + 0.5 * sin(X[53] * 1.7)) + (v.oeil[1] - 1.36), 0.032 * X[51]);
  }
  function veine() {
    const r = X[52], cx = 0.25, cy = v.sourcil[3] + 0.09;
    for (const k of [0, 1, 2, 3] as const) {
      const nom = `veine${k}` as Piece;
      if (r < 0.03 || v.ecran) { nappe(nom, null); continue; }
      const sx = k & 1 ? 1 : -1, sy = k & 2 ? 1 : -1, bat = r * (1 + 0.1 * sin(X[53] * 11));
      boudin(nom, (t) => {
        // Quatre coudes arrondis, dos à dos : le signe de la colère.
        const a = t * PI * 0.5, x = cx + sx * (0.052 - 0.04 * sin(a)) * bat, y = cy + sy * (0.052 - 0.04 * cos(a)) * bat;
        return [x, y, peauEn(x, y) + 0.002];
      }, () => 0.0095 * bat, { c: [0.62, 0.03, 0.03], g: 0.7 });
    }
  }

  // --- 6. La peau.
  const base = ordre.map((i) => ({ fendue: estFendue[i], peau: piece[i] === peau }));
  const plat = (A: number[], n: number) => {
    const q = new Float32Array(nPeau * n), large = A.length / nb;
    for (let i = 0; i < nPeau; i++) for (let k = 0; k < n; k++) q[i * n + k] = A[ordre[i] * large + k];
    return q;
  };
  const Pp = plat(P, 3), Np = plat(N, 3), Sp = plat(S, 9), Cp = plat(C, 3).map((x) => x * x);
  /** Distance au bord de la bouche, négative dedans. */
  const auBord = (x: number, y: number) => {
    let d = 1e9, dedans = false;
    const nl = PIECES.levre[0];
    for (let i = 0; i < nl - 1; i++) {
      const ax = contour[i * 2], ay = contour[i * 2 + 1], bx = contour[i * 2 + 2], by = contour[i * 2 + 3];
      const ex = bx - ax, ey = by - ay, qx = x - ax, qy = y - ay, t = borne((qx * ex + qy * ey) / (ex * ex + ey * ey || 1), 0, 1);
      d = min(d, (qx - ex * t) ** 2 + (qy - ey * t) ** 2);
      if (ay > y !== by > y && x < ax + ((y - ay) / (by - ay)) * ex) dedans = !dedans;
    }
    return sqrt(d) * (dedans ? -1 : 1);
  };
  function chair() {
    const e = 0.018, rouge = X[49], jx = max(0.2, coinX + 0.06), jy = v.bouche[1] + 0.1;
    const coupe = ouverte > 0.02 && !v.ecran && X[43] > 0.0005;
    for (let i = 0; i < nPeau; i++) {
      const { fendue: f, peau: chairNue } = base[i], i3 = i * 3, i9 = i * 9;
      const p0 = Pp[i3], p1 = Pp[i3 + 1], p2 = Pp[i3 + 2], n0 = Np[i3], n1 = Np[i3 + 1], n2 = Np[i3 + 2];
      plier(p0, p1, p2);
      const x = p0 + D[0], y = p1 + D[1], z = p2 + D[2];
      poser(i, x, y, z);
      if (joue > 0.001 || machoire > 0) {
        // La normale penche avec la peau : on compare le pli de part et d'autre.
        plier(p0 + e, p1, p2);
        let nx = D[0] * n0 + D[1] * n1 + D[2] * n2;
        plier(p0 - e, p1, p2);
        nx = n0 - (nx - D[0] * n0 - D[1] * n1 - D[2] * n2) / (2 * e);
        plier(p0, p1 + e, p2);
        let ny = D[0] * n0 + D[1] * n1 + D[2] * n2;
        plier(p0, p1 - e, p2);
        ny = n1 - (ny - D[0] * n0 - D[1] * n1 - D[2] * n2) / (2 * e);
        const l = hypot(nx, ny, n2) || 1, nz = n2 / l;
        nx /= l; ny /= l;
        octets(i, [nx, ny, nz]);
        // La lumière cuite, corrigée de l'inclinaison nouvelle.
        const o = i * 12 + 2, ombre = Sp[i9] / 0.282095, k1 = 0.6667 * 0.488603 * ombre, k2 = 0.25 * ombre;
        const q = (k: number, w: number) => { reste[o + k] = borne(Math.round((Sp[i9 + k] + w) * 127), -127, 127); };
        q(1, k1 * (ny - n1)); q(2, k1 * (nz - n2)); q(3, k1 * (nx - n0));
        q(4, k2 * 1.092548 * (nx * ny - n0 * n1)); q(5, k2 * 1.092548 * (ny * nz - n1 * n2)); q(6, k2 * 0.946176 * (nz * nz - n2 * n2));
        q(7, k2 * 1.092548 * (nx * nz - n0 * n2)); q(8, k2 * 0.546274 * (nx * nx - ny * ny - n0 * n0 + n1 * n1));
      } else {
        octets(i, [n0, n1, n2]);
        for (let k = 1; k < 9; k++) reste[i * 12 + 2 + k] = Math.round(Sp[i9 + k] * 127);
      }
      let t: readonly number[] = [Cp[i3], Cp[i3 + 1], Cp[i3 + 2]];
      if (chairNue && !v.ecran) {
        t = teinter(t, pente(menton - 0.08, menton + 0.06, p1) * pente(ZONE.z, 0.32, p2)); // le visage seul change de couleur, pas le corps
        const r = rouge * (v.teint ?? 1) * bosse(abs(p0) - jx, p1 - jy, 0.085, 0.06) * (p2 > 0.1 ? 0.5 : 0);
        if (r > 0.004) t = [mele(t[0], min(1, t[0] * 1.05 + 0.04), r), mele(t[1], t[1] * 0.42, r), mele(t[2], t[2] * 0.42, r)];
      }
      for (let k = 0; k < 3; k++) couleurs[i * 4 + k] = Math.round(sqrt(borne(t[k], 0, 1)) * 255);
      let trou = 1;
      if (coupe && f && z > 0.12 && abs(x - X[36]) < X[38] + 0.08 && abs(y - X[37]) < X[40] + 0.16) trou = borne((auBord(x, y) + 0.05 * (1 - pente(0.02, 0.2, ouverte))) / 0.06, -1, 1);
      reste[i * 12 + 11] = Math.round(trou * 127) || 1;
    }
  }

  let dernier: number[] = [];
  function modeler(traits: Float32Array) {
    let pareil = true;
    for (let i = 0; i < 60; i++) if (abs(traits[i] - avant[i]) > 1e-5 || avant[i] !== avant[i]) { if (i !== 53 || traits[50] + traits[51] + traits[52] + traits[54] > 0.01 || Math.round(traits[35]) === 1) pareil = false; }
    if (pareil) return -1;
    avant.set(traits);
    joue = traits[56];
    X = calcul;
    X.set(avant);
    // Sous une moustache, les coins ne remontent pas plus haut qu'elle.
    const coin = v.moustache ? min(1, joue * 2) * (X[37] + max(0, X[39]) - v.moustache) : 0;
    if (coin > 0) { X[39] -= coin * 0.5; X[37] -= coin * 0.5; }
    const trop = joue * (X[37] + max(0, min(X[39], 0)) + X[40] * (1 - X[41]) + X[43] + 0.012 - nez);
    if (trop > 0) {
      const haut = X[40] * (1 - X[41]), bas = X[40] * X[41], garde = max(haut * (v.moustache ? 0.2 : 0.4), haut - trop);
      X[37] -= max(0, trop - (haut - garde)) * (v.moustache ? 1 : 0.7);
      X[40] = garde + bas;
      X[41] = X[40] > 1e-6 ? bas / X[40] : X[41];
    }
    ouverte = pente(0.004, 0.03, X[40]);
    const courbe = X[39] - v.bouche[3] * (1 - joue);
    joie = joue * borne(max(courbe, 0) / 0.055 + X[57] * 0.35, 0, 1.15);
    peine = joue * borne(-courbe / 0.035, 0, 1);
    machoire = max(0, X[40] * X[41] - 0.025) * 0.62 * joue;
    leve = X[40] * (1 - X[41]) * 0.5 * joue;
    coinX = X[38];
    coinY = X[37] + X[39];
    fronce = joue * borne((v.sourcil[1] * 2 - X[1] - X[5]) / 0.08, 0, 1);
    ferme0 = 1 - pente(0.02 * v.oeil[3], 0.055 * v.oeil[3], X[15]);
    ferme1 = 1 - pente(0.02 * v.oeil[3], 0.055 * v.oeil[3], X[19]);
    if (X[35] > 0.5) ferme0 = ferme1 = 0;
    // Un regard ou un clignement ne plie pas la peau : on ne refait que les yeux.
    const cle = [...X.subarray(0, 12), ...X.subarray(36, 50), X[52], X[55], X[56], ferme0, ferme1, ferme0 ? X[12] + 9 * X[13] : 0, ferme1 ? X[16] + 9 * X[17] : 0, X[54] ? X[53] * X[54] : 0, X[52] ? X[53] : 0];
    const pliee = cle.some((x, i) => abs(x - dernier[i]) > 1e-5 || dernier[i] === undefined);
    if (pliee) {
      dernier = cle;
      quadriller();
      bouche();
      langueTiree();
      crocs();
      sourcils();
      veine();
      chair();
    }
    yeux(0);
    yeux(1);
    gouttes();
    return pliee ? 0 : debuts.oeil0;
  }

  return { n: total, echelle: (m.echelle / FINESSE), portee: m.portee, indices: triangles, points, reste, couleurs, mobiles, modeler };
}
