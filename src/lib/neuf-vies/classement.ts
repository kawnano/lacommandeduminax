/**
 * Les neuf vies : ce que la page et le serveur s'échangent. Le jeu lui-même tourne dans le navigateur (src/components/neuf-vies/).
 */

/** Une montée finie, telle que le navigateur l'envoie : les mètres, les sardines attrapées, la durée en secondes. */
export type Montee = { hauteur: number; sardines: number; duree: number };

/** Une ligne du classement : le plus haut d'un compte. */
export type LigneNeufVies = {
  rang: number;
  nom: string;
  /** La tête affichée (src/lib/bande.ts) ; null : pas de figurine connue. */
  figurine: string | null;
  hauteur: number;
  toi: boolean;
};

export type ClassementNeufVies = {
  lignes: LigneNeufVies[];
  /** Ma ligne, même hors du haut du classement ; null sans compte ou sans partie. */
  moi: LigneNeufVies | null;
  connecte: boolean;
};

/** Combien de lignes le classement garde. */
export const TAILLE_CLASSEMENT = 30;

/** Douze heures sans s'arrêter : personne n'ira là. */
export const DUREE_MAX = 43_200;

/**
 * Un score que le jeu peut vraiment produire. Le pilote, qui ne s'arrête jamais, monte de moins de 6 m par seconde ;
 * une montée compte moins de 2 sardines par mètre. Une montée peut durer des heures : le serveur vérifie à part que la durée
 * tient dans le temps passé sur la page (src/server/billet.ts).
 */
export function scorePlausible({ hauteur, sardines, duree }: Montee): boolean {
  if (![hauteur, sardines, duree].every((n) => Number.isInteger(n) && n >= 0)) return false;
  return duree <= DUREE_MAX && hauteur <= 8 * duree + 10 && sardines <= 2 * hauteur + 20;
}

/** Les mètres comme dans le jeu : « 1 230 m ». */
export const enMetres = (n: number) => `${n.toLocaleString("fr-FR")} m`;
