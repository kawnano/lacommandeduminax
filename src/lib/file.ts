/**
 * La file (docs/design/la-file/README.md) : ce que se partagent le serveur et les écrans.
 * Jeu coopératif en direct : chacun a un ticket secret, répond à une carte selon son numéro,
 * puis tout le monde se range dans la file sans dire son numéro. Les tickets se retournent : les têtes mal placées sont « nul ».
 * Les salons (codes, rejoindre, flux SSE) sont ceux de La balance (src/lib/balance.ts).
 */
import type { Indice } from "./balance";

export { LONGUEUR_PSEUDO, MAX_JOUEURS, MIN_JOUEURS, lireCode, estCode, texteSecondes } from "./balance";

export const LONGUEUR_QUESTION = 60;
export const LONGUEUR_BOUT_FILE = 32;
export const LONGUEUR_REPONSE = 40;

export const PAQUETS = ["entre-nous", "bouffe", "culture", "absurde"] as const;
export type Paquet = (typeof PAQUETS)[number];
export const NOMS_PAQUETS: Record<Paquet | "perso", string> = { "entre-nous": "Entre nous", bouffe: "Bouffe", culture: "Culture", absurde: "Absurde", perso: "Perso" };

/** Une carte : la question, ce que veut dire le ticket 1, ce que veut dire le plus grand. `oeuvre` : on y répond plutôt par une affiche. */
export type CarteFile = { paquet: Paquet | "perso"; question: string; bas: string; haut: string; oeuvre?: boolean };

export type ReglagesFile = {
  /** Tickets de 1 à 10 ou de 1 à 100 (le PO, 17/12). */
  plage: 10 | 100;
  manches: 3 | 5 | 8;
  /** La patience de l'équipe (les boulons du manège) : chaque nul en coûte une. */
  patience: 1 | 2 | 3 | 5;
  /** Secondes pour écrire sa réponse, puis pour se ranger (0 : sans limite). */
  tempsEcrire: 0 | 30 | 45 | 60;
  tempsRanger: 0 | 60 | 90 | 120;
  /** Réponses dites sur le vocal au lieu d'être écrites. */
  oral: boolean;
  /** Les réponses des autres restent cachées jusqu'à ce que tout le monde ait validé. */
  cachees: boolean;
  paquets: Record<Paquet, boolean>;
  /** Les cartes écrites dans ce salon. */
  perso: boolean;
};

/** Ce que l'hôte change d'un coup (un réglage, ou un paquet). */
export type ChangementReglages = Partial<Omit<ReglagesFile, "paquets">> & { paquets?: Partial<Record<Paquet, boolean>> };

export const REGLAGES_FILE_DEFAUT: ReglagesFile = {
  plage: 100,
  manches: 5,
  patience: 3,
  tempsEcrire: 45,
  tempsRanger: 90,
  oral: false,
  cachees: true,
  paquets: { "entre-nous": true, bouffe: true, culture: true, absurde: true },
  perso: true,
};

export const CHOIX_PLAGE = [10, 100] as const;
export const CHOIX_MANCHES = [3, 5, 8] as const;
export const CHOIX_PATIENCE = [1, 2, 3, 5] as const;
export const CHOIX_ECRIRE = [30, 45, 60, 0] as const;
export const CHOIX_RANGER = [60, 90, 120, 0] as const;

/** Une réponse : un mot, un membre ou une œuvre (affiche du catalogue), comme les indices de La balance. */
export type ReponseFile = Indice;

export type PhaseFile = "attente" | "ecrire" | "ranger" | "appel" | "fin";

export type JoueurFileVue = {
  id: string;
  nom: string;
  figurine: string;
  /** Sa couleur dans tout le salon (src/lib/joueurs.ts). */
  couleur: number;
  enLigne: boolean;
  hote: boolean;
  /** Joue la manche en cours (arrivé avant qu'elle commence). */
  joue: boolean;
  /** Pendant « écrire » : a validé. */
  valide: boolean;
  /** Pendant « ranger » : se dit bien placé. */
  pret: boolean;
};

export type MancheFileVue = {
  numero: number;
  total: number;
  carte: CarteFile;
  /** Mon ticket (null si je ne joue pas cette manche). */
  ticket: number | null;
  /** Fin du minuteur (horloge du serveur, en ms), ou null. */
  finLe: number | null;
  /** La file, du plus petit ticket (en tête) au plus grand ; vide pendant « écrire ». */
  file: string[];
  /** Les réponses qu'on a le droit de voir (par joueur). */
  reponses: Record<string, ReponseFile | null>;
  /** À l'appel : tous les tickets, les nuls et l'heure du premier appel (l'écran appelle un ticket après l'autre). */
  tickets: Record<string, number> | null;
  nuls: string[] | null;
  appelLe: number | null;
};

export type MancheJouee = { numero: number; question: string; nuls: number };

export type FinFile = {
  /** « ferme » : plus de patience ; « termine » : toutes les manches jouées. */
  issue: "ferme" | "termine";
  parfaits: number;
  nuls: number;
  manches: number;
  /** Le nul de la soirée (ex æquo possibles). */
  pires: { figurine: string; nom: string; couleur: number }[];
  fois: number;
};

export type CartePerso = { id: string; question: string; bas: string; haut: string; par: string; peutRetirer: boolean };

export type VueFile = {
  code: string;
  moi: string;
  phase: PhaseFile;
  reglages: ReglagesFile;
  joueurs: JoueurFileVue[];
  manche: MancheFileVue | null;
  patience: number;
  historique: MancheJouee[];
  fin: FinFile | null;
  /** Combien de cartes dans chaque paquet. */
  paquets: Record<Paquet, number>;
  perso: CartePerso[];
  /** Horloge du serveur, pour caler les minuteurs et l'appel. */
  maintenant: number;
};

/** Les gestes qu'un joueur envoie (`POST /api/file/<code>`). */
export type GesteFile =
  | { type: "rejoindre"; pseudo?: string; figurine?: string }
  | { type: "quitter" }
  | { type: "regler"; reglages: ChangementReglages }
  | { type: "carte"; question: string; bas: string; haut: string }
  | { type: "retirerCarte"; id: string }
  | { type: "lancer" }
  | { type: "repondre"; reponse: ReponseFile | null; valide: boolean }
  | { type: "bouger"; sens: -1 | 1 }
  | { type: "pret"; pret: boolean }
  /** `phase` : celle que l'hôte voyait. Un double appui ne saute pas deux étapes. */
  | { type: "passer"; phase?: PhaseFile }
  | { type: "suivante" }
  | { type: "salon" };

/** Un ticket se retourne toutes les … ms. */
export const RYTHME_APPEL_MS = 900;

/**
 * Les nuls d'une file : ceux qui ne sont pas dans la plus longue suite de tickets rangés (du plus petit au plus grand).
 * C'est le moins de têtes qu'il aurait fallu déplacer. Tickets égaux : rangés dans n'importe quel ordre.
 * Renvoie les positions (dans la file) des nuls.
 */
export function positionsNulles(tickets: readonly number[]): number[] {
  const n = tickets.length;
  const long = tickets.map(() => 1);
  const avant = tickets.map(() => -1);
  for (let i = 0; i < n; i++)
    for (let j = 0; j < i; j++)
      if (tickets[j] <= tickets[i] && long[j] + 1 > long[i]) {
        long[i] = long[j] + 1;
        avant[i] = j;
      }
  let fin = 0;
  for (let i = 1; i < n; i++) if (long[i] > long[fin]) fin = i;
  const garde = new Set<number>();
  for (let i = n ? fin : -1; i >= 0; i = avant[i]) garde.add(i);
  return tickets.flatMap((_, i) => (garde.has(i) ? [] : [i]));
}

/** Où tombe un ticket sur l'échelle (0 en haut, 100 en bas). */
export const repere = (ticket: number, plage: number) => (plage > 1 ? ((ticket - 1) / (plage - 1)) * 100 : 0);
