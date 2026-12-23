import "server-only";
import type { Apparence } from "@/lib/atelier";
import { figurinePersoDuCompte } from "@/server/figurine-perso";
import { connection } from "next/server";
import { cache } from "react";
import type { CompteAdminDTO, MoiDTO, Resultat } from "@/lib/types";
import { enResultat, exigerCompteActif, exigerOrganisateur, exigerSession } from "@/server/acces";
import { listeComptes, moiDepuisCompte } from "@/server/auth/comptes";
import { jetonDuCookie } from "@/server/auth/sessions";
import { modeSimulation } from "@/server/mode";
import { compteDepuisJeton } from "@/server/session";
import { exigerSimulationAutorisee } from "@/server/simulation/garde";
import * as simulation from "@/server/simulation/moteur";

/** Le compte connecté, ou null pour un visiteur (ou un compte désactivé). L'en-tête et la page partagent la même lecture. */
export const moi = cache(async (): Promise<MoiDTO | null> => {
  await connection();
  if (modeSimulation()) {
    exigerSimulationAutorisee();
    return simulation.moi();
  }
  const compte = await compteDepuisJeton(await jetonDuCookie());
  if (!compte || compte.desactive) return null;
  return moiDepuisCompte(exigerCompteActif(compte));
});

/** Organisation : tous les comptes, pour désactiver, réinitialiser ou nommer. */
export async function comptes(): Promise<Resultat<CompteAdminDTO[]>> {
  await connection();
  if (modeSimulation()) {
    exigerSimulationAutorisee();
    return simulation.comptes();
  }
  return enResultat(async () => {
    await exigerOrganisateur(await exigerSession());
    return listeComptes();
  });
}

/** L'atelier : la figurine que le compte connecté a faite (pour la rouvrir), ou `null` s'il n'en a jamais fait. */
export async function maFigurinePerso(compteId: string): Promise<{ apparence: Apparence; id: string } | null> {
  await connection();
  return figurinePersoDuCompte(compteId);
}
