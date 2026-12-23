/** Progression : niveaux et défis du jour (règles pures), puis gains attribués une seule fois sur une vraie base. */
import { randomBytes } from "node:crypto";
import { afterAll, describe, expect, it, vi } from "vitest";
import { jourParis } from "@/lib/jour";
import { BONUS_COMMANDE, cadeauDe, chemin, defisDuJour, etatDesDefis, etatDesExploits, gainsVisiteur, MINAX_BIENVENUE, niveauDe, palier, PLAFOND_VISITEUR, titreDe, type PartieDuJour } from "@/lib/progression";
import { pointsVictoire } from "@/lib/lucarne/tournoi";
import { avecBase } from "./outils-base";

const cookie = vi.hoisted(() => ({ valeur: undefined as string | undefined }));
vi.mock("next/headers", () => ({
  cookies: async () => ({ get: () => (cookie.valeur ? { value: cookie.valeur } : undefined) }),
  headers: async () => new Headers(),
}));

const jours = Array.from({ length: 60 }, (_, i) => new Date(Date.UTC(2026, 11, 22 + i)).toISOString().slice(0, 10));

describe("progression : règles", () => {
  it("monte de niveau quand le palier est plein, le reste continue", () => {
    expect(niveauDe(0)).toEqual({ niveau: 1, xp: 0, palier: 100 });
    expect(niveauDe(99).niveau).toBe(1);
    expect(niveauDe(100)).toEqual({ niveau: 2, xp: 0, palier: 150 });
    const jusquA9 = [1, 2, 3, 4, 5, 6, 7, 8].reduce((t, n) => t + palier(n), 0);
    expect(niveauDe(jusquA9 + 460)).toEqual({ niveau: 9, xp: 460, palier: 500 });
    expect(niveauDe(-5).niveau).toBe(1);
  });

  it("chaque niveau donne quelque chose, un titre au 5e, au 10e et au 15e", () => {
    for (let n = 2; n <= 60; n++) expect(cadeauDe(n).minax > 0 || cadeauDe(n).titre !== null, `niveau ${n}`).toBe(true);
    expect([4, 5, 10, 15, 40].map(titreDe)).toEqual(["Le nouveau", "L'habitué", "Le pilier du comptoir", "Le client douteux", "Le client douteux"]);
  });

  it("trois défis par jour, 100 XP, jamais deux fois le même jeu, et ils changent", () => {
    const vus = new Set<string>();
    for (const jour of jours) {
      const d = defisDuJour(jour);
      expect(d).toHaveLength(3);
      expect(d.reduce((t, x) => t + x.xp, 0)).toBe(100);
      const jeux = d.map((x) => x.jeu).filter(Boolean);
      expect(new Set(jeux).size, jour).toBe(jeux.length);
      d.forEach((x) => vus.add(x.id));
    }
    expect(vus.size).toBe(13);
    expect(jours.slice(1).every((j, i) => defisDuJour(j).map((d) => d.id).join() !== defisDuJour(jours[i]).map((d) => d.id).join())).toBe(true);
  });

  it("compte les vraies parties seulement, sans dépasser le but", () => {
    const jour = jours.find((j) => defisDuJour(j)[2].id === "buts")!;
    const match = (score: number, duree = 60): PartieDuJour => ({ jeu: "lucarne", duree, score, gagnant: false, resultat: null });
    const buts = (parties: PartieDuJour[]) => etatDesDefis(jour, { parties, tierlists: 0 })[2];
    expect(buts([match(2)])).toMatchObject({ n: 2, fait: false });
    expect(buts([match(2), match(9, 5)])).toMatchObject({ n: 2, fait: false });
    expect(buts([match(2), match(4)])).toMatchObject({ n: 3, fait: true });
  });
});

describe("progression : profil", () => {
  it("montre cinq niveaux, jusqu'au prochain titre", () => {
    expect(chemin(1).map((c) => c.niveau)).toEqual([1, 2, 3, 4, 5]);
    expect(chemin(1)[0]).toEqual({ niveau: 1, minax: MINAX_BIENVENUE, titre: null });
    expect(chemin(1)[4].titre).toBe("L'habitué");
    expect(chemin(9).map((c) => c.niveau)).toEqual([9, 10, 11, 12, 15]);
    expect(chemin(40).map((c) => c.niveau)).toEqual([40, 41, 42, 43, 44]);
  });

  it("un exploit s'arrête à son but", () => {
    expect(etatDesExploits({ buts: 240, contrats: 0, etage: 11 }).map((e) => [e.id, e.n, e.but])).toEqual([["buts", 100, 100], ["contrats", 0, 10], ["etage", 11, 15]]);
  });
});

describe("progression : sans compte", () => {
  const journee = (jour: string) => [
    { jour, jeu: "lucarne", duree: 60, score: 5, gagnant: true, resultat: null },
    { jour, jeu: "course", duree: 60, score: 900, gagnant: null, resultat: { billets: 150 } },
    { jour, jeu: "etage", duree: 60, score: 4, gagnant: true, resultat: { etage: 6 } },
    { jour, jeu: "plus", duree: 60, score: 240, gagnant: null, resultat: { kilos: 240 } },
    { jour, jeu: "neuf", duree: 60, score: 70, gagnant: null, resultat: { hauteur: 70 } },
  ];

  it("met de côté les défis faits, les plus récents d'abord, sans dépasser le plafond", () => {
    expect(gainsVisiteur([])).toEqual([]);
    const un = gainsVisiteur(journee(jours[0]));
    expect(un.every((g) => g.cle.startsWith(`defi:${jours[0]}:`))).toBe(true);
    expect(un.reduce((t, g) => t + g.xp, 0)).toBeGreaterThanOrEqual(70);
    const beaucoup = gainsVisiteur(jours.slice(0, 20).flatMap(journee));
    const total = beaucoup.reduce((t, g) => t + g.xp, 0);
    expect(total).toBeGreaterThan(PLAFOND_VISITEUR - 20);
    expect(total).toBeLessThanOrEqual(PLAFOND_VISITEUR);
    expect(beaucoup[0].cle).toContain(jours[19]);
  });
});

describe.skipIf(!avecBase)("progression (base réelle)", async () => {
  const { eq, inArray, like } = await import("drizzle-orm");
  const schema = await import("../../../db/schema");
  const { db, fermerBase } = await import("@/server/db");
  const { creerSession } = await import("@/server/auth/sessions");
  const comptes = await import("@/server/auth/comptes");
  const { enregistrerPartie } = await import("@/server/activite/service");
  const service = await import("@/server/progression/service");
  const visiteur = await import("@/server/progression/visiteur");
  const { jetonAppareil } = await import("@/server/salons/joueur");
  const { gainsVus, acheterObjet, porterObjet } = await import("@/server/progression/actions");

  const s = randomBytes(3).toString("hex");
  const parties: string[] = [];
  async function compteDeTest(nom: string) {
    const cree = await comptes.creerCompte({ identifiant: `p${nom}${s}`, nomAffiche: `${nom}${s}` });
    if (!cree.ok) throw new Error(cree.message);
    return cree.donnees.compteId;
  }
  /** De quoi finir n'importe quel défi de partie du jour, à midi à Paris. */
  const midi = new Date("2027-01-10T11:00:00Z");
  const jour = jourParis(midi);
  async function jouerTout(compteId: string, fin = midi) {
    const debut = new Date(fin.getTime() - 60_000);
    const j = (score: number | null, gagnant: boolean | null) => [{ compteId, nom: "x", score, gagnant }];
    parties.push(await enregistrerPartie({ jeu: "lucarne", debut, fin, joueurs: j(5, true) }));
    parties.push(await enregistrerPartie({ jeu: "course", debut, fin, resultat: { billets: 150 }, joueurs: j(900, null) }));
    parties.push(await enregistrerPartie({ jeu: "etage", debut, fin, resultat: { etage: 6 }, joueurs: j(4, true) }));
    parties.push(await enregistrerPartie({ jeu: "plus", debut, fin, resultat: { kilos: 240 }, joueurs: j(240, null) }));
    parties.push(await enregistrerPartie({ jeu: "neuf", debut, fin, resultat: { hauteur: 70 }, joueurs: j(70, null) }));
  }
  async function classerUneTierlist(compteId: string, le = midi) {
    const [t] = await db().insert(schema.tierlist).values({ titre: `t${s}`, auteurId: compteId, cartes: [], lignes: ["S"] } as unknown as typeof schema.tierlist.$inferInsert).returning({ id: schema.tierlist.id });
    await db().insert(schema.classementTierlist).values({ tierlistId: t.id, compteId, places: {}, majLe: le });
    return t.id;
  }
  const totaux = async (id: string) => (await db().select().from(schema.progression).where(eq(schema.progression.compteId, id)))[0];

  afterAll(async () => {
    if (parties.length) await db().delete(schema.partie).where(inArray(schema.partie.id, parties));
    await db().delete(schema.tierlist).where(eq(schema.tierlist.titre, `t${s}`));
    await db().delete(schema.compte).where(like(schema.compte.identifiant, `%${s}`));
    vi.unstubAllEnvs();
    await fermerBase();
  });

  it("à l'arrivée : de quoi s'offrir un objet, niveau 1, rien à annoncer", async () => {
    const id = await compteDeTest("neuf");
    const c = await service.avancer(id, midi);
    expect(c).toMatchObject({ faits: 0, finie: false, gains: [], progression: { niveau: 1, xp: 0, minax: MINAX_BIENVENUE, titre: "Le nouveau" } });
    expect((await service.avancer(id, midi)).progression.minax).toBe(MINAX_BIENVENUE);
  });

  it("une commande finie est payée une seule fois, même demandée dix fois en même temps", async () => {
    const id = await compteDeTest("plein");
    await jouerTout(id);
    await classerUneTierlist(id);
    await Promise.all(Array.from({ length: 10 }, () => service.avancer(id, midi)));
    const c = await service.avancer(id, midi);
    const niveau2 = cadeauDe(2).minax;
    expect(c).toMatchObject({ faits: 3, finie: true, progression: { niveau: 2, xp: 0, minax: MINAX_BIENVENUE + BONUS_COMMANDE + niveau2 } });
    expect(await totaux(id)).toMatchObject({ xp: 100, minax: MINAX_BIENVENUE + BONUS_COMMANDE + niveau2 });
    expect(c.gains.map((g) => g.cle).sort()).toEqual([`commande:${jour}`, ...c.defis.map((d) => `defi:${jour}:${d.id}`), "niveau:2"].sort());
    // Le lendemain : d'autres défis, à refaire.
    const demain = new Date(midi.getTime() + 24 * 3_600_000);
    expect(await service.avancer(id, demain)).toMatchObject({ faits: 0, finie: false });
  });

  it("une partie d'hier ne compte pas aujourd'hui (minuit à Paris)", async () => {
    const id = await compteDeTest("hier");
    await jouerTout(id, new Date("2027-01-09T22:59:00Z")); // 23 h 59 à Paris
    expect((await service.avancer(id, new Date("2027-01-09T23:01:00Z"))).faits).toBe(0); // 0 h 01 le 10
  });

  it("achète une seule fois, au prix du catalogue, et porte tout de suite", async () => {
    const id = await compteDeTest("achat");
    await Promise.all([service.acheter(id, "fantome"), service.acheter(id, "fantome"), service.acheter(id, "fantome")]);
    const c = await service.avancer(id);
    expect(c).toMatchObject({ possedes: ["fantome"], tenue: { compagnon: "fantome", aura: null }, progression: { minax: MINAX_BIENVENUE - 75 }, gains: [] });
    await expect(service.acheter(id, "braise")).rejects.toThrow("Il te manque 75 Minax.");
    await expect(service.acheter(id, "tresor")).rejects.toThrow();
    expect((await totaux(id)).minax).toBe(25);
  });

  it("deux achats en même temps ne dépensent pas deux fois les mêmes Minax", async () => {
    const id = await compteDeTest("double");
    const r = await Promise.allSettled([service.acheter(id, "fantome"), service.acheter(id, "pirate")]);
    expect(r.filter((x) => x.status === "fulfilled")).toHaveLength(1);
    expect((await service.avancer(id)).possedes).toHaveLength(1);
  });

  it("ne porte que ce qui est à soi, dans son rayon", async () => {
    const id = await compteDeTest("porte");
    await service.acheter(id, "fantome");
    await expect(service.porter(id, "aura", "fantome")).rejects.toThrow();
    await expect(service.porter(id, "aura", "braise")).rejects.toThrow("Cet objet n'est pas à toi.");
    await service.porter(id, "compagnon", null);
    expect((await service.avancer(id)).tenue).toEqual({ compagnon: null, aura: null });
  });

  it("L'IA vient avec Le Randonneur, sans rien payer, et repart avec lui", async () => {
    const id = await compteDeTest("rando");
    expect(await comptes.choisirFigurine(id, "randonneur")).toMatchObject({ ok: true });
    expect(await service.avancer(id)).toMatchObject({ possedes: ["fee"], tenue: { compagnon: "fee" } });
    await service.acheter(id, "fee");
    expect((await service.avancer(id)).progression.minax).toBe(MINAX_BIENVENUE);
    await service.acheter(id, "fantome");
    expect((await service.avancer(id)).tenue.compagnon).toBe("fantome");
    await service.porter(id, "compagnon", "fee");
    await comptes.choisirFigurine(id, "nain");
    expect(await service.avancer(id)).toMatchObject({ possedes: ["fantome"], tenue: { compagnon: null } });
    await expect(service.porter(id, "compagnon", "fee")).rejects.toThrow("Cet objet n'est pas à toi.");
  });

  it("les exploits suivent l'historique du compte, et de lui seul", async () => {
    vi.stubEnv("DONNEES", "base");
    const { exploits } = await import("@/server/progression/exploits");
    const [id, autre] = [await compteDeTest("exploit"), await compteDeTest("rien")];
    await jouerTout(id);
    await jouerTout(id);
    expect((await exploits(id)).map((e) => e.n)).toEqual([10, 0, 6]);
    expect((await exploits(autre)).map((e) => e.n)).toEqual([0, 0, 0]);
  });

  it("le Bazar et la tenue demandent un compte", async () => {
    vi.stubEnv("DONNEES", "base");
    cookie.valeur = undefined;
    expect(await acheterObjet("fantome")).toMatchObject({ ok: false, erreur: "NON_CONNECTE" });
    expect(await porterObjet("aura", null)).toMatchObject({ ok: false, erreur: "NON_CONNECTE" });
  });

  it("sans compte : l'XP attend sur l'appareil, et passe une seule fois au compte créé", async () => {
    cookie.valeur = undefined;
    expect(await visiteur.commandeAppareil(midi)).toMatchObject({ aGarder: 0 });
    cookie.valeur = randomBytes(24).toString("base64url");
    const appareil = await jetonAppareil();
    const hier = new Date(midi.getTime() - 24 * 3_600_000);
    for (const fin of [hier, midi]) {
      const debut = new Date(fin.getTime() - 60_000);
      const moi = { compteId: null, appareil, nom: "Sans compte", gagnant: true };
      parties.push(await enregistrerPartie({ jeu: "lucarne", debut, fin, joueurs: [{ ...moi, score: 5 }] }));
      parties.push(await enregistrerPartie({ jeu: "course", debut, fin, resultat: { billets: 150 }, joueurs: [moi] }));
      parties.push(await enregistrerPartie({ jeu: "etage", debut, fin, resultat: { etage: 6 }, joueurs: [moi] }));
      parties.push(await enregistrerPartie({ jeu: "plus", debut, fin, resultat: { kilos: 240 }, joueurs: [{ ...moi, score: 240 }] }));
      parties.push(await enregistrerPartie({ jeu: "neuf", debut, fin, resultat: { hauteur: 70 }, joueurs: [{ ...moi, score: 70 }] }));
    }
    const { aGarder, defis } = await visiteur.commandeAppareil(midi);
    expect(aGarder).toBeGreaterThanOrEqual(140);
    expect(aGarder).toBeLessThanOrEqual(PLAFOND_VISITEUR);

    const [a, b] = [await compteDeTest("visa"), await compteDeTest("visb")];
    await Promise.all([visiteur.reprendreAppareil(a, midi), visiteur.reprendreAppareil(a, midi)]);
    await visiteur.reprendreAppareil(b, midi);
    expect((await totaux(a)).xp).toBe(aGarder);
    expect((await service.avancer(a, midi)).faits).toBe(defis.filter((d) => d.fait).length);
    expect((await service.avancer(b, midi)).progression.xp).toBe(0);
    expect((await visiteur.commandeAppareil(midi)).aGarder).toBe(0);
    cookie.valeur = undefined;
  });

  it("sans compte : le meilleur score de l'appareil entre au classement du compte créé, sans noter la partie deux fois", async () => {
    const [course, neuf, plus, lucarne] = await Promise.all([import("@/server/course-du-rat/service"), import("@/server/neuf-vies/service"), import("@/server/plus-ou-moins/service"), import("@/server/lucarne/service")]);
    cookie.valeur = randomBytes(24).toString("base64url");
    const appareil = await jetonAppareil();
    const debut = new Date(midi.getTime() - 90_000);
    const noter = async (jeu: "course" | "neuf" | "plus" | "lucarne", score: number, resultat: Record<string, unknown>, reglages: Record<string, unknown> | null = null) =>
      parties.push(await enregistrerPartie({ jeu, debut, fin: midi, reglages, resultat, joueurs: [{ compteId: null, appareil, nom: "Sans compte", figurine: "nain", score }] }));
    for (const magot of [120, 302, 45]) await noter("course", magot, { magot, billets: 9 });
    for (const hauteur of [70, 12]) await noter("neuf", hauteur, { hauteur, sardines: 3 });
    for (const kilos of [40, 90]) await noter("plus", kilos, { kilos, bonnes: 4 }, { sujet: "tout" });
    await noter("lucarne", 3, { adversaire: "ours", buts: 3, encaisses: 1, points: pointsVictoire(0, 2) }, { mode: "tournoi", tour: 0 });
    await noter("lucarne", 9, { adversaire: "ours", buts: 9, encaisses: 0 }, { mode: "rapide" });

    const id = await compteDeTest("records");
    await visiteur.reprendreAppareil(id, midi);
    expect((await course.classement(id)).moi?.magot).toBe(302);
    expect((await neuf.classement(id)).moi?.hauteur).toBe(70);
    expect((await plus.classement(id)).moi?.kilos).toBe(90);
    expect((await lucarne.classement(id)).moi?.points).toBe(pointsVictoire(0, 2));
    expect(await db().select().from(schema.partieJoueur).where(eq(schema.partieJoueur.compteId, id))).toHaveLength(9);
    cookie.valeur = undefined;
  });

  it("l'empreinte de l'appareil n'est gardée que pour qui joue sans compte", async () => {
    const id = await compteDeTest("empreinte");
    const partieId = await enregistrerPartie({ jeu: "course", debut: midi, fin: midi, joueurs: [{ compteId: id, appareil: "x", nom: "x" }] });
    parties.push(partieId);
    expect((await db().select().from(schema.partieJoueur).where(eq(schema.partieJoueur.partieId, partieId)))[0].appareil).toBeNull();
  });

  it("chacun ne marque comme vus que ses propres gains", async () => {
    const [a, b] = [await compteDeTest("vua"), await compteDeTest("vub")];
    for (const id of [a, b]) {
      await jouerTout(id);
      await service.avancer(id, midi);
    }
    vi.stubEnv("DONNEES", "base");
    cookie.valeur = await creerSession(a);
    const cles = (await service.avancer(a, midi)).gains.map((g) => g.cle);
    expect(cles.length).toBeGreaterThan(0);
    expect((await gainsVus(cles)).ok).toBe(true);
    expect((await service.avancer(a, midi)).gains).toEqual([]);
    expect((await service.avancer(b, midi)).gains.length).toBe(cles.length);
    cookie.valeur = undefined;
    expect(await gainsVus(cles)).toMatchObject({ ok: false, erreur: "NON_CONNECTE" });
  });
});
