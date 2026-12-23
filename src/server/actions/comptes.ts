"use server";

import type { Id, LienReinitialisationDTO, MoiDTO, Resultat } from "@/lib/types";
import { refresh } from "next/cache";
import { z } from "zod";
import { enResultat, ErreurAcces, exigerAdminSite, exigerOrganisateur, exigerSession } from "@/server/acces";
import * as comptes from "@/server/auth/comptes";
import { consommer } from "@/server/auth/limiteur";
import { adresseIp } from "@/server/auth/requete";
import { fermerSession, jetonDuCookie, ouvrirSession } from "@/server/auth/sessions";
import { changerVisibilite } from "@/server/en-ligne";
import { modeSimulation } from "@/server/mode";
import { echec, ok } from "@/server/resultat";
import { enregistrerFigurinePerso, POIDS_MAX } from "@/server/figurine-perso";
import { reprendreAppareil } from "@/server/progression/visiteur";
import { schemaId, schemaMotDePasse, schemaPseudo, verifier } from "@/server/schemas";
import { exigerSimulationAutorisee } from "@/server/simulation/garde";
import * as simulation from "@/server/simulation/moteur";

// Comptes (B2). Les passkeys passent par les routes `/api/auth/passkey/<etape>` (voir `src/lib/types.ts`).
// En simulation, le mot de passe n'est pas vérifié.

async function moiApresConnexion(compteId: Id): Promise<Resultat<MoiDTO>> {
  await ouvrirSession(compteId);
  refresh();
  const moi = await comptes.moiDepuisId(compteId);
  return moi ? ok(moi) : echec("NON_CONNECTE", "Connexion impossible.");
}

/** Inscription ouverte à tous : un pseudo et un mot de passe (8 caractères au moins). `piege` : champ invisible, laissé vide. */
export async function sInscrire(entree: { pseudo: string; motDePasse: string; piege?: string }): Promise<Resultat<MoiDTO>> {
  const e = verifier(z.object({ pseudo: schemaPseudo, motDePasse: schemaMotDePasse, piege: z.string().max(200).optional() }), entree);
  if (!e.ok) return { ...e, champs: { pseudo: "De 2 à 30 caractères.", motDePasse: "8 caractères au moins." } };
  if (modeSimulation()) {
    exigerSimulationAutorisee();
    const r = simulation.sInscrire(e.donnees.pseudo);
    if (r.ok) refresh();
    return r;
  }
  const r = await comptes.inscrireAvecMotDePasse(e.donnees, await adresseIp());
  if (!r.ok) return r;
  await reprendreAppareil(r.donnees.compteId);
  return moiApresConnexion(r.donnees.compteId);
}

/** Le pseudo est-il libre ? Pour le dire pendant qu'on l'écrit. Trop de questions d'affilée : on ne répond plus, l'inscription vérifiera. */
export async function pseudoLibre(pseudo: string): Promise<boolean> {
  const e = verifier(schemaPseudo, pseudo);
  if (!e.ok || modeSimulation()) return true;
  return comptes.pseudoLibre(e.donnees, await adresseIp());
}

/** `identifiant` : le pseudo, tel que la personne le tape (majuscules et accents acceptés). */
export async function seConnecter(entree: { identifiant: string; motDePasse: string }): Promise<Resultat<MoiDTO>> {
  const e = verifier(z.object({ identifiant: z.string().trim().min(1).max(60), motDePasse: z.string().min(1).max(200) }), entree);
  if (!e.ok) return e;
  if (modeSimulation()) {
    exigerSimulationAutorisee();
    const r = simulation.seConnecter(e.donnees.identifiant);
    if (r.ok) refresh();
    return r;
  }
  const r = await comptes.connecterAvecMotDePasse(e.donnees, await adresseIp());
  return r.ok ? moiApresConnexion(r.donnees.compteId) : r;
}

export async function seDeconnecter(): Promise<Resultat<null>> {
  if (modeSimulation()) {
    exigerSimulationAutorisee();
    simulation.seDeconnecter();
  } else {
    await fermerSession();
  }
  refresh();
  return ok(null);
}

export async function modifierProfil(entree: { nomAffiche: string }): Promise<Resultat<null>> {
  const e = verifier(z.object({ nomAffiche: z.string().trim().min(1).max(40) }), entree);
  if (!e.ok) return e;
  if (modeSimulation()) return ok(null);
  const r = await enResultat(async () => comptes.modifierNom((await exigerSession()).id, e.donnees.nomAffiche));
  if (r.ok) refresh();
  return r.ok ? r.donnees : r;
}

/** Le réglage « Visible en ligne » : éteint, on n'apparaît plus comme connecté et on ne voit plus les autres. */
export async function reglerVisibilite(visible: boolean): Promise<Resultat<null>> {
  const e = verifier(z.boolean(), visible);
  if (!e.ok) return e;
  if (modeSimulation()) return ok(null);
  const r = await enResultat(async () => changerVisibilite((await exigerSession()).id, e.donnees));
  if (r.ok) refresh();
  return r.ok ? ok(null) : r;
}

/** Sa figurine (id de `bande.json`, ou « base ») : chacun choisit, à l'inscription puis dans son profil. */
export async function choisirFigurine(figurine: string): Promise<Resultat<null>> {
  const e = verifier(z.string().min(1).max(40), figurine);
  if (!e.ok) return e;
  let r: Resultat<null>;
  if (modeSimulation()) {
    exigerSimulationAutorisee();
    r = simulation.choisirFigurine(e.donnees);
  } else {
    const c = await enResultat(async () => comptes.choisirFigurine((await exigerSession()).id, e.donnees));
    r = c.ok ? c.donnees : c;
  }
  if (r.ok) refresh();
  return r;
}

/**
 * L'atelier : enregistre la figurine faite par le compte et la lui fait porter. `donnees` : `apparence` (JSON, listes fermées
 * de src/lib/atelier.ts) et `portrait` (PNG 512 px dessiné par le navigateur, vérifié et réduit par le serveur).
 */
export async function enregistrerFigurine(donnees: FormData): Promise<Resultat<string>> {
  const portrait = donnees.get("portrait");
  let apparence: unknown = null;
  try {
    apparence = JSON.parse(String(donnees.get("apparence") ?? "null"));
  } catch {
    return echec("INVALIDE", "Figurine inconnue.");
  }
  if (!(portrait instanceof Blob)) return echec("FICHIER_REFUSE", "Le portrait manque.");
  if (portrait.size > POIDS_MAX) return echec("FICHIER_REFUSE", "Le portrait est trop lourd.");
  const lire = async () => new Uint8Array(await portrait.arrayBuffer());
  let r: Resultat<string>;
  if (modeSimulation()) {
    exigerSimulationAutorisee();
    r = await enregistrerFigurinePerso(null, apparence, await lire());
  } else {
    const c = await enResultat(async () => {
      const { id } = await exigerSession();
      if (!consommer(`figurine:${id}`, 40, 3_600_000)) throw new ErreurAcces("TROP_DE_TENTATIVES", "Beaucoup de figurines d'un coup. Réessaie dans un moment.");
      return enregistrerFigurinePerso(id, apparence, await lire());
    });
    r = c.ok ? c.donnees : c;
  }
  if (r.ok) refresh();
  return r;
}

/** `actuel` est demandé seulement si le compte a déjà un mot de passe. Les autres sessions sont fermées. */
export async function changerMotDePasse(entree: { actuel?: string; nouveau: string }): Promise<Resultat<null>> {
  const e = verifier(z.object({ actuel: z.string().max(200).optional(), nouveau: schemaMotDePasse }), entree);
  if (!e.ok) return { ...e, champs: { nouveau: "8 caractères au moins." } };
  if (modeSimulation()) return ok(null);
  const r = await enResultat(async () => comptes.changerMotDePasse(await exigerSession(), e.donnees, await jetonDuCookie()));
  return r.ok ? r.donnees : r;
}

export async function supprimerPasskey(id: string): Promise<Resultat<null>> {
  const e = verifier(z.string().min(1).max(1024), id);
  if (!e.ok) return e;
  if (modeSimulation()) return ok(null);
  const r = await enResultat(async () => comptes.supprimerPasskey((await exigerSession()).id, e.donnees));
  if (r.ok) refresh();
  return r.ok ? r.donnees : r;
}

/** Lien de réinitialisation, depuis la page `/reinitialiser#<jeton>` : nouveau mot de passe, puis connecté. */
export async function utiliserReinitialisation(entree: { jeton: string; motDePasse: string }): Promise<Resultat<MoiDTO>> {
  const e = verifier(z.object({ jeton: z.string().min(20).max(200), motDePasse: schemaMotDePasse }), entree);
  if (!e.ok) return { ...e, champs: { motDePasse: "8 caractères au moins." } };
  if (modeSimulation()) return echec("LIEN_EXPIRE", "Pas de lien en simulation.");
  const r = await comptes.utiliserReinitialisation(e.donnees.jeton, e.donnees.motDePasse, await adresseIp());
  return r.ok ? moiApresConnexion(r.donnees.compteId) : r;
}

// --- Organisation ---------------------------------------------------------------------

async function pourOrganisation<T>(travail: (auteur: Awaited<ReturnType<typeof exigerSession>>) => Promise<Resultat<T>>): Promise<Resultat<T>> {
  const r = await enResultat(async () => {
    const auteur = await exigerSession();
    await exigerOrganisateur(auteur);
    return travail(auteur);
  });
  return r.ok ? r.donnees : r;
}

export async function creerLienReinitialisation(compteId: Id): Promise<Resultat<LienReinitialisationDTO>> {
  const e = verifier(schemaId, compteId);
  if (!e.ok) return e;
  if (modeSimulation()) return ok({ url: "http://localhost:3000/reinitialiser#simulation", expireLe: new Date(Date.now() + 86_400_000).toISOString() });
  return pourOrganisation((auteur) => comptes.creerLienReinitialisation(auteur, e.donnees));
}

export async function desactiverCompte(compteId: Id): Promise<Resultat<null>> {
  const e = verifier(schemaId, compteId);
  if (!e.ok) return e;
  if (modeSimulation()) return ok(null);
  const r = await pourOrganisation((auteur) => comptes.changerActivation(auteur, e.donnees, false));
  if (r.ok) refresh();
  return r;
}

export async function reactiverCompte(compteId: Id): Promise<Resultat<null>> {
  const e = verifier(schemaId, compteId);
  if (!e.ok) return e;
  if (modeSimulation()) return ok(null);
  const r = await pourOrganisation((auteur) => comptes.changerActivation(auteur, e.donnees, true));
  if (r.ok) refresh();
  return r;
}

/** Administrateur seul : nommer ou retirer un organisateur. */
export async function changerRole(compteId: Id, role: "organisateur" | "membre"): Promise<Resultat<null>> {
  const e = verifier(z.object({ compteId: schemaId, role: z.enum(["organisateur", "membre"]) }), { compteId, role });
  if (!e.ok) return e;
  if (modeSimulation()) return ok(null);
  const r = await enResultat(async () => {
    const auteur = exigerAdminSite(await exigerSession());
    return comptes.changerRole(auteur, e.donnees.compteId, e.donnees.role);
  });
  if (r.ok && r.donnees.ok) refresh();
  return r.ok ? r.donnees : r;
}
