import "server-only";
import { cache } from "react";
import { etatDesDefis, progressionDe, type CommandeDTO, type VisiteurDTO } from "@/lib/progression";
import { jourParis } from "@/lib/jour";
import { modeSimulation } from "@/server/mode";
import * as service from "./service";
import * as visiteur from "./visiteur";

/** L'exemple de la maquette, pour travailler les écrans sans base. */
function exemple(): CommandeDTO {
  const defis = etatDesDefis("2026-12-22", { parties: [], tierlists: 0 }).map((d, i) => (i < 2 ? { ...d, n: d.but, fait: true } : d));
  return { le: 0, defis, faits: 2, finie: false, progression: progressionDe(2660, 125), possedes: ["fantome"], tenue: { compagnon: "fantome", aura: null }, gains: [] };
}

/** La commande du jour d'un compte ; ce qui vient d'être gagné est attribué au passage. Un souci ici ne casse jamais l'accueil. */
export const commandeDuJour = cache(async (compteId: string): Promise<CommandeDTO | null> => {
  if (modeSimulation()) return exemple();
  return service.avancer(compteId).catch((e) => {
    console.error("[progression] commande du jour illisible", e);
    return null;
  });
});

/** La commande du jour de cet appareil, sans compte. Un souci ici ne casse jamais l'accueil. */
export const commandeVisiteur = cache(async (): Promise<VisiteurDTO> => {
  const rien = (): VisiteurDTO => ({ le: Date.now(), defis: etatDesDefis(jourParis(new Date()), { parties: [], tierlists: 0 }), aGarder: 0 });
  if (modeSimulation()) return rien();
  return visiteur.commandeAppareil().catch((e) => {
    console.error("[progression] commande d'un visiteur illisible", e);
    return rien();
  });
});
