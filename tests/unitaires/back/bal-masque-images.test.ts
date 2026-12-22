/** Le bal masqué : l'image d'un carton, trouvée dans le bon catalogue. */
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { viderCache } from "@/server/catalogue/service";
import { imageDuCarton } from "@/server/salons/bal-masque/images";

const demandes: string[] = [];
let reponse: (url: string) => unknown = () => ({});
beforeEach(() => {
  demandes.length = 0;
  viderCache();
  vi.stubEnv("CATALOGUE_EXTERNE", "oui");
  vi.stubEnv("TMDB_JETON", "jeton-de-test");
  vi.stubGlobal("fetch", async (url: string) => {
    demandes.push(url);
    return Response.json(reponse(url));
  });
});
afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it("un film : la bonne année parmi les films du même nom, et une seule demande pour deux joueurs", async () => {
  reponse = () => ({
    results: [
      { id: 1, title: "Titanic", release_date: "1953-04-16", poster_path: "/vieux.jpg" },
      { id: 2, title: "Titanic", release_date: "1997-11-18", poster_path: "/bon.jpg" },
    ],
  });
  const images = await Promise.all([imageDuCarton("film-titanic"), imageDuCarton("film-titanic")]);
  expect(images).toEqual(Array(2).fill("https://image.tmdb.org/t/p/w342/bon.jpg"));
  expect(demandes).toHaveLength(1);
});

it("un titre plus long de la bonne année passe avant un autre film au titre exact", async () => {
  reponse = () => ({
    results: [
      { id: 1, title: "The Dark Knight : Le Chevalier noir", release_date: "2008-08-13", poster_path: "/bon.jpg" },
      { id: 2, title: "The Dark Knight", release_date: "2011-01-01", poster_path: "/autre.jpg" },
    ],
  });
  expect(await imageDuCarton("personnage-le-joker")).toBe("https://image.tmdb.org/t/p/w342/bon.jpg");
});

it("un personnage d'animé vient d'AniList, même si son nom y est écrit autrement", async () => {
  reponse = () => ({ data: { Page: { characters: [{ id: 127691, name: { full: "Gojou" }, image: { large: "https://s4.anilist.co/gojo.png" } }] } } });
  expect(await imageDuCarton("personnage-satoru-gojo")).toBe("https://s4.anilist.co/gojo.png");
});

it("un morceau : celui du bon artiste, pas une reprise", async () => {
  const titre = (id: number, name: string) => ({ id, title: "Wonderwall", artist: { name }, album: { cover_big: `https://cdn-images.dzcdn.net/${id}.jpg` } });
  reponse = () => ({ data: [titre(1, "Une chorale"), titre(2, "Oasis")] });
  expect(await imageDuCarton("morceau-wonderwall")).toBe("https://cdn-images.dzcdn.net/2.jpg");
});

it("une carte inconnue ne demande rien ; un catalogue muet laisse la carte sans image", async () => {
  expect(await imageDuCarton("film-inconnu")).toBeNull();
  expect(demandes).toHaveLength(0);
  reponse = () => ({ results: [] });
  expect(await imageDuCarton("film-gladiator")).toBeNull();
});
