import "server-only";
import { connection } from "next/server";
import type { PageTierlistDTO, ResumeTierlistDTO } from "@/lib/tierlist";
import type { Resultat } from "@/lib/types";
import { enResultat, ErreurAcces } from "@/server/acces";
import { jetonDuCookie } from "@/server/auth/sessions";
import { modeSimulation } from "@/server/mode";
import { compteDepuisJeton, type CompteConnecte } from "@/server/session";
import { salonBranche } from "./discord";
import * as service from "./service";

/**
 * Lectures des pages Tierlist. Visibles sans compte.
 * La simulation (`npm run dev` sans base) ne les couvre pas : lancer avec `DONNEES=base`.
 */
export async function compteOuVisiteur(): Promise<CompteConnecte | null> {
  if (modeSimulation()) throw new ErreurAcces("INTROUVABLE", "Tierlist : lancer le site avec DONNEES=base.");
  const c = await compteDepuisJeton(await jetonDuCookie());
  return c && !c.desactive ? c : null;
}

export async function listeTierlists(): Promise<Resultat<{ tierlists: ResumeTierlistDTO[]; connecte: boolean }>> {
  await connection();
  return enResultat(async () => {
    const moi = await compteOuVisiteur();
    return { tierlists: await service.lister(moi?.id ?? null), connecte: moi !== null };
  });
}

/** Profil : les tierlists que j'ai créées, les plus récentes d'abord. Rien pour un visiteur. */
export async function mesTierlists(): Promise<Resultat<ResumeTierlistDTO[]>> {
  await connection();
  return enResultat(async () => {
    const moi = await compteOuVisiteur();
    return moi ? service.lister(moi.id, undefined, moi.id) : [];
  });
}

export async function pageTierlist(id: string): Promise<Resultat<PageTierlistDTO>> {
  await connection();
  return enResultat(async () => {
    const moi = await compteOuVisiteur();
    return { ...(await service.page(id, moi, moi ? await service.figurineDe(moi.id) : null)), discord: moi !== null && salonBranche() };
  });
}
