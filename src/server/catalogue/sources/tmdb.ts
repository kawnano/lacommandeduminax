import "server-only";
import { annee, lireJson, texte } from "../http";
import type { Fiche, Source } from "../types";

/**
 * TMDB (films et séries) : prêt, mais éteint tant que le PO n'a pas créé son compte gratuit.
 * Pour l'allumer : mettre le « jeton de lecture de l'API » (API Read Access Token) dans TMDB_JETON.
 * Conditions : usage non commercial, avec la mention ci-dessous à côté des résultats.
 */

const API = "https://api.themoviedb.org/3";
const affiche = (chemin: unknown) => (typeof chemin === "string" && /^\/[\w-]+\.(jpg|png)$/.test(chemin) ? `https://image.tmdb.org/t/p/w342${chemin}` : null);

type Resultat = { id?: number; title?: string; name?: string; release_date?: string; first_air_date?: string; poster_path?: string | null };

export function ficheTmdb(type: "film" | "serie", x: Resultat): Fiche | null {
  const titre = texte(type === "film" ? x.title : x.name);
  if (typeof x.id !== "number" || !titre) return null;
  return {
    cle: `tmdb:${type}:${x.id}`,
    source: "tmdb",
    type,
    titre,
    sousTitre: null,
    annee: annee(type === "film" ? x.release_date : x.first_air_date),
    image: affiche(x.poster_path),
    url: `https://www.themoviedb.org/${type === "film" ? "movie" : "tv"}/${x.id}`,
    aUnExtrait: false,
  };
}

const entetes = () => ({ Authorization: `Bearer ${process.env.TMDB_JETON}` });

export const tmdb: Source = {
  nom: "tmdb",
  libelle: "TMDB",
  site: "https://www.themoviedb.org",
  mention: "This product uses the TMDB API but is not endorsed or certified by TMDB.",
  types: ["film", "serie"],
  formeId: /^\d{1,10}$/,
  actif: () => Boolean(process.env.TMDB_JETON),
  async chercher(type, recherche, limite) {
    if (type !== "film" && type !== "serie") return [];
    const r = await lireJson<{ results?: Resultat[] }>(
      "tmdb",
      `${API}/search/${type === "film" ? "movie" : "tv"}?query=${encodeURIComponent(recherche)}&language=fr-FR&include_adult=false`,
      { headers: entetes() },
    );
    return (r.results ?? []).flatMap((x) => ficheTmdb(type, x) ?? []).slice(0, limite);
  },
  async parId(type, id) {
    if (type !== "film" && type !== "serie") return null;
    const r = await lireJson<Resultat>("tmdb", `${API}/${type === "film" ? "movie" : "tv"}/${id}?language=fr-FR`, { headers: entetes() });
    return ficheTmdb(type, r);
  },
};

/** Le numéro IMDb d'un film ou d'une série (« tt1375666 »), pour l'ouvrir dans Stremio ; null si TMDB ne le connaît pas. */
export async function numeroImdb(type: "film" | "serie", id: string): Promise<string | null> {
  if (!tmdb.actif() || !tmdb.formeId.test(id)) return null;
  const r = await lireJson<{ imdb_id?: string | null }>("tmdb", `${API}/${type === "film" ? "movie" : "tv"}/${id}/external_ids`, { headers: entetes() });
  return typeof r.imdb_id === "string" && /^tt\d{5,10}$/.test(r.imdb_id) ? r.imdb_id : null;
}

type VideoTmdb = { key?: string; site?: string; type?: string; official?: boolean; iso_639_1?: string };

/** Les bandes-annonces d'abord, puis les teasers ; en français, puis dans une autre langue ; les officielles avant les autres. */
export function trierVideosTmdb(videos: VideoTmdb[]): string[] {
  const rang = (v: VideoTmdb) => (v.type === "Trailer" ? 0 : 4) + (v.iso_639_1 === "fr" ? 0 : 2) + (v.official ? 0 : 1);
  return videos
    .filter((v) => v.site === "YouTube" && v.key && (v.type === "Trailer" || v.type === "Teaser"))
    .sort((a, b) => rang(a) - rang(b))
    .map((v) => v.key as string);
}

/** Les bandes-annonces d'un film ou d'une série (identifiants YouTube), la meilleure d'abord. */
export async function annoncesTmdb(type: "film" | "serie", id: string): Promise<string[]> {
  if (!tmdb.actif() || !tmdb.formeId.test(id)) return [];
  const r = await lireJson<{ results?: VideoTmdb[] }>("tmdb", `${API}/${type === "film" ? "movie" : "tv"}/${id}/videos?language=fr-FR&include_video_language=fr,en,null`, { headers: entetes() });
  return trierVideosTmdb(r.results ?? []);
}
