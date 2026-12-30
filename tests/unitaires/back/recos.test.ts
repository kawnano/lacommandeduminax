/** Recos (docs/design/recos/README.md) : liens, dates, ordre du fil, règles sur une vraie base, et YouTube Music avec un faux Google. */
import { randomBytes } from "node:crypto";
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { idPlaylistYoutube, lienEcouter, lienRegarder, lireLien, nomSite, ordonner, quand, serviceDe, type EntreeFil } from "@/lib/recos";
import { avecBase } from "./outils-base";

vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => undefined }), headers: async () => new Headers() }));

describe("recos : les liens", () => {
  it("reconnaît un lien collé, avec ou sans https", () => {
    expect(lireLien("vinted.fr/baskets")).toBe("https://vinted.fr/baskets");
    expect(lireLien("  https://exemple.fr ")).toBe("https://exemple.fr/");
    expect(lireLien("12 rue des Lilas")).toBeNull();
    expect(lireLien("javascript:alert(1)")).toBeNull();
    expect(lireLien("https://moi:secret@exemple.fr")).toBeNull();
    expect(nomSite("https://www.exemple.fr/promo")).toBe("exemple.fr");
  });

  it("reconnaît le service d'une playlist", () => {
    expect(serviceDe("https://open.spotify.com/intl-fr/playlist/37i9dQZF1DXcBWIGoYBM5M")).toBe("spotify");
    expect(serviceDe("https://music.apple.com/fr/playlist/ete/pl.123")).toBe("apple");
    expect(serviceDe("https://music.youtube.com/playlist?list=PLabcdef0123456")).toBe("youtube");
    expect(serviceDe("https://open.spotify.com/track/123")).toBeNull();
    expect(idPlaylistYoutube("https://www.youtube.com/watch?v=abc&list=PLabcdef0123456")).toBe("PLabcdef0123456");
    expect(idPlaylistYoutube("https://youtube.com.faux.fr/playlist?list=PLabcdef0123456")).toBeNull();
  });

  it("ouvre la bonne fiche de Stremio et la bonne recherche de musique", () => {
    expect(lienRegarder({ genre: "film", titre: "La Haine", imdb: "tt0113247" }, "web")).toBe("https://web.stremio.com/#/detail/movie/tt0113247/tt0113247");
    expect(lienRegarder({ genre: "serie", titre: "The Bear", imdb: null }, "web")).toBe("https://web.stremio.com/#/search?search=The%20Bear");
    expect(lienRegarder({ genre: "film", titre: "La Haine", imdb: "tt0113247" }, "appli")).toBe("stremio:///detail/movie/tt0113247/tt0113247");
    expect(lienRegarder({ genre: "serie", titre: "The Bear", imdb: null }, "appli")).toBe("stremio:///search?search=The%20Bear");
    expect(lienEcouter({ titre: "LUX", precision: "Rosalía" }, "spotify")).toBe("https://open.spotify.com/search/LUX%20Rosal%C3%ADa");
  });
});

describe("recos : les dates et l'ordre", () => {
  it("écrit la date comme on la dirait", () => {
    const t = Date.parse("2026-12-24T12:00:00Z");
    expect(quand("2026-12-24T11:59:30Z", t)).toBe("à l'instant");
    expect(quand("2026-12-24T11:48:00Z", t)).toBe("12 min");
    expect(quand("2026-12-24T09:00:00Z", t)).toBe("3 h");
    expect(quand("2026-12-23T22:30:00Z", t)).toBe("hier");
    expect(quand("2026-12-21T12:00:00Z", t)).toBe("lundi");
    expect(quand("2026-12-15T12:00:00Z", t)).toBe("il y a 9 jours");
    expect(quand("2025-10-15T12:00:00Z", t)).toBe("en octobre 2025");
  });

  it("glisse une ancienne toutes les deux recos, sans en perdre ni en répéter", () => {
    const e = (id: string, theme: EntreeFil["theme"], vieux = false): EntreeFil => ({ id, theme, vieux });
    const fil = [e("a", "cinema"), e("b", "disques"), e("c", "cinema"), e("v1", "resto", true), e("v2", "resto", true), e("v3", "cinema", true)];
    expect(ordonner(fil, null).map((x) => x.id)).toEqual(["a", "b", "v1", "c", "v3", "v2"]);
    expect(ordonner(fil, "cinema").map((x) => x.id)).toEqual(["a", "c", "v3"]);
    expect(ordonner([], null)).toEqual([]);
  });
});

describe.skipIf(!avecBase)("recos (base réelle)", async () => {
  const { eq, inArray, like } = await import("drizzle-orm");
  const schema = await import("../../../db/schema");
  const { db, fermerBase } = await import("@/server/db");
  const comptes = await import("@/server/auth/comptes");
  const service = await import("@/server/recos/service");
  const youtube = await import("@/server/recos/youtube");
  const importer = await import("@/server/recos/importer");

  const s = randomBytes(3).toString("hex");
  async function compteDeTest(nom: string) {
    const cree = await comptes.creerCompte({ identifiant: `r${nom}${s}`, nomAffiche: `${nom}${s}` });
    if (!cree.ok) throw new Error(cree.message);
    return cree.donnees.compteId;
  }
  const [ana, ben, cleo] = [await compteDeTest("ana"), await compteDeTest("ben"), await compteDeTest("cleo")];
  const qui = (id: string, adminSite = false) => ({ id, adminSite }) as Parameters<typeof service.retirer>[1];
  const resto = (nom: string, de = ana, ou?: string) => service.ajouter(service.schemaReco.parse({ genre: "resto", nom, ou, phrase: "Vas-y." }), de);
  const lire1 = async (id: string, moi = ana) => (await service.lire([id], moi))[0];

  afterAll(async () => {
    await db().delete(schema.reco).where(inArray(schema.reco.auteurId, [ana, ben, cleo]));
    await db().delete(schema.oeuvre).where(like(schema.oeuvre.cle, `%${s}`));
    await db().delete(schema.compte).where(like(schema.compte.identifiant, `r%${s}`));
    await fermerBase();
  });

  it("nettoie et borne ce qu'on écrit", () => {
    expect(service.schemaReco.safeParse({ genre: "resto", nom: "  ", phrase: "" }).success).toBe(false);
    expect(service.schemaReco.safeParse({ genre: "bonplan", nom: "Une perceuse", phrase: "a".repeat(1501) }).success).toBe(false);
    expect(service.schemaReco.safeParse({ genre: "bonplan", nom: "Une perceuse", photoId: "../secret", phrase: "" }).success).toBe(false);
    expect(service.schemaReco.parse({ genre: "bonplan", nom: " Une\n perceuse ", phrase: "" })).toMatchObject({ nom: "Une perceuse", phrase: "" });
    expect(service.schemaMot.safeParse("   ").success).toBe(false);
  });

  it("garde un long avis avec ses lignes, ses plus et ses moins", async () => {
    const lire = (a: object) => service.schemaReco.safeParse({ genre: "bonplan", nom: "Une perceuse", phrase: "", ...a });
    const e = service.schemaReco.parse({ genre: "bonplan", nom: "Une perceuse", phrase: " Très  bien.\r\n\n\n\nVraiment. ", plus: [" Sans\n fil ", "", "Légère"], moins: ["  "] });
    expect(e).toMatchObject({ phrase: "Très bien.\n\nVraiment.", plus: ["Sans fil", "Légère"], moins: [] });
    expect(await lire1(await service.ajouter(e, ana))).toMatchObject({ phrase: "Très bien.\n\nVraiment.", plus: ["Sans fil", "Légère"], moins: [] });
    expect(lire({ plus: Array(7).fill("a") }).success).toBe(false);
    expect(lire({ moins: ["a".repeat(101)] }).success).toBe(false);
    const plein = service.schemaReco.parse({ genre: "bonplan", nom: "Pleine", phrase: "é".repeat(1500), plus: Array(6).fill("é".repeat(100)), moins: Array(6).fill("é".repeat(100)) });
    expect((await lire1(await service.ajouter(plein, ana))).moins).toHaveLength(6);
    // Une page restée ouverte pendant la mise à jour n'envoie que sa phrase.
    expect(service.schemaReco.parse({ genre: "bonplan", nom: "Ancienne", phrase: "Vas-y." })).toMatchObject({ plus: [], moins: [] });
  });

  it("range une adresse et un lien chacun à leur place", async () => {
    expect(await lire1(await resto("Chez Lulu", ana, "Paris 11e"))).toMatchObject({ genre: "resto", adresse: "Paris 11e", lien: null, titre: "Chez Lulu", phrase: "Vas-y." });
    expect(await lire1(await resto("Chez Lola", ana, "exemple.fr/lola"))).toMatchObject({ adresse: null, lien: "https://exemple.fr/lola" });
  });

  it("refuse la photo de quelqu'un d'autre", async () => {
    const [f] = await db().insert(schema.fichier).values({ proprietaireId: ben, type: "image", mime: "image/webp", chemin: `images/${crypto.randomUUID()}.webp`, taille: 1 }).returning();
    await expect(service.ajouter(service.schemaReco.parse({ genre: "bonplan", nom: "Volée", photoId: f.id, phrase: "" }), ana)).rejects.toMatchObject({ code: "INVALIDE" });
    await db().delete(schema.fichier).where(eq(schema.fichier.id, f.id));
  });

  it("une seule réaction par personne, jamais sur sa propre reco, et « je note » remplit la liste", async () => {
    const id = await resto("La liste");
    await expect(service.reagir(id, "aime", ana)).rejects.toMatchObject({ code: "INTERDIT" });
    await service.reagir(id, "aime", ben);
    await service.reagir(id, "note", ben);
    expect((await lire1(id)).reactions).toEqual([{ de: ben, valeur: "note" }]);
    expect(await service.liste(ben)).toEqual([id]);
    await service.reagir(id, null, ben);
    expect(await service.liste(ben)).toEqual([]);
    await expect(service.reagir(crypto.randomUUID(), "aime", ben)).rejects.toMatchObject({ code: "INTROUVABLE" });
  });

  it("chacun efface ses mots, l'admin efface tout", async () => {
    const id = await resto("Les mots");
    const [a, b] = [await service.ecrire(id, "Premier", ben), await service.ecrire(id, "Second", cleo)];
    await service.effacerMot(a, qui(cleo));
    expect((await lire1(id)).mots.map((m) => m.texte)).toEqual(["Premier", "Second"]);
    await service.effacerMot(b, qui(cleo));
    await service.effacerMot(a, qui(ana, true));
    expect((await lire1(id)).mots).toEqual([]);
  });

  it("seul son auteur ou l'admin retire une reco, et elle quitte aussi les listes", async () => {
    const id = await resto("À retirer");
    await service.reagir(id, "note", ben);
    await expect(service.retirer(id, qui(ben))).rejects.toMatchObject({ code: "INTERDIT" });
    await service.retirer(id, qui(ana));
    expect(await service.lire([id], ana)).toEqual([]);
    expect(await service.liste(ben)).toEqual([]);
    expect((await service.fil()).some((r) => r.id === id)).toBe(false);
    await expect(service.reagir(id, "aime", ben)).rejects.toMatchObject({ code: "INTROUVABLE" });
  });

  it("une ancienne reco qui plaît remonte ; une tomate ne la fait pas remonter", async () => {
    const [vue, nulle] = [await resto("Vieille et aimée"), await resto("Vieille et nulle")];
    await db().update(schema.reco).set({ creeLe: new Date(Date.now() - 60 * 86_400_000) }).where(inArray(schema.reco.id, [vue, nulle]));
    await service.reagir(vue, "aime", ben);
    await service.reagir(nulle, "nul", ben);
    const fil = await service.fil();
    expect(fil.find((r) => r.id === vue)?.vieux).toBe(false);
    expect(fil.find((r) => r.id === nulle)?.vieux).toBe(true);
  });

  it("la tomate attend celui qui a conseillé, et n'arrive qu'une fois", async () => {
    await service.tomatesRecues((await service.tomates(ana)).map((t) => ({ recoId: t.recoId, de: t.de.id })), ana);
    const id = await resto("À la tomate");
    await service.reagir(id, "nul", ben);
    expect((await service.tomates(ana)).map((t) => [t.titre, t.de.id])).toEqual([["À la tomate", ben]]);
    expect(await service.tomates(ben)).toEqual([]);
    // Quelqu'un d'autre ne peut pas la faire disparaître à sa place.
    await service.tomatesRecues([{ recoId: id, de: ben }], cleo);
    expect(await service.tomates(ana)).toHaveLength(1);
    await service.tomatesRecues([{ recoId: id, de: ben }], ana);
    expect(await service.tomates(ana)).toEqual([]);
    // Retoucher la même tomate ne la relance pas ; changer d'avis puis revenir, si.
    await service.reagir(id, "nul", ben);
    expect(await service.tomates(ana)).toEqual([]);
    await service.reagir(id, "aime", ben);
    await service.reagir(id, "nul", ben);
    expect(await service.tomates(ana)).toHaveLength(1);
  });

  it("garde dans ma liste ce que quelqu'un regarde, sans l'ajouter au fil", async () => {
    const [o] = await db().insert(schema.oeuvre).values({ cle: `essai:film:${s}`, source: "essai", type: "film", titre: "Un film", annee: "2026" }).returning();
    await db().insert(schema.momentReco).values({ compteId: ana, verbe: "regarde", oeuvreId: o.id });
    expect((await service.moments())[ana]).toMatchObject({ regarde: { titre: "Un film", recoId: null } });
    const id = await service.noterMoment(ana, "regarde", ben);
    expect(await service.liste(ben)).toContain(id);
    expect((await service.fil()).some((r) => r.id === id)).toBe(false);
    // Une deuxième personne note la même fiche.
    expect(await service.noterMoment(ana, "regarde", cleo)).toBe(id);
    await expect(service.noterMoment(ana, "joue", ben)).rejects.toMatchObject({ code: "INTROUVABLE" });
  });

  it("une playlist se partage par son lien, sans lire celles qu'on ne sait pas lire", async () => {
    const playlist = (lien: string, nom?: string) => service.ajouter(service.schemaReco.parse({ genre: "playlist", lien, nom, phrase: "" }), ana);
    await expect(playlist("https://exemple.fr")).rejects.toMatchObject({ code: "INVALIDE" });
    await expect(playlist("https://open.spotify.com/playlist/37i9dQZF1DX")).rejects.toMatchObject({ code: "INVALIDE" });
    expect(await lire1(await playlist("https://open.spotify.com/playlist/37i9dQZF1DX", "La route"), ben)).toMatchObject({ titre: "La route", service: "spotify", importable: false });
  });

  describe("YouTube Music", () => {
    const LISTE = "PLessai0123456789";
    const demandes: { adresse: string; methode: string; corps: string }[] = [];
    let refus: Partial<Record<"jeton" | "ajout", { status: number; body: unknown }>> = {};
    let portee = "https://www.googleapis.com/auth/youtube";
    const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

    beforeEach(() => {
      demandes.length = 0;
      refus = {};
      portee = "https://www.googleapis.com/auth/youtube";
      for (const [k, v] of Object.entries({ CATALOGUE_EXTERNE: "", YOUTUBE_CLE: "cle", GOOGLE_ID: "id", GOOGLE_SECRET: "secret", ORIGINE_SITE: "https://essai.test", CLE_REPONSES: "une clé de test assez longue pour chiffrer" })) vi.stubEnv(k, v);
      vi.stubGlobal("fetch", async (a: string | URL, init: RequestInit = {}) => {
        const adresse = String(a);
        demandes.push({ adresse, methode: init.method ?? "GET", corps: String(init.body ?? "") });
        if (adresse.includes("/token")) return refus.jeton ? json(refus.jeton.body, refus.jeton.status) : json({ access_token: "acces", refresh_token: "jeton-durable", scope: portee });
        if (adresse.includes("/revoke")) return json({});
        if (init.method === "POST" && adresse.includes("/playlistItems")) return refus.ajout ? json(refus.ajout.body, refus.ajout.status) : json({ id: "x" });
        if (init.method === "POST") return json({ id: "PLcopie012345" });
        if (adresse.includes("/playlistItems")) return json({ items: ["a", "b", "c"].map((videoId) => ({ contentDetails: { videoId } })) });
        return json({ items: [{ snippet: { title: "On roule la nuit", thumbnails: { high: { url: "https://i.ytimg.com/vi/abc/hqdefault.jpg" } } }, contentDetails: { itemCount: 3 } }] });
      });
    });
    afterEach(() => {
      vi.unstubAllGlobals();
      vi.unstubAllEnvs();
    });
    const partager = () => service.ajouter(service.schemaReco.parse({ genre: "playlist", lien: `https://music.youtube.com/playlist?list=${LISTE}`, phrase: "" }), ana);
    const finie = (id: string, qui: string) => vi.waitFor(() => {
      const a = importer.avancement(id, qui);
      expect(a?.etat).not.toBe("en cours");
      return a!;
    });

    it("lit le nom et le nombre de titres, et propose l'import aux autres seulement", async () => {
      const id = await partager();
      expect(await lire1(id, ben)).toMatchObject({ titre: "On roule la nuit", precision: "3 titres", importable: true });
      expect((await lire1(id, ana)).importable).toBe(false);
    });

    it("demande la connexion, garde le jeton chiffré, copie une seule fois, puis révoque", async () => {
      const id = await partager();
      expect(await importer.importer(id, ben)).toMatchObject({ etat: "connecter" });

      const u = new URL(youtube.adresseConnexion("etat", "verificateur"));
      expect(u.searchParams.get("redirect_uri")).toBe("https://essai.test/api/recos/youtube/retour");
      expect(u.searchParams.get("code_challenge_method")).toBe("S256");
      expect(u.href).not.toContain("secret");
      expect(await youtube.connecter(ben, "code", "verificateur")).toBe(true);
      const [garde] = await db().select().from(schema.reglageRecos).where(eq(schema.reglageRecos.compteId, ben));
      expect(JSON.stringify(garde)).not.toContain("jeton-durable");

      // Deux touchers de suite : une seule copie.
      const deux = await Promise.all([importer.importer(id, ben), importer.importer(id, ben)]);
      expect(deux.map((d) => d.etat)).toEqual(["en cours", "en cours"]);
      expect(await finie(id, ben)).toMatchObject({ etat: "fait", fait: 3, total: 3, message: null, lien: "https://music.youtube.com/playlist?list=PLcopie012345" });
      // L'API qui donne l'avancement charge sa propre copie du fichier : elle doit voir la copie lancée par l'action.
      vi.resetModules();
      const vuParLApi = await import("@/server/recos/importer");
      expect(vuParLApi.avancement).not.toBe(importer.avancement);
      expect(vuParLApi.avancement(id, ben)).toMatchObject({ etat: "fait", fait: 3 });
      const creees = demandes.filter((d) => d.methode === "POST" && d.adresse.includes("/playlists?"));
      expect(creees).toHaveLength(1);
      expect(creees[0].corps).toContain('"private"');
      expect((await lire1(id, ben)).importee).toContain("PLcopie012345");

      await youtube.deconnecter(ben);
      expect(demandes.at(-1)).toMatchObject({ corps: "token=jeton-durable" });
      expect((await service.reglages(ben)).youtube.connecte).toBe(false);
    });

    it("ne garde rien si l'accès à YouTube est décoché", async () => {
      portee = "openid";
      expect(await youtube.connecter(cleo, "code", "verificateur")).toBe(false);
      expect((await service.reglages(cleo)).youtube.connecte).toBe(false);
    });

    it("accès retiré chez Google : redemande la connexion", async () => {
      const id = await partager();
      await youtube.connecter(cleo, "code", "verificateur");
      refus.jeton = { status: 400, body: { error: "invalid_grant" } };
      expect(await importer.importer(id, cleo)).toMatchObject({ etat: "connecter" });
      expect((await service.reglages(cleo)).youtube.connecte).toBe(false);
    });

    it("quota du jour atteint : le dit, et on pourra recommencer", async () => {
      const id = await partager();
      await youtube.connecter(cleo, "code", "verificateur");
      refus.ajout = { status: 403, body: { error: { errors: [{ reason: "quotaExceeded" }] } } };
      await importer.importer(id, cleo);
      expect(await finie(id, cleo)).toMatchObject({ etat: "echec", message: expect.stringContaining("demain") });
      expect((await lire1(id, cleo)).importee).toBeNull();
    });
  });
});
