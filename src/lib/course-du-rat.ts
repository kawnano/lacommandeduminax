/**
 * La course du rat : ce que la page et le serveur s'échangent, et les règles partagées.
 * Le jeu lui-même tourne dans le navigateur (src/components/course-du-rat/moteur.ts).
 */

/** Une course finie, telle que le navigateur l'envoie. */
export type CourseFinie = { magot: number; billets: number; duree: number };

/** Une ligne du classement : le meilleur magot d'un compte. */
export type LigneCourse = {
  rang: number;
  nom: string;
  /** La tête affichée (src/lib/bande.ts) ; null : pas de figurine connue, on montre l'initiale. */
  figurine: string | null;
  magot: number;
  toi: boolean;
};

export type ClassementCourse = {
  /** Les meilleurs magots, du premier au dernier gardé. */
  lignes: LigneCourse[];
  /** Ma ligne, même hors du haut du classement ; null sans compte ou sans course. */
  moi: LigneCourse | null;
  connecte: boolean;
};

/** Combien de lignes le classement garde. */
export const TAILLE_CLASSEMENT = 30;

/** Réglages qui bornent un score possible : les mêmes que le moteur du jeu. */
export const LIMITES_COURSE = {
  vitesseMax: 24,
  parBillet: 10,
  /** Au plus six billets par rangée, une rangée toutes les 0,55 s au plus vite ; un peu plus sur les toits des bus et avec l'aimant. */
  billetsParSeconde: 16,
  dureeMax: 3600,
} as const;

/**
 * Un score que le jeu peut vraiment produire : le magot ne dépasse pas la course à pleine vitesse,
 * billets compris, avec le bonus x2 tout du long (et les billets des égouts, qui valent double).
 * Ce n'est pas un antitriche, juste un garde-fou.
 */
export function scorePlausible({ magot, billets, duree }: CourseFinie): boolean {
  const L = LIMITES_COURSE;
  if (![magot, billets, duree].every((n) => Number.isInteger(n) && n >= 0)) return false;
  if (duree > L.dureeMax) return false;
  if (billets > duree * L.billetsParSeconde + 6) return false;
  return magot <= 2 * L.vitesseMax * duree + 4 * L.parBillet * billets + 1;
}

/** Les euros comme dans le jeu : « 1 230 € ». */
export const enEuros = (n: number) => `${Math.floor(n).toLocaleString("fr-FR")} €`;
