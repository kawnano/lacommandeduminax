import "server-only";
import type { TypeOeuvre } from "@/lib/types";
import { adresse, annee, lireJson, texte } from "../http";
import type { Fiche, Source } from "../types";

/**
 * AniList (animes et personnages) : API GraphQL publique, sans compte.
 * Conditions : usage non commercial gratuit, pas de collecte en masse ni de copie de leur base.
 */

const API = "https://graphql.anilist.co";

const CHAMPS_ANIME = "id siteUrl title { english romaji } startDate { year } coverImage { large }";
const CHAMPS_PERSO = "id siteUrl name { full } image { large } media(perPage: 1, sort: POPULARITY_DESC) { nodes { title { english romaji } } }";

type Titres = { english?: string | null; romaji?: string | null };
type Anime = { id?: number; siteUrl?: string; title?: Titres; startDate?: { year?: number | null }; coverImage?: { large?: string } };
type Perso = { id?: number; siteUrl?: string; name?: { full?: string }; image?: { large?: string }; media?: { nodes?: { title?: Titres }[] } };

const titreDe = (t?: Titres) => texte(t?.english) ?? texte(t?.romaji);

export function ficheAnime(x: Anime): Fiche | null {
  const titre = titreDe(x.title);
  if (typeof x.id !== "number" || !titre) return null;
  return { cle: `anilist:anime:${x.id}`, source: "anilist", type: "anime", titre, sousTitre: null, annee: annee(x.startDate?.year), image: adresse(x.coverImage?.large), url: adresse(x.siteUrl), aUnExtrait: false };
}

export function fichePerso(x: Perso): Fiche | null {
  const titre = texte(x.name?.full);
  if (typeof x.id !== "number" || !titre) return null;
  return {
    cle: `anilist:personnage:${x.id}`,
    source: "anilist",
    type: "personnage",
    titre,
    sousTitre: titreDe(x.media?.nodes?.[0]?.title),
    annee: null,
    image: adresse(x.image?.large),
    url: adresse(x.siteUrl),
    aUnExtrait: false,
  };
}

async function requete<T>(query: string, variables: Record<string, unknown>): Promise<T> {
  const r = await lireJson<{ data?: T }>("anilist", API, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, variables }),
  });
  return (r.data ?? {}) as T;
}

export const anilist: Source = {
  nom: "anilist",
  libelle: "AniList",
  site: "https://anilist.co",
  mention: null,
  types: ["anime", "personnage"],
  formeId: /^\d{1,10}$/,
  actif: () => true,
  async chercher(type: TypeOeuvre, recherche, limite) {
    if (type === "anime") {
      const d = await requete<{ Page?: { media?: Anime[] } }>(
        `query ($q: String, $n: Int) { Page(perPage: $n) { media(search: $q, type: ANIME, isAdult: false, sort: SEARCH_MATCH) { ${CHAMPS_ANIME} } } }`,
        { q: recherche, n: limite },
      );
      return (d.Page?.media ?? []).flatMap((x) => ficheAnime(x) ?? []);
    }
    if (type === "personnage") {
      const d = await requete<{ Page?: { characters?: Perso[] } }>(
        `query ($q: String, $n: Int) { Page(perPage: $n) { characters(search: $q, sort: SEARCH_MATCH) { ${CHAMPS_PERSO} } } }`,
        { q: recherche, n: limite },
      );
      return (d.Page?.characters ?? []).flatMap((x) => fichePerso(x) ?? []);
    }
    return [];
  },
  async parId(type, id) {
    if (type === "anime") {
      const d = await requete<{ Media?: Anime }>(`query ($id: Int) { Media(id: $id, type: ANIME) { ${CHAMPS_ANIME} } }`, { id: Number(id) });
      return d.Media ? ficheAnime(d.Media) : null;
    }
    if (type === "personnage") {
      const d = await requete<{ Character?: Perso }>(`query ($id: Int) { Character(id: $id) { ${CHAMPS_PERSO} } }`, { id: Number(id) });
      return d.Character ? fichePerso(d.Character) : null;
    }
    return null;
  },
};

/** La bande-annonce d'un animé, si AniList en connaît une chez YouTube. */
export async function annoncesAnilist(id: string): Promise<string[]> {
  const d = await requete<{ Media?: { trailer?: { id?: string; site?: string } | null } }>("query ($id: Int) { Media(id: $id, type: ANIME) { trailer { id site } } }", { id: Number(id) });
  const t = d.Media?.trailer;
  return t?.site === "youtube" && t.id ? [t.id.trim()] : [];
}
