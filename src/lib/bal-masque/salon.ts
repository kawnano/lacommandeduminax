/**
 * Ce que se partagent le serveur et les écrans du Bal masqué. Une partie passe toujours par un salon du serveur, même seul contre
 * l'ordinateur : il garde les mots et n'envoie à chacun que le sien. L'ordinateur prend les places vides.
 */
import type { Carte, Genre, IdBal, MotIntrus, Remarque, Role, Theme, Voix } from "./regles";

export const MIN_BAL = 4;
export const MAX_BAL = 9;
export const TAILLES = [4, 5, 6, 7, 8, 9] as const;
/** Secondes pour donner son indice, puis pour voter (sans limite quand on joue seul). */
export const TEMPS = [30, 60, 90] as const;
export type ReglagesBal = { theme: Theme; taille: number; sans: MotIntrus; temps: (typeof TEMPS)[number] };
/** Avec des amis, l'ordinateur ne complète que jusqu'à quatre : on joue d'abord entre soi. */
export const REGLAGES_BAL: ReglagesBal = { theme: "melange", taille: 4, sans: "parfois", temps: 60 };

/**
 * attente · carton (chacun découvre son mot) · indices (chacun son tour) · suite (on annonce le tour suivant) · vote ·
 * votes (on les compte) · masque (il tombe) · sauve (égalité au dernier vote) · fin.
 */
export type PhaseBal = "attente" | "carton" | "indices" | "suite" | "vote" | "votes" | "masque" | "sauve" | "fin";

/** Ce que durent les moments joués tout seuls (ms) ; l'écran cale ses animations dessus. */
export const DUREES = { mot: 1700, tour: 1500, raison: 2400, voix: 250, apresVotes: 1300, masque: 6900, sauve: 2600 } as const;

export type JoueurBalVue = { id: string; nom: string; figurine: string; perso: IdBal; /** Sa couleur dans tout le salon (src/lib/joueurs.ts). */ couleur: number; enLigne: boolean; hote: boolean; victoires: number };

export type InviteVue = {
  id: IdBal;
  /** Celui qui joue cette figurine ; null : l'ordinateur. */
  joueur: string | null;
  nom: string | null;
  /** La couleur du joueur ; null : l'ordinateur, ou une partie seul. */
  couleur: number | null;
  indices: string[];
  /** Pendant le carton : prêt ; pendant le vote : a voté. */
  pret: boolean;
};

export type PartieBalVue = {
  numero: number;
  gens: InviteVue[];
  tour: number;
  /** À qui de parler, et si son mot vient d'être dit. */
  parle: IdBal | null;
  dit: boolean;
  /** Ma figurine, mon mot, et mon vote ; null si je regarde. */
  moi: IdBal | null;
  mot: string | null;
  /** Ce que sont les mots de cette partie, dit à tous ; et ma carte illustrée. */
  genre: Genre;
  carte: Carte | null;
  vote: Voix | null;
  /** Fin du minuteur (horloge du serveur, en ms), ou null. */
  finLe: number | null;
  /** Pourquoi on refait un tour. */
  raison: "egal" | "hesite" | null;
  remarque: Remarque | null;
  /** Une fois tout le monde passé : qui a voté quoi, dans l'ordre où on les compte. */
  votes: { de: IdBal; pour: Voix }[] | null;
  /** Le masque qui tombe, et qui était dessous. */
  revele: { id: IdBal; role: Role } | null;
  fin: { gagne: "invites" | "intrus"; intrus: IdBal; mot: string; carte: Carte | null; motIntrus: string | null; carteIntrus: Carte | null } | null;
};

export type VueBal = {
  code: string;
  moi: string;
  seul: boolean;
  phase: PhaseBal;
  reglages: ReglagesBal;
  joueurs: JoueurBalVue[];
  partie: PartieBalVue | null;
  /** Horloge du serveur, pour caler le minuteur. */
  maintenant: number;
};

/** Les gestes qu'un joueur envoie (`POST /api/bal-masque/<code>`). */
export type GesteBal =
  | { type: "rejoindre"; pseudo?: string; figurine?: string; perso?: IdBal }
  | { type: "quitter" }
  | { type: "perso"; perso: IdBal }
  | { type: "regler"; reglages: Partial<ReglagesBal> }
  | { type: "lancer" }
  | { type: "pret" }
  | { type: "dire"; mot: string }
  | { type: "idee" }
  | { type: "voter"; pour: Voix };

/** Ouvrir un salon (`POST /api/bal-masque`) : vide pour jouer entre amis, ou tout de suite contre l'ordinateur. */
export type OuvertureBal = { seul?: { perso: IdBal; theme: Theme; taille: number; sans: MotIntrus } };
