/** La tour du Roi gobelin : ce que la page et le serveur s'échangent. Le jeu tourne dans le navigateur (src/components/tour-gobelin/). */

import type { Etat } from "./regles";

/** Une ligne du classement : les couronnes d'un compte, puis l'or gagné depuis le début pour départager. */
export type LigneTour = {
  rang: number;
  nom: string;
  /** La tête affichée (src/lib/bande.ts) ; null : pas de figurine connue. */
  figurine: string | null;
  couronnes: number;
  vie: number;
  toi: boolean;
};

export type ClassementTour = { lignes: LigneTour[]; moi: LigneTour | null; connecte: boolean };

export const TAILLE_CLASSEMENT = 30;

/** Ce que la page charge : le compte (null sans compte), sa partie gardée (null sans partie) et le classement. */
export type OuvertureTour = { compte: string | null; etat: Etat | null; classement: ClassementTour };
