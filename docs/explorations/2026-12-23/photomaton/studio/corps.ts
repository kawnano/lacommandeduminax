/** Une pose devient des os : les bras se plient (direction donnée, ou main posée quelque part), le tronc penche, la tête tourne, les jambes se plient. */
import { echelle, mul, norme, passer, suite, tourX, tourY, tourZ, translation, vec, type Mat } from "@/components/jeux/matrices";
import { bordTete, C, D, K, NB_OS, OS, type Bras, type Corps } from "./modeles";
import type { V3 } from "./lumiere";

export type Main = "ouverte" | "detendue" | "poing" | "pouce" | "victoire" | "index";
/** Où une main peut se poser : sur soi, ou sur l'épaule d'un voisin. */
export type Appui = "hanche" | "coeur" | "menton" | "joue" | "yeux" | "croise" | "croiseDessous" | "genou" | "front" | "bouche" | "ventre" | "voisin";
/** Un bras, décrit pour le côté gauche (x vers l'extérieur) ; à droite, tout est en miroir. */
export type PoseBras = {
  /** Directions du bras et de l'avant-bras. */
  u?: V3; f?: V3;
  vers?: Appui; /** Vers où pointe le coude quand la main se pose. */ coude?: V3;
  main: Main; /** Vers où regarde la paume, et de combien la main se plie au poignet. */ paume?: V3; poignet?: V3;
};
export type Pose = {
  nom: string; g: PoseBras; d: PoseBras;
  tronc?: { penche?: number; avance?: number; tourne?: number };
  tete?: { tourne?: number; penche?: number; hoche?: number };
  /** Jambes : levées vers l'avant, écartées (radians). */
  jambes?: { g?: number; d?: number; ecart?: number };
  saut?: number; assis?: boolean;
  famille?: string;
};
/** Comment un objet se tient : la direction du bras qui le porte, et comment il est tourné. */
export type Tenue = { bras: PoseBras; /** Le haut et l'avant de l'objet, dans le repère de la figurine. */ haut: V3; avant: V3; echelle?: number; deux?: PoseBras };

export type Corpulence = { bras: Bras; corps: Corps; tete: readonly [number, number, number, number]; bouche: V3 };
export type Os = { os: Float32Array; /** Le bras gauche et le droit : le haut, l'avant-bras. */ bras: [Float32Array, Float32Array]; mains: [Mat, Mat]; objet: Mat; /** La scène vers la sculpture de la figurine, et retour. */ base: Mat; tete: Mat; epaules: [V3, V3] };

const S = new Float32Array([K, 0, 0, 0, 0, K, 0, 0, 0, 0, K, 0, 0, C, 0, 1]); // du fichier à la sculpture
const MIROIR = echelle(-1, 1, 1);
const plus = (a: readonly number[], b: readonly number[], k = 1) => a.map((x, i) => x + b[i] * k);
const moins = (a: readonly number[], b: readonly number[]) => a.map((x, i) => x - b[i]);
const sca = (a: readonly number[], b: readonly number[]) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

/** La plus petite rotation qui amène `a` sur `b`. */
export function amener(a: readonly number[], b: readonly number[]): Mat {
  const v = vec(a, b), c = sca(a, b);
  if (c < -0.9999) return tourY(Math.PI);
  const k = 1 / (1 + c), [x, y, z] = v;
  return new Float32Array([c + x * x * k, x * y * k + z, x * z * k - y, 0, x * y * k - z, c + y * y * k, y * z * k + x, 0, x * z * k + y, y * z * k - x, c + z * z * k, 0, 0, 0, 0, 1]);
}
const repere = (x: readonly number[], y: readonly number[], z: readonly number[], o: readonly number[]): Mat => new Float32Array([...x, 0, ...y, 0, ...z, 0, ...o, 1]);
const autour = (p: readonly number[], m: Mat) => suite(translation(p[0], p[1], p[2]), m, translation(-p[0], -p[1], -p[2]));
/** L'inverse d'un déplacement qui tourne et agrandit pareil partout. */
export function inverse(M: Mat): Mat {
  const s = M[0] ** 2 + M[1] ** 2 + M[2] ** 2, r = new Float32Array(16);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r[j * 4 + i] = M[i * 4 + j] / s;
  for (let i = 0; i < 3; i++) r[12 + i] = -(r[i] * M[12] + r[4 + i] * M[13] + r[8 + i] * M[14]);
  r[15] = 1;
  return r;
}

const tour = (c: Corps, liste: number[], y: number, sinon: number) => { const j = Math.max(0, Math.min(47, Math.floor(y / 0.05))); return Math.max(liste[j] ?? 0, liste[j - 1] ?? 0, liste[j + 1] ?? 0) || sinon; };

/** Où est l'appui, pour la main gauche. */
function appui(q: Corpulence, ou: Appui, voisin?: V3): { p: number[]; coude: V3; paume: V3; /** Un point de la tête : il la suit quand elle tourne. */ tete?: boolean } {
  const { bras: b, corps: c } = q, m = b.main, [e] = q.tete, bas = b.E[1] - (b.E[1] - c.hanche) * 0.72;
  const devant = (y: number) => tour(c, c.tour.devant, y, 0.24), large = (y: number) => tour(c, c.tour.large, y, 0.3);
  // sur la tête : une direction depuis son milieu (degrés autour, puis vers le haut), et la main posée dessus
  const visage = (autour: number, haut: number, ecart: number): number[] => {
    const u = autour * 0.017453, w = haut * 0.017453, d = [Math.sin(u) * Math.cos(w), Math.sin(w), Math.cos(u) * Math.cos(w)], t = c.tete!;
    return plus(t.milieu, d, Math.max(0.3 * e, bordTete(t, d)) + m * ecart);
  };
  switch (ou) {
    case "hanche": return { p: [large(bas) + m * 0.42, bas, 0.06], coude: [1, 0.05, -0.35], paume: [-1, 0, 0] };
    case "coeur": return { p: [-0.05, b.E[1] - 0.1, devant(b.E[1] - 0.1) + m * 0.45], coude: [0.9, -0.55, 0.3], paume: [0, 0, -1] };
    case "ventre": return { p: [0.1, b.E[1] - 0.3, devant(b.E[1] - 0.3) + m * 0.45], coude: [1, -0.3, 0], paume: [0, 0, -1] };
    case "croise": return { p: [-0.23, b.E[1] - 0.16, devant(b.E[1] - 0.16) + m * 0.85], coude: [0.9, -0.5, 0.45], paume: [0, 0, -1] };
    case "croiseDessous": return { p: [-0.2, b.E[1] - 0.24, devant(b.E[1] - 0.2) + m * 0.3], coude: [0.9, -0.55, 0.4], paume: [0, 0, -1] };
    case "menton": return { p: visage(12, -40, 0.42), coude: [0.7, -0.8, 0.4], paume: [0, 0.6, -0.8], tete: true };
    case "joue": return { p: visage(56, -14, 0.3), coude: [0.8, -0.8, 0.3], paume: [-0.8, 0, -0.5], tete: true };
    case "bouche": return { p: visage(8, -24, 0.35), coude: [0.8, -0.8, 0.4], paume: [0, 0, -1], tete: true };
    case "yeux": return { p: visage(16, 6, 0.28), coude: [0.9, -0.6, 0.5], paume: [-0.25, 0, -1], tete: true };
    case "front": return { p: visage(44, 24, 0.3), coude: [1, 0.05, 0.35], paume: [-0.35, -0.8, 0.25], tete: true };
    case "genou": return { p: [0.2, c.hanche + 0.06, 0.4], coude: [1, 0, -0.3], paume: [0, -1, 0] };
    case "voisin": return { p: [...(voisin ?? [0.75, b.E[1], 0])], coude: [0.4, 0.3, -1], paume: [0, -1, 0.15] };
  }
}

/** Allonge le long d'une direction. */
const etirer = (d: readonly number[], s: number): Mat => { const k = s - 1; return new Float32Array([1 + k * d[0] * d[0], k * d[0] * d[1], k * d[0] * d[2], 0, k * d[0] * d[1], 1 + k * d[1] * d[1], k * d[1] * d[2], 0, k * d[0] * d[2], k * d[1] * d[2], 1 + k * d[2] * d[2], 0, 0, 0, 0, 1]); };
type BrasPose = { haut: Mat; avant: Mat; main: Mat; centre: number[]; paume: number[] };
/** Le bras gauche : ses deux os et sa main, en sculpture. */
function bras(q: Corpulence, p: PoseBras, tete: Mat, voisin?: V3): BrasPose {
  const { E, main } = q.bras, poignet = main * 0.62;
  let u = norme(p.u ?? D), f = norme(p.f ?? p.u ?? D), paume: readonly number[] = p.paume ?? [0, 0, 1];
  let { a, b } = q.bras, long = 1;
  if (p.vers) {
    const cible = appui(q, p.vers, voisin), coude = p.coude ?? cible.coude;
    paume = p.paume ?? cible.paume;
    if (cible.tete) { cible.p = [...passer(tete, cible.p as unknown as V3)]; paume = norme(moins(passer(tete, paume as unknown as V3), passer(tete, [0, 0, 0]))); }
    const d = moins(cible.p, E), l = Math.hypot(...d);
    // les bras sont courts et les têtes énormes : pour toucher le visage, le bras s'étire un peu
    long = Math.min(1.5, Math.max(1, (l * 1.02 - poignet) / (a + b))); a *= long; b *= long;
    const B = b + poignet, t = Math.min(l, (a + B) * 0.995), dir = norme(d);
    const ca = Math.max(-1, Math.min(1, (a * a + t * t - B * B) / (2 * a * t))), sa = Math.sqrt(1 - ca * ca);
    const n = norme(plus(coude, dir, -sca(coude, dir)));
    u = norme(plus(dir.map((x) => x * ca), n, sa));
    f = norme(moins(plus(E, dir, t), plus(E, u, a)));
  } else if (q.corps.tete) {
    // une main levée ne se cache pas dans la tête : l'avant-bras s'ouvre jusqu'à ce qu'on la voie
    const t = q.corps.tete, versTete = inverse(tete);
    for (let i = 0; i < 9; i++) {
      const m0 = moins(passer(versTete, plus(plus(E, u, a), f, b + poignet) as unknown as V3), t.milieu), l = Math.hypot(...m0);
      if (l > bordTete(t, m0) + main * 0.85) break;
      f = norme(plus(f, [0.95, -0.12, 0.25], 0.14)); if (i > 2) u = norme(plus(u, [0.9, -0.25, 0.3], 0.08));
    }
  }
  const coude = plus(E, u, a), bout = plus(coude, f, b), x = norme(p.poignet ? plus(f, p.poignet) : f), z = norme(plus(paume, x, -sca(paume, x))), y = vec(z, x), centre = plus(bout, x, poignet);
  return {
    haut: suite(translation(E[0], E[1], E[2]), amener(D, u), etirer(D, long), translation(-E[0], -E[1], -E[2])),
    avant: suite(translation(coude[0], coude[1], coude[2]), amener(D, f), etirer(D, long), translation(-E[0] - D[0] * q.bras.a, -E[1] - D[1] * q.bras.a, -E[2])),
    main: repere(x, y, z, centre), centre, paume: z,
  };
}

export type Reglage = { x: number; y: number; z: number; lacet: number; taille: number };

/**
 * Les os d'une figurine dans la scène. `regard` : où est l'appareil (la tête s'y tourne un peu). `voisins` : l'épaule la plus proche de chaque
 * côté, dans la scène. `tenue` : ce qu'elle porte dans la main droite.
 */
export function poser(q: Corpulence, r: Reglage, p: Pose, o: { regard?: V3; voisins?: [V3 | undefined, V3 | undefined]; tenue?: Tenue; tete?: { tourne: number; penche: number; hoche: number }; gaucher?: boolean; elan?: number } = {}): Os {
  const c = q.corps, k = r.taille / K, B = q.bras;
  const assis = p.assis ? c.hanche * 0.42 : 0, j = p.jambes ?? {}, saut = (p.saut ?? 0) * (o.elan ?? 1);
  // le bassin descend quand elle s'assoit ; accroupie ou en l'air, il suit
  const base = suite(translation(r.x, r.y + saut / K, r.z), tourY(r.lacet), echelle(k, k, k), translation(0, -assis, 0));
  const t = p.tronc ?? {}, pivot = [0, c.hanche, 0];
  const tronc = mul(base, autour(pivot, suite(tourY(t.tourne ?? 0), tourX(t.avance ?? 0), tourZ(t.penche ?? 0))));
  // la tête : la pose, puis un peu vers l'appareil
  let tx = (p.tete?.hoche ?? 0) + (o.tete?.hoche ?? 0), ty = (p.tete?.tourne ?? 0) + (o.tete?.tourne ?? 0);
  const tz = (p.tete?.penche ?? 0) + (o.tete?.penche ?? 0);
  const cou = [0, c.cou, 0.02];
  if (o.regard) {
    const v = passer(inverse(tronc), o.regard), dx = v[0], dy = v[1] - c.cou - 0.4, dz = v[2], a = Math.atan2(dx, dz), h = Math.atan2(dy, Math.hypot(dx, dz));
    ty = ty * 0.5 + Math.max(-0.75, Math.min(0.75, a * 0.8)); tx = tx * 0.6 - Math.max(-0.28, Math.min(0.28, h * 0.6));
  }
  const tete = mul(tronc, autour(cou, suite(tourY(ty), tourX(tx), tourZ(tz))));
  const jambe = (cote: number, a: number) => mul(base, autour([0.15 * cote, c.hanche, 0], suite(tourZ((j.ecart ?? 0) * cote), tourX(-(p.assis ? 1.42 : 0) - a))));
  const dansTronc = inverse(tronc), voisin = (i: 0 | 1): V3 | undefined => { const w = o.voisins?.[i]; if (!w) return; const l = passer(dansTronc, w); return [i ? -l[0] : l[0], l[1], l[2]]; };
  const porte = o.tenue, cote = o.gaucher ? 0 : 1;
  const choix = (i: 0 | 1): PoseBras => (porte ? (i === cote ? porte.bras : porte.deux ?? (i ? p.d : p.g)) : i ? p.d : p.g);
  const T = mul(dansTronc, tete), G = bras(q, choix(0), T, voisin(0)), R = bras(q, choix(1), suite(MIROIR, T, MIROIR), voisin(1)), droite = mul(tronc, MIROIR);
  const os = new Float32Array(16 * NB_OS), ranger = (i: number, M: Mat) => os.set(mul(M, S), i * 16);
  ranger(OS.tronc, tronc); ranger(OS.tete, tete);
  // le bras droit est le gauche, en miroir
  const membre = (M: Mat, b: { haut: Mat; avant: Mat }) => { const o = new Float32Array(32); o.set(suite(M, b.haut, S)); o.set(suite(M, b.avant, S), 16); return o; };
  ranger(OS.jambeG, jambe(1, j.g ?? 0)); ranger(OS.jambeD, jambe(-1, j.d ?? 0));
  const e = B.main / 0.368, petite = echelle(e, e, e), fichier = mul(translation(0, -C, 0), S); // l'origine des mains et des objets est au centre du fichier
  const mains: [Mat, Mat] = [suite(tronc, G.main, petite, fichier), suite(droite, R.main, petite, fichier)];
  let objet = tronc;
  if (porte) {
    const m = cote ? R : G, s = cote ? -1 : 1, paume = plus(m.centre, m.paume, B.main * 0.3), y = norme([porte.haut[0] * s, porte.haut[1], porte.haut[2]]), z0 = [porte.avant[0] * s, porte.avant[1], porte.avant[2]], z = norme(plus(z0, y, -sca(z0, y))), g = (porte.echelle ?? 1) * Math.min(1.25, Math.max(0.85, B.main / 0.102));
    objet = suite(tronc, repere(vec(y, z), y, z, [paume[0] * s, paume[1], paume[2]]), echelle(g, g, g), fichier);
  }
  const epaule = (s: number): V3 => passer(tronc, [(B.E[0] + 0.02) * s, B.E[1] + B.r[0] + B.main * 0.25, -0.02]) as unknown as V3;
  return { os, bras: [membre(tronc, G), membre(droite, R)], mains, objet, base: tronc, tete, epaules: [epaule(1), epaule(-1)] };
}
