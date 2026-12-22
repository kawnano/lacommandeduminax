/**
 * Le nain et les 5 questions (docs/design/nain-5-questions/README.md) : ce que se partagent le serveur et les écrans.
 * Quiz en duel, en direct, à distance : cinq questions de culture générale, quatre choix, quelques secondes chacune,
 * plus de points pour une bonne réponse rapide. Le nain anime. Les salons (codes, rejoindre, flux SSE) sont ceux de La balance.
 */

export { LONGUEUR_PSEUDO, lireCode, estCode } from "./balance";

/** Un duel : deux places. */
export const MAX_JOUEURS_NAIN = 2;
export const NB_QUESTIONS = 5;

export const CHOIX_TEMPS = [10, 15, 20] as const;
export type Temps = (typeof CHOIX_TEMPS)[number];

export type ReglagesNain = {
  /** Secondes par question (le PO, 18/12 : 30, c'est trop long ; 15 par défaut). */
  temps: Temps;
  /** La dernière question compte double. */
  double: boolean;
};

export const REGLAGES_NAIN_DEFAUT: ReglagesNain = { temps: 15, double: true };

/** Points d'une bonne réponse : 1 000 tout de suite, 500 à la dernière seconde, en ligne droite. Faux ou rien : 0. */
export const POINTS_MAX = 1000;
export const POINTS_MIN = 500;

/** Le compte à rebours avant la première question, puis le temps de souffler avant chacune des suivantes. */
export const DECOMPTE_MS = 3000;
export const AVANT_QUESTION_MS = 800;
/** La bonne réponse reste affichée ce temps-là avant la question suivante. */
export const REVELE_MS = 3500;

export function pointsReponse(juste: boolean, ms: number, temps: number, double: boolean): number {
  if (!juste) return 0;
  const part = Math.min(1, Math.max(0, ms / (temps * 1000)));
  const p = Math.round(POINTS_MAX - (POINTS_MAX - POINTS_MIN) * part);
  return double ? p * 2 : p;
}

export type PhaseNain = "attente" | "question" | "revele" | "fin";

export type ResultatQuestion = { choix: number | null; juste: boolean; points: number; ms: number | null };

export type JoueurNainVue = {
  id: string;
  nom: string;
  figurine: string;
  /** Sa couleur dans tout le salon (src/lib/joueurs.ts). */
  couleur: number;
  enLigne: boolean;
  hote: boolean;
  score: number;
  /** Pendant la question : a répondu (sans dire quoi). */
  repondu: boolean;
  /** Une case par question jouée. */
  resultats: ResultatQuestion[];
};

export type QuestionVue = {
  numero: number;
  total: number;
  texte: string;
  choix: string[];
  double: boolean;
  /** Horloge du serveur (ms) : la question s'ouvre, puis se ferme. */
  debutLe: number;
  finLe: number;
  /** Mon choix, dès que j'ai répondu. */
  monChoix: number | null;
  /** À la révélation : la bonne réponse, et le choix de chacun. */
  juste: number | null;
  choixDe: Record<string, number | null> | null;
};

/** Quelqu'un invité par son nom depuis l'accueil du jeu (« Défier »), qui n'a pas encore rejoint. */
export type InviteVue = { nom: string; figurine: string };

export type VueNain = {
  code: string;
  moi: string;
  phase: PhaseNain;
  reglages: ReglagesNain;
  joueurs: JoueurNainVue[];
  invite: InviteVue | null;
  question: QuestionVue | null;
  /** Horloge du serveur, pour caler le chrono. */
  maintenant: number;
};

export type GesteNain =
  | { type: "rejoindre"; pseudo?: string; figurine?: string }
  | { type: "quitter" }
  | { type: "regler"; reglages: Partial<ReglagesNain> }
  | { type: "lancer" }
  | { type: "repondre"; choix: number };

/** Un défi reçu : le salon où l'on t'attend. */
export type DefiRecu = { code: string; nom: string; figurine: string };

/** Le vainqueur : l'id, ou null en cas d'égalité. */
export function vainqueur(joueurs: Pick<JoueurNainVue, "id" | "score">[]): string | null {
  if (joueurs.length < 2) return null;
  const [a, b] = [...joueurs].sort((x, y) => y.score - x.score);
  return a.score === b.score ? null : a.id;
}
