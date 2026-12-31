import "server-only";
import type { IdMesure } from "@/lib/plus-ou-moins";
import { adresse, lireJson, texte } from "../catalogue/http";
import { decoderEntites } from "../catalogue/sources/youtube";
import { steam } from "../catalogue/sources/steam";
import type { IdPaquet } from "./contenu";

/**
 * Ce que TMDB (films, séries, animés, acteurs), Deezer (artistes, morceaux, albums), YouTube (chaînes) et Steam (jaquettes) savent,
 * lu pour la réserve de cartes. Un appel par œuvre, cinquante chaînes à la fois. Une valeur vide ou douteuse n'est pas gardée : la question ne sera pas posée.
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
  last_air_date?: string | null;
  original_language?: string;
  genres?: { id?: number }[];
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

/** Une série encore en cours n'a pas d'année de fin. */
const SERIE_FINIE = new Set(["Ended", "Canceled"]);

const ANIMATION = 16;
const estAnime = (x: DetailTmdb) => x.original_language === "ja" && Boolean(x.genres?.some((g) => g.id === ANIMATION));

/** Un animé japonais a son paquet à lui : parmi les séries, il reviendrait deux fois. */
export function serieLue(x: DetailTmdb, type: "serie" | "anime" = "serie"): Lue | null {
  const nom = lisible(x.name);
  if (typeof x.id !== "number" || !nom || estAnime(x) !== (type === "anime")) return null;
  return {
    id: `tmdb-${type}-${x.id}`,
    paquet: type === "anime" ? "animes" : "series",
    nom,
    sous: null,
    image: affiche(x.poster_path),
    valeurs: connues({ episodes: positif(x.number_of_episodes), saisons: positif(x.number_of_seasons), note: noteSur10(x.vote_average), debut: anneeDe(x.first_air_date), finSerie: SERIE_FINIE.has(x.status ?? "") ? anneeDe(x.last_air_date) : undefined }),
    notoriete: Math.round(x.vote_count ?? 0),
  };
}

/** En dessous, presque personne ne connaît l'œuvre. Les œuvres françaises reçoivent moins de votes sur TMDB. */
const VOTES_MIN = 300;
const VOTES_MIN_FRANCAIS = 100;

type TypeTmdb = "film" | "serie" | "anime";
/** Une page de la liste des œuvres les plus notées ; `francais` : seulement celles tournées en français. */
export async function listeTmdb(type: TypeTmdb, page: number, francais = false): Promise<string[]> {
  const q = new URLSearchParams({ sort_by: "vote_count.desc", language: "fr-FR", include_adult: "false", page: String(page), "vote_count.gte": String(francais || type !== "film" ? VOTES_MIN_FRANCAIS : VOTES_MIN) });
  if (francais) q.set("with_original_language", "fr");
  // Pas les journaux télévisés ni les plateaux de discussion : des milliers d'épisodes que personne ne compte.
  if (type === "serie") q.set("without_genres", "10763,10767");
  if (type === "anime") {
    q.set("with_original_language", "ja");
    q.set("with_genres", String(ANIMATION));
  }
  const r = await lireJson<{ results?: { id?: number }[] }>("tmdb", `${TMDB}/discover/${type === "film" ? "movie" : "tv"}?${q}`, { headers: entetes() });
  return (r.results ?? []).flatMap((x) => (typeof x.id === "number" ? `tmdb-${type}-${x.id}` : []));
}

export async function lireTmdb(type: TypeTmdb, id: string): Promise<Lue | null> {
  const x = await lireJson<DetailTmdb>("tmdb", `${TMDB}/${type === "film" ? "movie" : "tv"}/${id.split("-")[2]}?language=fr-FR`, { headers: entetes() });
  return type === "film" ? filmLu(x) : serieLue(x, type);
}

/** Les premiers noms au générique d'un film : ceux dont on se souvient. */
const TETES_D_AFFICHE = 5;
export async function acteursDuFilm(film: string): Promise<string[]> {
  const r = await lireJson<{ cast?: { id?: number; order?: number }[] }>("tmdb", `${TMDB}/movie/${film.split("-")[2]}/credits?language=fr-FR`, { headers: entetes() });
  return (r.cast ?? []).filter((x) => typeof x.id === "number" && (x.order ?? 99) < TETES_D_AFFICHE).map((x) => `tmdb-acteur-${x.id}`);
}

type RoleTmdb = { id?: number; character?: string; release_date?: string; vote_average?: number; vote_count?: number };
type PersonneTmdb = { id?: number; name?: string; birthday?: string | null; profile_path?: string | null; movie_credits?: { cast?: RoleTmdb[] } };
/** Un film que presque personne n'a noté n'est souvent ni sorti, ni un vrai rôle. */
const VOTES_MIN_ROLE = 10;
const VOTES_MIN_NOTE = 200;
const FILMS_MIN = 5;
/** Un film où la personne se joue elle-même : documentaire, bonus, captation. */
const SOI_MEME = /\b(self|himself|herself|lui-même|elle-même|archive footage|uncredited)\b/i;

export function acteurLu(x: PersonneTmdb): Lue | null {
  const nom = lisible(x.name);
  const vus = new Set<number>();
  const roles = (x.movie_credits?.cast ?? []).filter((r) => r.id && !vus.has(r.id) && vus.add(r.id) && anneeDe(r.release_date) && (r.vote_count ?? 0) >= VOTES_MIN_ROLE && !SOI_MEME.test(r.character ?? ""));
  if (typeof x.id !== "number" || !nom || roles.length < FILMS_MIN) return null;
  const notes = roles.filter((r) => (r.vote_count ?? 0) >= VOTES_MIN_NOTE).map((r) => r.vote_average ?? 0);
  return {
    id: `tmdb-acteur-${x.id}`,
    paquet: "acteurs",
    nom,
    sous: null,
    image: affiche(x.profile_path),
    valeurs: connues({
      naissance: anneeDe(x.birthday),
      premierFilm: Math.min(...roles.map((r) => anneeDe(r.release_date)!)),
      filmsTournes: roles.length,
      noteFilms: notes.length >= FILMS_MIN ? noteSur10(notes.reduce((n, v) => n + v, 0) / notes.length) : undefined,
    }),
    // Les votes de ses dix films les plus vus : ce qui fait qu'on connaît son visage.
    notoriete: roles.map((r) => r.vote_count ?? 0).sort((a, b) => b - a).slice(0, 10).reduce((n, v) => n + v, 0),
  };
}

export async function lireActeur(id: string): Promise<Lue | null> {
  return acteurLu(await lireJson<PersonneTmdb>("tmdb", `${TMDB}/person/${id.split("-")[2]}?language=fr-FR&append_to_response=movie_credits`, { headers: entetes() }));
}

// ——— YouTube ———

type ChaineYoutube = {
  id?: string;
  snippet?: { title?: string; publishedAt?: string; thumbnails?: { high?: { url?: string }; medium?: { url?: string } } };
  statistics?: { subscriberCount?: string; hiddenSubscriberCount?: boolean; viewCount?: string; videoCount?: string };
};
/** En millions, avec trois chiffres sous le million. */
const enMillions = (n: number | undefined) => n && (n >= 1_000_000 ? Math.round(n / 100_000) / 10 : Math.round(n / 1000) / 1000);
const compte = (v: unknown) => (typeof v === "string" && /^\d+$/.test(v) ? positif(Number(v)) : undefined);

export function chaineLue(x: ChaineYoutube): Lue | null {
  const nom = lisible(decoderEntites(x.snippet?.title ?? ""));
  const abonnes = x.statistics?.hiddenSubscriberCount ? undefined : compte(x.statistics?.subscriberCount);
  if (!x.id || !nom || !abonnes) return null;
  return {
    id: `youtube-chaine-${x.id}`,
    paquet: "youtubeurs",
    nom,
    sous: null,
    image: adresse(x.snippet?.thumbnails?.high?.url ?? x.snippet?.thumbnails?.medium?.url),
    valeurs: connues({ abonnes: enMillions(abonnes), vuesYoutube: enMillions(compte(x.statistics?.viewCount)), videos: compte(x.statistics?.videoCount), chaine: anneeDe(x.snippet?.publishedAt) }),
    notoriete: abonnes,
  };
}

/** Cinquante chaînes au plus par appel : une seule unité du quota de YouTube. */
export async function lireChaines(ids: readonly string[]): Promise<Lue[]> {
  const r = await lireJson<{ items?: ChaineYoutube[] }>("youtube", `https://www.googleapis.com/youtube/v3/channels?part=snippet,statistics&maxResults=50&id=${ids.join(",")}`, { headers: { "X-Goog-Api-Key": process.env.YOUTUBE_CLE ?? "" } });
  return (r.items ?? []).flatMap((x) => chaineLue(x) ?? []);
}

// ——— Steam ———

/** Le même jeu, à la ponctuation, aux accents et à la date entre parenthèses près. */
const titreNu = (t: string) => t.replace(/\(.*?\)|[™®©]/g, "").normalize("NFD").replace(/[^a-z0-9]/gi, "").toLowerCase();
/** La jaquette d'un jeu, seulement si Steam connaît exactement ce nom ; null sinon (jeux Nintendo, vieux jeux). */
export async function jaquette(nom: string): Promise<string | null> {
  const lus = await steam.chercher("jeu", nom.replace(/\(.*?\)/g, "").trim(), 5);
  return lus.find((f) => titreNu(f.titre) === titreNu(nom))?.image ?? null;
}

// ——— Deezer ———

const DEEZER = "https://api.deezer.com";
/** Un artiste que tout le monde connaît, un morceau qu'on écoute encore. */
const FANS_MIN = 300_000;
/** Choisi par nous : connu ici même s'il est moins suivi (vieux rap français, variété). */
const FANS_MIN_CHOISI = 100_000;
const ECOUTES_MIN = 500_000;
/** Un voisin d'un artiste connu doit être plus suivi que lui pour qu'on le connaisse ici. */
const FANS_MIN_VOISIN = 500_000;
const FANS_MIN_ALBUM = 20_000;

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

export function artisteLu(x: ArtisteDeezer, fansMin = FANS_MIN): Lue | null {
  const nom = lisible(x.name);
  const fans = positif(x.nb_fan);
  if (typeof x.id !== "number" || !nom || !fans || fans < fansMin) return null;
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
    valeurs: connues({ popularite: positif(x.rank && Math.min(100, Math.round(x.rank / 10_000))), dureeTitre: duree, sortie: anneeSure(x), tempo: tempo && tempo >= 50 && tempo <= 220 ? Math.round(tempo) : undefined }),
    notoriete: Math.round(x.rank ?? 0),
  };
}

type AlbumDeezer = { id?: number; title?: string; cover_big?: string; duration?: number; nb_tracks?: number; fans?: number; release_date?: string; record_type?: string; artist?: ArtisteDeezer };

/** Un album d'origine : ni réédition, ni concert, ni compilation. `isrc` : le code de son premier morceau, pour vérifier l'année. */
export function albumLu(x: AlbumDeezer, isrc?: string): Lue | null {
  const nom = lisible(sansRemaster(x.title ?? ""));
  const artiste = lisible(x.artist?.name);
  const [duree, morceaux, fans] = [positif(x.duration), positif(x.nb_tracks), positif(x.fans)];
  if (typeof x.id !== "number" || !nom || !artiste || !duree || !morceaux || morceaux < 5 || !fans || !albumOriginal(x)) return null;
  return {
    id: `deezer-album-${x.id}`,
    paquet: "albums",
    nom,
    sous: artiste,
    image: adresse(x.cover_big),
    valeurs: connues({ dureeAlbum: Math.round(duree / 60), morceaux, fans: Math.round(fans / 1000) / 1000, sortie: anneeSure({ release_date: x.release_date, isrc, title: x.title }) }),
    notoriete: Math.round(fans),
  };
}
/** « Abbey Road (Remastered 2009) » : le même album, au même nombre de morceaux ; seule l'année trompe (anneeSure l'écarte). */
const sansRemaster = (titre: string) => titre.replace(/\s*(?:[([]|-\s)[^()[\]]*\bremaster(?:ed)?\b[^()[\]]*[)\]]?\s*$/i, "").trim();
function albumOriginal(x: AlbumDeezer): boolean {
  // Sans accents : « Édition » compte comme « edition ».
  const titre = sansRemaster(x.title ?? "").normalize("NFD").replace(/\p{M}/gu, "");
  return (x.record_type ?? "album") === "album" && !AUTRE_VERSION.test(titre) && !REEDITION.test(titre) && !/\b(edition|re-?edition|reissue|bonus|integrale|expanded|unplugged|anniversary)\b/i.test(titre);
}

/** Les artistes du classement du moment. (Les listes par genre de Deezer renvoient toutes ce même classement.) */
export async function artistesDuMoment(): Promise<string[]> {
  const r = await deezer<{ data?: ArtisteDeezer[] }>("/chart/0/artists?limit=100");
  return (r?.data ?? []).flatMap((x) => (typeof x.id === "number" ? `deezer-artiste-${x.id}` : []));
}
export async function lireArtiste(id: string): Promise<Lue | null> {
  const x = await deezer<ArtisteDeezer>(`/artist/${id.split("-")[2]}`);
  return x && artisteLu(x);
}

const nomNu = (v: string) => v.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}\p{N}$]/gu, "");
/** Un artiste par son nom exact, le plus suivi s'ils sont plusieurs à le porter. */
export async function chercherArtiste(nom: string): Promise<Lue | null> {
  const r = await deezer<{ data?: ArtisteDeezer[] }>(`/search/artist?q=${encodeURIComponent(nom)}&limit=10`);
  const exacts = (r?.data ?? []).filter((x) => nomNu(x.name ?? "") === nomNu(nom)).sort((a, b) => (b.nb_fan ?? 0) - (a.nb_fan ?? 0));
  return exacts.length ? artisteLu(exacts[0], FANS_MIN_CHOISI) : null;
}
/** Les artistes que Deezer rapproche de celui-ci, s'ils sont très suivis. */
export async function voisinsDe(id: string): Promise<Lue[]> {
  const r = await deezer<{ data?: ArtisteDeezer[] }>(`/artist/${id.split("-")[2]}/related?limit=100`);
  return (r?.data ?? []).flatMap((x) => ((x.nb_fan ?? 0) >= FANS_MIN_VOISIN ? (artisteLu(x) ?? []) : []));
}
/** Les morceaux les plus écoutés d'un artiste, une seule version de chacun. */
export async function titresDe(id: string, combien: number): Promise<string[]> {
  const r = await deezer<{ data?: TitreDeezer[] }>(`/artist/${id.split("-")[2]}/top?limit=${combien * 2}`);
  const vus = new Set<string>();
  return (Array.isArray(r?.data) ? r.data : [])
    .flatMap((x) => {
      const nom = nomNu((x.title ?? "").replace(SUITE, "") || (x.title ?? ""));
      if (typeof x.id !== "number" || (x.rank ?? 0) < ECOUTES_MIN || vus.has(nom)) return [];
      vus.add(nom);
      return `deezer-titre-${x.id}`;
    })
    .slice(0, combien);
}
export async function lireTitre(id: string): Promise<Lue | null> {
  const x = await deezer<TitreDeezer>(`/track/${id.split("-")[2]}`);
  return x && titreLu(x);
}
/** Les albums les plus suivis d'un artiste. */
export async function albumsDe(id: string, combien: number): Promise<string[]> {
  const r = await deezer<{ data?: AlbumDeezer[] }>(`/artist/${id.split("-")[2]}/albums?limit=100`);
  return (Array.isArray(r?.data) ? r.data : [])
    .filter((x) => typeof x.id === "number" && (x.fans ?? 0) >= FANS_MIN_ALBUM && albumOriginal(x))
    .sort((a, b) => (b.fans ?? 0) - (a.fans ?? 0))
    .filter((x, i, l) => l.findIndex((y) => nomNu(sansRemaster(y.title ?? "")) === nomNu(sansRemaster(x.title ?? ""))) === i)
    .slice(0, combien)
    .map((x) => `deezer-album-${x.id}`);
}
export async function lireAlbum(id: string): Promise<Lue | null> {
  const numero = id.split("-")[2];
  const x = await deezer<AlbumDeezer>(`/album/${numero}`);
  if (!x) return null;
  const morceaux = await deezer<{ data?: { isrc?: string }[] }>(`/album/${numero}/tracks?limit=1`);
  return albumLu(x, morceaux?.data?.[0]?.isrc);
}
