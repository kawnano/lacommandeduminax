/** Catalogue d'œuvres (B5) : lecture des réponses des catalogues, recherche, images relayées, entrée en base. */
import { randomBytes } from "node:crypto";
import { existsSync, mkdtempSync, readdirSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import sharp from "sharp";
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { viderQuotas, reserver } from "@/server/catalogue/http";
import { adresseAcceptee, imageCatalogue } from "@/server/catalogue/adresses";
import { imageAServir, HAUT, RYTHME_WIKIMEDIA } from "@/server/catalogue/images";
import * as catalogue from "@/server/catalogue/service";
import { ficheAnime, fichePerso } from "@/server/catalogue/sources/anilist";
import { ficheDeezer } from "@/server/catalogue/sources/deezer";
import { ficheLivre } from "@/server/catalogue/sources/openlibrary";
import { ficheSteam, jaquetteSteam } from "@/server/catalogue/sources/steam";
import { ficheTmdb } from "@/server/catalogue/sources/tmdb";
import { decoderEntites, ficheYoutube, lireLienYoutube } from "@/server/catalogue/sources/youtube";
import type { Fiche } from "@/server/catalogue/types";
import { avecBase } from "./outils-base";

vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }), headers: async () => new Headers() }));

const dossier = mkdtempSync(path.join(tmpdir(), "catalogue-"));
const dossierAvant = process.env.DOSSIER_FICHIERS;
beforeAll(() => {
  process.env.CATALOGUE_EXTERNE = "oui";
  process.env.DOSSIER_FICHIERS = dossier;
});
afterEach(() => {
  vi.unstubAllGlobals();
  catalogue.viderCache();
  viderQuotas();
});
afterAll(() => {
  process.env.CATALOGUE_EXTERNE = "non";
  delete process.env.TMDB_JETON;
  delete process.env.YOUTUBE_CLE;
  if (dossierAvant === undefined) delete process.env.DOSSIER_FICHIERS;
  else process.env.DOSSIER_FICHIERS = dossierAvant;
  rmSync(dossier, { recursive: true, force: true });
});

const json = (corps: unknown) => new Response(JSON.stringify(corps), { headers: { "Content-Type": "application/json" } });

/** Remplace fetch : chaque appel est noté, la réponse dépend de l'adresse. */
function simulerFetch(repondre: (url: string, init?: RequestInit) => Response | Promise<Response>) {
  const appels: string[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (entree: string | URL, init?: RequestInit) => {
      const url = entree.toString();
      appels.push(url);
      return repondre(url, init);
    }),
  );
  return appels;
}

const DEEZER_ALBUMS = {
  data: [
    { id: 302127, title: "Discovery", link: "https://www.deezer.com/album/302127", cover_big: "https://cdn-images.dzcdn.net/images/cover/abc/500x500-000000-80-0-0.jpg", artist: { name: "Daft Punk" } },
    { id: "pas-un-nombre", title: "Ignoré" },
  ],
};

describe("lire les réponses des catalogues", () => {
  it("Deezer : artistes, albums, titres", () => {
    expect(ficheDeezer("album", DEEZER_ALBUMS.data[0] as never)).toEqual({
      cle: "deezer:album:302127",
      source: "deezer",
      type: "album",
      titre: "Discovery",
      sousTitre: "Daft Punk",
      annee: null,
      image: "https://cdn-images.dzcdn.net/images/cover/abc/500x500-000000-80-0-0.jpg",
      url: "https://www.deezer.com/album/302127",
      aUnExtrait: true,
    });
    const titre = ficheDeezer("son", { id: 3135556, title: "Harder", artist: { name: "Daft Punk" }, album: { cover_big: "https://cdn-images.dzcdn.net/x.jpg" }, preview: "https://cdnt-preview.dzcdn.net/a.mp3", release_date: "2001-03-12" });
    expect(titre).toMatchObject({ cle: "deezer:son:3135556", annee: "2001", aUnExtrait: true, image: "https://cdn-images.dzcdn.net/x.jpg" });
    expect(ficheDeezer("artiste", { id: 27, name: "Daft Punk", picture_big: "http://pas-https.example/x.jpg" })).toMatchObject({ cle: "deezer:artiste:27", image: null });
    expect(ficheDeezer("album", { id: 1, title: "  " })).toBeNull();
  });

  it("AniList : animes (titre anglais d'abord) et personnages", () => {
    expect(ficheAnime({ id: 154587, title: { english: "Frieren: Beyond Journey's End", romaji: "Sousou no Frieren" }, startDate: { year: 2023 }, coverImage: { large: "https://s4.anilist.co/file/a.jpg" }, siteUrl: "https://anilist.co/anime/154587" })).toMatchObject({
      cle: "anilist:anime:154587",
      titre: "Frieren: Beyond Journey's End",
      annee: "2023",
    });
    expect(ficheAnime({ id: 2, title: { english: null, romaji: "Monster" } })).toMatchObject({ titre: "Monster", image: null });
    expect(fichePerso({ id: 176754, name: { full: "Frieren" }, image: { large: "https://s4.anilist.co/file/p.jpg" }, media: { nodes: [{ title: { romaji: "Sousou no Frieren" } }] } })).toMatchObject({
      cle: "anilist:personnage:176754",
      type: "personnage",
      sousTitre: "Sousou no Frieren",
    });
  });

  it("Steam : la jaquette verticale, rangée à côté de l'image connue", () => {
    expect(jaquetteSteam(1245620, "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1245620/capsule_231x87.jpg?t=1")).toBe(
      "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1245620/library_600x900.jpg",
    );
    expect(jaquetteSteam(10, undefined)).toBe("https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/10/library_600x900.jpg");
    expect(ficheSteam({ id: 1245620, name: "ELDEN RING", type: "app" })).toMatchObject({ cle: "steam:jeu:1245620", url: "https://store.steampowered.com/app/1245620" });
    expect(ficheSteam({ id: 5, name: "Un pack", type: "sub" })).toBeNull();
  });

  it("Open Library et TMDB", () => {
    expect(ficheLivre({ key: "/works/OL893415W", title: "Dune", author_name: ["Frank Herbert"], first_publish_year: 1965, cover_i: 11481354 })).toMatchObject({
      cle: "openlibrary:livre:OL893415W",
      sousTitre: "Frank Herbert",
      annee: "1965",
      image: "https://covers.openlibrary.org/b/id/11481354-M.jpg",
    });
    expect(ficheLivre({ key: "/books/OL1M", title: "Une édition" })).toBeNull();
    expect(ficheTmdb("film", { id: 693134, title: "Dune : Deuxième partie", release_date: "2024-02-27", poster_path: "/abc.jpg" })).toMatchObject({
      cle: "tmdb:film:693134",
      annee: "2024",
      image: "https://image.tmdb.org/t/p/w342/abc.jpg",
    });
    expect(ficheTmdb("serie", { id: 1, name: "X", poster_path: "/../../etc.jpg" })?.image).toBeNull();
  });
});

describe("clés, types et correspondances", () => {
  it("seules les clés de catalogue exactes sont reconnues", () => {
    expect(catalogue.lireCle("deezer:album:302127")).toMatchObject({ type: "album", id: "302127" });
    expect(catalogue.lireCle("openlibrary:livre:OL893415W")).not.toBeNull();
    for (const cle of ["deezer:film:1", "deezer:album:12a", "steam:jeu:1/../2", "inconnu:jeu:1", "libre:dune", "manuel:film:dune", "openlibrary:livre:OL1M"]) {
      expect(catalogue.lireCle(cle)).toBeNull();
    }
  });

  it("les types cherchés suivent la question", () => {
    expect(catalogue.typesPourQuestion("ecran")).toEqual(["serie", "anime"]);
    expect(catalogue.typesPourQuestion("membre")).toEqual([]);
    expect(catalogue.typesPourQuestion("libre")).toEqual(["video", "chaine"]);
    expect(catalogue.typesPourQuestion("tout")).toContain("jeu");
    expect(catalogue.sourcePourType("film")).toBeNull(); // TMDB éteint sans jeton
    process.env.TMDB_JETON = "jeton";
    expect(catalogue.sourcePourType("film")?.nom).toBe("tmdb");
    delete process.env.TMDB_JETON;
    process.env.CATALOGUE_EXTERNE = "non";
    expect(catalogue.sourcePourType("album")).toBeNull();
    process.env.CATALOGUE_EXTERNE = "oui";
  });

  it("retrouve la bonne fiche pour une suggestion de l'équipe", () => {
    const f = (titre: string, annee: string | null = null) => ({ titre, annee }) as Fiche;
    expect(catalogue.meilleureFiche("Dune", "1965", [f("Dune Messiah", "1969"), f("Dune", "2021"), f("Dune", "1965")])?.annee).toBe("1965");
    expect(catalogue.meilleureFiche("L’Odyssée", null, [f("L'odyssee")])?.titre).toBe("L'odyssee");
    expect(catalogue.meilleureFiche("Frieren S2", null, [f("Totally Different"), f("Frieren: Beyond Journey's End Season 2")])?.titre).toContain("Season 2");
    expect(catalogue.meilleureFiche("Monster", null, [f("Monster Hunter Stories 2 Wings of Ruin")])).not.toBeNull();
    expect(catalogue.meilleureFiche("Seven", null, [f("Les Sept Samouraïs")])).toBeNull();
  });

  it("le quota d'un catalogue bloque l'excès de requêtes", () => {
    const t = 1_000_000;
    for (let i = 0; i < 40; i++) expect(reserver("deezer", t)).toBe(true);
    expect(reserver("deezer", t)).toBe(false);
    expect(reserver("deezer", t + 5_001)).toBe(true);
  });
});

describe("recherche par notre serveur", () => {
  it("cherche le bon catalogue, garde la réponse en cache, n'envoie rien sur la personne", async () => {
    const appels = simulerFetch(() => json(DEEZER_ALBUMS));
    const r = await catalogue.chercher("album", "  daft   punk ");
    expect(r.resultats.map((c) => c.cle)).toEqual(["deezer:album:302127"]);
    const premier = r.resultats[0];
    expect(premier.genre === "oeuvre" && premier.oeuvre.affiche?.url).toBe(
      `/api/catalogue/image?u=${encodeURIComponent("https://cdn-images.dzcdn.net/images/cover/abc/500x500-000000-80-0-0.jpg")}`,
    );
    expect(r.sources).toEqual([{ nom: "Deezer", site: "https://www.deezer.com", mention: null }]);
    expect(appels).toEqual(["https://api.deezer.com/search/album?q=daft%20punk&limit=10"]);
    const init = vi.mocked(fetch).mock.calls[0][1]!;
    expect(init.credentials).toBe("omit");
    expect(Object.keys(init.headers as object).sort()).toEqual(["Accept", "User-Agent"]);

    await catalogue.chercher("album", "Daft Punk");
    expect(appels).toHaveLength(1);
  });

  it("entremêle les catalogues et ignore celui qui tombe en panne", async () => {
    simulerFetch((url) => {
      if (url.includes("deezer")) return json(DEEZER_ALBUMS);
      if (url.includes("steampowered")) return json({ items: [{ id: 1, name: "Jeu A", type: "app" }, { id: 2, name: "Jeu B", type: "app" }] });
      if (url.includes("anilist")) throw new TypeError("réseau coupé");
      return new Response("non", { status: 500 });
    });
    const r = await catalogue.chercher("tout", "abc");
    expect(r.resultats.map((c) => c.cle)).toEqual(["steam:jeu:1", "deezer:album:302127", "steam:jeu:2"]);
    expect(r.sources.map((s) => s.nom).sort()).toEqual(["Deezer", "Steam"]);
  });

  it("rien à chercher : moins de 2 caractères, membres, texte libre sans clé YouTube", async () => {
    const appels = simulerFetch(() => json({}));
    expect(await catalogue.chercher("album", "a")).toEqual({ resultats: [], sources: [] });
    expect(await catalogue.chercher("membre", "abc")).toEqual({ resultats: [], sources: [] });
    expect(await catalogue.chercher("libre", "abc")).toEqual({ resultats: [], sources: [] });
    expect(appels).toEqual([]);
  });
});

const YT_RECHERCHE = {
  items: [
    { id: { kind: "youtube#video", videoId: "dQw4w9WgXcQ" }, snippet: { title: "Never Gonna Give You Up &amp; co", channelTitle: "Rick Astley", publishedAt: "2009-10-25T06:57:33Z", thumbnails: { medium: { url: "https://i.ytimg.com/vi/dQw4w9WgXcQ/mqdefault.jpg" } } } },
    { id: { kind: "youtube#channel", channelId: "UCuAXFkgsw1L7xaCfnd5JJOw" }, snippet: { title: "Rick Astley", thumbnails: { high: { url: "https://yt3.ggpht.com/abc=s800-c-k" } } } },
    { id: { kind: "youtube#playlist", playlistId: "PL1" }, snippet: { title: "Ignorée" } },
  ],
};

describe("YouTube (vidéos et chaînes)", () => {
  afterEach(() => {
    delete process.env.YOUTUBE_CLE;
  });

  it("lit vidéos et chaînes, décode les titres, ignore le reste", () => {
    expect(decoderEntites("L&#39;été &amp; &quot;toi&quot; &#x263A;")).toBe(`L'été & "toi" \u263A`);
    expect(YT_RECHERCHE.items.map((x) => ficheYoutube(x)?.cle ?? null)).toEqual(["youtube:video:dQw4w9WgXcQ", "youtube:chaine:UCuAXFkgsw1L7xaCfnd5JJOw", null]);
    expect(ficheYoutube(YT_RECHERCHE.items[0])).toMatchObject({ titre: "Never Gonna Give You Up & co", sousTitre: "Rick Astley", annee: "2009", url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" });
    // Une chaîne se distingue d'une vidéo sur sa carte.
    expect(ficheYoutube(YT_RECHERCHE.items[1])).toMatchObject({ type: "chaine", sousTitre: "Chaîne" });
    expect(ficheYoutube({ id: "dQw4w9WgXcQ", snippet: { title: "Par identifiant" } })?.type).toBe("video");
    expect(ficheYoutube({ id: { kind: "youtube#video", videoId: "trop-court" }, snippet: { title: "x" } })).toBeNull();
  });

  it("reconnaît les liens collés", () => {
    expect(lireLienYoutube("https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=42s")).toEqual({ video: "dQw4w9WgXcQ" });
    expect(lireLienYoutube("youtu.be/dQw4w9WgXcQ?si=abc")).toEqual({ video: "dQw4w9WgXcQ" });
    expect(lireLienYoutube("https://youtube.com/shorts/dQw4w9WgXcQ")).toEqual({ video: "dQw4w9WgXcQ" });
    expect(lireLienYoutube("https://m.youtube.com/@squeezie")).toEqual({ pseudo: "@squeezie" });
    expect(lireLienYoutube("https://www.youtube.com/channel/UCuAXFkgsw1L7xaCfnd5JJOw")).toEqual({ chaine: "UCuAXFkgsw1L7xaCfnd5JJOw" });
    for (const t of ["squeezie", "https://evil.example/watch?v=dQw4w9WgXcQ", "https://youtube.com.evil.example/watch?v=dQw4w9WgXcQ", "https://youtube.com/watch?v=court"]) {
      expect(lireLienYoutube(t)).toBeNull();
    }
  });

  it("éteint sans clé ; avec la clé, une seule recherche pour vidéos et chaînes, clé dans un en-tête", async () => {
    expect(catalogue.sourcePourType("video")).toBeNull();
    process.env.YOUTUBE_CLE = "cle-secrete";
    const appels = simulerFetch(() => json(YT_RECHERCHE));
    const r = await catalogue.chercher("libre", "rick astley");
    expect(r.resultats.map((c) => c.cle)).toEqual(["youtube:video:dQw4w9WgXcQ", "youtube:chaine:UCuAXFkgsw1L7xaCfnd5JJOw"]);
    expect(r.sources).toEqual([{ nom: "YouTube", site: "https://www.youtube.com/t/terms", mention: null }]);
    expect(appels).toHaveLength(1);
    expect(appels[0]).toContain("https://www.googleapis.com/youtube/v3/search?");
    expect(appels[0]).toContain("type=video,channel");
    expect(appels[0]).not.toContain("cle-secrete");
    expect((vi.mocked(fetch).mock.calls[0][1]!.headers as Record<string, string>)["X-Goog-Api-Key"]).toBe("cle-secrete");
    expect(catalogue.lireCle("youtube:video:dQw4w9WgXcQ")).toMatchObject({ type: "video", id: "dQw4w9WgXcQ" });
    expect(catalogue.lireCle("youtube:chaine:UCuAXFkgsw1L7xaCfnd5JJOw")).not.toBeNull();
    expect(catalogue.lireCle("youtube:film:dQw4w9WgXcQ")).toBeNull();
  });

  it("un lien collé est lu par son identifiant (1 unité), pas par une recherche", async () => {
    process.env.YOUTUBE_CLE = "cle";
    const appels = simulerFetch(() => json({ items: [{ id: "dQw4w9WgXcQ", snippet: { title: "La vidéo", channelTitle: "Chaîne" } }] }));
    const r = await catalogue.chercher("libre", "https://youtu.be/dQw4w9WgXcQ");
    expect(r.resultats.map((c) => c.cle)).toEqual(["youtube:video:dQw4w9WgXcQ"]);
    expect(appels[0]).toContain("/youtube/v3/videos?part=snippet&id=dQw4w9WgXcQ");
  });

  it("les miniatures sont relayées telles quelles, jamais gardées", async () => {
    expect(adresseAcceptee("https://i.ytimg.com/vi/dQw4w9WgXcQ/mqdefault.jpg")).not.toBeNull();
    const octets = await sharp({ create: { width: 320, height: 180, channels: 3, background: "#c00" } }).jpeg().toBuffer();
    simulerFetch(() => new Response(new Uint8Array(octets), { headers: { "Content-Type": "image/jpeg" } }));
    const r = await imageAServir("https://i.ytimg.com/vi/dQw4w9WgXcQ/mqdefault.jpg");
    expect(r).toMatchObject({ mime: "image/jpeg", garder: false });
    expect(Buffer.from(r!.octets).equals(octets)).toBe(true);
  });
});

describe("images relayées par notre serveur", () => {
  const png = () => sharp({ create: { width: 800, height: 1200, channels: 3, background: "#c00" } }).png().toBuffer();
  const image = async () => new Response(new Uint8Array(await png()), { headers: { "Content-Type": "image/png" } });
  const fichiersCache = () => (existsSync(path.join(dossier, "catalogue")) ? readdirSync(path.join(dossier, "catalogue")) : []);

  it("Wikimedia : une photo à la fois, un second essai si elle est refusée, et on n'attend pas trop", async () => {
    Object.assign(RYTHME_WIKIMEDIA, { ecart: 60, attente: 100 });
    const octets = new Uint8Array(await png());
    const heures: number[] = [];
    simulerFetch(() => (heures.push(Date.now()) === 1 ? new Response(null, { status: 429 }) : new Response(octets, { headers: { "Content-Type": "image/png" } })));
    const u = (n: number) => `https://upload.wikimedia.org/wikipedia/commons/a/ab/Photo_${n}.png`;
    expect(await imageAServir(u(0))).toMatchObject({ mime: "image/webp", garder: true });
    expect(heures[1] - heures[0]).toBeGreaterThanOrEqual(55);
    const file = await Promise.all([1, 2, 3, 4, 5].map((n) => imageAServir(u(n))));
    expect(file.filter(Boolean).length).toBeLessThan(5);
    for (let i = 1; i < heures.length; i++) expect(heures[i] - heures[i - 1]).toBeGreaterThanOrEqual(45);
    expect((await sharp(file.find(Boolean)!.octets).metadata()).width).toBe(640);
    rmSync(path.join(dossier, "catalogue"), { recursive: true });
  });

  it("Wikimedia : d'une photo très haute, on garde le haut quand son adresse le demande", async () => {
    Object.assign(RYTHME_WIKIMEDIA, { ecart: 1, attente: 1000 });
    const tete = await sharp({ create: { width: 800, height: 300, channels: 3, background: "#f00" } }).png().toBuffer();
    const debout = await sharp({ create: { width: 800, height: 2400, channels: 3, background: "#00f" } }).composite([{ input: tete, left: 0, top: 0 }]).png().toBuffer();
    simulerFetch(() => new Response(new Uint8Array(debout), { headers: { "Content-Type": "image/png" } }));
    const u = "https://upload.wikimedia.org/wikipedia/commons/a/ab/Debout.png";
    const rougeEnHaut = async (adresse: string) => {
      const { data } = await sharp((await imageAServir(adresse))!.octets).extract({ left: 100, top: 5, width: 1, height: 1 }).raw().toBuffer({ resolveWithObject: true });
      return data[0] > 200;
    };
    expect(await rougeEnHaut(u)).toBe(false);
    expect(await rougeEnHaut(u + HAUT)).toBe(true);
    rmSync(path.join(dossier, "catalogue"), { recursive: true });
  });

  it("n'accepte que les serveurs d'images connus, en https", () => {
    expect(adresseAcceptee("https://s4.anilist.co/file/a.jpg")).not.toBeNull();
    expect(adresseAcceptee("https://ia800505.us.archive.org/view/1.jpg")).not.toBeNull();
    for (const u of [
      "http://s4.anilist.co/a.jpg",
      "https://s4.anilist.co:8443/a.jpg",
      "https://user:pw@s4.anilist.co/a.jpg",
      "https://evil.example/a.jpg",
      "https://s4.anilist.co.evil.example/a.jpg",
      "https://127.0.0.1/a.jpg",
      "file:///etc/passwd",
      "pas une adresse",
    ]) {
      expect(adresseAcceptee(u)).toBeNull();
    }
    expect(imageCatalogue("https://evil.example/a.jpg")).toBeNull();
  });

  it("Deezer : relayée, jamais écrite sur le disque", async () => {
    simulerFetch(image);
    const r = await imageAServir("https://cdn-images.dzcdn.net/images/cover/abc/500x500.jpg");
    expect(r).toMatchObject({ mime: "image/png", garder: false });
    expect(fichiersCache()).toEqual([]);
  });

  it("les autres : réduites en WebP et gardées ; Steam essaie l'image suivante si la jaquette manque", async () => {
    const appels = simulerFetch(async (url) => (/library_600x900(_2x)?\.jpg$/.test(url) ? new Response(null, { status: 404 }) : image()));
    const u = "https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1/library_600x900.jpg";
    const r = await imageAServir(u);
    expect(r).toMatchObject({ mime: "image/webp", garder: true });
    const images = () => appels.filter((a) => a.includes("steamstatic"));
    expect(images().map((a) => a.split("/").pop())).toEqual(["library_600x900.jpg", "library_600x900_2x.jpg", "header.jpg"]);
    const meta = await sharp(Buffer.from(r!.octets)).metadata();
    expect(meta.format).toBe("webp");
    expect(meta.width).toBeLessThanOrEqual(500);
    expect(fichiersCache()).toHaveLength(1);
    await imageAServir(u);
    expect(images()).toHaveLength(3); // deuxième fois : lue sur notre disque
  });

  it("une même image n'est gardée qu'une fois, quoi qu'on ajoute à son adresse", async () => {
    const appels = simulerFetch(image);
    const u = "https://s4.anilist.co/file/une-seule-fois.jpg";
    const avant = fichiersCache().length;
    for (const suite of ["", "?n=1", "?n=2", "#x"]) expect(await imageAServir(u + suite)).toMatchObject({ garder: true });
    expect(appels).toHaveLength(1);
    expect(fichiersCache()).toHaveLength(avant + 1);
  });

  it("quand la place manque sur le disque, l'image est servie sans être gardée", async () => {
    simulerFetch(image);
    vi.stubEnv("FICHIERS_PLACE_MIN_MO", String(10 ** 9));
    const avant = fichiersCache().length;
    expect(await imageAServir("https://s4.anilist.co/file/plus-de-place.jpg")).toMatchObject({ mime: "image/webp" });
    expect(fichiersCache()).toHaveLength(avant);
    vi.stubEnv("FICHIERS_PLACE_MIN_MO", "");
  });

  it("une image déjà chez nous ne compte pas dans la limite des nouvelles", async () => {
    simulerFetch(image);
    const u = "https://s4.anilist.co/file/deja-la.jpg";
    const refuser = vi.fn(() => false);
    expect(await imageAServir(u, refuser)).toBeNull();
    expect(await imageAServir(u)).not.toBeNull();
    expect(await imageAServir(u, refuser)).not.toBeNull();
    expect(refuser).toHaveBeenCalledTimes(1);
  });

  it("Steam : la jaquette des jeux récents est prise à l'adresse donnée par le magasin, jamais la vignette", async () => {
    vi.stubEnv("CATALOGUE_EXTERNE", "oui");
    const appels = simulerFetch(async (url) => {
      if (url.includes("api.steampowered.com")) {
        const assets = { asset_url_format: "steam/apps/1145350/abc123/${FILENAME}?t=1", library_capsule: "library_600x900.jpg", library_capsule_2x: "library_600x900_2x.jpg", header: "header.jpg" };
        return new Response(JSON.stringify({ response: { store_items: [{ assets }] } }), { headers: { "Content-Type": "application/json" } });
      }
      return url.includes("/abc123/library_600x900_2x.jpg") ? image() : new Response(null, { status: 404 });
    });
    const r = await imageAServir("https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1145350/library_600x900.jpg");
    expect(r).toMatchObject({ mime: "image/webp" });
    expect(appels[1]).toBe("https://shared.akamai.steamstatic.com/store_item_assets/steam/apps/1145350/abc123/library_600x900_2x.jpg");
    expect(appels.some((a) => a.includes("capsule_231x87"))).toBe(false);
    vi.unstubAllEnvs();
  });

  it("refuse une redirection vers un serveur inconnu et ce qui n'est pas une image", async () => {
    simulerFetch((url) =>
      url.includes("covers.openlibrary.org")
        ? new Response(null, { status: 302, headers: { Location: "https://evil.example/x.jpg" } })
        : new Response("<html>", { headers: { "Content-Type": "text/html" } }),
    );
    expect(await imageAServir("https://covers.openlibrary.org/b/id/1-M.jpg")).toBeNull();
    expect(await imageAServir("https://s4.anilist.co/file/page.jpg")).toBeNull();
    expect(await imageAServir("https://evil.example/x.jpg")).toBeNull();
  });
});

describe.skipIf(!avecBase)("entrée dans notre catalogue (base réelle)", async () => {
  const { eq, inArray } = await import("drizzle-orm");
  const schema = await import("../../../db/schema");
  const { db, fermerBase } = await import("@/server/db");
  const { resoudreCandidats } = await import("@/server/reponses/candidats");
  const { idCommunaute } = await import("@/server/communaute");
  const s = randomBytes(3).toString("hex");
  const cles: string[] = [];

  afterAll(async () => {
    if (cles.length) await db().delete(schema.oeuvre).where(inArray(schema.oeuvre.cle, cles));
    await fermerBase();
  });

  it("un résultat de recherche choisi entre dans la table oeuvre, avec son image", async () => {
    const id = 900000000 + Math.floor(Math.random() * 1e6);
    simulerFetch(() => json({ data: [{ id, title: `Album ${s}`, cover_big: "https://cdn-images.dzcdn.net/i.jpg", artist: { name: "Artiste" } }] }));
    const [trouve] = (await catalogue.chercher("album", `album ${s}`)).resultats;
    cles.push(trouve.cle);
    const candidats = await resoudreCandidats([{ cle: trouve.cle, titre: "titre envoyé par le navigateur, ignoré" }], await idCommunaute());
    expect(candidats?.[0]).toMatchObject({ genre: "oeuvre", oeuvre: { titre: `Album ${s}`, sousTitre: "Artiste", affiche: { url: expect.stringContaining("/api/catalogue/image?u=") } } });
    const [ligne] = await db().select().from(schema.oeuvre).where(eq(schema.oeuvre.cle, trouve.cle));
    expect(ligne).toMatchObject({ source: "deezer", type: "album", image: "https://cdn-images.dzcdn.net/i.jpg" });
  });

  it("hors du cache, l'œuvre est relue chez le catalogue ; introuvable, le choix est refusé", async () => {
    const id = 800000000 + Math.floor(Math.random() * 1e6);
    simulerFetch((url) => (url.endsWith(`/album/${id}`) ? json({ id, title: `Relu ${s}`, cover_big: null, artist: { name: "A" } }) : json({ error: { code: 800 } })));
    cles.push(`deezer:album:${id}`);
    expect((await resoudreCandidats([{ cle: `deezer:album:${id}` }], await idCommunaute()))?.[0]).toMatchObject({ oeuvre: { titre: `Relu ${s}`, affiche: null } });
    expect(await resoudreCandidats([{ cle: `deezer:album:${id + 1}` }], await idCommunaute())).toBeNull();
  });

  it("une suggestion de l'équipe reçoit son image une seule fois", async () => {
    const cle = `manuel:livre:test-${s}`;
    cles.push(cle);
    const [o] = await db().insert(schema.oeuvre).values({ cle, type: "livre", titre: `Livre ${s}`, source: "manuel" }).returning();
    const appels = simulerFetch(() => json({ docs: [{ key: "/works/OL1W", title: `Livre ${s}`, cover_i: 42 }] }));
    await catalogue.completerImages([o]);
    expect(o.image).toBe("https://covers.openlibrary.org/b/id/42-M.jpg");
    const [relue] = await db().select().from(schema.oeuvre).where(eq(schema.oeuvre.cle, cle));
    expect(relue.chercheLe).not.toBeNull();
    await catalogue.completerImages([relue]);
    expect(appels).toHaveLength(1);
  });
  it("YouTube : choisie, la vidéo entre en base ; relue après 25 jours, supprimée elle perd sa miniature", async () => {
    process.env.YOUTUBE_CLE = "cle";
    const id = `T${s}abcdefg`.slice(0, 11).padEnd(11, "x");
    const cle = `youtube:video:${id}`;
    cles.push(cle);
    simulerFetch(() => json({ items: [{ id, snippet: { title: `Vidéo ${s}`, channelTitle: "Chaîne", thumbnails: { medium: { url: `https://i.ytimg.com/vi/${id}/mqdefault.jpg` } } } }] }));
    expect((await resoudreCandidats([{ cle }], await idCommunaute()))?.[0]).toMatchObject({ oeuvre: { type: "video", titre: `Vidéo ${s}` } });
    // Lue il y a 26 jours, puis disparue de YouTube.
    await db().update(schema.oeuvre).set({ chercheLe: new Date(Date.now() - 26 * 864e5) }).where(eq(schema.oeuvre.cle, cle));
    const appels = simulerFetch(() => json({ items: [] }));
    const [ligne] = await db().select().from(schema.oeuvre).where(eq(schema.oeuvre.cle, cle));
    await catalogue.rafraichirYoutube([ligne]);
    expect(appels[0]).toContain(`/youtube/v3/videos?part=snippet&id=${id}`);
    const [relue] = await db().select().from(schema.oeuvre).where(eq(schema.oeuvre.cle, cle));
    expect(relue.image).toBeNull();
    expect(Date.now() - relue.chercheLe!.getTime()).toBeLessThan(60_000);
    await catalogue.rafraichirYoutube([relue]);
    expect(appels).toHaveLength(1); // relue récemment : rien à refaire
    delete process.env.YOUTUBE_CLE;
  });
});
