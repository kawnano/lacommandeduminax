import { IDS_FIGURINES, R, type IdFigurine } from "./regles";

/**
 * Le tournoi du city (solo) : huit matchs contre les autres figurines, de plus en plus fortes.
 * Une victoire rapporte des points ; une défaite fait rejouer le tour, sans rien perdre. Après la finale, on repart à zéro.
 */
export const NB_TOURS = 8;
/** L'ordre des adversaires (on saute sa propre figurine). */
export const ORDRE: readonly IdFigurine[] = ["ours", "parrain", "chat", "nain", "durag", "randonneur", "coureur", "gorille", "gobelin"];
export const adversairesDe = (moi: IdFigurine) => ORDRE.filter((i) => i !== moi).slice(0, NB_TOURS);
/** Le niveau de l'ordinateur au tour i (0 à 7). */
export const niveauDuTour = (i: number) => 0.12 + i * 0.125;
/** Le niveau d'un match rapide. */
export const NIVEAU_RAPIDE = 0.5;
/** Les points d'une victoire au tour i, avec cet écart de buts. */
export const pointsVictoire = (tour: number, ecart: number) => 100 + 40 * tour + 25 * Math.max(1, ecart);

/** Écart de buts au-delà duquel un score n'a pas l'air possible (60 s de match ; le meilleur des ordinateurs fait 13). */
const ECART_MAX = 40;
/** Le plus grand total possible après avoir gagné les tours 0 à `tour`. */
export function pointsMax(tour: number): number {
  let s = 0;
  for (let i = 0; i <= tour; i++) s += pointsVictoire(i, ECART_MAX);
  return s;
}

/** Le but en or peut se faire attendre. */
const DUREE_MAX = 3600;

/**
 * Un match joué jusqu'au bout : le temps réglementaire, plus la célébration et le nouvel engagement après chaque but
 * (sauf le dernier, qui peut être en or), à une seconde près.
 */
export function matchPlausible(m: { buts: number; encaisses: number; duree: number }): boolean {
  const arrets = Math.max(0, m.buts + m.encaisses - 1) * (R.pauseBut + R.reprise);
  return m.duree >= Math.floor(R.duree + arrets) - 1 && m.duree <= DUREE_MAX;
}

/** Un tour gagné, envoyé au serveur pour le classement. */
export type TourGagne = { figurine: IdFigurine; tour: number; points: number; buts: number; encaisses: number; duree: number };

export function tourPlausible(t: TourGagne): boolean {
  return (
    (IDS_FIGURINES as readonly string[]).includes(t.figurine) &&
    Number.isInteger(t.tour) &&
    t.tour >= 0 &&
    t.tour < NB_TOURS &&
    t.buts > t.encaisses &&
    t.buts - t.encaisses <= ECART_MAX &&
    t.points >= pointsVictoire(0, 1) &&
    // Les tours d'avant au mieux, et celui-ci avec son écart.
    t.points <= pointsMax(t.tour - 1) + pointsVictoire(t.tour, t.buts - t.encaisses) &&
    matchPlausible(t)
  );
}

/** Une ligne du classement : le meilleur tournoi de chacun. */
export type LigneLucarne = { rang: number; nom: string; figurine: string | null; points: number; coupes: number; toi: boolean };
export type ClassementLucarne = { lignes: LigneLucarne[]; moi: LigneLucarne | null; connecte: boolean };
export const TAILLE_CLASSEMENT = 30;
