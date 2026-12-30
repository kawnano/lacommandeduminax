import "server-only";
import { connection } from "next/server";
import type { LienTierlist, PageTierlistDTO, ResumeTierlistDTO } from "@/lib/tierlist";
import type { StatsTierlistDTO } from "@/lib/tierlist-stats";
import type { Resultat } from "@/lib/types";
import { enResultat, ErreurAcces } from "@/server/acces";
import { jetonDuCookie } from "@/server/auth/sessions";
import { modeSimulation } from "@/server/mode";
import { compteDepuisJeton, type CompteConnecte } from "@/server/session";
import { salonBranche } from "./discord";
import { lireEchanges } from "./reactions";
import * as service from "./service";
import { statistiquesMembres } from "./statistiques";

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

/** L'accueil de la Tierlist : celle sur les membres à classer (ou rien), sans lire toutes les autres. */
export async function accueilTierlist(): Promise<{ surLesMembres: Awaited<ReturnType<typeof service.surLesMembres>>; connecte: boolean }> {
  await connection();
  const r = await enResultat(async () => {
    const connecte = (await compteOuVisiteur()) !== null;
    return { surLesMembres: await service.surLesMembres(connecte), connecte };
  });
  return r.ok ? r.donnees : { surLesMembres: null, connecte: false };
}

/** Profil : les tierlists que j'ai créées, les plus récentes d'abord. Rien pour un visiteur. */
export async function mesTierlists(): Promise<Resultat<ResumeTierlistDTO[]>> {
  await connection();
  return enResultat(async () => {
    const moi = await compteOuVisiteur();
    return moi ? service.lister(moi.id, undefined, moi.id) : [];
  });
}

export async function pageTierlist(id: string, lien: LienTierlist): Promise<Resultat<PageTierlistDTO>> {
  await connection();
  return enResultat(async () => {
    const moi = await compteOuVisiteur();
    const page = await service.page(id, moi, moi ? await service.figurineDe(moi.id) : null, lien);
    return { ...page, discord: moi !== null && salonBranche(), echanges: moi ? await lireEchanges(id) : {}, admin: moi?.adminSite ?? false };
  });
}

/** Les statistiques des tierlists sur les membres : il faut un compte, car elles comptent aussi les réservées. */
export async function statsTierlists(): Promise<Resultat<StatsTierlistDTO>> {
  await connection();
  return enResultat(async () => {
    if (!(await compteOuVisiteur())) throw new ErreurAcces("NON_CONNECTE", "Connecte-toi pour voir les statistiques.");
    return statistiquesMembres();
  });
}
