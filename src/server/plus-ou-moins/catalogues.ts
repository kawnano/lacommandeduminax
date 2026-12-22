import "server-only";
import type { IdMesure } from "@/lib/plus-ou-moins";
import { adresse, lireJson, texte } from "../catalogue/http";
import type { IdPaquet } from "./contenu";

/**
 * Ce que TMDB (films, séries) et Deezer (artistes, morceaux) savent d'une œuvre, lu pour la réserve de cartes.
 * Un appel par œuvre. Une valeur vide ou douteuse n'est pas gardée : la question ne sera pas posée.
 */

export type Lue = {
  id: string;
  paquet: IdPaquet;
  nom: string;
  sous: string | null;
  image: string | null;
  valeurs: Partial<Record<IdMesure, number>>;
  /** Votes, fans ou écoutes : les plus connues sortent d'abord. */
  notoriete: number;
};

const positif = (v: unknown): number | undefined => (typeof v === "number" && Number.isFinite(v) && v > 0 ? v : undefined);
const anneeDe = (v: unknown): number | undefined => (typeof v === "string" && /^[12]\d{3}-/.test(v) ? Number(v.slice(0, 4)) : undefined);
/** Un nom qu'on peut lire : pas de titre resté dans un autre alphabet, ni interminable. */
function lisible(v: unknown): string | null {
  const t = texte(v, 200);
  return t && t.length <= 48 && !/[^\u0000-\u024f\u2010-\u2026\u20ac]/.test(t) ? t : null;
}
/** Sans les valeurs absentes. */
const connues = (v: Partial<Record<IdMesure, number | undefined>>): Lue["valeurs"] => Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined));

// ——— TMDB ———

const TMDB = "https://api.themoviedb.org/3";
const entetes = () => ({ Authorization: `Bearer ${process.env.TMDB_JETON}` });
const affiche = (chemin: unknown) => (typeof chemin === "string" && /^\/[\w-]+\.(jpg|png)$/.test(chemin) ? `https://image.tmdb.org/t/p/w500${chemin}` : null);
const millions = (v: unknown) => {
  const n = positif(v);
  // Sous le million, c'est presque toujours une erreur de saisie.
  return n && n >= 1_000_000 ? Math.round(n / 100_000) / 10 : undefined;
};
const noteSur10 = (v: unknown) => {
  const n = positif(v);
  return n && Math.round(n * 10) / 10;
};

type DetailTmdb = {
  id?: number;
  title?: string;
  name?: string;
  poster_path?: string | null;
  vote_average?: number;
  vote_count?: number;
  status?: string;
  release_date?: string;
  first_air_date?: string;
  runtime?: number;
  revenue?: number;
  budget?: number;
  number_of_episodes?: number;
  number_of_seasons?: number;
};

export function filmLu(x: DetailTmdb): Lue | null {
  const nom = lisible(x.title);
  if (typeof x.id !== "number" || !nom || (x.status && x.status !== "Released")) return null;
  return {
    id: `tmdb-film-${x.id}`,
    paquet: "films",
    nom,
    sous: null,
    image: affiche(x.poster_path),
    valeurs: connues({ recettes: millions(x.revenue), budget: millions(x.budget), duree: positif(x.runtime), note: noteSur10(x.vote_average), sortie: anneeDe(x.release_date) }),
    notoriete: Math.round(x.vote_count ?? 0),
  };
}

export function serieLue(x: DetailTmdb): Lue | null {
  const nom = lisible(x.name);
  if (typeof x.id !== "number" || !nom) return null;
  return {
    id: `tmdb-serie-${x.id}`,
    paquet: "series",
    nom,
    sous: null,
    image: affiche(x.poster_path),
    valeurs: connues({ episodes: positif(x.number_of_episodes), saisons: positif(x.number_of_seasons), note: noteSur10(x.vote_average), debut: anneeDe(x.first_air_date) }),
    notoriete: Math.round(x.vote_count ?? 0),
  };
}

/** Une page de la liste des œuvres les plus notées ; `francais` : seulement celles tournées en français. */
export async function listeTmdb(type: "film" | "serie", page: number, francais = false): Promise<string[]> {
  const q = new URLSearchParams({ sort_by: "vote_count.desc", language: "fr-FR", include_adult: "false", page: String(page) });
  if (francais) q.set("with_original_language", "fr");
  // Pas les journaux télévisés ni les plateaux de discussion : des milliers d'épisodes que personne ne compte.
  if (type === "serie") q.set("without_genres", "10763,10767");
  const r = await lireJson<{ results?: { id?: number }[] }>("tmdb", `${TMDB}/discover/${type === "film" ? "movie" : "tv"}?${q}`, { headers: entetes() });
  return (r.results ?? []).flatMap((x) => (typeof x.id === "number" ? `tmdb-${type}-${x.id}` : []));
}

export async function lireTmdb(type: "film" | "serie", id: string): Promise<Lue | null> {
  const x = await lireJson<DetailTmdb>("tmdb", `${TMDB}/${type === "film" ? "movie" : "tv"}/${id.split("-")[2]}?language=fr-FR`, { headers: entetes() });
  return type === "film" ? filmLu(x) : serieLue(x);
}

// ——— Deezer ———

const DEEZER = "https://api.deezer.com";
/** Pop, rap, rock, dance, R&B, alternative, électro, variété française, latino, reggae. */
const GENRES = [132, 116, 152, 113, 165, 85, 106, 52, 197, 144];
/** Un artiste que tout le monde connaît, un morceau qu'on écoute encore. */
const FANS_MIN = 300_000;
const ECOUTES_MIN = 500_000;

type ArtisteDeezer = { id?: number; name?: string; picture_big?: string; nb_fan?: number };
type TitreDeezer = {
  id?: number;
  title?: string;
  title_short?: string;
  title_version?: string;
  isrc?: string;
  duration?: number;
  rank?: number;
  release_date?: string;
  bpm?: number;
  artist?: ArtisteDeezer;
  album?: { title?: string; cover_big?: string; release_date?: string };
};

/** Deezer répond 200 même en cas d'erreur, avec un champ `error`. */
async function deezer<T>(chemin: string): Promise<T | null> {
  const r = await lireJson<T & { error?: unknown }>("deezer", `${DEEZER}${chemin}`);
  return r.error ? null : r;
}
const identifiants = (l: { id?: number }[] | undefined) => (Array.isArray(l) ? l : []).flatMap((x) => (typeof x.id === "number" ? `deezer-artiste-${x.id}` : []));

export function artisteLu(x: ArtisteDeezer): Lue | null {
  const nom = lisible(x.name);
  const fans = positif(x.nb_fan);
  if (typeof x.id !== "number" || !nom || !fans || fans < FANS_MIN) return null;
  return {
    id: `deezer-artiste-${x.id}`,
    paquet: "artistes",
    nom,
    sous: null,
    image: adresse(x.picture_big),
    valeurs: { fans: fans >= 1_000_000 ? Math.round(fans / 100_000) / 10 : Math.round(fans / 1000) / 1000 },
    notoriete: Math.round(fans),
  };
}

/** Un remix ou un concert n'a ni la durée ni la vitesse qu'on a en tête ; une réédition, si, mais pas l'année. */
const AUTRE_VERSION = /\b(live|remix|mix|karaoke|instrumental|acoustic|sped|slowed|demo|cover)\b/i;
const REEDITION = /\b(remaster(ed)?|deluxe|anniversary|best of|greatest|hits|collection|essential|anthology|soundtrack|version|edit)\b/i;
/** Ce qui suit le titre : « (feat. X) », « - Remastered 2011 ». */
const SUITE = /\s*(\s-\s.*|[([].*)$/;

/**
 * L'année d'un morceau, seulement quand elle est sûre : Deezer donne souvent celle d'une réédition. Le code d'enregistrement (ISRC)
 * porte aussi une année ; on ne pose la question que si les deux concordent et que le morceau est assez récent pour que ce code date de sa sortie.
 */
export function anneeSure(x: TitreDeezer): number | undefined {
  const sortie = anneeDe(x.release_date);
  const code = /^[A-Z]{2}[A-Z0-9]{3}(\d{2})\d{5}$/i.exec(x.isrc ?? "")?.[1];
  if (!sortie || sortie < 2002 || !code || REEDITION.test(`${x.title ?? ""} ${x.title_version ?? ""} ${x.album?.title ?? ""}`)) return undefined;
  return Math.abs(2000 + Number(code) - sortie) <= 1 ? sortie : undefined;
}

export function titreLu(x: TitreDeezer): Lue | null {
  const entier = texte(x.title ?? x.title_short, 200) ?? "";
  const nom = lisible(entier.replace(SUITE, "") || entier);
  const artiste = lisible(x.artist?.name);
  const duree = positif(x.duration);
  if (typeof x.id !== "number" || !nom || !artiste || !duree || AUTRE_VERSION.test(`${SUITE.exec(entier)?.[0] ?? ""} ${x.title_version ?? ""}`)) return null;
  const tempo = positif(x.bpm);
  return {
    id: `deezer-titre-${x.id}`,
    paquet: "titres",
    nom,
    sous: artiste,
    image: adresse(x.album?.cover_big),
    valeurs: connues({ dureeTitre: duree, sortie: anneeSure(x), tempo: tempo && tempo >= 50 && tempo <= 220 ? Math.round(tempo) : undefined }),
    notoriete: Math.round(x.rank ?? 0),
  };
}

/** Les listes où trouver des artistes connus : le classement du moment, puis chaque genre. */
export const LISTES_ARTISTES: readonly (() => Promise<string[]>)[] = [
  async () => identifiants((await deezer<{ data?: ArtisteDeezer[] }>("/chart/0/artists?limit=100"))?.data),
  ...GENRES.map((g) => async () => identifiants((await deezer<{ data?: ArtisteDeezer[] }>(`/genre/${g}/artists`))?.data)),
];
/** Un artiste par son nom : le plus suivi des premiers résultats. */
export async function chercherArtiste(nom: string): Promise<string[]> {
  const r = await deezer<{ data?: ArtisteDeezer[] }>(`/search/artist?q=${encodeURIComponent(nom)}&limit=5`);
  return identifiants([...(r?.data ?? [])].sort((a, b) => (b.nb_fan ?? 0) - (a.nb_fan ?? 0)).slice(0, 1));
}
export async function lireArtiste(id: string): Promise<Lue | null> {
  const x = await deezer<ArtisteDeezer>(`/artist/${id.split("-")[2]}`);
  return x && artisteLu(x);
}
/** Les morceaux les plus écoutés d'un artiste. */
export async function titresDe(id: string): Promise<string[]> {
  const r = await deezer<{ data?: TitreDeezer[] }>(`/artist/${id.split("-")[2]}/top?limit=5`);
  return (Array.isArray(r?.data) ? r.data : []).flatMap((x) => (typeof x.id === "number" && (x.rank ?? 0) >= ECOUTES_MIN ? `deezer-titre-${x.id}` : [])).slice(0, 3);
}
export async function lireTitre(id: string): Promise<Lue | null> {
  const x = await deezer<TitreDeezer>(`/track/${id.split("-")[2]}`);
  return x && titreLu(x);
}
