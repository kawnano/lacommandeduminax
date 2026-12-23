import "server-only";
import { connection } from "next/server";
import { cache } from "react";
import type { PageContratDTO, PersonneContrat, WidgetContratDTO, MissionPileDTO } from "@/lib/contrat";
import type { Resultat } from "@/lib/types";
import { enResultat, ErreurAcces, exigerAdminSite, exigerMembre, exigerSession } from "@/server/acces";
import { jetonDuCookie } from "@/server/auth/sessions";
import { modeSimulation } from "@/server/mode";
import { compteDepuisJeton, type CompteConnecte } from "@/server/session";
import * as service from "./service";

/**
 * Lectures du contrat : membres connectés seulement (le jeu repose sur le secret et sur la bande).
 * La simulation (`npm run dev` sans base) ne le couvre pas : lancer avec `DONNEES=base`.
 */
export async function joueur(): Promise<CompteConnecte> {
  if (modeSimulation()) throw new ErreurAcces("INTROUVABLE", "Le contrat : lancer le site avec DONNEES=base.");
  const moi = await exigerSession();
  await exigerMembre(moi);
  return moi;
}

export async function pageContrat(): Promise<Resultat<PageContratDTO>> {
  await connection();
  return enResultat(async () => {
    const moi = await joueur();
    return service.page(moi.id, moi.adminSite);
  });
}

/** Le widget de l'accueil : rien pour un visiteur, ni en simulation. */
export async function widgetContrat(): Promise<WidgetContratDTO | null> {
  await connection();
  if (modeSimulation()) return null;
  const moi = await compteDepuisJeton(await jetonDuCookie());
  if (!moi || moi.desactive) return null;
  const r = await enResultat(() => service.widget(moi.id));
  return r.ok ? r.donnees : null;
}

/** Un contrat attend ma réponse ou mon vote (la pastille du menu). */
export async function contratAppelle(): Promise<boolean> {
  await connection();
  if (modeSimulation()) return false;
  const moi = await compteDepuisJeton(await jetonDuCookie());
  if (!moi || moi.desactive) return false;
  return service.appelle(moi.id).catch(() => false);
}

/** Le tampon « Contrat rempli » sur sa propre figurine (en-tête). */
export const monTampon = cache(async (compteId: string): Promise<boolean> => {
  if (modeSimulation()) return false;
  return service.porteLeTampon(compteId).catch(() => false);
});

export async function pileContrat(): Promise<Resultat<MissionPileDTO[]>> {
  await connection();
  return enResultat(async () => {
    exigerAdminSite(await joueur());
    return service.pile();
  });
}

/** Écrire un contrat : les membres qu'on peut viser. */
export async function aViser(): Promise<Resultat<PersonneContrat[]>> {
  await connection();
  return enResultat(async () => service.membresAViser((await joueur()).id));
}
