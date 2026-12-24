/** Favoris et derniers jeux joués de la page Jeux, sur une vraie base (src/server/jeux-ranges/). */
import { randomBytes } from "node:crypto";
import { afterAll, describe, expect, it, vi } from "vitest";
import { avecBase } from "./outils-base";

const cookie = vi.hoisted(() => ({ valeurs: {} as Record<string, string> }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: (nom: string) => (cookie.valeurs[nom] ? { value: cookie.valeurs[nom] } : undefined) }),
  headers: async () => new Headers(),
}));

describe.skipIf(!avecBase)("favoris et jeux récents (base réelle)", async () => {
  const { inArray, like } = await import("drizzle-orm");
  const schema = await import("../../../db/schema");
  const { db, fermerBase } = await import("@/server/db");
  const comptes = await import("@/server/auth/comptes");
  const { creerSession } = await import("@/server/auth/sessions");
  const { NOM_COOKIE_SESSION } = await import("@/server/session");
  const activite = await import("@/server/activite/service");
  const service = await import("@/server/jeux-ranges/service");
  const { mettreEnFavori } = await import("@/server/jeux-ranges/actions");

  const s = randomBytes(3).toString("hex");
  const compte = async (nom: string) => {
    const cree = await comptes.creerCompte({ identifiant: `j${nom}${s}`, nomAffiche: `${nom}${s}` });
    if (!cree.ok) throw new Error(cree.message);
    return cree.donnees.compteId;
  };
  const [ana, ben] = [await compte("ana"), await compte("ben")];
  const parties: string[] = [];
  const appareil = `appareil-${s}`;
  const maintenant = new Date("2026-12-24T12:00:00Z");
  const ilYA = (minutes: number) => new Date(maintenant.getTime() - minutes * 60_000);
  async function jouer(jeu: Parameters<typeof activite.enregistrerPartie>[0]["jeu"], minutes: number, qui: { compteId: string | null; appareil?: string }) {
    const fin = ilYA(minutes);
    const id = await activite.enregistrerPartie({ jeu, debut: new Date(fin.getTime() - 60_000), fin, joueurs: [{ nom: "x", figurine: "base", score: 1, ...qui }] });
    parties.push(id);
  }

  afterAll(async () => {
    if (parties.length) await db().delete(schema.partie).where(inArray(schema.partie.id, parties));
    await db().delete(schema.tierlist).where(like(schema.tierlist.titre, `%${s}`));
    await db().delete(schema.compte).where(like(schema.compte.identifiant, `%${s}`));
    await fermerBase();
  });

  it("met en favori et retire, sans doublon, compte par compte", async () => {
    await service.changerFavoris(ana, ["lucarne"], true);
    await service.changerFavoris(ana, ["lucarne", "nain"], true);
    await service.changerFavoris(ben, ["file"], true);
    expect([...(await service.mesJeux(ana)).favoris].sort()).toEqual(["lucarne", "nain"]);
    await service.changerFavoris(ana, ["lucarne", "tour"], false);
    await service.changerFavoris(ana, [], false);
    expect((await service.mesJeux(ana)).favoris).toEqual(["nain"]);
    expect((await service.mesJeux(ben)).favoris).toEqual(["file"]);
  });

  it("l'action demande un compte, et un jeu qui existe", async () => {
    vi.stubEnv("DONNEES", "base");
    expect(await mettreEnFavori(["bal"], true)).toMatchObject({ ok: false });
    cookie.valeurs[NOM_COOKIE_SESSION] = await creerSession(ben);
    expect(await mettreEnFavori(["inconnu"] as never, true)).toMatchObject({ ok: false });
    expect(await mettreEnFavori(["bal"], true)).toEqual({ ok: true, donnees: null });
    expect([...(await service.mesJeux(ben)).favoris].sort()).toEqual(["bal", "file"]);
    cookie.valeurs = {};
    vi.unstubAllEnvs();
  });

  it("les récents : une fois par jeu, le dernier joué d'abord, chacun les siens", async () => {
    await jouer("course", 300, { compteId: ana });
    await jouer("nain", 100, { compteId: ana });
    await jouer("course", 40, { compteId: ana });
    await jouer("file", 5, { compteId: ben });
    expect(await service.recentsDuCompte(ana, maintenant)).toEqual([
      { jeu: "course", quand: "Il y a 40 min" },
      { jeu: "nain", quand: "Il y a 1 h" },
    ]);
  });

  it("la tour, la Tierlist et le contrat comptent aussi, sans être dans l'historique des parties", async () => {
    await db().insert(schema.tourGobelin).values({ compteId: ana, etat: {}, majLe: ilYA(10) });
    await db().insert(schema.tierlist).values({ titre: `Essai ${s}`, lignes: ["S"], auteurId: ana, creeLe: ilYA(20) });
    await db().insert(schema.missionContrat).values({ auteurId: ana, texte: "Dire bonjour", sorte: "vraie_vie", creeLe: ilYA(30) });
    await db().insert(schema.contrat).values({ tueurId: ben, cibleId: ana, texte: "Dire bonjour", sorte: "vraie_vie", accepteLe: ilYA(3) });
    expect((await service.recentsDuCompte(ana, maintenant)).map((r) => r.jeu)).toEqual(["tour", "tierlist", "contrat", "course", "nain"]);
    expect((await service.recentsDuCompte(ben, maintenant)).map((r) => r.jeu)).toEqual(["contrat", "file"]);
  });

  it("sans compte : les parties de l'appareil, pas celles d'un compte", async () => {
    await jouer("plus", 60 * 24, { compteId: null, appareil });
    await jouer("bal", 2, { compteId: ana, appareil });
    expect(await service.recentsDeLAppareil(appareil, maintenant)).toEqual([{ jeu: "plus", quand: "Hier" }]);
    expect(await service.recentsDeLAppareil("un-autre", maintenant)).toEqual([]);
  });
});
