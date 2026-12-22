import { periodeAffichee } from "@/components/site/periode";
import type { Ambiance } from "./musique";

/**
 * L'ambiance de chaque page : une par jeu, les Jungles la leur, le reste du site le comptoir.
 * La cérémonie et les récaps ont leurs propres sons (sonnette, extraits) : pas de musique par-dessus.
 * Un salon (`/jouer/CODE`) peut être La balance, La file ou le nain : le salon impose la sienne (imposerAmbiance).
 */
export function ambiancePour(chemin: string): Ambiance | null {
  if (/^\/(ceremonie|recap)(\/|$)/.test(chemin)) return null;
  if (/^\/contrat(\/|$)/.test(chemin)) return "contrat";
  if (/^\/tierlist(\/|$)/.test(chemin)) return "tierlist";
  if (/^\/jouer\/file(\/|$)/.test(chemin)) return "file";
  if (/^\/jouer\/nain(\/|$)/.test(chemin)) return "nain";
  // Dernier étage : pas de musique tant que le PO n'a pas écouté la sienne sur la planche.
  if (/^\/jouer\/etage(\/|$)/.test(chemin)) return "etage";
  if (/^\/jouer(\/|$)/.test(chemin)) return "balance";
  if (/^\/jeux\/course-du-rat(\/|$)/.test(chemin)) return "course";
  if (/^\/jeux\/lucarne(\/|$)/.test(chemin)) return "lucarne";
  if (/^\/jeux\/neuf-vies(\/|$)/.test(chemin)) return "neuf-vies";
  // Plus ou moins : le silence, tant que le PO n'a pas écouté sa musique sur la planche.
  if (/^\/jeux\/plus-ou-moins(\/|$)/.test(chemin)) return null;
  // Le poids lourd : ses effets seulement, tant que le PO n'a pas dit oui à la musique de la maquette.
  if (/^\/jeux\/poids-lourd(\/|$)/.test(chemin)) return null;
  // Le bal masqué : pareil, sa valse attend l'écoute du PO.
  if (/^\/jeux\/bal-masque(\/|$)/.test(chemin)) return null;
  if (/^\/(jungles|historique)(\/|$)/.test(chemin)) return "jungles";
  // Le reste du site suit la période : à Noël, le comptoir joue sa version de Noël.
  return periodeAffichee() === "noel" ? "noel" : "comptoir";
}
