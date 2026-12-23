import "server-only";
import { randomBytes } from "node:crypto";
import { and, eq, lt, ne } from "drizzle-orm";
import { cookies } from "next/headers";
import { session } from "../../../db/schema";
import { db } from "../db";
import { DUREE_SESSION_MS, empreinteJeton, NOM_COOKIE_SESSION } from "../session";

/**
 * Sessions (d'après « The Copenhagen Book ») : jeton aléatoire de 256 bits dans un cookie
 * httpOnly, Secure en ligne, SameSite=Lax ; la base ne garde que son empreinte SHA-256.
 * 30 jours, prolongés tant que la personne revient (voir `session.ts`).
 */
export function nouveauJeton(): string {
  return randomBytes(32).toString("base64url");
}

/** Crée la session en base et renvoie le jeton (à poser dans le cookie). Les sessions expirées, elles, partent. */
export async function creerSession(compteId: string): Promise<string> {
  const jeton = nouveauJeton();
  await db().delete(session).where(lt(session.expireLe, new Date()));
  await db()
    .insert(session)
    .values({ id: empreinteJeton(jeton), compteId, expireLe: new Date(Date.now() + DUREE_SESSION_MS) });
  return jeton;
}

/** Crée la session et pose le cookie (actions serveur et routes seulement). */
export async function ouvrirSession(compteId: string): Promise<void> {
  // Une session déjà ouverte dans ce navigateur est fermée avant d'en ouvrir une autre.
  const ancien = (await cookies()).get(NOM_COOKIE_SESSION)?.value;
  if (ancien) await db().delete(session).where(eq(session.id, empreinteJeton(ancien)));
  const jeton = await creerSession(compteId);
  const enLigne = NOM_COOKIE_SESSION.startsWith("__Host-");
  (await cookies()).set(NOM_COOKIE_SESSION, jeton, {
    httpOnly: true,
    secure: enLigne,
    sameSite: "lax",
    path: "/",
    // Le cookie dure plus longtemps que la session : c'est la base qui décide de l'expiration.
    maxAge: 400 * 24 * 3600,
  });
}

/** Ferme la session du cookie courant et efface le cookie. */
export async function fermerSession(): Promise<void> {
  const magasin = await cookies();
  const jeton = magasin.get(NOM_COOKIE_SESSION)?.value;
  if (jeton) await db().delete(session).where(eq(session.id, empreinteJeton(jeton)));
  magasin.delete(NOM_COOKIE_SESSION);
}

/** Ferme toutes les sessions d'un compte, sauf éventuellement celle d'un jeton donné. */
export async function fermerToutesLesSessions(compteId: string, saufJeton?: string): Promise<void> {
  await db()
    .delete(session)
    .where(
      saufJeton
        ? and(eq(session.compteId, compteId), ne(session.id, empreinteJeton(saufJeton)))
        : eq(session.compteId, compteId),
    );
}

export async function jetonDuCookie(): Promise<string | undefined> {
  return (await cookies()).get(NOM_COOKIE_SESSION)?.value;
}
