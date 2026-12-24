import "server-only";
import type { MesJeuxDTO } from "@/lib/jeux-ranges";
import type { Id } from "@/lib/types";
import { modeSimulation } from "../mode";
import { jetonAppareil } from "../salons/joueur";
import * as service from "./service";

/** L'exemple de la maquette, pour travailler l'écran sans base. */
const EXEMPLE: MesJeuxDTO = {
  favoris: ["lucarne", "bal", "neuf"],
  recents: [
    { jeu: "course", quand: "Il y a 40 min" },
    { jeu: "poids", quand: "Hier" },
    { jeu: "plus", quand: "Hier" },
    { jeu: "nain", quand: "Il y a 3 jours" },
    { jeu: "etage", quand: "Il y a 5 jours" },
  ],
};

/** Favoris et derniers jeux du compte, ou les parties de l'appareil sans compte. Null si la base ne répond pas : la page Jeux s'en passe. */
export async function lireMesJeux(compteId: Id | null): Promise<MesJeuxDTO | null> {
  if (modeSimulation()) return compteId ? EXEMPLE : { favoris: [], recents: [] };
  try {
    if (compteId) return await service.mesJeux(compteId);
    const appareil = await jetonAppareil();
    return { favoris: [], recents: appareil ? await service.recentsDeLAppareil(appareil) : [] };
  } catch (e) {
    console.error("[jeux-ranges] favoris et récents illisibles", e);
    return null;
  }
}
