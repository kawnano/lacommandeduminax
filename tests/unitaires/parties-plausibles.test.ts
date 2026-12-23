/** Une vraie partie, même très longue ou très bonne, n'est jamais refusée ; une partie impossible l'est. */
import { describe, expect, it, vi } from "vitest";
import { Partie as PartieTour } from "@/components/tour-gobelin/partie";
import { creerIA, creerMatch, IDS_FIGURINES, pas, PAS as PAS_LUCARNE, type IdFigurine } from "@/lib/lucarne/regles";
import { matchPlausible, pointsMax, pointsVictoire, tourPlausible } from "@/lib/lucarne/tournoi";
import { scorePlausible } from "@/lib/neuf-vies/classement";
import { Partie as PartieChat, PAS as PAS_CHAT } from "@/lib/neuf-vies/jeu";
import { depense, partiePlausible, SORTIE_MS, vieMax } from "@/lib/tour-gobelin/plausible";
import { aGagner, ameliorationsDispo, dejaVus, DECRETS, gagner, lireEtat, METIERS, neuf, prix, type Etat } from "@/lib/tour-gobelin/regles";
import { donnerBillet, dureePossible } from "@/server/billet";

const JOUR = 86_400;
const HEURE = 3600;
/** Le vrai soir de la sortie : aucune partie n'a commencé avant. */
const DEBUT = Date.UTC(2026, 11, 22, 20);

/** Achète comme un bon joueur : ce qui rapporte le plus pour son prix, et toutes les améliorations. */
function acheterAuMieux(p: PartieTour) {
  for (let i = 0; i < 40; i++) {
    dejaVus(p.e);
    for (const u of ameliorationsDispo(p.e)) if (p.e.or >= u.cout) p.acheterAmelioration(u.id);
    const [k] = METIERS.map((_, j) => j)
      .filter((j) => j < p.e.vus && p.e.or >= prix(p.e, j))
      .sort((x, y) => prix(p.e, x) / METIERS[x].prod - prix(p.e, y) / METIERS[y].prod);
    if (k === undefined || !p.acheter(k)) break;
  }
}

describe("La tour du Roi gobelin : les sauvegardes", () => {
  it("accepte à chaque sauvegarde un joueur qui ne dort jamais, touche dix fois par seconde et attrape toutes les pépites", () => {
    const p = new PartieTour(neuf(DEBUT));
    let refus = 0;
    const DT = 10;
    for (let t = 0; t < 10 * JOUR; t += DT) {
      p.avancer(DT);
      p.attraper();
      gagner(p.e, p.valeurClic() * 10 * DT);
      p.e.clics += 10 * DT;
      acheterAuMieux(p);
      if (t % 600 === 0 && aGagner(p.e) >= Math.max(1, p.e.couronnes * 0.4)) {
        p.batir();
        for (const d of DECRETS) p.acheterDecret(d.id);
      }
      if (t % 300 === 0 && !partiePlausible(lireEtat(JSON.parse(JSON.stringify(p.e)))!, DEBUT + t * 1000)) refus++;
    }
    expect(refus).toBe(0);
    expect(p.e.couronnes).toBeGreaterThan(20);
    expect(p.e.decrets).toContain("d2");
    // Loin sous la limite : même un joueur bien plus malin passe.
    expect(vieMax((DEBUT - SORTIE_MS) / 1000 + 10 * JOUR) / p.e.vie).toBeGreaterThan(100);
  }, 60_000);

  it("la limite monte toujours avec le temps, et garde des couronnes que la base sait écrire", () => {
    let avant = 0;
    for (const j of [0.01, 0.1, 1, 10, 100, 365, 3650]) {
      const v = vieMax(j * JOUR);
      expect(v).toBeGreaterThan(avant);
      avant = v;
    }
    expect(Math.cbrt(avant / 1e9)).toBeLessThan(2 ** 31);
  });

  it("refuse ce que le jeu ne peut pas produire", () => {
    const maintenant = DEBUT + 30 * JOUR * 1000;
    const e = (x: Partial<Etat>): Etat => ({ ...neuf(DEBUT), or: 10, total: 9e9, vie: 9e9, ...x });
    expect(partiePlausible(e({}), maintenant)).toBe(true);
    expect(partiePlausible(e({ vie: 1e25, total: 1e25 }), maintenant)).toBe(false);
    expect(partiePlausible(e({ couronnes: 50 }), maintenant)).toBe(false);
    expect(partiePlausible(e({ or: 9.1e9 }), maintenant)).toBe(false);
    expect(partiePlausible(e({ tours: 3, couronnes: 2 }), maintenant)).toBe(false);
    const riche = e({ b: METIERS.map(() => 200) });
    expect(depense(riche)).toBeGreaterThan(riche.total);
    expect(partiePlausible(riche, maintenant)).toBe(false);
  });
});

describe("Les neuf vies : les montées", () => {
  it("accepte une montée d'une demi-heure du pilote, le plus rapide de tous", () => {
    const p = new PartieChat(2, { pilote: 1e9 });
    for (let t = 0; t < 1800 && !p.fini; t += PAS_CHAT) {
      p.pas(PAS_CHAT, { x: 0, saut: false });
      p.evts = [];
    }
    const m = { hauteur: p.haut, sardines: p.totalSardines, duree: Math.floor(p.t) };
    expect(m.hauteur).toBeGreaterThan(2000);
    expect(scorePlausible(m)).toBe(true);
    // Et la même allure pendant dix heures.
    const fois = Math.floor((10 * HEURE) / m.duree);
    expect(scorePlausible({ hauteur: m.hauteur * fois, sardines: m.sardines * fois, duree: m.duree * fois })).toBe(true);
  }, 60_000);
});

describe("La lucarne : les matchs", () => {
  const jouer = (a: IdFigurine, b: IdFigurine, fort: number, faible: number) => {
    const m = creerMatch(a, b);
    m.joueurs[0].ia = creerIA(fort);
    m.joueurs[1].ia = creerIA(faible);
    while (!m.fini && m.t < HEURE) {
      pas(m, PAS_LUCARNE);
      m.evenements = [];
    }
    return { buts: m.joueurs[0].buts, encaisses: m.joueurs[1].buts, duree: Math.round(m.t) };
  };

  it("accepte tous les vrais matchs, du plus serré au plus large", () => {
    for (const a of IDS_FIGURINES)
      for (const [fort, faible] of [[1.6, 0], [0.5, 0.5]]) {
        const b = IDS_FIGURINES[(IDS_FIGURINES.indexOf(a) + 1) % IDS_FIGURINES.length];
        const m = jouer(a, b, fort, faible);
        expect(matchPlausible(m), JSON.stringify(m)).toBe(true);
        if (m.buts > m.encaisses)
          for (const tour of [0, 7]) expect(tourPlausible({ ...m, figurine: a, tour, points: pointsMax(tour - 1) + pointsVictoire(tour, m.buts - m.encaisses) })).toBe(true);
      }
  }, 60_000);

  it("refuse un match arrêté avant la fin, ou trop de buts pour sa durée", () => {
    expect(matchPlausible({ buts: 1, encaisses: 0, duree: 61 })).toBe(true);
    expect(matchPlausible({ buts: 1, encaisses: 0, duree: 30 })).toBe(false);
    expect(matchPlausible({ buts: 12, encaisses: 0, duree: 64 })).toBe(false);
  });
});

describe("Le billet de la page", () => {
  it("laisse passer toute durée jouée depuis l'ouverture de la page, même des heures, et après un redémarrage", () => {
    vi.stubEnv("CLE_REPONSES", "cle-de-test-cle-de-test-cle-de-test");
    const t = Date.UTC(2027, 0, 1);
    const b = donnerBillet("neuf-vies", t);
    expect(dureePossible("neuf-vies", b, 0, t)).toBe(true);
    expect(dureePossible("neuf-vies", b, 10 * HEURE, t + 10 * HEURE * 1000)).toBe(true);
    expect(dureePossible("neuf-vies", b, HEURE, t + 60_000)).toBe(false);
    // Un autre jeu, une heure changée, n'importe quoi.
    expect(dureePossible("lucarne", b, 0, t)).toBe(false);
    expect(dureePossible("neuf-vies", `0.${b.split(".")[1]}`, 0, t)).toBe(false);
    expect(dureePossible("neuf-vies", "", 0, t)).toBe(false);
    vi.unstubAllEnvs();
  });
});
