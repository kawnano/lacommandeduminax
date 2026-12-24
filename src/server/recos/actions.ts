"use server";

import { z } from "zod";
import { REACTIONS, SERVICES, VERBES, type ImportDTO, type NouvelleReco, type OeuvreMoment, type Reaction, type RecoDTO, type Service, type Verbe } from "@/lib/recos";
import type { Id, Resultat } from "@/lib/types";
import { enResultat, ErreurAcces } from "@/server/acces";
import { consommer } from "@/server/auth/limiteur";
import { verifier } from "@/server/schemas";
import * as copies from "./importer";
import { membreRecos } from "./lecture";
import * as service from "./service";
import { deconnecter } from "./youtube";

const id = z.uuid();
const HEURE = 3_600_000;

/** Le compte connecté, limité à `max` fois par heure pour ce geste. */
async function moiLimite(geste: string, max: number) {
  const moi = await membreRecos();
  if (!consommer(`recos:${geste}:${moi.id}`, max, HEURE)) throw new ErreurAcces("TROP_DE_TENTATIVES", "Doucement. Réessaie dans un moment.");
  return moi;
}

export async function ajouterReco(entree: NouvelleReco): Promise<Resultat<RecoDTO>> {
  const e = verifier(service.schemaReco, entree);
  if (!e.ok) return { ...e, message: "Vérifie ta reco." };
  return enResultat(async () => {
    const moi = await moiLimite("ajouter", 30);
    const [reco] = await service.lire([await service.ajouter(e.donnees, moi.id)], moi.id);
    return reco;
  });
}

export async function retirerReco(recoId: Id): Promise<Resultat<null>> {
  const e = verifier(id, recoId);
  if (!e.ok) return e;
  return enResultat(async () => {
    await service.retirer(e.donnees, await membreRecos());
    return null;
  });
}

export async function reagir(recoId: Id, valeur: Reaction | null): Promise<Resultat<null>> {
  const e = verifier(z.object({ recoId: id, valeur: z.enum(REACTIONS).nullable() }), { recoId, valeur });
  if (!e.ok) return e;
  return enResultat(async () => {
    const moi = await moiLimite("reagir", 300);
    await service.reagir(e.donnees.recoId, e.donnees.valeur, moi.id);
    return null;
  });
}

export async function ecrireMot(recoId: Id, texte: string): Promise<Resultat<{ id: Id }>> {
  const e = verifier(z.object({ recoId: id, texte: service.schemaMot }), { recoId, texte });
  if (!e.ok) return e;
  return enResultat(async () => {
    const moi = await moiLimite("mot", 60);
    return { id: await service.ecrire(e.donnees.recoId, e.donnees.texte, moi.id) };
  });
}

export async function effacerMot(motId: Id): Promise<Resultat<null>> {
  const e = verifier(id, motId);
  if (!e.ok) return e;
  return enResultat(async () => {
    await service.effacerMot(e.donnees, await membreRecos());
    return null;
  });
}

export async function poserMoment(verbe: Verbe, cle: string | null): Promise<Resultat<OeuvreMoment | null>> {
  const e = verifier(z.object({ verbe: z.enum(VERBES), cle: z.string().max(300).nullable() }), { verbe, cle });
  if (!e.ok) return e;
  return enResultat(async () => {
    const moi = await moiLimite("moment", 40);
    return service.poserMoment(e.donnees.verbe, e.donnees.cle, moi.id);
  });
}

/** Garder ce que quelqu'un regarde en ce moment : rend l'identifiant à ajouter à ma liste. */
export async function noterMoment(compteId: Id, verbe: Verbe): Promise<Resultat<{ id: Id }>> {
  const e = verifier(z.object({ compteId: id, verbe: z.enum(VERBES) }), { compteId, verbe });
  if (!e.ok) return e;
  return enResultat(async () => {
    const moi = await moiLimite("reagir", 300);
    return { id: await service.noterMoment(e.donnees.compteId, e.donnees.verbe, moi.id) };
  });
}

export async function choisirService(choix: Service): Promise<Resultat<null>> {
  const e = verifier(z.enum(SERVICES), choix);
  if (!e.ok) return e;
  return enResultat(async () => {
    await service.choisirService(e.donnees, (await membreRecos()).id);
    return null;
  });
}

export async function tomatesRecues(recues: { recoId: Id; de: Id }[]): Promise<Resultat<null>> {
  const e = verifier(z.array(z.object({ recoId: id, de: id })).max(service.MAX_TOMATES), recues);
  if (!e.ok) return e;
  return enResultat(async () => {
    await service.tomatesRecues(e.donnees, (await membreRecos()).id);
    return null;
  });
}

export async function importerPlaylist(recoId: Id): Promise<Resultat<ImportDTO>> {
  const e = verifier(id, recoId);
  if (!e.ok) return e;
  return enResultat(async () => {
    const moi = await moiLimite("importer", 10);
    return copies.importer(e.donnees, moi.id);
  });
}

/** Se déconnecter de YouTube : l'accès est retiré chez Google et effacé chez nous. */
export async function deconnecterYoutube(): Promise<Resultat<null>> {
  return enResultat(async () => {
    await deconnecter((await membreRecos()).id);
    return null;
  });
}
