import "server-only";
import { ErreurCatalogue, type NomSource } from "./types";

/**
 * Appels de notre serveur vers les catalogues : délai court, quota par catalogue (en dessous de leurs limites),
 * jamais d'information sur la personne qui cherche (ni adresse, ni cookie, ni compte).
 */

const DELAI_MS = 4000;

/** Requêtes permises par fenêtre, en dessous des limites publiées de chaque catalogue. */
const QUOTAS: Record<NomSource, { max: number; fenetreMs: number }> = {
  deezer: { max: 40, fenetreMs: 5_000 }, // Deezer : 50 requêtes par 5 s
  anilist: { max: 25, fenetreMs: 60_000 }, // AniList : 90 par minute (30 en mode réduit)
  steam: { max: 60, fenetreMs: 60_000 },
  openlibrary: { max: 60, fenetreMs: 60_000 },
  tmdb: { max: 30, fenetreMs: 10_000 }, // TMDB : environ 40 par seconde
  // YouTube : 10 000 unités par jour, une recherche en coûte 100, une lecture 1. On s'arrête à 9 000 unités.
  // Au-delà, la recherche YouTube se tait ; le texte libre reste possible.
  youtube: { max: 9000, fenetreMs: 86_400_000 },
};

const appels = new Map<NomSource, { le: number; cout: number }[]>();

/** Réserve une place dans le quota ; false si le catalogue a déjà reçu assez de requêtes. */
export function reserver(source: NomSource, maintenant = Date.now(), cout = 1): boolean {
  const { max, fenetreMs } = QUOTAS[source];
  const recents = (appels.get(source) ?? []).filter((a) => maintenant - a.le < fenetreMs);
  if (recents.reduce((total, a) => total + a.cout, cout) > max) {
    appels.set(source, recents);
    return false;
  }
  recents.push({ le: maintenant, cout });
  appels.set(source, recents);
  return true;
}

export function viderQuotas(): void {
  appels.clear();
}

export function agentUtilisateur(): string {
  const site = process.env.ORIGINE_SITE;
  return site ? `LaCommandeDuMinax/1.0 (+${site})` : "LaCommandeDuMinax/1.0";
}

/** GET (ou POST) JSON vers un catalogue ; `cout` : ce que la requête prend dans le quota. Lève ErreurCatalogue si le catalogue ne répond pas bien. */
export async function lireJson<T = unknown>(source: NomSource, url: string, init: RequestInit = {}, cout = 1): Promise<T> {
  if (!reserver(source, Date.now(), cout)) throw new ErreurCatalogue(`${source} : quota atteint`);
  let reponse: Response;
  try {
    reponse = await fetch(url, {
      ...init,
      redirect: "follow",
      credentials: "omit",
      signal: AbortSignal.timeout(DELAI_MS),
      headers: { Accept: "application/json", "User-Agent": agentUtilisateur(), ...(init.headers as Record<string, string>) },
    });
  } catch (e) {
    throw new ErreurCatalogue(`${source} : pas de réponse (${(e as Error).name})`);
  }
  if (reponse.status === 404) throw new ErreurCatalogue(`${source} : introuvable`);
  if (!reponse.ok) throw new ErreurCatalogue(`${source} : erreur ${reponse.status}`);
  try {
    return (await reponse.json()) as T;
  } catch {
    throw new ErreurCatalogue(`${source} : réponse illisible`);
  }
}

/** Une année à quatre chiffres trouvée dans une date (« 2026-03-01 », « 12 mars 2026 »), sinon null. */
export function annee(valeur: unknown): string | null {
  if (typeof valeur === "number" && valeur > 1000 && valeur < 3000) return String(valeur);
  if (typeof valeur !== "string") return null;
  const m = /\b(1[89]\d\d|2\d\d\d)\b/.exec(valeur);
  return m ? m[1] : null;
}

/** Texte propre : sans caractères de contrôle, coupé. */
export function texte(valeur: unknown, max = 140): string | null {
  if (typeof valeur !== "string") return null;
  const t = valeur.replace(/[\p{Cc}\p{Cf}]/gu, "").trim();
  return t ? t.slice(0, max) : null;
}

/** Une adresse https, sinon null. */
export function adresse(valeur: unknown): string | null {
  if (typeof valeur !== "string") return null;
  try {
    const u = new URL(valeur);
    return u.protocol === "https:" ? u.toString() : null;
  } catch {
    return null;
  }
}
