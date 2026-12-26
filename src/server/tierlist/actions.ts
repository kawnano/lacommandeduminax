"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { REACTIONS_TIERLIST, type CarteDTO, type ChangementCartes, type Places, type ReactionTierlist, type TierlistEntree } from "@/lib/tierlist";
import type { Id, Resultat } from "@/lib/types";
import { enResultat, ErreurAcces, exigerAdminSite, exigerSession } from "@/server/acces";
import { consommer } from "@/server/auth/limiteur";
import { adresseIp } from "@/server/auth/requete";
import { noterProgres } from "@/server/progression/service";
import { verifier } from "@/server/schemas";
import { importer, schemaImport } from "./import";
import { compteOuVisiteur } from "./lecture";
import { envoyerSurDiscord } from "./discord";
import * as reactions from "./reactions";
import * as service from "./service";

/** Créer une tierlist : avec ou sans compte (décision du 17/12). Limité contre les abus. */
export async function creerTierlist(entree: TierlistEntree): Promise<Resultat<{ id: Id; cle: string | null }>> {
  const e = verifier(service.schemaTierlist, entree);
  if (!e.ok) return { ...e, message: "Vérifie le titre et les cartes." };
  return enResultat(async () => {
    const moi = await compteOuVisiteur();
    const cle = moi ? `tierlist:creer:${moi.id}` : `tierlist:creer:${await adresseIp()}`;
    if (!consommer(cle, moi ? 30 : 10, 3_600_000)) throw new ErreurAcces("TROP_DE_TENTATIVES", "Beaucoup de tierlists d'un coup. Réessaie dans une heure.");
    return service.creer(e.donnees, moi?.id ?? null);
  });
}

/** Ajouter ou enlever des cartes : l'auteur, l'admin, ou l'appareil qui l'a créée sans compte (avec sa clé). */
export async function modifierTierlist(id: string, changement: ChangementCartes, cle: string | null): Promise<Resultat<{ cartes: CarteDTO[] }>> {
  const e = verifier(z.object({ id: z.string().max(40), changement: service.schemaChangement, cle: z.string().max(64).nullable() }), { id, changement, cle });
  if (!e.ok) return { ...e, message: "Vérifie les cartes." };
  const r = await enResultat(async () => {
    const moi = await compteOuVisiteur();
    const limite = moi ? `tierlist:modifier:${moi.id}` : `tierlist:modifier:${await adresseIp()}`;
    if (!consommer(limite, 60, 3_600_000)) throw new ErreurAcces("TROP_DE_TENTATIVES", "Doucement. Réessaie dans un moment.");
    return { cartes: await service.modifierCartes(e.donnees.id, e.donnees.changement, moi, e.donnees.cle) };
  });
  if (r.ok) refresh();
  return r;
}

/** Garder son classement : un compte seulement (sans compte, il reste sur l'appareil). */
export async function classerTierlist(id: string, places: Places, aveugle: boolean): Promise<Resultat<null>> {
  const e = verifier(z.object({ id: z.string().max(40), places: service.schemaPlaces, aveugle: z.boolean() }), { id, places, aveugle });
  if (!e.ok) return e;
  const r = await enResultat(async () => {
    const moi = await exigerSession();
    if (!consommer(`tierlist:classer:${moi.id}`, 120, 3_600_000)) throw new ErreurAcces("TROP_DE_TENTATIVES", "Doucement. Réessaie dans un moment.");
    await service.classer(e.donnees.id, moi.id, e.donnees.places, e.donnees.aveugle);
    noterProgres([moi.id]);
    return null;
  });
  if (r.ok) refresh();
  return r;
}

/** Réagir au classement de quelqu'un (`cible` : sa `personne.id`), changer d'avis, ou retirer sa réaction (`null`). */
export async function reagirTierlist(id: string, cible: string, valeur: ReactionTierlist | null): Promise<Resultat<null>> {
  const e = verifier(z.object({ id: z.uuid(), cible: z.uuid(), valeur: z.enum(REACTIONS_TIERLIST).nullable() }), { id, cible, valeur });
  if (!e.ok) return e;
  return enResultat(async () => {
    const moi = await exigerSession();
    if (!consommer(`tierlist:reagir:${moi.id}`, 300, 3_600_000)) throw new ErreurAcces("TROP_DE_TENTATIVES", "Doucement. Réessaie dans un moment.");
    await reactions.reagir(e.donnees.id, e.donnees.cible, e.donnees.valeur, moi.id);
    return null;
  });
}

/** Laisser un mot sur un classement (le sien compris, pour répondre). */
export async function ecrireMotTierlist(id: string, cible: string, texte: string): Promise<Resultat<{ id: Id }>> {
  const e = verifier(z.object({ id: z.uuid(), cible: z.uuid(), texte: reactions.schemaMot }), { id, cible, texte });
  if (!e.ok) return e;
  return enResultat(async () => {
    const moi = await exigerSession();
    if (!consommer(`tierlist:mot:${moi.id}`, 60, 3_600_000)) throw new ErreurAcces("TROP_DE_TENTATIVES", "Doucement. Réessaie dans un moment.");
    return { id: await reactions.ecrire(e.donnees.id, e.donnees.cible, e.donnees.texte, moi.id) };
  });
}

/** Effacer un mot : le sien, ou n'importe lequel pour l'admin. */
export async function effacerMotTierlist(motId: Id): Promise<Resultat<null>> {
  const e = verifier(z.uuid(), motId);
  if (!e.ok) return e;
  return enResultat(async () => {
    await reactions.effacer(e.donnees, await exigerSession());
    return null;
  });
}

/** Envoyer l'image de son classement dans le salon Discord : un compte seulement, le site est ouvert à tous. */
export async function partagerSurDiscord(id: string, code: string): Promise<Resultat<null>> {
  const e = verifier(z.object({ id: z.string().max(40), code: z.string().max(120) }), { id, code });
  if (!e.ok) return e;
  return enResultat(async () => {
    const moi = await exigerSession();
    if (!consommer(`tierlist:discord:${moi.id}`, 10, 3_600_000)) throw new ErreurAcces("TROP_DE_TENTATIVES", "Beaucoup d'envois d'un coup. Réessaie dans une heure.");
    if (!consommer("tierlist:discord", 20, 3_600_000)) throw new ErreurAcces("TROP_DE_TENTATIVES", "Beaucoup d'envois dans le salon. Réessaie dans une heure.");
    await envoyerSurDiscord(e.donnees.id, e.donnees.code, moi);
    return null;
  });
}

/** Retirer une tierlist : son auteur ou l'admin. */
export async function retirerTierlist(id: string): Promise<Resultat<null>> {
  const e = verifier(z.string().max(40), id);
  if (!e.ok) return e;
  return enResultat(async () => {
    await service.retirer(e.donnees, await exigerSession());
    return null;
  });
}

/** Importer d'anciennes tierlists depuis un fichier privé (voir import.ts) : l'admin seulement. */
export async function importerTierlists(contenu: string): Promise<Resultat<{ creees: number; misesAJour: number }>> {
  return enResultat(async () => {
    exigerAdminSite(await exigerSession());
    let brut: unknown;
    try {
      brut = JSON.parse(contenu);
    } catch {
      throw new ErreurAcces("INVALIDE", "Ce fichier n'est pas un import de tierlists.");
    }
    const e = schemaImport.safeParse(brut);
    if (!e.success) {
      const p = e.error.issues[0];
      throw new ErreurAcces("INVALIDE", `Import refusé, rien n'a changé (${p.path.join(".") || "fichier"} : ${p.message}).`);
    }
    return importer(e.data);
  });
}
