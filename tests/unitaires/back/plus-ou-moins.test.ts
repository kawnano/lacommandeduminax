/** Plus ou moins : les règles et le tirage, la lecture des catalogues, la réserve et la partie sur une vraie base. */
import { randomBytes } from "node:crypto";
import { existsSync } from "node:fs";
import { afterAll, afterEach, describe, expect, it, vi } from "vitest";
import { mesure, MESURES, poidsDe, REGLES, SUJETS, type IdSujet } from "@/lib/plus-ou-moins";
import { dessiner } from "@/components/plus-ou-moins/dessins";
import { adresseAcceptee } from "@/server/catalogue/adresses";
import { acteurLu, albumLu, albumsDe, anneeSure, artisteLu, chercherArtiste, filmLu, jaquette, serieLue, titreLu, titresDe } from "@/server/plus-ou-moins/catalogues";
import { FIXES, idFixe, type IdPaquet, type Ligne } from "@/server/plus-ou-moins/contenu";
import { PHOTOS } from "@/server/plus-ou-moins/donnees/photos";
import { fermer, ouvrir, repondre } from "@/server/plus-ou-moins/parties";
import { adressePhoto, creditsPhotos, pageLicence } from "@/server/plus-ou-moins/photos";
import { compterCartes, lirePaquets, paquetReserve } from "@/server/plus-ou-moins/reserve";
import type { Paquets } from "@/server/plus-ou-moins/tirage";
import { avancer, cercle, commencer, ecartDe, jouables, reponseJuste, tourDTO } from "@/server/plus-ou-moins/tirage";
import { avecBase } from "./outils-base";

const cookie = vi.hoisted(() => ({ valeur: undefined as string | undefined }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => (cookie.valeur ? { value: cookie.valeur } : undefined), set: () => undefined }),
  headers: async () => new Headers(),
}));

/** Un hasard qui se rejoue. */
function alea(graine: number) {
  let x = graine;
  return () => {
    x = (x * 1664525 + 1013904223) % 4294967296;
    return x / 4294967296;
  };
}

describe("plus ou moins : les règles", () => {
  it("plus c'est serré, plus c'est lourd", () => {
    expect([3, 1.8, 1.5, 1.2, 1.06].map(poidsDe)).toEqual([10, 10, 20, 30, 40]);
  });

  it("écrit chaque valeur comme on la dit", () => {
    const ecrit = (id: Parameters<typeof mesure>[0], v: number) => mesure(id).ecrire(v).join(" ").trim().replace(/\s/g, " ");
    expect(ecrit("duree", 125)).toBe("2 h 05");
    expect(ecrit("dureeTitre", 187)).toBe("3:07 min");
    expect(ecrit("habitants", 1476.6)).toBe("1,48 milliard");
    expect(ecrit("habitants", 0.402)).toBe("402 mille");
    expect(ecrit("fans", 1.4)).toBe("1,4 million");
    expect(ecrit("saisons", 1)).toBe("1 saison");
    expect(ecrit("recettes", 1452)).toBe("1 452 M$");
  });

  it("pose une vraie question, sur une ligne au téléphone", () => {
    for (const [id, m] of Object.entries(MESURES)) {
      expect(m.question, id).toMatch(/\u00a0\?$/);
      expect(m.question.length, id).toBeLessThanOrEqual(30);
    }
  });

  it("commence par les plus connues, puis élargit", () => {
    expect(cercle(39, 0)).toBeGreaterThanOrEqual(39);
    expect(cercle(400, 0)).toBe(100);
    expect(cercle(400, 15)).toBe(400);
  });
});

describe("plus ou moins : le tirage", async () => {
  vi.stubEnv("NODE_ENV", "test");
  vi.stubEnv("DONNEES", "simulation");
  const paquets = await lirePaquets();
  vi.unstubAllEnvs();

  it.each(SUJETS.map((s) => s.id))("%s : cent réponses d'affilée, toujours jouables", (sujet: IdSujet) => {
    let plus = 0;
    let total = 0;
    for (let g = 1; g <= 4; g++) {
      const de = alea(g * 97);
      let t = commencer(paquets, sujet, de);
      for (let i = 0; i < 100; i++) {
        expect(t.a.id).not.toBe(t.b.id);
        expect(ecartDe(t.mesure, t.a, t.b)).toBeGreaterThanOrEqual(REGLES.ecartMin);
        plus += reponseJuste(t) === "plus" ? 1 : 0;
        total++;
        const suivant = avancer(t, de);
        // La question change à chaque carte ; un paquet seul à jouer n'a parfois qu'elle à poser.
        if (jouables(paquets, sujet).length > 1 && suivant.paquet === t.paquet && suivant.depuis > 0 && paquets[t.paquet].mesures.length > 1) expect(suivant.mesure).not.toBe(t.mesure);
        t = suivant;
      }
    }
    // Ni « plus » ni « moins » ne doit être un bon pari.
    expect(plus / total).toBeGreaterThan(0.38);
    expect(plus / total).toBeLessThan(0.62);
  });

  /** Vingt parties de huit réponses par la même personne : la part des cartes déjà vues dans une partie d'avant. */
  function revues(jeu: Paquets, sujet: IdSujet, parties = 20) {
    const de = alea(11);
    const vues = new Set<string>();
    let memoire: string[] = [];
    let encore = 0;
    let total = 0;
    for (let g = 0; g < parties; g++) {
      let t = commencer(jeu, sujet, de, memoire);
      const partie = new Set<string>();
      for (let i = 0; i < 8; i++) {
        for (const c of [t.a, t.b]) partie.add(c.id);
        t = avancer(t, de);
      }
      for (const id of partie) {
        total++;
        if (vues.has(id)) encore++;
        vues.add(id);
      }
      memoire = t.vues;
    }
    return encore / total;
  }
  const grand = (n: number): Paquets => ({ ...paquets, films: { mesures: ["note", "duree", "sortie"], cartes: Array.from({ length: n }, (_, i) => ({ id: `g-${i}`, nom: `Film ${i}`, sous: null, image: null, dessin: null, valeurs: { note: 5 + ((i * 7) % 40) / 10, duree: 80 + ((i * 13) % 110), sortie: 1970 + ((i * 11) % 56) } })) } });

  it("d'une partie à l'autre, montre d'autres cartes tant qu'il en reste", () => {
    expect(revues(grand(600), "cinema")).toBe(0);
  });

  it("n'attend pas la même carte deux parties de suite, même dans un petit sujet", () => {
    const de = alea(5);
    const un = commencer(paquets, "nature", de);
    const deux = commencer(paquets, "nature", de, un.vues);
    expect(un.vues).not.toContain(deux.a.id);
    expect(un.vues).not.toContain(deux.b.id);
  });

  it("« Tout » passe par tous les paquets, les gros plus souvent que les petits", () => {
    const de = alea(23);
    const jeu = grand(600);
    const fois: Record<string, number> = {};
    for (let i = 0; i < 2000; i++) {
      const { paquet } = commencer(jeu, "tout", de);
      fois[paquet] = (fois[paquet] ?? 0) + 1;
    }
    expect(Object.keys(fois).sort()).toEqual([...jouables(jeu, "tout")].sort());
    expect(fois.films).toBeGreaterThan(1.2 * fois.espace);
  });

  it("ne montre jamais la valeur de la seconde carte", () => {
    const t = commencer(paquets, "cinema", alea(3));
    const vu = tourDTO(t);
    expect(vu.valeur).toBe(t.a.valeurs[t.mesure]);
    expect(Object.keys(vu.b).sort()).toEqual(["dessin", "id", "image", "nom", "sous"]);
  });
});

describe("plus ou moins : les cartes écrites à la main", async () => {
  vi.stubEnv("NODE_ENV", "test");
  vi.stubEnv("DONNEES", "simulation");
  const paquets = Object.entries(await lirePaquets());
  vi.unstubAllEnvs();
  const cartes = paquets.flatMap(([paquet, p]) => p.cartes.map((c) => ({ paquet, ...c })));

  it("chacune a son adresse et au moins une valeur, toutes positives sauf la latitude", () => {
    const fois = new Map<string, number>();
    for (const c of cartes) fois.set(c.id, (fois.get(c.id) ?? 0) + 1);
    expect([...fois].filter(([, n]) => n > 1)).toEqual([]);
    const fausses = cartes.filter((c) => !Object.keys(c.valeurs).length || Object.entries(c.valeurs).some(([m, v]) => !Number.isFinite(v) || (v < 0 && m !== "latitude" && m !== "altitude")));
    expect(fausses.map((c) => c.id)).toEqual([]);
  });

  it("chacune a son dessin, et les images qu'il appelle existent", () => {
    const fichiers = new Set<string>();
    for (const c of cartes) {
      const d = dessiner(c.dessin!);
      expect(d, c.id).not.toMatch(/undefined|NaN/);
      for (const [, f] of d.matchAll(/href="([^"]+)"/g)) fichiers.add(f);
    }
    expect([...fichiers].filter((f) => !existsSync(`public${f}`))).toEqual([]);
  });

  it("les images qu'un dessin appelle portent l'empreinte du site : le téléphone les garde", () => {
    vi.stubEnv("IMAGES_VERSION", "abc");
    const adresses = cartes.flatMap((c) => [...dessiner(c.dessin!).matchAll(/href="([^"]+)"/g)].map(([, f]) => f));
    vi.stubEnv("IMAGES_VERSION", undefined);
    expect(adresses.length).toBeGreaterThan(0);
    expect(adresses.filter((f) => !f.endsWith("?v=abc"))).toEqual([]);
  });
});

describe("plus ou moins : lire TMDB, Deezer et Steam", () => {
  it("un animé japonais ne compte pas parmi les séries", () => {
    const x = { id: 31910, name: "Naruto Shippuden", number_of_episodes: 500, original_language: "ja", genres: [{ id: 16 }], first_air_date: "2007-02-15" };
    expect(serieLue(x)).toBeNull();
    expect(serieLue(x, "anime")).toMatchObject({ id: "tmdb-anime-31910", paquet: "animes", valeurs: { episodes: 500, debut: 2007 } });
    expect(serieLue({ ...x, original_language: "fr" }, "anime")).toBeNull();
  });

  it("un acteur : ses vrais rôles seulement, et rien s'il n'en a pas assez", () => {
    const role = (id: number, an: number, plus = {}) => ({ id, character: "Cobb", release_date: `${an}-05-01`, vote_average: 7, vote_count: 900, ...plus });
    const cast = [role(1, 1998), role(2, 2001), role(3, 2010, { vote_average: 8 }), role(4, 2013), role(5, 2015), role(5, 2015), role(6, 1990, { character: "Self" }), role(7, 1991, { vote_count: 2 })];
    const x = { id: 6193, name: "Leonardo DiCaprio", birthday: "1974-11-11", profile_path: "/l.jpg", movie_credits: { cast } };
    expect(acteurLu(x)).toMatchObject({ id: "tmdb-acteur-6193", paquet: "acteurs", valeurs: { naissance: 1974, premierFilm: 1998, filmsTournes: 5, noteFilms: 7.2 } });
    expect(acteurLu({ ...x, movie_credits: { cast: cast.slice(0, 3) } })).toBeNull();
  });

  it("la jaquette d'un jeu : seulement si le titre est le même", async () => {
    const { viderQuotas } = await import("@/server/catalogue/http");
    viderQuotas();
    vi.stubGlobal("fetch", async () => new Response(JSON.stringify({ items: [{ type: "app", id: 620, name: "Portal 2" }, { type: "app", id: 400, name: "Portal™" }] })));
    expect(await jaquette("Portal")).toMatch(/\/400\//);
    expect(await jaquette("Portal 3")).toBeNull();
    vi.unstubAllGlobals();
  });


  it("un film : millions, note arrondie, et rien quand la valeur est vide", () => {
    const f = filmLu({ id: 27205, title: "Inception", poster_path: "/abc.jpg", revenue: 839_030_630, budget: 160_000_000, runtime: 148, vote_average: 8.369, vote_count: 37000, release_date: "2010-07-15", status: "Released" });
    expect(f).toMatchObject({ id: "tmdb-film-27205", paquet: "films", image: "https://image.tmdb.org/t/p/w500/abc.jpg", valeurs: { recettes: 839, budget: 160, duree: 148, note: 8.4, sortie: 2010 }, notoriete: 37000 });
    expect(filmLu({ id: 1, title: "Sans recettes", revenue: 0, budget: 12, runtime: 90 })?.valeurs).toEqual({ duree: 90 });
    expect(filmLu({ id: 2, title: "Pas encore sorti", status: "Post Production" })).toBeNull();
    expect(filmLu({ id: 3, title: "千と千尋の神隠し" })).toBeNull();
  });

  it("une série", () => {
    expect(serieLue({ id: 1, name: "Kaamelott", number_of_episodes: 458, number_of_seasons: 6, vote_average: 8.2, first_air_date: "2005-01-03" })?.valeurs).toEqual({ episodes: 458, saisons: 6, note: 8.2, debut: 2005 });
  });

  it("un artiste : seulement s'il est connu", () => {
    expect(artisteLu({ id: 1, name: "Stromae", nb_fan: 4_512_345 })?.valeurs).toEqual({ fans: 4.5 });
    expect(artisteLu({ id: 2, name: "Mon voisin", nb_fan: 12 })).toBeNull();
  });

  it("un morceau : ni remix ni concert, un tempo plausible, un titre propre", () => {
    const x = { id: 1, title: "Titanium (feat. Sia)", title_version: "(feat. Sia)", duration: 245, bpm: 126.04, rank: 900000, isrc: "GB28K1100036", release_date: "2011-08-24", artist: { name: "David Guetta" }, album: { title: "Nothing but the Beat", cover_big: "https://cdn-images.dzcdn.net/a.jpg" } };
    expect(titreLu(x)).toMatchObject({ nom: "Titanium", sous: "David Guetta", valeurs: { dureeTitre: 245, tempo: 126, sortie: 2011 } });
    expect(titreLu({ ...x, bpm: 0 })?.valeurs.tempo).toBeUndefined();
    expect(titreLu({ ...x, title: "Titanium (Live)", title_version: "(Live)" })).toBeNull();
    expect(titreLu({ ...x, title: "Bohemian Rhapsody - Remastered 2011" })?.nom).toBe("Bohemian Rhapsody");
  });

  it("une série finie a une année de fin, pas une série en cours", () => {
    const x = { id: 1, name: "Lost", number_of_episodes: 121, first_air_date: "2004-09-22", last_air_date: "2010-05-23" };
    expect(serieLue({ ...x, status: "Ended" })?.valeurs.finSerie).toBe(2010);
    expect(serieLue({ ...x, status: "Returning Series" })?.valeurs.finSerie).toBeUndefined();
  });

  it("un album : l'original seulement, un titre propre, une année sûre", () => {
    const x = { id: 1, title: "Civilisation", record_type: "album", duration: 3459, nb_tracks: 15, fans: 359_979, release_date: "2021-11-19", artist: { name: "Orelsan" }, cover_big: "https://cdn-images.dzcdn.net/a.jpg" };
    expect(albumLu(x, "FR9W12134567")).toMatchObject({ id: "deezer-album-1", paquet: "albums", nom: "Civilisation", sous: "Orelsan", valeurs: { dureeAlbum: 58, morceaux: 15, fans: 0.36, sortie: 2021 } });
    expect(albumLu(x)?.valeurs.sortie).toBeUndefined();
    expect(albumLu({ ...x, title: "Civilisation Édition Ultime" })).toBeNull();
    expect(albumLu({ ...x, title: "Bad 25th Anniversary" })).toBeNull();
    expect(albumLu({ ...x, title: "Civilisation (Live)" })).toBeNull();
    expect(albumLu({ ...x, record_type: "single" })).toBeNull();
    // Un album ancien n'existe souvent que remasterisé : même album, mais pas son année.
    const vieux = albumLu({ ...x, title: "Abbey Road (Remastered 2009)" }, "FR9W12134567");
    expect(vieux?.nom).toBe("Abbey Road");
    expect(vieux?.valeurs.sortie).toBeUndefined();
  });

  it("un artiste se cherche par son nom exact ; ses morceaux et albums ne sont pris qu'en une version", async () => {
    const { viderQuotas } = await import("@/server/catalogue/http");
    viderQuotas();
    const donnees: Record<string, unknown[]> = {
      "/search/artist": [{ id: 1, name: "PNL", nb_fan: 6_000_000 }, { id: 2, name: "Sch", nb_fan: 3_000_000 }],
      "/artist/2/top": [{ id: 10, title: "Bande organisée", rank: 900_000 }, { id: 11, title: "Bande organisée (Radio Edit)", rank: 800_000 }, { id: 12, title: "Otto", rank: 700_000 }, { id: 13, title: "Inconnu", rank: 1000 }],
      "/artist/2/albums": [{ id: 20, title: "JVLIVS (Remastered)", fans: 50_000 }, { id: 21, title: "JVLIVS", fans: 400_000 }, { id: 22, title: "Rare", fans: 10 }, { id: 23, title: "Autobahn", fans: 90_000, record_type: "album" }],
    };
    vi.stubGlobal("fetch", async (a: string | URL) => new Response(JSON.stringify({ data: donnees[new URL(String(a)).pathname] ?? [] })));
    expect(await chercherArtiste("SCH")).toMatchObject({ id: "deezer-artiste-2", valeurs: { fans: 3 } });
    expect(await titresDe("deezer-artiste-2", 5)).toEqual(["deezer-titre-10", "deezer-titre-12"]);
    expect(await albumsDe("deezer-artiste-2", 5)).toEqual(["deezer-album-21", "deezer-album-23"]);
    vi.unstubAllGlobals();
  });

  it("l'année d'un morceau n'est posée que si elle est sûre", () => {
    expect(anneeSure({ release_date: "2017-01-06", isrc: "GBAHS1600463" })).toBe(2017);
    // Une réédition : l'année du disque n'est pas celle du morceau.
    expect(anneeSure({ release_date: "2015-06-01", isrc: "USSM10301234" })).toBeUndefined();
    expect(anneeSure({ release_date: "1982-11-30", isrc: "USSM19902991" })).toBeUndefined();
    expect(anneeSure({ release_date: "2011-06-27", isrc: "GBUM71029604", title: "Bohemian Rhapsody (Remastered 2011)" })).toBeUndefined();
  });
});

describe("plus ou moins : la réserve", () => {
  const ligne = (i: number, plus = {}) => ({ id: `tmdb-film-${i}`, nom: `Film ${i}`, sous: null, image: "https://image.tmdb.org/t/p/w500/a.jpg", valeurs: { note: 7, duree: 90 + i, sortie: 1980 + (i % 40) }, ...plus });

  it("garde les cartes écrites à la main tant qu'elle est trop petite", () => {
    expect(paquetReserve("films", Array.from({ length: 20 }, (_, i) => ligne(i)))).toBeNull();
  });

  it("écarte les œuvres sans image ou presque vides, et distingue deux films du même nom par leur année", () => {
    const lignes = [ligne(0, { nom: "Le Roi lion", valeurs: { note: 8, duree: 88, sortie: 1994 } }), ligne(1, { nom: "Le Roi lion", valeurs: { note: 7, duree: 118, sortie: 2019 } }), ligne(2, { image: null }), ligne(3, { valeurs: {} }), ...Array.from({ length: 70 }, (_, i) => ligne(i + 10))];
    const p = paquetReserve("films", lignes)!;
    expect(p.cartes).toHaveLength(72);
    expect(p.cartes[0]).toMatchObject({ nom: "Le Roi lion", sous: "1994", image: "/api/plus-ou-moins/image/tmdb-film-0", valeurs: { note: 8, duree: 88 } });
    expect(p.cartes[0].valeurs.sortie).toBeUndefined();
    expect(p.cartes[1].sous).toBe("2019");
    expect(p.cartes[5].sous).toBeNull();
  });

  it("calcule la rentabilité d'un film, et ne garde qu'un exemplaire d'un même morceau", () => {
    const films = Array.from({ length: 70 }, (_, i) => ligne(i, { valeurs: { recettes: 1079, budget: 55 } }));
    expect(paquetReserve("films", films)!.cartes[0].valeurs.rentabilite).toBe(19.6);
    const titres = Array.from({ length: 70 }, (_, i) => ligne(i, { sous: "Daft Punk", valeurs: { dureeTitre: 200, tempo: 120 } }));
    expect(paquetReserve("titres", [...titres, ligne(99, { nom: "film 0", sous: "Daft Punk", valeurs: { dureeTitre: 210, tempo: 120 } })])!.cartes).toHaveLength(70);
  });
});

describe.skipIf(!avecBase)("plus ou moins (base réelle)", async () => {
  const { eq, inArray, like } = await import("drizzle-orm");
  const schema = await import("../../../db/schema");
  const { db, fermerBase } = await import("@/server/db");
  const comptes = await import("@/server/auth/comptes");
  const { creerSession } = await import("@/server/auth/sessions");
  const actions = await import("@/server/plus-ou-moins/actions");
  const service = await import("@/server/plus-ou-moins/service");
  const reserve = await import("@/server/plus-ou-moins/reserve");
  vi.stubEnv("DONNEES", "base");

  const s = randomBytes(3).toString("hex");
  async function compteDeTest(nom: string) {
    const cree = await comptes.creerCompte({ identifiant: `p${nom}${s}`, nomAffiche: `${nom}${s}` });
    if (!cree.ok) throw new Error(cree.message);
    return { id: cree.donnees.compteId, jeton: await creerSession(cree.donnees.compteId) };
  }
  const [ana, ben] = [await compteDeTest("ana"), await compteDeTest("ben")];
  const lues: string[] = [];

  afterEach(() => {
    vi.unstubAllGlobals();
    cookie.valeur = undefined;
  });
  afterAll(async () => {
    if (lues.length) await db().delete(schema.cartePlus).where(inArray(schema.cartePlus.id, lues));
    await db().delete(schema.compte).where(like(schema.compte.identifiant, `%${s}`));
    vi.unstubAllEnvs();
    await fermerBase();
  });

  /** Une bonne réponse, trouvée en essayant : la page, elle, ne peut pas revenir en arrière. */
  const joueur = { compteId: null, nom: "x" };

  it("compte les kilos, redonne le même verdict à une réponse renvoyée, et finit à la première erreur", async () => {
    // Assez de parties pour en trouver une où « plus » est juste.
    for (let essai = 0; ; essai++) {
      const { partie, tour } = await ouvrir("tout", joueur);
      const v = repondre(partie, 0, "plus");
      if (!v.juste) {
        expect(v).toMatchObject({ kilos: REGLES.barreVide, suite: null, finie: { bonnes: 0, sujet: "tout" } });
        // Renvoyée : le même verdict, mais la partie n'est gardée qu'une fois.
        expect(repondre(partie, 0, "plus")).toMatchObject({ juste: false, finie: null });
        expect(fermer(partie)).toBeNull();
        expect(essai).toBeLessThan(60);
        continue;
      }
      expect(v.kilos).toBe(REGLES.barreVide + tour.poids);
      expect(v.suite?.n).toBe(1);
      expect(repondre(partie, 0, "moins")).toMatchObject({ juste: true, kilos: v.kilos });
      expect(() => repondre(partie, 7, "plus")).toThrow(/déjà eu sa réponse/);
      // Le temps écoulé vaut une erreur.
      expect(repondre(partie, 1, null)).toMatchObject({ juste: false, kilos: v.kilos, finie: { bonnes: 1 } });
      break;
    }
    expect(() => repondre("partie-inconnue", 0, "plus")).toThrow(/par terre/);
  });

  it("garde la meilleure barre de chacun et classe, ex æquo au même rang", async () => {
    expect(await service.enregistrer(ana.id, { kilos: 90_100, bonnes: 5, sujet: "geographie" })).toBe(true);
    expect(await service.enregistrer(ana.id, { kilos: 90_050, bonnes: 9, sujet: "cinema" })).toBe(false);
    expect(await service.enregistrer(ben.id, { kilos: 90_100, bonnes: 4, sujet: "tout" })).toBe(true);
    const c = await service.classement(ben.id);
    const nous = c.lignes.filter((l) => l.nom.endsWith(s));
    expect(nous.map((l) => [l.kilos, l.rang, l.toi])).toEqual([[90_100, nous[0].rang, false], [90_100, nous[0].rang, true]]);
    expect(c.moi?.toi).toBe(true);
    expect((await service.classement(null)).moi).toBeNull();
  });

  it("une partie avec un compte entre dans l'historique ; une entrée abîmée est refusée", async () => {
    cookie.valeur = ana.jeton;
    const d = await actions.commencerPlus("geographie");
    if (!d.ok) throw new Error(d.message);
    const r = await actions.repondrePlus({ partie: d.donnees.partie, n: 0, reponse: null });
    if (!r.ok) throw new Error(r.message);
    expect(r.donnees).toMatchObject({ juste: false, suite: null, fin: { record: false, classement: { connecte: true } } });
    await vi.waitFor(async () => {
      const [p] = await db().select().from(schema.partieJoueur).innerJoin(schema.partie, eq(schema.partie.id, schema.partieJoueur.partieId)).where(eq(schema.partieJoueur.compteId, ana.id));
      expect(p.partie).toMatchObject({ jeu: "plus", reglages: { sujet: "geographie" }, resultat: { kilos: 20, bonnes: 0 } });
      await db().delete(schema.partie).where(eq(schema.partie.id, p.partie.id));
    });
    expect((await actions.commencerPlus("inconnu" as IdSujet)).ok).toBe(false);
    expect((await actions.repondrePlus({ partie: "x", n: -1, reponse: "plus" })).ok).toBe(false);
  });

  it("remplit la réserve depuis les catalogues, une seule lecture par œuvre, et sert ces cartes", async () => {
    vi.stubEnv("TMDB_JETON", "jeton-de-test");
    reserve.PAUSE.tmdb = reserve.PAUSE.deezer = reserve.PAUSE.steam = 0;
    const N = 990_000_000;
    const appels: string[] = [];
    vi.stubGlobal("fetch", async (adresse: string | URL) => {
      const u = new URL(String(adresse));
      appels.push(u.pathname);
      const json = (x: unknown) => new Response(JSON.stringify(x), { headers: { "content-type": "application/json" } });
      if (u.hostname === "api.deezer.com") return json({ error: { code: 4, message: "Quota limit exceeded" } });
      const page = Number(u.searchParams.get("page"));
      if (u.pathname.includes("/discover/")) return json({ results: page <= 1 && !u.searchParams.has("with_original_language") ? Array.from({ length: 8 }, (_, i) => ({ id: N + i })) : [] });
      const id = Number(u.pathname.split("/").pop());
      return json(u.pathname.includes("/movie/") ? { id, title: `Film ${id}`, poster_path: "/x.jpg", runtime: 100 + (id % 50), vote_average: 7.1, vote_count: 10, status: "Released" } : { id, name: `Série ${id}`, number_of_episodes: 12 });
    });
    const { viderQuotas } = await import("@/server/catalogue/http");
    viderQuotas();
    lues.push(...Array.from({ length: 8 }, (_, i) => [`tmdb-film-${N + i}`, `tmdb-serie-${N + i}`]).flat());
    await reserve.remplir();
    const films = await db().select().from(schema.cartePlus).where(like(schema.cartePlus.id, `tmdb-film-${N}`));
    expect(films[0]).toMatchObject({ paquet: "films", nom: `Film ${N}`, valeurs: { duree: 100 + (N % 50), note: 7.1 } });
    reserve._oublierReserve();
    expect(await reserve.imageDeCarte(`tmdb-film-${N}`)).toBe("https://image.tmdb.org/t/p/w500/x.jpg");
    expect(await reserve.imageDeCarte("https://image.tmdb.org/t/p/w500/x.jpg")).toBeNull();

    // Au passage suivant, les œuvres déjà lues ne le sont pas une seconde fois.
    viderQuotas();
    appels.length = 0;
    await reserve.remplir();
    expect(appels.filter((a) => /\/(movie|tv)\/990/.test(a))).toEqual([]);
  });
});

describe("plus ou moins : les photos libres", () => {
  it("se compte par paquet, images à part", async () => {
    const n = await compterCartes();
    expect(n.jeux.cartes).toBe(FIXES.jeux.lignes.length);
    // Catalogues coupés pendant les tests : que des dessins.
    expect(n.villes).toEqual({ cartes: FIXES.villes.lignes.length, images: 0 });
  });

  it("chaque photo va à une carte, a son auteur et une licence qui permet de s'en servir", () => {
    const cartes = new Set(Object.entries(FIXES).flatMap(([id, p]) => (p.lignes as readonly Ligne[]).map(([nom, sous]) => idFixe(id as IdPaquet, nom, sous))));
    const lignes = PHOTOS.trim().split("\n").map((l) => l.split("\t"));
    expect(new Set(lignes.map(([id]) => id)).size).toBe(lignes.length);
    for (const [id, fichier, auteur, licence] of lignes) {
      expect(cartes, id).toContain(id);
      expect(fichier, id).toMatch(/\.(jpe?g|png|webp)$/i);
      expect(auteur, id).toBeTruthy();
      expect(licence, id).toMatch(/^(CC0|CC BY(-SA)? \d\.\d|domaine public|Attribution|KOGL Type 1|Licence Art Libre$|usage libre$)/);
    }
    // Chacune est créditée sur la page des photos.
    expect(creditsPhotos().reduce((n, l) => n + l.photos.length, 0)).toBe(lignes.length);
  });

  it("l'adresse d'une photo est celle de Wikimedia, et rien que la sienne", () => {
    const u = adressePhoto("villes-paris-france");
    expect(u).toMatch(/^https:\/\/upload\.wikimedia\.org\/wikipedia\/commons\/thumb\/[0-9a-f]\/[0-9a-f]{2}\/[^/]+\/960px-[^/]+$/);
    expect(adresseAcceptee(u)).not.toBeNull();
    expect(adressePhoto("villes-nulle-part")).toBeNull();
    expect(pageLicence("CC BY-SA 3.0 de")).toBe("https://creativecommons.org/licenses/by-sa/3.0/de/deed.fr");
    expect(pageLicence("domaine public")).toBeNull();
  });
});
