import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { eq } from "drizzle-orm";
import type { Id } from "@/lib/types";
import { reglageRecos } from "../../../db/schema";
import { configurationSite } from "../auth/requete";
import { agentUtilisateur, texte } from "../catalogue/http";
import { cataloguesCoupes } from "../catalogue/service";
import { chiffrer, clesEdition, dechiffrer } from "../chiffrement";
import { db } from "../db";

/**
 * YouTube Music, pour les playlists de Recos (API YouTube Data v3 : YouTube Music n'a pas la sienne).
 * - Lire une playlist publique : avec la clé du site, YOUTUBE_CLE (1 unité du quota par page de 50 titres).
 * - La copier dans le compte de quelqu'un : avec son accord, donné chez Google (GOOGLE_ID et GOOGLE_SECRET, créés par le PO).
 * Le jeton de Google est chiffré en base avec une clé dérivée de CLE_REPONSES, liée au compte. Se déconnecter le révoque et l'efface.
 * Quota gratuit : 10 000 unités par jour pour tout le site, 50 par titre copié.
 */

const API = "https://www.googleapis.com/youtube/v3";
const PORTEE = "https://www.googleapis.com/auth/youtube";
export const RETOUR = "/api/recos/youtube/retour";
export const COOKIE_YOUTUBE = "recos-youtube";

/** Une copie arrêtée par YouTube : le quota du jour est atteint, ou la personne doit se reconnecter. */
export class ErreurYoutube extends Error {
  constructor(readonly raison: "quota" | "reconnecter" | "introuvable" | "panne") {
    super(`youtube : ${raison}`);
  }
}

const eteint = () => cataloguesCoupes();
export const lectureActive = () => !eteint() && Boolean(process.env.YOUTUBE_CLE);
/** Peut-on proposer « Importer » ? Il faut les deux réglages de Google sur le serveur. */
export const importActif = () => !eteint() && Boolean(process.env.GOOGLE_ID && process.env.GOOGLE_SECRET);

type ErreurApi = { error?: { errors?: { reason?: string }[]; message?: string } | string };

async function appeler<R>(adresse: string, init: RequestInit): Promise<R> {
  let r: Response;
  try {
    r = await fetch(adresse, { ...init, redirect: "error", signal: AbortSignal.timeout(10_000), headers: { Accept: "application/json", "User-Agent": agentUtilisateur(), ...(init.headers as Record<string, string>) } });
  } catch {
    throw new ErreurYoutube("panne");
  }
  const corps = (await r.json().catch(() => null)) as (R & ErreurApi) | null;
  if (r.ok && corps) return corps;
  const e = corps?.error;
  const raison = typeof e === "string" ? e : (e?.errors?.[0]?.reason ?? "");
  if (/quota|rateLimit|dailyLimit/i.test(raison)) throw new ErreurYoutube("quota");
  if (r.status === 401 || raison === "invalid_grant" || raison === "insufficientPermissions" || raison === "youtubeSignupRequired") throw new ErreurYoutube("reconnecter");
  throw new ErreurYoutube(r.status === 404 ? "introuvable" : "panne");
}

// --- Lire une playlist --------------------------------------------------------------------------

const avecCle = () => ({ headers: { "X-Goog-Api-Key": process.env.YOUTUBE_CLE ?? "" } });
type Miniatures = Record<string, { url?: string } | undefined>;

/** Le nom, la pochette et le nombre de titres d'une playlist publique ou non répertoriée. */
export async function lirePlaylist(id: string): Promise<{ titre: string; nbTitres: number | null; image: string | null } | null> {
  const r = await appeler<{ items?: { snippet?: { title?: string; thumbnails?: Miniatures }; contentDetails?: { itemCount?: number } }[] }>(
    `${API}/playlists?part=snippet,contentDetails&id=${encodeURIComponent(id)}`,
    avecCle(),
  );
  const p = r.items?.[0];
  const titre = texte(p?.snippet?.title);
  if (!p || !titre) return null;
  const m = p.snippet?.thumbnails;
  return { titre, nbTitres: p.contentDetails?.itemCount ?? null, image: m?.standard?.url ?? m?.high?.url ?? m?.medium?.url ?? m?.default?.url ?? null };
}

/** Les vidéos d'une playlist, dans l'ordre, `max` au plus. */
async function videosDe(id: string, max: number, jeton: string): Promise<string[]> {
  const ids: string[] = [];
  let page = "";
  do {
    const r = await appeler<{ items?: { contentDetails?: { videoId?: string } }[]; nextPageToken?: string }>(
      `${API}/playlistItems?part=contentDetails&maxResults=50&playlistId=${encodeURIComponent(id)}${page ? `&pageToken=${encodeURIComponent(page)}` : ""}`,
      { headers: { Authorization: `Bearer ${jeton}` } },
    );
    ids.push(...(r.items ?? []).flatMap((x) => x.contentDetails?.videoId ?? []));
    page = r.nextPageToken ?? "";
  } while (page && ids.length < max);
  return ids.slice(0, max);
}

// --- La connexion ---------------------------------------------------------------------------------

export const nouvelEtat = () => randomBytes(24).toString("base64url");

/** L'écran d'accord de Google. `verificateur` : gardé dans un cookie, il prouve au retour que c'est bien le même navigateur (PKCE). */
export function adresseConnexion(etat: string, verificateur: string): string {
  const p = new URLSearchParams({
    client_id: process.env.GOOGLE_ID ?? "",
    redirect_uri: configurationSite().origine + RETOUR,
    response_type: "code",
    scope: PORTEE,
    access_type: "offline",
    prompt: "consent",
    state: etat,
    code_challenge: createHash("sha256").update(verificateur).digest("base64url"),
    code_challenge_method: "S256",
  });
  return `https://accounts.google.com/o/oauth2/v2/auth?${p}`;
}

type Jetons = { access_token?: string; refresh_token?: string; scope?: string };
const demanderJetons = (champs: Record<string, string>) =>
  appeler<Jetons>("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({ client_id: process.env.GOOGLE_ID ?? "", client_secret: process.env.GOOGLE_SECRET ?? "", ...champs }).toString(),
  });

const cles = () => clesEdition("recos:youtube");

/** Au retour de Google : garde le jeton, chiffré. Faux si la personne n'a pas donné l'accès à YouTube. */
export async function connecter(compteId: Id, code: string, verificateur: string): Promise<boolean> {
  const j = await demanderJetons({ grant_type: "authorization_code", code, code_verifier: verificateur, redirect_uri: configurationSite().origine + RETOUR });
  if (!j.refresh_token || !j.scope?.split(" ").includes(PORTEE)) return false;
  const maj = { youtube: chiffrer(cles(), compteId, j.refresh_token), youtubeLe: new Date(), service: "youtube" as const };
  await db().insert(reglageRecos).values({ compteId, ...maj }).onConflictDoUpdate({ target: reglageRecos.compteId, set: maj });
  return true;
}

async function jetonGarde(compteId: Id): Promise<string | null> {
  const [l] = await db().select({ youtube: reglageRecos.youtube }).from(reglageRecos).where(eq(reglageRecos.compteId, compteId));
  if (!l?.youtube) return null;
  try {
    return dechiffrer<string>(cles(), compteId, l.youtube);
  } catch {
    return null; // la clé du serveur a changé : il faudra se reconnecter
  }
}

const oublier = (compteId: Id) => db().update(reglageRecos).set({ youtube: null, youtubeLe: null }).where(eq(reglageRecos.compteId, compteId));

/** Révoque l'accès chez Google et efface le jeton. */
export async function deconnecter(compteId: Id): Promise<void> {
  const jeton = await jetonGarde(compteId);
  await oublier(compteId);
  if (!jeton) return;
  await fetch("https://oauth2.googleapis.com/revoke", { method: "POST", headers: { "Content-Type": "application/x-www-form-urlencoded" }, body: new URLSearchParams({ token: jeton }).toString(), signal: AbortSignal.timeout(6000) }).catch(() => {});
}

/** Un accès d'une heure, ou `reconnecter` si la personne n'est pas (ou plus) connectée. */
export async function acces(compteId: Id): Promise<string> {
  const jeton = await jetonGarde(compteId);
  if (!jeton) throw new ErreurYoutube("reconnecter");
  try {
    const j = await demanderJetons({ grant_type: "refresh_token", refresh_token: jeton });
    if (j.access_token) return j.access_token;
    throw new ErreurYoutube("reconnecter");
  } catch (e) {
    if (e instanceof ErreurYoutube && e.raison === "reconnecter") await oublier(compteId);
    throw e;
  }
}

// --- Copier ---------------------------------------------------------------------------------------

/**
 * Copie une playlist dans le compte de la personne, titre après titre (YouTube refuse deux ajouts à la fois dans la même playlist).
 * La nouvelle playlist est privée. Un titre refusé (supprimé, bloqué) est sauté. `avance` : après chaque titre.
 */
export async function copier(source: string, titre: string, jeton: string, max: number, avance: (fait: number, total: number) => void): Promise<{ id: string; copies: number; total: number; quota: boolean }> {
  const entetes = { Authorization: `Bearer ${jeton}`, "Content-Type": "application/json" };
  const videos = await videosDe(source, max, jeton);
  if (!videos.length) throw new ErreurYoutube("introuvable");
  avance(0, videos.length);
  const p = await appeler<{ id?: string }>(`${API}/playlists?part=snippet,status`, { method: "POST", headers: entetes, body: JSON.stringify({ snippet: { title: titre.slice(0, 140) }, status: { privacyStatus: "private" } }) });
  if (!p.id) throw new ErreurYoutube("panne");
  let copies = 0;
  for (const [i, videoId] of videos.entries()) {
    try {
      await appeler(`${API}/playlistItems?part=snippet`, { method: "POST", headers: entetes, body: JSON.stringify({ snippet: { playlistId: p.id, resourceId: { kind: "youtube#video", videoId } } }) });
      copies += 1;
    } catch (e) {
      if (e instanceof ErreurYoutube && (e.raison === "quota" || e.raison === "reconnecter")) return { id: p.id, copies, total: videos.length, quota: true };
    }
    avance(i + 1, videos.length);
  }
  return { id: p.id, copies, total: videos.length, quota: false };
}
