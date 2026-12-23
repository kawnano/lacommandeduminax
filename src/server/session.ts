import "server-only";
import { createHash } from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { cache } from "react";
import { compte, session } from "../../db/schema";
import { db } from "./db";

/**
 * Lecture de la session (le cookie contient un jeton aléatoire ; la base n'en garde que l'empreinte).
 * La création des sessions, la connexion et la déconnexion arrivent avec B2.
 */
export const NOM_COOKIE_SESSION =
  process.env.NOM_ENVIRONNEMENT === "production" || process.env.NOM_ENVIRONNEMENT === "preproduction"
    ? "__Host-session"
    : "session";

export const DUREE_SESSION_MS = 30 * 24 * 3600_000;
/** Une session qui expire dans moins de 15 jours est prolongée de 30 jours à la visite suivante. */
const SEUIL_PROLONGATION_MS = 15 * 24 * 3600_000;

export type CompteConnecte = {
  id: string;
  identifiant: string;
  nomAffiche: string;
  adminSite: boolean;
  desactive: boolean;
  /** Quand la session a été ouverte (certaines actions demandent une connexion récente). */
  sessionCreeLe: Date;
};

export function empreinteJeton(jeton: string): string {
  return createHash("sha256").update(jeton).digest("hex");
}

/**
 * Le compte d'une session valide (non expirée), ou null. Pendant l'affichage d'une page, tous ses morceaux partagent la même lecture
 * (`cache` de React, oublié dès la page finie) ; dans une action ou une route, chaque appel relit la base.
 */
export const compteDepuisJeton = cache(async (jeton: string | undefined | null): Promise<CompteConnecte | null> => {
  if (!jeton || jeton.length < 20 || jeton.length > 200) return null;
  const [ligne] = await db()
    .select({
      id: compte.id,
      identifiant: compte.identifiant,
      nomAffiche: compte.nomAffiche,
      adminSite: compte.adminSite,
      desactiveLe: compte.desactiveLe,
      expireLe: session.expireLe,
      sessionCreeLe: session.creeLe,
    })
    .from(session)
    .innerJoin(compte, eq(compte.id, session.compteId))
    .where(and(eq(session.id, empreinteJeton(jeton)), gt(session.expireLe, new Date())));
  if (!ligne) return null;
  const { desactiveLe, expireLe, ...reste } = ligne;
  if (expireLe.getTime() - Date.now() < SEUIL_PROLONGATION_MS) {
    await db()
      .update(session)
      .set({ expireLe: new Date(Date.now() + DUREE_SESSION_MS) })
      .where(eq(session.id, empreinteJeton(jeton)));
  }
  return { ...reste, desactive: desactiveLe !== null };
});
