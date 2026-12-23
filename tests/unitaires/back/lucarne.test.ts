/** La lucarne : le moteur des duels (en mémoire), puis le classement du tournoi sur une vraie base. */
import { randomBytes } from "node:crypto";
import { afterAll, afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { VueSalonLucarne } from "@/lib/lucarne/duel";
import { pointsVictoire } from "@/lib/lucarne/tournoi";
import type { PartieFinie } from "@/server/activite/service";
import * as m from "@/server/salons/lucarne/moteur";
import { avecBase } from "./outils-base";

const notees = vi.hoisted(() => [] as PartieFinie[]);
vi.mock("@/server/activite/service", async (original) => ({
  ...(await original<typeof import("@/server/activite/service")>()),
  noterPartie: (p: PartieFinie) => notees.push(p),
}));

const duelsGagnes = vi.hoisted(() => [] as string[]);
vi.mock("@/server/lucarne/service", async (original) => ({
  ...(await original<typeof import("@/server/lucarne/service")>()),
  noterDuelGagne: (compteId: string) => duelsGagnes.push(compteId),
}));

const qui = (nom: string, figurine = "nain", compteId: string | null = null) => ({ nom, figurine, compteId, admin: false });

describe("moteur des duels de La lucarne", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    notees.length = 0;
    duelsGagnes.length = 0;
  });
  afterEach(() => {
    m._toutFermer();
    vi.useRealTimers();
  });

  function salon() {
    const code = m.creerSalon();
    const vues = new Map<string, VueSalonLucarne>();
    const images: string[] = [];
    const ecoute = (cle: string) => (t: string) => {
      const x = JSON.parse(t) as { k: string };
      if (x.k === "salon") vues.set(cle, x as VueSalonLucarne);
      else images.push(t);
    };
    const a = m.rejoindre(code, "jeton-a", qui("Le Nain", "nain", "compte-a"));
    m.ecouter(code, "jeton-a", ecoute("a"));
    const b = m.rejoindre(code, "jeton-b", qui("Invité", "base"), "gorille");
    m.ecouter(code, "jeton-b", ecoute("b"));
    return { code, vues, images, a, b };
  }

  it("deux places ; la figurine du compte par défaut, ou celle choisie ; seul l'hôte lance", () => {
    const { code, vues, a, b } = salon();
    expect(() => m.rejoindre(code, "jeton-c", qui("Trois"))).toThrow("complet");
    const v = vues.get("a")!;
    expect(v.joueurs.map((j) => [j.id, j.perso, j.hote])).toEqual([
      [a, "nain", true],
      [b, "gorille", false],
    ]);
    expect(() => m.lancer(code, "jeton-b")).toThrow("Seul");
    expect(new Set(v.joueurs.map((j) => j.couleur)).size).toBe(2);
    m.choisirPerso(code, "jeton-a", "ours");
    m.lancer(code, "jeton-a");
    expect(vues.get("b")).toMatchObject({ phase: "match", duel: [a, b], numero: 1 });
    expect(m._match(code)!.joueurs.map((p) => p.id)).toEqual(["ours", "gorille"]);
    expect(() => m.choisirPerso(code, "jeton-a", "chat")).toThrow("plus le moment");
  });

  it("le serveur fait tourner le match, envoie ses images et joue les touches de chacun, même un appui très court", () => {
    const { code, images } = salon();
    m.lancer(code, "jeton-a");
    m._avancer(code, 100);
    m._avancer(code, 100);
    expect(images.length).toBeGreaterThan(0);
    // Le départ passé, l'invité saute : un appui déjà relâché quand il arrive.
    for (let i = 0; i < 20; i++) m._avancer(code, 100);
    const match = m._match(code)!;
    m.entree(code, "jeton-b", { n: 1, g: false, d: false, saut: false, frappe: false, pouvoir: false, appuis: [1, 0, 0] });
    m._avancer(code, 20);
    expect(match.joueurs[1].vy).toBeGreaterThan(0);
    // L'hôte tient « droite » : il avance.
    const x = match.joueurs[0].x;
    m.entree(code, "jeton-a", { n: 1, g: false, d: true, saut: false, frappe: false, pouvoir: false, appuis: [0, 0, 0] });
    for (let i = 0; i < 5; i++) m._avancer(code, 100);
    expect(match.joueurs[0].x).toBeGreaterThan(x);
  });

  it("à la fin : le score, une victoire de plus, la partie notée ; la revanche repart de zéro", () => {
    const { code, vues, a } = salon();
    m.lancer(code, "jeton-a");
    m._match(code)!.joueurs[0].buts = 2;
    m._finir(code);
    expect(vues.get("a")).toMatchObject({ phase: "fin", score: [2, 0] });
    expect(vues.get("a")!.joueurs.find((j) => j.id === a)!.victoires).toBe(1);
    expect(notees).toHaveLength(1);
    expect(notees[0]).toMatchObject({ jeu: "lucarne", reglages: { mode: "duel" }, resultat: { buts: [2, 0] } });
    expect(notees[0].joueurs.map((j) => [j.nom, j.gagnant])).toEqual([
      ["Le Nain", true],
      ["Invité", false],
    ]);
    // Objectif de la Livreuse : un duel gagné compte pour le compte du gagnant.
    expect(duelsGagnes).toEqual(["compte-a"]);
    m.lancer(code, "jeton-a");
    expect(vues.get("a")).toMatchObject({ phase: "match", numero: 2 });
    expect(m._match(code)!.joueurs[0].buts).toBe(0);
  });

  it("quitter en plein match : l'autre gagne par abandon", () => {
    const { code, vues, b } = salon();
    m.lancer(code, "jeton-a");
    m.quitter(code, "jeton-a");
    expect(vues.get("b")).toMatchObject({ phase: "fin", abandon: expect.any(String) });
    expect(vues.get("b")!.joueurs.map((j) => [j.id, j.victoires, j.hote])).toEqual([[b, 1, true]]);
    expect(notees[0].resultat).toMatchObject({ abandon: true });
  });

  it("parti sans revenir pendant le match : il perd au bout de quelques secondes", () => {
    const code = m.creerSalon();
    const vues = new Map<string, VueSalonLucarne>();
    m.rejoindre(code, "jeton-a", qui("Le Nain"));
    const fin = m.ecouter(code, "jeton-a", () => {});
    m.rejoindre(code, "jeton-b", qui("Le Chat", "chat"));
    m.ecouter(code, "jeton-b", (t) => {
      const x = JSON.parse(t) as VueSalonLucarne;
      if (x.k === "salon") vues.set("b", x);
    });
    m.lancer(code, "jeton-a");
    fin();
    vi.advanceTimersByTime(5_000);
    expect(vues.get("b")!.phase).toBe("match");
    vi.advanceTimersByTime(16_000);
    expect(vues.get("b")).toMatchObject({ phase: "fin", abandon: expect.any(String) });
  });
});

describe.skipIf(!avecBase)("classement de La lucarne (base réelle)", async () => {
  const { like } = await import("drizzle-orm");
  const schema = await import("../../../db/schema");
  const { db, fermerBase } = await import("@/server/db");
  const comptes = await import("@/server/auth/comptes");
  const service = await import("@/server/lucarne/service");

  const s = randomBytes(3).toString("hex");
  async function compteDeTest(nom: string) {
    const cree = await comptes.creerCompte({ identifiant: `l${nom}${s}`, nomAffiche: `${nom}${s}` });
    if (!cree.ok) throw new Error(cree.message);
    return cree.donnees.compteId;
  }
  const [ana, ben] = [await compteDeTest("ana"), await compteDeTest("ben")];

  afterAll(async () => {
    await db().delete(schema.compte).where(like(schema.compte.identifiant, `%${s}`));
    await fermerBase();
  });

  it("garde le meilleur tournoi de chacun, compte les coupes, classe à points égaux au même rang", async () => {
    const tour = (t: number, points: number) => ({ figurine: "nain" as const, tour: t, points, buts: 3, encaisses: 1, duree: 64 });
    expect(await service.enregistrer(ana, tour(0, pointsVictoire(0, 2)))).toBe(true);
    expect(await service.enregistrer(ana, tour(1, 400))).toBe(true);
    expect(await service.enregistrer(ana, tour(0, 150))).toBe(false);
    await service.enregistrer(ana, tour(7, 3000));
    await service.enregistrer(ben, tour(7, 3000));
    const c = await service.classement(ben);
    const miens = c.lignes.filter((l) => l.nom.endsWith(s));
    expect(miens.map((l) => [l.nom, l.points, l.coupes, l.toi])).toEqual([
      [`ana${s}`, 3000, 1, false],
      [`ben${s}`, 3000, 1, true],
    ]);
    expect(miens[0].rang).toBe(miens[1].rang);
    expect(c.connecte).toBe(true);
  });

  it("compte les objectifs de chacun : buts de la tête, matchs sans encaisser, victoires, duels, coupes", async () => {
    expect(await service.lireCompteurs(ben)).toMatchObject({ tetes: 0, victoires: 0, duels: 0, coupes: 1 });
    await service.compterMatch(ben, { gagne: true, encaisses: 0, tetes: 2 });
    await service.compterMatch(ben, { gagne: false, encaisses: 3, tetes: 1 });
    const c = await service.compterMatch(ben, null, true);
    expect(c).toMatchObject({ tetes: 3, propres: 1, victoires: 1, duels: 1, coupes: 1 });
    expect(await service.lireCompteurs(ana)).toMatchObject({ tetes: 0, duels: 0 });
  });
});
