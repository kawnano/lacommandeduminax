import type { ImageRef } from "@/lib/types";

/**
 * Adresses des images des catalogues : quels serveurs sont acceptés, et l'adresse chez nous que reçoit le navigateur.
 * Fichier léger (ni disque ni sharp), importé par les lectures des pages.
 */

/** « relayer » : conditions qui interdisent de garder ou de retoucher l'image (Deezer, YouTube). « garder » : réduite et gardée. */
const HOTES: Record<string, "relayer" | "garder"> = {
  "cdn-images.dzcdn.net": "relayer",
  "e-cdns-images.dzcdn.net": "relayer",
  "cdns-images.dzcdn.net": "relayer",
  "i.ytimg.com": "relayer",
  "yt3.ggpht.com": "relayer",
  "yt3.googleusercontent.com": "relayer",
  "s4.anilist.co": "garder",
  "shared.akamai.steamstatic.com": "garder",
  "shared.fastly.steamstatic.com": "garder",
  "shared.cloudflare.steamstatic.com": "garder",
  "cdn.akamai.steamstatic.com": "garder",
  "cdn.fastly.steamstatic.com": "garder",
  "cdn.cloudflare.steamstatic.com": "garder",
  "steamcdn-a.akamaihd.net": "garder",
  "covers.openlibrary.org": "garder",
  "archive.org": "garder",
  "image.tmdb.org": "garder",
  // Les photos libres de Plus ou moins (src/server/plus-ou-moins/photos.ts) ; crédits sur /jeux/plus-ou-moins/photos.
  "upload.wikimedia.org": "garder",
};

/** Hôte d'images connu ? (Les couvertures Open Library redirigent vers les serveurs d'archive.org.) */
export function genreHote(hote: string): "relayer" | "garder" | null {
  if (HOTES[hote]) return HOTES[hote];
  if (/^ia\d{1,6}\.us\.archive\.org$/.test(hote)) return "garder";
  return null;
}

/** L'adresse si elle est acceptée (https, hôte connu, port standard, sans identifiants), sinon null. */
export function adresseAcceptee(brute: string | null | undefined): URL | null {
  if (!brute || brute.length > 600) return null;
  let u: URL;
  try {
    u = new URL(brute);
  } catch {
    return null;
  }
  if (u.protocol !== "https:" || u.port || u.username || u.password || !genreHote(u.hostname)) return null;
  return u;
}

/** L'image telle que le navigateur la demande : toujours chez nous. */
export function imageCatalogue(brute: string | null): ImageRef | null {
  const u = adresseAcceptee(brute);
  if (!u) return null;
  const url = `/api/catalogue/image?u=${encodeURIComponent(u.toString())}`;
  return { url, urlVignette: url, largeur: 500, hauteur: 500 };
}

