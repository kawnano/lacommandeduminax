/**
 * Où se posent les objets sur chaque figurine, dans le repère des sculptures (pieds à y = 0). Un objet est sculpté une seule fois, sur la
 * figurine de base ; ici, une ligne par figurine et par endroit du corps. Un nouvel objet va donc tout de suite sur tout le monde.
 * Vérifié d'un coup d'œil avec outils/essayage.mjs (toutes les figurines, de face, de trois quarts et de profil).
 */
import { PROPORTIONS, PROPORTIONS_BASE } from "@/lib/figurines-animees";
import { VISAGES } from "@/lib/visages";
import { echelle, suite, tourX, tourY, tourZ, translation, type Mat } from "@/components/jeux/matrices";

/** Du fichier .corps à la sculpture. */
export const K = 0.8 / 0.9;
export const C = 1.15 / 0.9;

type V3 = readonly [number, number, number];
/** `tenu` : ce que la main porte, comme un bâton (deux bouts, rayon). */
export type Bras = readonly [epaule: V3, coude: V3, main: V3, rayon: number, tenu?: readonly [V3, V3, number]];
type Morphologie = {
  /** Le chapeau : centre du bord, rayon du bord, penché en arrière, penché de côté (d'après le bonnet de Noël, noel.mjs). */
  crane: readonly [x: number, y: number, z: number, r: number, ax: number, az: number];
  /** Les lunettes, en plus de la place des yeux : largeur, hauteur, avance, dans le repère de la tête. */
  yeux?: readonly [large: number, dy: number, dz: number, haut?: number];
  /** Devant le cou : hauteur, avance, taille ; penché en arrière. */
  cou: readonly [y: number, z: number, s: number, rx?: number];
  /** Dans le dos : hauteur, recul, taille. */
  dos: readonly [y: number, z: number, s: number];
  /** Elle a un second modèle, tête nue (figurines/<id>-nu.corps) : `true` pour tout chapeau, "couvre" pour ceux qui cachent ses oreilles. */
  nu?: true | "couvre";
  /** Ce qu'il faut ôter quand elle met un chapeau ou des lunettes : couleur (écran, 0 à 1), tolérance, au-dessus de telle hauteur. */
  oter?: { crane?: readonly Oter[]; yeux?: readonly Oter[] };
  bras?: { d?: Bras; g?: Bras };
  /** Combien ses bras suivent les gestes : moins si elle porte quelque chose de long (1 par défaut). */
  leve?: number;
  /** Ce qui monte à hauteur de tête sans en être : tenu à la main, il ne penche pas avec elle (deux bouts, rayon). */
  fixe?: readonly (readonly [V3, V3, number])[];
};
/** Les points d'une couleur (celle du .glsl), entre `bas` et `haut`, à moins de `large` du milieu. */
export type Oter = { teinte: V3; ecart: number; bas: number; haut?: number; large?: number };

const BRAS_BASE: Morphologie["bras"] = { d: [[-0.3, 0.86, 0], [-0.47, 0.64, 0.08], [-0.42, 0.47, 0.25], 0.13], g: [[0.3, 0.86, 0], [0.47, 0.64, 0.08], [0.42, 0.47, 0.25], 0.13] };

export const MORPHOLOGIES: Record<string, Morphologie> = {
  base: { crane: [0, 1.66, -0.03, 0.47, -0.05, 0.05], cou: [0.98, 0, 1], dos: [0.75, -0.25, 1], bras: BRAS_BASE },
  nain: { fixe: [[[0.33, 0.56, 0.2], [0.44, 0.68, 0.38], 0.17]], crane: [0, 1.11, -0.02, 0.4, -0.1, 0.06], cou: [0.63, 0.02, 0.76], dos: [0.42, -0.2, 0.72] },
  gobelin: { leve: 0.4, fixe: [[[-0.62, 0, 0.42], [-0.62, 1.75, 0.42], 0.17]], nu: true, crane: [0, 1.62, -0.03, 0.47, -0.05, -0.05], cou: [0.96, 0.06, 1], dos: [0.75, -0.36, 1], bras: { d: [[-0.27, 0.82, 0.05], [-0.5, 0.66, 0.14], [-0.58, 0.8, 0.34], 0.12, [[-0.62, 0, 0.42], [-0.62, 1.75, 0.42], 0.17]], g: [[0.27, 0.82, 0.05], [0.5, 0.62, 0.1], [0.34, 0.52, 0.28], 0.12] } },
  // Le chat blanc porte le chapeau ; le chat roux, dans ses bras, porte ce qui va au cou.
  chat: { crane: [-0.235, 2.075, 0.08, 0.14, -0.1, 0.2], cou: [0.76, 0.45, 0.58], dos: [0.75, -0.3, 1] },
  parrain: { crane: [0, 1.68, -0.02, 0.48, -0.05, 0.05], cou: [0.92, 0.16, 1.05, -0.45], dos: [0.78, -0.42, 1.15] },
  randonneur: { fixe: [[[0.6, 0, 0.32], [0.6, 1.75, 0.32], 0.24], [[-0.72, 1.12, 0.22], [-0.72, 1.62, 0.22], 0.235]], oter: { yeux: [{ teinte: [0.02, 0.02, 0.02], ecart: 0.045, bas: 1.24, haut: 1.55 }] }, crane: [0, 1.72, -0.04, 0.49, -0.1, -0.05], cou: [0.98, 0.12, 1], dos: [0.75, -0.4, 1] },
  coureur: { nu: "couvre", fixe: [[[0.3, 1.02, 0.53], [0.62, 1.02, 0.47], 0.23]], crane: [0, 1.765, -0.04, 0.45, -0.05, 0.05], cou: [0.98, 0.02, 1], dos: [0.78, -0.25, 1], bras: { d: [[-0.34, 0.84, 0.03], [-0.5, 0.68, -0.08], [-0.5, 0.86, -0.34], 0.12] } },
  gorille: { fixe: [[[-0.54, 0.9, 0], [-0.5, 1.12, 0], 0.24], [[0.54, 0.9, 0], [0.5, 1.12, 0], 0.24]], crane: [0, 1.69, 0.08, 0.41, -0.1, 0.05], cou: [0.98, 0.2, 1], dos: [0.86, -0.2, 1.15] },
  ours: { leve: 0.7, nu: "couvre", yeux: [0.92, 0, 0], crane: [0, 1.81, -0.04, 0.45, -0.05, -0.05], cou: [0.98, 0.1, 1.1], dos: [0.75, -0.38, 1.1], bras: { d: [[-0.4, 0.88, 0], [-0.6, 0.64, 0.14], [-0.5, 0.58, 0.34], 0.17] } },
  durag: { oter: { yeux: [{ teinte: [0.75, 0.38, 0.045], ecart: 0.12, bas: 1.26, haut: 1.57 }] }, crane: [0, 1.7, -0.03, 0.5, -0.08, 0.06], cou: [0.98, 0.04, 1], dos: [0.75, -0.3, 1] },
  fee: { nu: true, crane: [0, 1.455, -0.02, 0.4, -0.05, 0.05], cou: [0.8, 0, 0.8], dos: [0.6, -0.2, 0.8] },
};
export const QUI = Object.keys(MORPHOLOGIES).filter((id) => id !== "base").concat("base");

/** Le modèle à charger pour cette figurine, selon son chapeau : sans couronne, sans oreilles ni antenne quand il prend leur place. */
export const tetePour = (id: string, chapeau?: { couvre?: boolean }) => (chapeau && (MORPHOLOGIES[id]?.nu === true || (MORPHOLOGIES[id]?.nu && chapeau.couvre)) ? `${id}-nu` : id);

/** Du repère de la tête (yeux vers 1,36) à la sculpture entière. */
const tete = (id: string): Mat => {
  const [e, x, y, z] = VISAGES[id].place ?? [1, 0, 0, 0];
  return suite(translation(x, y, z), echelle(e, e, e));
};

/** La matrice qui pose sur une figurine immobile un objet sculpté sur la figurine de base. */
export function place(id: string, repere: string): Mat {
  const m = MORPHOLOGIES[id] ?? MORPHOLOGIES.base;
  if (repere === "crane") {
    const [x, y, z, r, ax, az] = m.crane;
    const s = r / 0.47;
    return suite(translation(x, y, z), tourZ(az), tourX(ax), echelle(s, s, s), translation(0, -1.66, 0.03));
  }
  if (repere === "yeux") {
    const [large, dy, dz, haut = 1] = m.yeux ?? [1, 0, 0];
    const [, oy, oz] = VISAGES[id].oeil;
    return suite(tete(id), translation(0, oy + dy, oz + dz), echelle(large, haut, 1), translation(0, -1.36, -0.405));
  }
  if (repere === "cou") {
    const [y, z, s, rx = 0] = m.cou;
    return suite(translation(0, y, z), tourX(rx), echelle(s, s, s), translation(0, -0.98, 0));
  }
  if (repere === "dos") {
    const [y, z, s] = m.dos;
    return suite(translation(0, y, z), tourY(0), echelle(s, s, s), translation(0, -0.75, 0.25));
  }
  return translation(0, 0, 0);
}

/** Le cou et la hanche en sculpture, pour tourner la tête et les jambes. */
export function articulations(id: string) {
  const p = PROPORTIONS[id as keyof typeof PROPORTIONS] ?? PROPORTIONS_BASE;
  return { cou: p.cou * K + C, hanche: p.hanche * K + C, larg: p.larg * K, zmin: ("zmin" in p ? (p.zmin as number) : -0.45) * K, zmax: ("zmax" in p ? (p.zmax as number) : 0.45) * K };
}
