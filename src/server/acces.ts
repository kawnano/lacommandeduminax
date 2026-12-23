import "server-only";
import { and, eq } from "drizzle-orm";
import { cookies } from "next/headers";
import { cache } from "react";
import type { CodeErreur, Id, Phase, Resultat, Role } from "@/lib/types";
import { edition, membre } from "../../db/schema";
import { idCommunaute } from "./communaute";
import { db } from "./db";
import { echec, ok } from "./resultat";
import { compteDepuisJeton, NOM_COOKIE_SESSION, type CompteConnecte } from "./session";

/**
 * Règles d'accès, vérifiées côté serveur au début de chaque lecture et de chaque action.
 * Chaque fonction lève une ErreurAcces ; `enResultat` la transforme en Resultat pour le front.
 * En V1, le groupe par défaut est la communauté unique.
 */
export class ErreurAcces extends Error {
  constructor(
    readonly code: CodeErreur,
    message: string,
  ) {
    super(message);
    this.name = "ErreurAcces";
  }
}

/** Vérifie qu'un compte (déjà lu) est utilisable. */
export function exigerCompteActif(compte: CompteConnecte | null): CompteConnecte {
  if (!compte) throw new ErreurAcces("NON_CONNECTE", "Connecte-toi pour continuer.");
  if (compte.desactive) throw new ErreurAcces("COMPTE_DESACTIVE", "Ce compte est désactivé.");
  return compte;
}

/** Le compte connecté (cookie de session), sinon NON_CONNECTE. */
export async function exigerSession(): Promise<CompteConnecte> {
  const jeton = (await cookies()).get(NOM_COOKIE_SESSION)?.value;
  return exigerCompteActif(await compteDepuisJeton(jeton));
}

export function exigerAdminSite(compte: CompteConnecte): CompteConnecte {
  if (!compte.adminSite) throw new ErreurAcces("INTERDIT", "Réservé à l'administrateur.");
  return compte;
}

/** Rôle du compte dans le groupe, ou null s'il n'en est pas membre. Lu une fois par affichage de page. */
export const roleDans = cache(async (compteId: Id, groupeId: Id): Promise<Role | null> => {
  const [ligne] = await db()
    .select({ role: membre.role })
    .from(membre)
    .where(and(eq(membre.compteId, compteId), eq(membre.groupeId, groupeId)));
  return ligne?.role ?? null;
});

export async function exigerMembre(compte: CompteConnecte, groupeId?: Id): Promise<Role> {
  const role = await roleDans(compte.id, groupeId ?? (await idCommunaute()));
  if (!role) throw new ErreurAcces("INTERDIT", "Réservé aux membres.");
  return role;
}

/** Organisateur ou propriétaire du groupe ; l'administrateur du site passe toujours. */
export async function exigerOrganisateur(compte: CompteConnecte, groupeId?: Id): Promise<void> {
  if (compte.adminSite) return;
  const role = await exigerMembre(compte, groupeId);
  if (role === "membre") throw new ErreurAcces("INTERDIT", "Réservé à l'organisation.");
}

/** Vérifie que l'édition existe et qu'elle est dans l'une des phases permises ; renvoie sa phase. */
export async function exigerPhase(editionId: Id, phases: readonly Phase[]): Promise<Phase> {
  const [ligne] = await db().select({ phase: edition.phase }).from(edition).where(eq(edition.id, editionId));
  if (!ligne) throw new ErreurAcces("INTROUVABLE", "Édition introuvable.");
  const phase = ligne.phase as Phase;
  if (!phases.includes(phase)) throw new ErreurAcces("MAUVAISE_PHASE", "Cette étape est fermée.");
  return phase;
}

/** Exécute une lecture ou une action et rend un Resultat : les refus deviennent des erreurs lisibles. */
export async function enResultat<T>(travail: () => Promise<T>): Promise<Resultat<T>> {
  try {
    return ok(await travail());
  } catch (e) {
    if (e instanceof ErreurAcces) return echec(e.code, e.message);
    throw e;
  }
}
