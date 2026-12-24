"use client";

import type { IdJeu } from "@/lib/jeux-ranges";
import type { PartieEnCours } from "@/lib/presence";
import { CartePartie } from "./CartePartie";
import { useParties } from "./useParties";

/** En tête de la grille de Jeux : les mêmes affiches de parties que sur l'accueil. Une partie qui se ferme garde sa place (rien ne glisse sous le doigt) jusqu'à la prochaine visite. `jeux` : ceux du rangement choisi. */
export function PartiesGrille({ parties, moi, jeux }: { parties: PartieEnCours[]; moi: string; jeux: readonly IdJeu[] }) {
  return useParties(parties).filter((p) => jeux.includes(p.jeu)).map((p) => (
    <li key={p.code} data-place={p.code}>
      <CartePartie partie={p} moi={moi} taille="grande" />
    </li>
  ));
}
