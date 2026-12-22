/**
 * La balance (docs/briefs/la-balance.md) : ce que se partagent le serveur et les écrans.
 * Un salon réunit des joueurs à distance ; le serveur tient l'état et pousse à chacun sa vue (flux SSE).
 */

/** Lettres des codes de salon : sans I ni O, qu'on confond avec 1 et 0. */
export const LETTRES_CODE = "ABCDEFGHJKLMNPQRSTUVWXYZ";
export const LONGUEUR_CODE = 4;
export const MAX_JOUEURS = 12;
export const MIN_JOUEURS = 2;
export const LONGUEUR_PSEUDO = 20;
export const LONGUEUR_BOUT = 32;
export const LONGUEUR_INDICE = 40;

export const estCode = (c: string) => new RegExp(`^[${LETTRES_CODE}]{${LONGUEUR_CODE}}$`).test(c);
/** Ce que tape quelqu'un (« kbab », « K B A B ») devient un code, ou null. */
export function lireCode(brut: string): string | null {
  const c = brut.toUpperCase().replace(/[^A-Z]/g, "");
  return estCode(c) ? c : null;
}

export type Reglages = {
  /** Combien de fois chacun est la balance. */
  tours: 1 | 2 | 3;
  /** Secondes pour donner l'indice (0 : sans limite). */
  tempsIndice: 0 | 30 | 60 | 90;
  /** Secondes pour poser sa tête (0 : sans limite). */
  tempsPose: 0 | 20 | 30 | 45 | 60;
  /** Les têtes des autres pendant qu'on pose : cachées jusqu'à ce que tout le monde ait posé (le PO, 17/12), ou visibles. */
  tetes: "cachees" | "visibles";
  /** Paquets de cartes : les classiques, et celles des membres (écrites par les membres). */
  classiques: boolean;
  nosCartes: boolean;
};

export const REGLAGES_DEFAUT: Reglages = { tours: 1, tempsIndice: 60, tempsPose: 30, tetes: "cachees", classiques: true, nosCartes: true };

export const CHOIX_TOURS = [1, 2, 3] as const;
export const CHOIX_INDICE = [30, 60, 90, 0] as const;
export const CHOIX_POSE = [20, 30, 45, 60, 0] as const;

export type Carte = { gauche: string; droite: string };

export type Indice =
  | { genre: "mot"; texte: string }
  | { genre: "membre"; figurine: string }
  | { genre: "oeuvre"; titre: string; image: string | null };

export type Phase = "attente" | "indice" | "poser" | "revele" | "fin";

export type JoueurVue = {
  id: string;
  nom: string;
  figurine: string;
  /** Sa couleur dans tout le salon (src/lib/joueurs.ts). */
  couleur: number;
  enLigne: boolean;
  hote: boolean;
  score: number;
  /** Pendant « poser » : a posé sa tête. */
  pose: boolean;
  /** Sa position (0 à 100), seulement quand on a le droit de la voir. */
  position: number | null;
  /** Les points de la manche, à la révélation. */
  points: number | null;
};

export type MancheVue = {
  numero: number;
  total: number;
  balanceId: string;
  carte: Carte;
  /** La cible (0 à 100) : la balance la voit, les autres à la révélation seulement. */
  cible: number | null;
  indice: Indice | null;
  /** Fin du minuteur (horloge du serveur, en ms), ou null. */
  finLe: number | null;
  /** Les joueurs qui doivent poser cette manche. */
  devins: string[];
  /** Le temps de l'indice est passé sans indice : manche sans points. */
  passee: boolean;
};

export type CarteAjoutee = Carte & { id: string; par: string; gardee: boolean; peutRetirer: boolean };

export type VueSalon = {
  code: string;
  moi: string;
  phase: Phase;
  reglages: Reglages;
  joueurs: JoueurVue[];
  manche: MancheVue | null;
  /** Combien de cartes dans chaque paquet. */
  paquets: { classiques: number; nosCartes: number };
  /** Les cartes perso ajoutées dans ce salon. */
  ajoutees: CarteAjoutee[];
  /** Horloge du serveur, pour caler les minuteurs. */
  maintenant: number;
};

/** Les gestes qu'un joueur envoie (`POST /api/salons/<code>`). */
export type Geste =
  | { type: "rejoindre"; pseudo?: string; figurine?: string }
  | { type: "quitter" }
  | { type: "regler"; reglages: Partial<Reglages> }
  | { type: "carte"; gauche: string; droite: string }
  | { type: "retirerCarte"; id: string }
  | { type: "lancer" }
  | { type: "indice"; indice: Indice }
  | { type: "bouger"; position: number }
  | { type: "poser"; position: number; pose: boolean }
  | { type: "passer" }
  | { type: "suivante" }
  | { type: "rejouer" };

/** Largeur des zones de points, en unités du cadran (0 à 100), de part et d'autre de la cible. */
export const ZONES = { 4: 3, 3: 7.5, 2: 12 } as const;

/** Les points d'une tête posée : 4, 3 ou 2 selon la distance à la cible, 0 au-delà. */
export function points(position: number, cible: number): 0 | 2 | 3 | 4 {
  const d = Math.abs(position - cible);
  if (d <= ZONES[4]) return 4;
  if (d <= ZONES[3]) return 3;
  if (d <= ZONES[2]) return 2;
  return 0;
}

/** La balance gagne la moyenne (arrondie) des points des autres : elle a intérêt à être claire. */
export function pointsBalance(liste: number[]): number {
  if (!liste.length) return 0;
  return Math.round(liste.reduce((a, b) => a + b, 0) / liste.length);
}

/** Le texte d'un minuteur : « 45 », « 1:30 ». */
export function texteSecondes(s: number): string {
  const n = Math.max(0, Math.ceil(s));
  return n >= 60 ? `${Math.floor(n / 60)}:${String(n % 60).padStart(2, "0")}` : String(n);
}
