import "server-only";
import { connection } from "next/server";
import { cache } from "react";
import { ordonner, type FilRecosDTO, type TomateDTO } from "@/lib/recos";
import type { Resultat } from "@/lib/types";
import { enResultat, ErreurAcces, exigerMembre, exigerSession } from "../acces";
import { jetonDuCookie } from "../auth/sessions";
import { modeSimulation } from "../mode";
import { compteDepuisJeton, type CompteConnecte } from "../session";
import * as service from "./service";

/** Combien de recos sont dans la page dès l'arrivée ; les suivantes viennent en défilant. */
const PREMIERES = 6;

/** Le compte connecté et membre. Recos n'existe pas en données simulées, comme la Tierlist. */
export async function membreRecos(): Promise<CompteConnecte> {
  if (modeSimulation()) throw new ErreurAcces("INTROUVABLE", "Recos est fermé un instant.");
  const compte = await exigerSession();
  await exigerMembre(compte);
  return compte;
}

export async function filRecos(): Promise<Resultat<FilRecosDTO>> {
  await connection();
  return enResultat(async () => {
    const moi = await membreRecos();
    const maintenant = Date.now();
    const [personnes, fil, liste, moments, reglages] = await Promise.all([service.personnes(), service.fil(maintenant), service.liste(moi.id), service.moments(), service.reglages(moi.id)]);
    const recos = await service.lire(ordonner(fil, null).slice(0, PREMIERES).map((r) => r.id), moi.id);
    return { moi: moi.id, admin: moi.adminSite, personnes, fil, recos, liste, moments, ...reglages, maintenant };
  });
}

/** Les tomates à recevoir, pour l'en-tête de toutes les pages ; rien pour un visiteur. */
export const mesTomates = cache(async (): Promise<TomateDTO[]> => {
  await connection();
  if (modeSimulation()) return [];
  const compte = await compteDepuisJeton(await jetonDuCookie());
  return compte && !compte.desactive ? service.tomates(compte.id) : [];
});

/** Une route de Recos : la réponse, ou le refus avec son code. */
export async function repondre<T>(travail: (moi: CompteConnecte) => Promise<T>): Promise<Response> {
  const r = await enResultat(async () => travail(await membreRecos()));
  const statut = r.ok ? 200 : r.erreur === "NON_CONNECTE" ? 401 : r.erreur === "TROP_DE_TENTATIVES" ? 429 : r.erreur === "INVALIDE" ? 422 : r.erreur === "INTROUVABLE" ? 404 : 403;
  return Response.json(r, { status: statut, headers: { "Cache-Control": "private, no-store" } });
}
