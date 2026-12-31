/** Les bandes-annonces de Recos : laquelle on garde, où elle se lit, et une seule recherche par œuvre. */
import { randomBytes } from "node:crypto";
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { reserver, viderQuotas } from "@/server/catalogue/http";
import { trierVideosTmdb } from "@/server/catalogue/sources/tmdb";
import { etatVideo, trierAnnonces } from "@/server/catalogue/sources/youtube";
import { avecBase } from "./outils-base";

vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }), headers: async () => new Headers() }));

describe("choisir une bande-annonce", () => {
  it("préfère une vraie bande-annonce, en français, officielle", () => {
    const v = (key: string, type: string, langue: string, official = true, site = "YouTube") => ({ key, type, iso_639_1: langue, official, site });
    expect(trierVideosTmdb([v("teaser", "Teaser", "fr"), v("anglaise", "Trailer", "en"), v("fan", "Trailer", "fr", false), v("bonne", "Trailer", "fr"), v("vimeo", "Trailer", "fr", true, "Vimeo"), v("coulisses", "Featurette", "fr")])).toEqual(["bonne", "fan", "anglaise", "teaser"]);
  });

  it("écarte les réactions, les critiques et les autres titres", () => {
    const t = (id: string, titre: string) => ({ id, titre });
    expect(trierAnnonces("ELDEN RING", [t("a", "Elden Ring Trailer REACTION"), t("b", "Elden Ring - Story Trailer"), t("c", "Dark Souls Official Trailer"), t("d", "ELDEN RING – Official Launch Trailer"), t("e", "Elden Ring Gameplay")])).toEqual(["d", "b"]);
    expect(trierAnnonces("LEGO Batman", [t("a", "LEGO Batman : bande-annonce")])).toEqual(["a"]);
  });

  it("sait où une vidéo peut se lire", () => {
    expect(etatVideo({ status: { embeddable: true } })).toBe("ici");
    expect(etatVideo({ status: { embeddable: false } })).toBe("youtube");
    expect(etatVideo({ status: { embeddable: true }, contentDetails: { contentRating: { ytRating: "ytAgeRestricted" } } })).toBe("youtube");
    expect(etatVideo({ status: { embeddable: true }, contentDetails: { regionRestriction: { blocked: ["FR"] } } })).toBeNull();
    expect(etatVideo({ status: { embeddable: true }, contentDetails: { regionRestriction: { allowed: ["US"] } } })).toBeNull();
  });

  it("compte le vrai prix d'une recherche YouTube dans le quota", () => {
    viderQuotas();
    for (let i = 0; i < 90; i++) expect(reserver("youtube", 1000, 100)).toBe(true);
    expect(reserver("youtube", 1000)).toBe(false);
    viderQuotas();
  });
});

describe.skipIf(!avecBase)("garder la bande-annonce d'une œuvre (base réelle)", async () => {
  const { eq, like } = await import("drizzle-orm");
  const schema = await import("../../../db/schema");
  const { db, fermerBase } = await import("@/server/db");
  const comptes = await import("@/server/auth/comptes");
  const service = await import("@/server/recos/service");
  const { aChercher, noterAnnonce } = await import("@/server/recos/annonces");

  const s = randomBytes(3).toString("hex");
  const cree = await comptes.creerCompte({ identifiant: `annonce${s}`, nomAffiche: `annonce${s}` });
  if (!cree.ok) throw new Error(cree.message);
  const ana = cree.donnees.compteId;
  let n = Number.parseInt(s, 16) * 10;
  const creer = async (type: "film" | "jeu" | "anime", titre: string) => (await db().insert(schema.oeuvre).values({ cle: `${{ film: "tmdb", jeu: "steam", anime: "anilist" }[type]}:${type}:${n++}`, type, titre, source: `essai-${s}` }).returning())[0];
  const relire = async (id: string) => (await db().select().from(schema.oeuvre).where(eq(schema.oeuvre.id, id)))[0];

  let demandes: string[] = [];
  let reponses: Record<string, unknown> = {};
  const ID = { a: "aaaaaaaaaaa", b: "bbbbbbbbbbb" };
  const etats = (...l: [string, boolean][]) => ({ items: l.map(([id, embeddable]) => ({ id, status: { embeddable } })) });
  beforeEach(() => {
    demandes = [];
    reponses = {};
    viderQuotas();
    for (const [k, v] of Object.entries({ CATALOGUE_EXTERNE: "oui", YOUTUBE_CLE: "cle", TMDB_JETON: "jeton" })) vi.stubEnv(k, v);
    vi.stubGlobal("fetch", async (a: string | URL) => {
      demandes.push(String(a));
      const cle = Object.keys(reponses).find((k) => String(a).includes(k));
      return cle ? new Response(JSON.stringify(reponses[cle])) : new Response("{}", { status: 500 });
    });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });
  afterAll(async () => {
    await db().delete(schema.reco).where(eq(schema.reco.auteurId, ana));
    await db().delete(schema.oeuvre).where(eq(schema.oeuvre.source, `essai-${s}`));
    await db().delete(schema.compte).where(like(schema.compte.identifiant, `annonce${s}`));
    await fermerBase();
  });

  it("prend celle d'un film chez TMDB, lisible sur le site plutôt qu'interdite", async () => {
    reponses = { "api.themoviedb.org": { results: [{ key: ID.a, site: "YouTube", type: "Trailer", iso_639_1: "fr", official: true }, { key: ID.b, site: "YouTube", type: "Trailer", iso_639_1: "en", official: true }] }, "youtube/v3/videos": etats([ID.a, false], [ID.b, true]) };
    const o = await creer("film", `Film ${s}`);
    await noterAnnonce(o);
    expect(await relire(o.id)).toMatchObject({ annonce: ID.b, annonceIci: true });
    expect(demandes.some((d) => d.includes("/search"))).toBe(false);
    // Trouvée : on ne la cherche plus.
    demandes = [];
    await noterAnnonce(await relire(o.id));
    expect(demandes).toEqual([]);
  });

  it("cherche celle d'un jeu sur YouTube, et envoie là-bas si la lecture ailleurs est interdite", async () => {
    const o = await creer("jeu", `Jeu ${s}`);
    reponses = { "youtube/v3/search": { items: [{ id: { kind: "youtube#video", videoId: ID.a }, snippet: { title: `Jeu ${s} - Official Trailer` } }] }, "youtube/v3/videos": etats([ID.a, false]) };
    await noterAnnonce(o);
    expect(await relire(o.id)).toMatchObject({ annonce: ID.a, annonceIci: false });
  });

  it("note qu'il n'y en a pas et y revient plus tard ; une panne ne note rien", async () => {
    const o = await creer("jeu", `Rien ${s}`);
    await noterAnnonce(o);
    expect((await relire(o.id)).annonceChercheeLe).toBeNull();
    reponses = { "youtube/v3/search": { items: [] } };
    await noterAnnonce(o);
    const vu = await relire(o.id);
    expect(vu.annonce).toBeNull();
    expect(aChercher(vu)).toBe(false);
    expect(aChercher(vu, Date.now() + 16 * 86_400_000)).toBe(true);
  });

  it("complète une reco déjà publiée, sans faire attendre la lecture", async () => {
    const o = await creer("anime", `Animé ${s}`);
    const [r] = await db().insert(schema.reco).values({ auteurId: ana, genre: "anime", titre: o.titre, oeuvreId: o.id }).returning();
    reponses = { "graphql.anilist.co": { data: { Media: { trailer: { id: `${ID.a}\t`, site: "youtube" } } } }, "youtube/v3/videos": etats([ID.a, true]) };
    expect((await service.lire([r.id], ana))[0].annonce).toBeNull();
    await vi.waitFor(async () => expect((await service.lire([r.id], ana))[0].annonce).toEqual({ video: ID.a, ici: true }));
  });
});
