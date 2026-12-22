"use client";

import type { PartieEnCours } from "@/lib/presence";
import { CartePartie } from "./CartePartie";
import { useParties } from "./useParties";

/** En tête de la grille de Jeux : les mêmes affiches de parties que sur l'accueil. Une partie qui se ferme garde sa place (rien ne glisse sous le doigt) jusqu'à la prochaine visite. */
export function PartiesGrille({ parties, moi }: { parties: PartieEnCours[]; moi: string }) {
  return useParties(parties).map((p) => (
    <li key={p.code}>
      <CartePartie partie={p} moi={moi} taille="grande" />
    </li>
  ));
}
