import "server-only";
import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp, { type Sharp } from "sharp";
import { placeLibre, placeMinimale } from "../fichiers/limites";
import { dossierFichiers } from "../fichiers/stockage";
import { adresseAcceptee, genreHote } from "./adresses";
import { agentUtilisateur } from "./http";
import { IMAGES_STEAM, imagesSteam } from "./sources/steam";

/**
 * Images des catalogues, toujours servies par notre serveur (le navigateur ne contacte jamais un catalogue).
 * - Deezer et YouTube interdisent de garder (ou retoucher) leurs images : relayées telles quelles à chaque demande, jamais écrites sur le disque.
 * - Les autres sont réduites en WebP et gardées dans DOSSIER_FICHIERS/catalogue/.
 * Seules les adresses https des serveurs d'images connus sont acceptées (rien d'autre ne peut être relayé).
 */

const TAILLE_MAX = 5 * 1024 * 1024;
const FORMATS = /^image\/(jpeg|png|webp|gif|avif)$/;

export type ImageServie = { octets: Uint8Array; mime: string; garder: boolean };

/** Télécharge une image (redirections vérifiées une à une, taille limitée). null si introuvable. */
async function telecharger(depart: URL): Promise<{ octets: Uint8Array; mime: string } | null> {
  let u = depart;
  for (let saut = 0; saut < 4; saut++) {
    const r = await fetch(u, {
      redirect: "manual",
      credentials: "omit",
      signal: AbortSignal.timeout(6000),
      headers: { Accept: "image/*", "User-Agent": agentUtilisateur() },
    });
    if (r.status >= 300 && r.status < 400) {
      const suivante = adresseAcceptee(new URL(r.headers.get("location") ?? "", u).toString());
      await r.body?.cancel();
      if (!suivante) return null;
      u = suivante;
      continue;
    }
    if (!r.ok) {
      await r.body?.cancel();
      return null;
    }
    const mime = (r.headers.get("content-type") ?? "").split(";")[0].trim().toLowerCase();
    if (!FORMATS.test(mime) || Number(r.headers.get("content-length") ?? 0) > TAILLE_MAX) {
      await r.body?.cancel();
      return null;
    }
    const octets = new Uint8Array(await r.arrayBuffer());
    if (octets.byteLength > TAILLE_MAX || octets.byteLength === 0) return null;
    return { octets, mime };
  }
  return null;
}

/**
 * Steam : d'abord les images que donne le magasin (leur vraie adresse), puis celles du même dossier ;
 * si aucune n'existe, pas d'affiche (la couverture dessinée vaut mieux qu'une vignette floue).
 */
async function variantes(u: URL): Promise<URL[]> {
  if (!u.hostname.includes("steam") || !u.pathname.endsWith(`/${IMAGES_STEAM[0]}`)) return [u];
  const id = Number(u.pathname.match(/\/apps\/(\d{1,10})\//)?.[1] ?? 0);
  const exactes = id && process.env.CATALOGUE_EXTERNE !== "non" ? await imagesSteam(id).catch(() => []) : [];
  const ici = IMAGES_STEAM.map((nom) => u.toString().replace(/[^/]+$/, nom));
  return [...new Set([...exactes, ...ici])].flatMap((x) => adresseAcceptee(x) ?? []);
}

/** À la fin de l'adresse d'une photo très haute : ses bords coupés le sont en bas, jamais la tête d'un joueur debout. */
export const HAUT = "#haut";

/** Les images Steam gardées avant le 17/12 pouvaient être la vignette 231 × 87 : la version 2 les fait recharger. */
/** Ce qui suit le « ? » ne change pas l'image (un numéro de version, une date) : une image n'est gardée qu'une fois. */
const versionCache = (u: URL) => `${u.origin}${u.pathname}${u.hostname.includes("steam") ? "#2" : u.hash === HAUT ? HAUT : ""}`;

const cheminCache = (u: URL) => path.join(dossierFichiers(), "catalogue", `${createHash("sha256").update(versionCache(u)).digest("hex")}.webp`);

/** Wikimedia refuse les demandes trop rapprochées : une photo par seconde, et au-delà de quelques secondes d'attente la carte garde son dessin. */
export const RYTHME_WIKIMEDIA = { ecart: 1000, attente: 5000 };
let prochaineWikimedia = 0;
async function telechargerWikimedia(u: URL) {
  for (let essai = 0; essai < 2; essai++) {
    const quand = Math.max(Date.now(), prochaineWikimedia);
    if (quand - Date.now() > RYTHME_WIKIMEDIA.attente) return null;
    prochaineWikimedia = quand + RYTHME_WIKIMEDIA.ecart;
    await new Promise<void>((r) => setTimeout(r, quand - Date.now()));
    const image = await telecharger(u).catch(() => null);
    if (image) return image;
  }
  return null;
}

/** Une photo remplit une carte haute, même prise en largeur : environ 640 pixels sur son petit côté, 1 000 au plus sur le grand, et les bords d'un panorama coupés. */
async function cadrePhoto(photo: Sharp, haut: boolean) {
  const { autoOrient } = await photo.metadata();
  const rapport = Math.min(2.4, Math.max(0.66, autoOrient.width / autoOrient.height));
  const width = Math.min(1000, 640 * Math.max(1, rapport));
  return { width: Math.round(width), height: Math.round(width / rapport), fit: "cover" as const, position: haut ? "top" : "centre", withoutEnlargement: true };
}

/**
 * L'image à renvoyer au navigateur, ou null (adresse refusée, image introuvable ou illisible).
 * `peutChercher` : demandé seulement si l'image n'est pas déjà chez nous.
 */
export async function imageAServir(brute: string | null, peutChercher: () => boolean = () => true): Promise<ImageServie | null> {
  const u = adresseAcceptee(brute);
  if (!u) return null;
  const genre = genreHote(u.hostname)!;

  if (genre === "relayer") {
    const image = await telecharger(u).catch(() => null);
    return image && { ...image, garder: false };
  }

  const chemin = cheminCache(u);
  const deja = await readFile(chemin).catch(() => null);
  if (deja) return { octets: deja, mime: "image/webp", garder: true };

  if (!peutChercher()) return null;
  let image: { octets: Uint8Array; mime: string } | null = null;
  for (const v of await variantes(u)) {
    image = v.hostname === "upload.wikimedia.org" ? await telechargerWikimedia(v) : await telecharger(v).catch(() => null);
    if (image) break;
  }
  if (!image) return null;
  let webp: Buffer;
  try {
    const lue = sharp(image.octets, { limitInputPixels: 40_000_000, animated: false }).rotate();
    webp = await (u.hostname === "upload.wikimedia.org" ? lue.resize(await cadrePhoto(lue, u.hash === HAUT)).webp({ quality: 74 }) : lue.resize({ width: 500, height: 750, fit: "inside", withoutEnlargement: true }).webp({ quality: 80 })).toBuffer();
  } catch {
    return null;
  }
  // Le disque est partagé avec la base et les sauvegardes : quand la place manque, l'image est servie sans être gardée.
  if ((await placeLibre()) < placeMinimale()) return { octets: webp, mime: "image/webp", garder: true };
  await mkdir(path.dirname(chemin), { recursive: true });
  const provisoire = `${chemin}.${randomUUID()}`;
  await writeFile(provisoire, webp, { mode: 0o600 });
  await rename(provisoire, chemin).catch(() => rm(provisoire, { force: true }));
  return { octets: webp, mime: "image/webp", garder: true };
}
