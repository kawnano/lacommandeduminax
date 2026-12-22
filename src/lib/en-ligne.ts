import { jourParis } from "./jour";
import type { JeuSalon, JeuSeul } from "./presence";

/** Qui est en ligne (docs/design/en-ligne/README.md) : la liste derrière le bouton des amis. */

/** Un membre qui n'est plus là, et quand il a été vu (date ISO). */
export type MembreVu = { id: string; nom: string; figurine: string; vuLe: string };

/** Le jeu ouvert par quelqu'un, dit en une ligne. */
const JOUE: Record<JeuSalon | JeuSeul, string> = {
  balance: "Joue à La balance",
  file: "Joue à La file",
  nain: "Joue au nain",
  etage: "Joue à Dernier étage",
  lucarne: "Joue à La lucarne",
  poids: "Joue au poids lourd",
  bal: "Est au bal masqué",
  course: "Joue à La course du rat",
  plus: "Joue à Plus ou moins",
  neuf: "Grimpe aux Neuf vies",
  tour: "Bâtit la tour du Roi gobelin",
};
export const joueA = (jeu: JeuSalon | JeuSeul | null): string | null => jeu && JOUE[jeu];

const MINUTE = 60_000;
const HEURE = 60 * MINUTE;
const JOUR = 24 * HEURE;
const date = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", day: "numeric", month: "short" });

/** « il y a 20 min », « il y a 3 h », « hier », « il y a 4 jours », puis la date. Les jours sont ceux de Paris. */
export function ilYa(le: Date, maintenant: Date): string {
  const ecart = maintenant.getTime() - le.getTime();
  if (ecart < MINUTE) return "à l'instant";
  if (ecart < HEURE) return `il y a ${Math.floor(ecart / MINUTE)} min`;
  const jours = Math.round((Date.parse(jourParis(maintenant)) - Date.parse(jourParis(le))) / JOUR);
  // Vu tard hier soir : « il y a 3 h » parle mieux que « hier ».
  if (jours === 0 || ecart < 6 * HEURE) return `il y a ${Math.floor(ecart / HEURE)} h`;
  if (jours === 1) return "hier";
  return jours < 7 ? `il y a ${jours} jours` : `le ${date.format(le)}`;
}
