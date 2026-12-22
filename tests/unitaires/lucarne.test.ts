/** La lucarne (docs/design/lucarne/README.md) : les règles du match, le tournoi, les images du duel. */
import { afterEach, describe, expect, it, vi } from "vitest";
import { creerManette, creerSuivi, emballer, type ImageMatch } from "@/lib/lucarne/duel";
import { compter, COMPTEURS_VIDES, enFetes, estDebloque, estVisible, joursDeFetes, lireCompteurs, nouveaux, plusProche } from "@/lib/lucarne/objectifs";
import { ARRET, creerIA, creerMatch, FIGURINES, IDS_A_GAGNER, IDS_DE_BASE, IDS_FIGURINES, PAS, pas, TERRAIN, type IdFigurine, type Match } from "@/lib/lucarne/regles";
import { adversairesDe, NB_TOURS, niveauDuTour, pointsMax, pointsVictoire, tourPlausible } from "@/lib/lucarne/tournoi";

/** Un hasard rejouable : les ordinateurs tirent au sort leurs gestes, et un match peut sinon durer plus que `max` (but en or). */
function hasardFixe(graine: number) {
  let a = graine >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Joue un match entre deux ordinateurs jusqu'au bout (but en or compris), au plus `max` secondes. */
function jouer(m: Match, max = 240) {
  for (let t = 0; t < max && !m.fini; t += PAS) pas(m, PAS);
  return m;
}

describe("le match", () => {
  afterEach(() => vi.restoreAllMocks());

  it("neuf figurines de départ et sept à gagner, chacune avec un surnom, un pouvoir et des mesures", () => {
    expect(FIGURINES.map((f) => f.id)).toEqual([...IDS_FIGURINES]);
    expect([IDS_DE_BASE.length, IDS_A_GAGNER.length]).toEqual([9, 8]);
    for (const f of FIGURINES) {
      expect(f.nom).toMatch(/^(Le |La |L')/);
      expect(f.pouvoir.length).toBeGreaterThan(0);
    }
  });

  it("deux ordinateurs jouent un match jusqu'au bout, sans sortir du terrain ni casser les nombres", () => {
    vi.spyOn(Math, "random").mockImplementation(hasardFixe(2026));
    for (const [a, b] of [["nain", "gorille"], ["chat", "parrain"], ["randonneur", "durag"], ["ours", "coureur"], ["gobelin", "nain"]] as const) {
      const m = creerMatch(a, b);
      m.joueurs[0].ia = creerIA(0.6);
      m.joueurs[1].ia = creerIA(0.6);
      jouer(m);
      expect(m.fini, `${a} contre ${b}`).toBe(true);
      expect(m.joueurs[0].buts).not.toBe(m.joueurs[1].buts);
      for (const p of m.joueurs) {
        expect(Number.isFinite(p.x) && Number.isFinite(p.y)).toBe(true);
        expect(p.x).toBeGreaterThanOrEqual(-TERRAIN.PROF - 1);
        expect(p.x).toBeLessThanOrEqual(TERRAIN.L + TERRAIN.PROF + 1);
      }
    }
  });

  it("le ballon ne reste jamais coincé entre deux joueurs qui poussent", () => {
    for (const [a, b] of [["nain", "ours"], ["gorille", "chat"], ["gobelin", "parrain"]] as const) {
      const m = creerMatch(a, b);
      m.etat = "jeu";
      const [ja, jb] = m.joueurs;
      ja.x = 8; jb.x = 10;
      m.ballons[0].x = 9; m.ballons[0].y = 0.4; m.ballons[0].vx = 0; m.ballons[0].vy = 0;
      let coince = 0, pire = 0, sorti = false;
      for (let t = 0; t < 3; t += PAS) {
        // Chacun pousse vers l'autre, sans sauter ni frapper.
        ja.entree.d = true; jb.entree.g = true;
        pas(m, PAS);
        const bl = m.ballons[0];
        const entre = (bl.x - ja.x) * (bl.x - jb.x) < 0 && bl.y < 1.5;
        coince = entre ? coince + PAS : 0;
        pire = Math.max(pire, coince);
        if (bl.y > 2.5) sorti = true;
      }
      expect(sorti, `${a} contre ${b}`).toBe(true);
      expect(pire, `${a} contre ${b}`).toBeLessThan(0.6);
    }
  });

  it("un ballon posé sur le toit d'une cage roule et retombe en jeu", () => {
    for (const [x, cote] of [[-0.9, 1], [TERRAIN.L + 0.9, -1]] as const) {
      const m = creerMatch("nain", "ours");
      m.etat = "jeu";
      m.joueurs[0].x = 6; m.joueurs[1].x = 12;
      const b = m.ballons[0];
      b.x = x; b.y = TERRAIN.BUT + b.r + 0.07; b.vx = 0; b.vy = 0;
      for (let t = 0; t < 2.5; t += PAS) pas(m, PAS);
      expect((m.ballons[0].x - (cote > 0 ? 0 : TERRAIN.L)) * cote, `toit ${cote > 0 ? "gauche" : "droit"}`).toBeGreaterThan(0.3);
    }
  });

  it("les huit personnages à gagner jouent un match jusqu'au bout, pouvoirs compris", () => {
    const paires: [IdFigurine, IdFigurine][] = [["rat", "controleur"], ["fee", "troll"], ["troll", "livreur"], ["arbitre", "dore"], ["pere-noel", "rat"], ["dore", "arbitre"], ["dore", "dore"]];
    for (const [a, b] of paires) {
      const m = creerMatch(a, b);
      m.joueurs[0].ia = creerIA(0.7);
      m.joueurs[1].ia = creerIA(0.7);
      jouer(m, 400);
      expect(m.fini, `${a} contre ${b}`).toBe(true);
      for (const p of m.joueurs) expect(Number.isFinite(p.x) && Number.isFinite(p.y), `${a} contre ${b}`).toBe(true);
    }
  });

  it("chaque pouvoir fait ce que dit sa fiche", () => {
    /** Un match en cours, la jauge de A pleine, puis A lance son pouvoir. */
    const lancer = (a: IdFigurine, b: IdFigurine = "ours") => {
      const m = creerMatch(a, b);
      m.etat = "jeu";
      m.joueurs[0].jauge = 1;
      m.joueurs[1].jauge = 0.8;
      m.joueurs[0].entree.pouvoir = true;
      pas(m, PAS);
      m.joueurs[0].entree.pouvoir = false;
      return m;
    };
    let m = lancer("controleur");
    expect(m.joueurs[1].sonne).toBeGreaterThan(1.9);
    expect(m.joueurs[1].amende).toBeGreaterThan(1.9);
    expect(m.joueurs[1].jauge).toBeLessThan(0.01);

    m = lancer("arbitre");
    expect(m.joueurs[1].exclu).toBeGreaterThan(2.9);
    for (let t = 0; t < 3.1; t += PAS) pas(m, PAS);
    expect(m.joueurs[1].exclu).toBe(0);
    expect(m.joueurs[1].y).toBeGreaterThanOrEqual(0);
    expect(m.evenements.some((e) => e.type === "retour")).toBe(true);

    m = lancer("troll");
    expect(m.tour).toMatchObject({ troll: true, duree: 4 });

    m = lancer("pere-noel");
    expect(m.joueurs[1].glaceT).toBeGreaterThan(4.9);
    expect(m.neige).toBeGreaterThan(4.9);

    // L'IA : l'adversaire qui pousse à droite part à gauche.
    m = lancer("fee");
    expect(m.joueurs[1].bugT).toBeGreaterThan(3.9);
    const bug = m.joueurs[1], x0 = bug.x;
    bug.entree.d = true;
    for (let t = 0; t < 0.5; t += PAS) pas(m, PAS);
    expect(bug.x).toBeLessThan(x0);

    m = lancer("rat");
    expect(m.joueurs[0].sprintT).toBeGreaterThan(2.9);

    m = lancer("livreur");
    const o = m.joueurs[1];
    o.x = 12;
    for (let t = 0; t < 1.5 && o.sonne <= 0; t += PAS) pas(m, PAS);
    expect(o.sonne).toBeGreaterThan(1.5);

    // La Figurine d'or copie le pouvoir de l'adversaire.
    m = lancer("dore", "controleur");
    expect(m.joueurs[1].amende).toBeGreaterThan(1.9);
    expect(m.evenements.find((e) => e.type === "copie")).toMatchObject({ id: "controleur" });
  });

  it("un ballon arrêté sur la ligne de but finit au fond, l'ordinateur planté devant", () => {
    // Position relevée sur des matchs entre ordinateurs qui ne finissaient jamais : ballon à 18,3 (terrain de 18), défenseur à 17,45.
    for (const x of [18.1, 18.2, 18.31]) {
      const m = creerMatch("troll", "livreur");
      m.etat = "jeu";
      m.joueurs[0].x = 7;
      m.joueurs[1].x = 17.45;
      Object.assign(m.ballons[0], { x, y: m.ballons[0].r, vx: 0, vy: 0, dernier: 0 });
      for (let t = 0; t < 3 && m.etat === "jeu"; t += PAS) pas(m, PAS);
      expect(m.joueurs[0].buts, `ballon à ${x}`).toBe(1);
    }
  });

  it("un ballon arrêté au sol repart en l'air au bout de quelques secondes", () => {
    const m = creerMatch("nain", "ours");
    m.etat = "jeu";
    m.joueurs[0].x = 3;
    m.joueurs[1].x = 15;
    const b = m.ballons[0];
    Object.assign(b, { x: 9, y: b.r, vx: 0, vy: 0 });
    for (let t = 0; t < ARRET - 0.2; t += PAS) pas(m, PAS);
    expect(b.y).toBeCloseTo(b.r, 2);
    for (let t = 0; t < 0.5; t += PAS) pas(m, PAS);
    expect(b.y).toBeGreaterThan(b.r + 0.5);
  });

  it("un but de la tête compte pour l'objectif du Rat", () => {
    const m = creerMatch("nain", "ours");
    m.etat = "jeu";
    m.joueurs[1].x = 4;
    const b = m.ballons[0];
    Object.assign(b, { x: TERRAIN.L + 0.6, y: 1.5, vx: 5, vy: 0, dernier: 0, dernierType: "tete" });
    pas(m, PAS);
    expect(m.joueurs[0].buts).toBe(1);
    expect(m.joueurs[0].tetes).toBe(1);
  });

  it("le pouvoir se recharge, et part quand on appuie", () => {
    const m = creerMatch("gorille", "ours");
    for (let t = 0; t < 40; t += PAS) pas(m, PAS);
    const g = m.joueurs[0];
    expect(g.jauge).toBe(1);
    g.entree.pouvoir = true;
    pas(m, PAS);
    expect(g.jauge).toBeLessThan(1);
  });
});

describe("le tournoi", () => {
  it("huit adversaires, jamais soi-même, de plus en plus forts", () => {
    for (const id of IDS_FIGURINES) {
      const adv = adversairesDe(id);
      expect(adv).toHaveLength(NB_TOURS);
      expect(adv).not.toContain(id);
    }
    expect(niveauDuTour(7)).toBeGreaterThan(niveauDuTour(0));
  });

  it("accepte un vrai tour gagné, refuse ce qui ne peut pas arriver", () => {
    const ok = { figurine: "nain" as const, tour: 2, points: pointsVictoire(0, 1) + pointsVictoire(1, 2) + pointsVictoire(2, 1), buts: 3, encaisses: 2, duree: 64 };
    expect(tourPlausible(ok)).toBe(true);
    expect(tourPlausible({ ...ok, buts: 1, encaisses: 2 })).toBe(false);
    expect(tourPlausible({ ...ok, points: pointsMax(2) + 1 })).toBe(false);
    expect(tourPlausible({ ...ok, tour: NB_TOURS })).toBe(false);
    expect(tourPlausible({ ...ok, duree: 5 })).toBe(false);
  });
});

describe("les personnages à gagner", () => {
  const noel = new Date("2026-12-20T12:00:00Z");
  const ete = new Date("2027-06-20T12:00:00Z");

  it("au départ, seules les neuf figurines de départ sont jouables ; le Père Noël ne se montre que pendant les fêtes", () => {
    for (const id of IDS_DE_BASE) expect(estDebloque(id, COMPTEURS_VIDES)).toBe(true);
    for (const id of IDS_A_GAGNER) expect(estDebloque(id, COMPTEURS_VIDES)).toBe(false);
    expect(estVisible("pere-noel", COMPTEURS_VIDES, noel)).toBe(true);
    expect(estVisible("pere-noel", COMPTEURS_VIDES, ete)).toBe(false);
    expect(estVisible("pere-noel", { ...COMPTEURS_VIDES, noel: 3 }, ete)).toBe(true);
  });

  it("les fêtes vont du 1er décembre au 2 janvier, heure de Paris", () => {
    expect(enFetes(new Date("2026-11-30T22:59:00Z"))).toBe(false);
    expect(enFetes(new Date("2026-11-30T23:01:00Z"))).toBe(true);
    expect(enFetes(new Date("2027-01-02T22:00:00Z"))).toBe(true);
    expect(enFetes(new Date("2027-01-02T23:01:00Z"))).toBe(false);
    expect(joursDeFetes(new Date("2026-12-31T12:00:00Z"))).toBe(3);
    expect(joursDeFetes(ete)).toBe(0);
  });

  it("chaque match compte : buts de la tête, victoires, matchs sans encaisser, victoires des fêtes", () => {
    let c = compter(COMPTEURS_VIDES, { gagne: true, encaisses: 0, tetes: 2 }, noel);
    c = compter(c, { gagne: false, encaisses: 1, tetes: 3 }, noel);
    c = compter(c, { gagne: true, encaisses: 2, tetes: 0 }, ete);
    expect(c).toEqual({ tetes: 5, propres: 1, victoires: 2, duels: 0, noel: 1, coupes: 0 });
    expect(nouveaux(COMPTEURS_VIDES, c)).toEqual(["rat"]);
  });

  it("la Figurine d'or arrive après les cinq autres, l'objectif le plus proche est proposé", () => {
    const presque = { tetes: 5, propres: 3, victoires: 10, duels: 1, noel: 0, coupes: 0 };
    expect(estDebloque("dore", presque)).toBe(false);
    expect(plusProche(presque, ete)).toEqual({ id: "arbitre", valeur: 0, total: 1 });
    expect(nouveaux(presque, { ...presque, coupes: 1 })).toEqual(["arbitre", "dore"]);
    expect(plusProche({ ...presque, coupes: 1, noel: 3 }, noel)).toBeNull();
  });

  it("des compteurs abîmés sur l'appareil valent zéro", () => {
    expect(lireCompteurs({ tetes: -3, victoires: "dix", propres: 2.7, duels: Infinity })).toEqual({ ...COMPTEURS_VIDES, propres: 2 });
    expect(lireCompteurs(null)).toEqual(COMPTEURS_VIDES);
  });
});

describe("le duel", () => {
  it("l'image envoyée ne garde que l'état du match, et l'écran dessine entre deux images", () => {
    const m = creerMatch("chat", "nain");
    m.joueurs[0].ia = creerIA(0.5);
    const texte = emballer(m, 1000, [{ type: "sifflet" }]);
    expect(texte).not.toContain('"pouvoir":"');
    const i1 = JSON.parse(texte) as ImageMatch;
    expect(i1.s.joueurs[0]).not.toHaveProperty("ia");
    expect(i1.e).toEqual([{ type: "sifflet" }]);
    m.joueurs[0].x += 2;
    const i2 = JSON.parse(emballer(m, 1100, [])) as ImageMatch;

    const suivi = creerSuivi("chat", "nain");
    suivi.recevoir(i1, 1000);
    suivi.recevoir(i2, 1100);
    const x1 = i1.s.joueurs[0].x;
    const vu = suivi.match(1100 + 70 - 50)!;
    expect(vu.joueurs[0].x).toBeCloseTo(x1 + 1, 5);
    expect(vu.joueurs[0].f.id).toBe("chat");
    expect(suivi.evenements()).toEqual([{ type: "sifflet" }]);
    expect(suivi.evenements()).toEqual([]);
  });

  it("la manette compte les appuis, même très courts", () => {
    const envois: { appuis: number[]; saut: boolean }[] = [];
    const manette = creerManette((e) => envois.push(e));
    const vide = { g: false, d: false, saut: false, frappe: false, pouvoir: false };
    manette({ ...vide, saut: true });
    manette(vide);
    manette({ ...vide, saut: true });
    expect(envois.map((e) => e.appuis[0])).toEqual([1, 1, 2]);
    expect(envois[1].saut).toBe(false);
  });
});
