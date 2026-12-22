/**
 * Qui est sur le site et qui joue, en ce moment (docs/design/parties-en-cours/README.md) : ce que se partagent le serveur
 * (src/server/presence/, src/server/salons/parties.ts) et les écrans (src/components/site/presence.ts). Une seule lecture : GET /api/presence.
 */
import type { DefiRecu } from "./nain";

/** Les jeux en direct, joués dans un salon (src/server/salons/) : les mêmes noms que leurs affiches (src/components/jeux/cartes.ts). */
export type JeuSalon = "balance" | "file" | "etage" | "nain" | "lucarne" | "poids" | "bal";
/** Les jeux qu'on lance seul, dans leur page. */
export const JEUX_SEULS = ["course", "lucarne", "plus", "neuf", "tour", "poids", "bal"] as const;
export type JeuSeul = (typeof JEUX_SEULS)[number];

/** Un compte vu sur le site il y a moins d'une minute ; `jeu` : le jeu ouvert seul, s'il y en a un. */
export type MembreEnLigne = { id: string; nom: string; figurine: string; jeu: JeuSeul | null };

export type PartieEnCours = {
  code: string;
  jeu: JeuSalon;
  /** Au salon (avant la partie, ou entre deux), ou en pleine partie. */
  etat: "salon" | "enCours";
  /** Où ils en sont : « On attend », « Manche 3 », « Étage 6 ». */
  ou: string;
  places: number;
  /** Ceux qui sont là maintenant, sans celui qui regarde ; `id` : le compte (le même que dans `enLigne`), rien pour un joueur sans compte. */
  joueurs: { id: string | null; nom: string; figurine: string }[];
  peutRejoindre: boolean;
};

export type Presence = { enLigne: MembreEnLigne[]; parties: PartieEnCours[]; defis: DefiRecu[] };

const PAGES_SEULS: Record<string, JeuSeul> = { "/jeux/course-du-rat": "course", "/jeux/lucarne": "lucarne", "/jeux/plus-ou-moins": "plus", "/jeux/neuf-vies": "neuf", "/jeux/tour-gobelin": "tour", "/jeux/poids-lourd": "poids", "/jeux/bal-masque": "bal" };
/** Le jeu seul ouvert à cette adresse ; un duel de La lucarne (/jeux/lucarne/CODE) un combat du Poids lourd ou un bal entre amis est un salon, pas un jeu seul. */
export const jeuSeulDe = (chemin: string): JeuSeul | null => PAGES_SEULS[chemin] ?? null;

/** Pourquoi on ne peut pas entrer, en un mot. */
export const motFermee = (p: Pick<PartieEnCours, "places">) => (p.places === 2 ? "En duel" : "Complet");
