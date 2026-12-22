/**
 * L'apparence d'une figurine personnalisée (l'atelier, maquette validée par le PO le 18/12 : docs/design/atelier/).
 * Des listes fermées : le serveur refuse tout ce qui n'est pas ici. Les couleurs sont nommées (le moteur reçoit leurs valeurs),
 * pour qu'on puisse en ajouter sans toucher aux figurines déjà enregistrées.
 * Partagé par le navigateur (l'atelier, le dessin) et le serveur (la vérification).
 */
import { z } from "zod";
import { PEAUX, POILS, TISSUS } from "./pots";

export { couleurAffichee, type Pot } from "./pots";

/** Le gris de la figurine neutre, encore à peindre : point de départ, jamais proposé dans les pots. */
export const NEUTRE = "neutre";

/** Les formes : l'ordre compte, le moteur reçoit le rang (0 = aucune). */
export const FORMES = {
  taille: ["petit", "moyen", "grand"],
  carrure: ["mince", "normale", "costaud"],
  corps: ["droit", "courbes"],
  cheveux: ["aucun", "ras", "courts", "boucles", "longs", "chignon", "queue", "couettes", "carre", "frange"],
  barbe: ["aucune", "moustache", "courte", "longue"],
  lunettes: ["aucune", "rondes", "carrees", "soleil"],
  sourcils: ["epais", "fins"],
  cils: ["sans", "avec"],
  levres: ["naturelles", "rose", "rouge", "prune"],
  coiffe: ["rien", "casquette", "bonnet", "bandeau", "noeud"],
  cou: ["rien", "chaine", "echarpe"],
  oreilles: ["rien", "anneaux", "perles"],
  haut: ["tshirt", "capuche", "robe"],
  bas: ["pantalon", "jupe", "short"],
} as const;
export type Forme = keyof typeof FORMES;

/** Les noms affichés sous chaque forme. */
export const NOMS_FORMES: Record<Forme, readonly string[]> = {
  taille: ["Petit", "Moyen", "Grand"],
  carrure: ["Mince", "Normale", "Costaud"],
  corps: ["Droit", "Courbes"],
  cheveux: ["Aucun", "Ras", "Courts", "Bouclés", "Longs", "Chignon", "Queue de cheval", "Couettes", "Carré", "Frange"],
  barbe: ["Aucune", "Moustache", "Courte", "Longue"],
  lunettes: ["Aucune", "Rondes", "Carrées", "Soleil"],
  sourcils: ["Épais", "Fins"],
  cils: ["Sans", "Avec"],
  levres: ["Naturelles", "Rose", "Rouge", "Prune"],
  coiffe: ["Rien", "Casquette", "Bonnet", "Bandeau", "Nœud"],
  cou: ["Rien", "Chaîne", "Écharpe"],
  oreilles: ["Rien", "Anneaux", "Perles"],
  haut: ["T-shirt", "Sweat à capuche", "Robe"],
  bas: ["Pantalon", "Jupe", "Short"],
};

/** Les couleurs, et la liste de pots de chacune. */
export const COULEURS = {
  peau: PEAUX,
  couleurCheveux: POILS,
  couleurBarbe: POILS,
  couleurCoiffe: TISSUS,
  couleurCou: TISSUS,
  couleurHaut: TISSUS,
  couleurBas: TISSUS,
  couleurBaskets: TISSUS,
} as const;
export type Couleur = keyof typeof COULEURS;

export type Apparence = { [K in Forme]: (typeof FORMES)[K][number] } & { [K in Couleur]: string };

/** La figurine neutre, encore à peindre : le départ de l'atelier pour qui n'a jamais créé la sienne. */
export const APPARENCE_NEUTRE: Apparence = {
  taille: "moyen",
  carrure: "normale",
  corps: "droit",
  cheveux: "courts",
  barbe: "aucune",
  lunettes: "aucune",
  sourcils: "epais",
  cils: "sans",
  levres: "naturelles",
  coiffe: "rien",
  cou: "rien",
  oreilles: "rien",
  haut: "tshirt",
  bas: "pantalon",
  peau: NEUTRE,
  couleurCheveux: NEUTRE,
  couleurBarbe: NEUTRE,
  couleurCoiffe: NEUTRE,
  couleurCou: "rouge",
  couleurHaut: NEUTRE,
  couleurBas: NEUTRE,
  couleurBaskets: NEUTRE,
};

const formes = Object.fromEntries(Object.entries(FORMES).map(([k, v]) => [k, z.enum(v as unknown as [string, ...string[]])]));
const couleurs = Object.fromEntries(
  Object.entries(COULEURS).map(([k, pots]) => [k, z.string().refine((id) => id === NEUTRE || pots.some((p) => p.id === id))]),
);
/** Les choix ajoutés le 19/12 (figurines féminines) : une figurine enregistrée avant les reçoit à leur valeur de départ. */
const AJOUTS_19_12 = { corps: "droit", sourcils: "epais", cils: "sans", levres: "naturelles", oreilles: "rien", bas: "pantalon" } as const;
/** Ce que le serveur accepte : toutes les clés, rien d'autre, chaque valeur dans sa liste. */
export const schemaApparence = z.preprocess(
  (v) => (v && typeof v === "object" && !Array.isArray(v) ? { ...AJOUTS_19_12, ...v } : v),
  z.object({ ...formes, ...couleurs }).strict(),
) as unknown as z.ZodType<Apparence>;

/** Un objet dans un ordre fixe : deux apparences identiques s'écrivent pareil (pour l'empreinte). */
export function canonique(a: Apparence): string {
  return JSON.stringify([...Object.keys(FORMES), ...Object.keys(COULEURS)].map((k) => a[k as keyof Apparence]));
}

/** Empreinte courte d'une apparence (FNV-1a, 32 bits) : elle change l'adresse du portrait quand la figurine change. */
export function empreinte(a: Apparence): string {
  let h = 0x811c9dc5;
  for (const ch of canonique(a)) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(16).padStart(8, "0");
}

// --- Pour le moteur -------------------------------------------------------------------------------

/** Les gris de la figurine neutre (docs/design/comptoir/figurines/base.glsl). */
const GRIS: Record<Couleur, readonly [number, number, number]> = {
  peau: [0.5, 0.5, 0.49],
  couleurCheveux: [0.13, 0.13, 0.135],
  couleurBarbe: [0.13, 0.13, 0.135],
  couleurCoiffe: [0.3, 0.31, 0.32],
  couleurCou: [0.3, 0.31, 0.32],
  couleurHaut: [0.3, 0.31, 0.32],
  couleurBas: [0.1, 0.105, 0.11],
  couleurBaskets: [0.8, 0.8, 0.78],
};
export function couleurDe(cle: Couleur, id: string): readonly [number, number, number] {
  return COULEURS[cle].find((p) => p.id === id)?.c ?? GRIS[cle];
}
const VALEURS_TAILLE = [0.86, 1, 1.1];
const VALEURS_CARRURE = [0.85, 1, 1.3];
const rang = <K extends Forme>(k: K, a: Apparence) => Math.max(0, (FORMES[k] as readonly string[]).indexOf(a[k]));

/** Ce que reçoit le moteur de dessin (src/components/atelier/moteur.ts). */
export type Reglages = {
  taille: number;
  carrure: number;
  corps: number;
  cheveux: number;
  barbe: number;
  lunettes: number;
  sourcils: number;
  cils: number;
  levres: number;
  coiffe: number;
  cou: number;
  oreilles: number;
  haut: number;
  bas: number;
  couleurs: Record<Couleur, readonly [number, number, number]>;
};
export function reglages(a: Apparence): Reglages {
  return {
    taille: VALEURS_TAILLE[rang("taille", a)],
    carrure: VALEURS_CARRURE[rang("carrure", a)],
    corps: rang("corps", a),
    cheveux: rang("cheveux", a),
    barbe: rang("barbe", a),
    lunettes: rang("lunettes", a),
    sourcils: rang("sourcils", a),
    cils: rang("cils", a),
    levres: rang("levres", a),
    coiffe: rang("coiffe", a),
    cou: rang("cou", a),
    oreilles: rang("oreilles", a),
    haut: rang("haut", a),
    bas: rang("bas", a),
    couleurs: Object.fromEntries((Object.keys(COULEURS) as Couleur[]).map((k) => [k, couleurDe(k, a[k])])) as Reglages["couleurs"],
  };
}
