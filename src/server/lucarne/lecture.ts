import "server-only";
import { connection } from "next/server";
import type { Compteurs } from "@/lib/lucarne/objectifs";
import type { ClassementLucarne } from "@/lib/lucarne/tournoi";
import type { Resultat } from "@/lib/types";
import { enResultat, ErreurAcces } from "@/server/acces";
import { jetonDuCookie } from "@/server/auth/sessions";
import { modeSimulation } from "@/server/mode";
import { compteDepuisJeton, type CompteConnecte } from "@/server/session";
import * as service from "./service";

/** Le compte connecté, ou null : La lucarne se joue aussi sans compte. */
export async function compteOuVisiteur(): Promise<CompteConnecte | null> {
  if (modeSimulation()) throw new ErreurAcces("INTROUVABLE", "La lucarne : lancer le site avec DONNEES=base.");
  const c = await compteDepuisJeton(await jetonDuCookie());
  return c && !c.desactive ? c : null;
}

/** Le classement du tournoi, visible sans compte. */
export async function classementLucarne(): Promise<Resultat<ClassementLucarne>> {
  await connection();
  return enResultat(async () => {
    const moi = await compteOuVisiteur();
    return service.classement(moi?.id ?? null);
  });
}

/** Les compteurs des objectifs du compte connecté ; null sans compte (ils restent sur l'appareil). */
export async function compteursLucarne(): Promise<Resultat<Compteurs | null>> {
  await connection();
  return enResultat(async () => {
    const moi = await compteOuVisiteur();
    return moi ? service.lireCompteurs(moi.id) : null;
  });
}
