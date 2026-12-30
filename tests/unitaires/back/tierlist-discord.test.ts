import sharp from "sharp";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { TierlistDTO } from "@/lib/tierlist";
import type { CompteConnecte } from "@/server/session";

// Envoyer sa tierlist dans le salon Discord : Discord est simulé, rien ne part jamais d'un test.
const carte = (id: string, titre: string, figurine: string | null = null) => ({ id, genre: figurine ? "personne" : "mot", titre, sousTitre: null, figurine, image: null, teinte: 0 }) as const;
const t: TierlistDTO = { id: "0f1e2d3c-4b5a-4987-a654-3210fedcba98", titre: "Les @everyone [ici](http://x)", lignes: ["S", "A"], auteur: null, creeLe: "2026-12-22T00:00:00Z", cartes: [carte("a", "Tacos"), carte("b", "Mamie", "rapide.21100")], nbClassements: 0 };
vi.mock("@/server/tierlist/service", () => ({ lire: async () => t }));
const { envoyerSurDiscord, salonBranche } = await import("@/server/tierlist/discord");

const ADRESSE = "https://discord.com/api/webhooks/123456789012345678/jeton_de-test";
const moi = { id: "u1", nomAffiche: "Le_Test" } as CompteConnecte;
/** Le faux Discord. Le moteur d'image lit ses propres fichiers avec `fetch` : ces appels-là passent. */
const vrai = globalThis.fetch;
function discord(repondre: () => Response) {
  const appel = vi.fn<(url: string, options?: RequestInit) => Response>(repondre);
  vi.spyOn(globalThis, "fetch").mockImplementation(async (url, options) => (String(url).includes("discord") ? appel(String(url), options) : vrai(url, options)));
  return appel;
}
const repond = (statut: number) => discord(() => new Response("{}", { status: statut }));

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
});

describe("tierlist : envoyer sur Discord", () => {
  it("seulement vers un webhook Discord", () => {
    for (const [adresse, branche] of [[ADRESSE, true], [`  ${ADRESSE}\n`, true], ["https://ptb.discord.com/api/v10/webhooks/1/x", true], ["", false], ["http://discord.com/api/webhooks/1/x", false], ["https://discord.com.exemple.fr/api/webhooks/1/x", false], ["https://exemple.fr/api/webhooks/1/x", false]] as const) {
      vi.stubEnv("DISCORD_TIERLIST", adresse);
      expect(salonBranche(), adresse).toBe(branche);
    }
  });

  it("envoie l'image signée, sans pouvoir appeler personne", async () => {
    vi.stubEnv("DISCORD_TIERLIST", ADRESSE);
    vi.stubEnv("ORIGINE_SITE", "https://site.test");
    const appel = repond(200);
    await envoyerSurDiscord(t.id, "01", moi);
    expect(appel).toHaveBeenCalledTimes(1);
    const [url, options] = appel.mock.calls[0];
    expect(url).toBe(`${ADRESSE}?wait=true`);
    const f = options!.body as FormData;
    const message = JSON.parse(f.get("payload_json") as string);
    expect(message.allowed_mentions).toEqual({ parse: [] });
    expect(message.content).toBe(`**Le\\_Test** a fait « Les \\@everyone \\[ici\\]\\(http\\://x\\) »\n[Voir sur le site](<https://site.test/tierlist/${t.id}?de=${moi.id}>)`);
    const image = f.get("files[0]") as File;
    expect(image.name).toBe("tierlist.png");
    expect(await sharp(Buffer.from(await image.arrayBuffer())).metadata()).toMatchObject({ format: "png", width: 1080 });
  });

  it("refuse un classement vide, ou sans salon, sans rien envoyer", async () => {
    const appel = repond(200);
    await expect(envoyerSurDiscord(t.id, "01", moi)).rejects.toMatchObject({ code: "INTERDIT" });
    vi.stubEnv("DISCORD_TIERLIST", ADRESSE);
    await expect(envoyerSurDiscord(t.id, "--", moi)).rejects.toMatchObject({ code: "INVALIDE" });
    expect(appel).not.toHaveBeenCalled();
  });

  it("explique un refus de Discord, sans jamais écrire l'adresse", async () => {
    vi.stubEnv("DISCORD_TIERLIST", ADRESSE);
    const journal = vi.spyOn(console, "error").mockImplementation(() => {});
    for (const [statut, message] of [[404, /plus branché/], [429, /débordé/], [500, /ne répond pas/]] as const) {
      repond(statut);
      await expect(envoyerSurDiscord(t.id, "01", moi)).rejects.toThrow(message);
    }
    discord(() => {
      throw new Error(`échec vers ${ADRESSE}`);
    });
    await expect(envoyerSurDiscord(t.id, "01", moi)).rejects.toThrow(/ne répond pas/);
    expect(JSON.stringify(journal.mock.calls)).not.toContain("jeton_de-test");
  });
});
