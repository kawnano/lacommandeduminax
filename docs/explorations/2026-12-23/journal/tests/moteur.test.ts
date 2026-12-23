/** Les règles du journal, vérifiées sur 40 histoires d'amis inventés : npx vitest run --root docs/explorations/2026-12-23/journal */
import { describe, expect, it } from "vitest";
import { inventer } from "../moteur/donnees";
import { cours, edition, lignesDuels, lignesRecords, meteo, parutions, presences, retenir, semaine } from "../moteur/edition";
import { CALMES, tousLesFaits } from "../moteur/faits";
import { JOUR } from "../moteur/mots";
import type { Archives, Edition, Partie } from "../moteur/types";

const FIN = Date.parse("2026-12-23T18:00:00Z");
const GRAINES = Array.from({ length: 40 }, (_, i) => i + 1);
const textes = (e: Edition) => [
  ...e.articles.flatMap((x) => [x.manchette, x.titre, x.bref, ...x.corps, x.legende]),
  ...e.annonces.map((x) => x.texte), ...e.necrologie.map((x) => x.texte), ...e.meteo.map((x) => x.texte),
  ...[e.valeurDuJour, e.recherche].flatMap((x) => (x ? [x.manchette, x.titre, x.texte] : [])),
];
const vide = (): Archives => ({ joueurs: ["nain", "chat", "ours"].map((id) => ({ id, nom: null, figurine: id })), parties: [], classements: [], contrats: [] });
const duel = (i: number, g: string, p: string, jours: number, plus: Partial<Partie> = {}): Partie => ({ id: `d${i}`, jeu: "lucarne", le: FIN - jours * JOUR + i, joueurs: [{ qui: g, score: 4, rang: 1, gagnant: true }, { qui: p, score: 2, rang: 2, gagnant: false }], ...plus });

/** Un reproche : on ne dit jamais à quelqu'un qu'il n'est pas venu. */
const REPROCHE = /personne n'(a|est|avait) (joué|venu|là)|aucune partie|où (êtes|sont)|reven(ez|ir jouer)|absen(t|ce)|désert|vous manquez|pas joué/i;
const TROU = /undefined|NaN|\bnull\b|\[object|\s{2}| ,|\$\{|(?<!\p{L})(de|à) les? (?!\p{Ll})|(?<!\p{L})[Ll]a bande(?!\p{L})/u;
/** Moins de parties, mais les mêmes amis. */
function clairsemer(a: Archives, part: number): Archives {
  const garde = <T,>(l: T[]) => l.filter((_, i) => (Math.imul(i + 7, 2654435761) >>> 0) / 4294967296 < part);
  return { ...a, parties: garde(a.parties), classements: garde(a.classements), contrats: garde(a.contrats) };
}
/** Cinq jours sans rien. */
const calmer = (a: Archives): Archives => ({ ...a, parties: a.parties.filter((p) => p.le < FIN - 5 * JOUR), classements: a.classements.filter((c) => c.le < FIN - 5 * JOUR), contrats: a.contrats.filter((c) => c.le < FIN - 5 * JOUR) });

describe("le journal", () => {
  it("donne le même numéro à tout le monde", () => {
    for (const g of [1, 2, 3]) expect(edition(inventer(g, FIN), FIN)).toEqual(edition(inventer(g, FIN), FIN));
  });

  it("n'écrit ni heure, ni temps passé, ni nombre de parties, ni trou dans une phrase", () => {
    for (const g of GRAINES) for (const t of textes(edition(inventer(g, FIN), FIN))) {
      expect(t).not.toMatch(/\d ?h(\d\d)?\b|\d minutes|heures de jeu|temps passé|cette nuit|ce soir|soirée/i);
      expect(t).not.toMatch(/undefined|NaN|\bnull\b|\[object|\s{2}| ,|\$\{/);
      expect(t).not.toMatch(/(?<!\p{L})(de|à) les? (?!\p{Ll})|(?<!\p{L})la bande(?!\p{L})|\p{Extended_Pictographic}/iu);
    }
  });

  it("ne se moque pas deux fois de la même personne dans un numéro, et ne répète ni photo ni phrase", () => {
    for (const g of GRAINES) {
      const e = edition(inventer(g, FIN), FIN);
      const moques = e.articles.filter((x) => x.fait.ton === "honte").map((x) => x.fait.qui[0]);
      expect(new Set(moques).size).toBe(moques.length);
      expect(new Set(e.articles.map((x) => x.titre)).size).toBe(e.articles.length);
      expect(new Set(e.articles.map((x) => x.id)).size).toBe(e.articles.length);
    }
  });

  it("raconte chaque histoire une seule fois, et personne n'y prend toute la place", () => {
    let articles = 0;
    for (const g of GRAINES) {
      const e = edition(inventer(g, FIN), FIN);
      articles += e.articles.length;
      // Deux présences ; une troisième seulement pour qu'un numéro mince atteigne six articles.
      expect(Math.max(...presences(e.articles.map((x) => x.fait)).values())).toBeLessThanOrEqual(e.articles.length > 6 ? 2 : 3);
      const records = e.articles.filter((x) => x.rubrique === "Records").map((x) => x.fait.jeu);
      expect(new Set(records).size).toBe(records.length);
      const ids = [...e.articles, ...e.annonces, ...e.necrologie].map((x) => x.id);
      expect(new Set(ids).size).toBe(ids.length);
      for (const x of e.articles) expect(x.bref.length, x.bref).toBeLessThanOrEqual(46);
    }
    expect(articles / GRAINES.length).toBeGreaterThan(5);
  });

  // Deux mois de suite, avec des amis qui jouent beaucoup, peu, ou presque jamais.
  for (const [part, rythme] of [[1, "tous les jours"], [0.25, "de temps en temps"], [0.06, "presque jamais"]] as const) {
    it(`tient soixante jours sans se répéter, quand on joue ${rythme}`, () => {
      for (const g of [3, 7, 12]) {
        const a = clairsemer(inventer(g, FIN, 102), part);
        const numeros = parutions(a, FIN, 60);
        const faits = new Set<string>(), vu = new Map<string, number>();
        numeros.forEach((e, jour) => {
          expect(e.articles.length).toBeGreaterThan(0);
          for (const x of e.articles) {
            expect(faits.has(x.id), `${x.id} déjà paru`).toBe(false);
            faits.add(x.id);
            for (const t of [x.manchette, x.titre, x.corps.join(" ")]) {
              expect(t).not.toMatch(REPROCHE);
              expect(t).not.toMatch(TROU);
            }
            // La même tournure attend au moins cinq jours, dix à vingt en général ; les légendes, qui dépendent du décor, au moins trois.
            for (const m of x.morceaux) {
              if (vu.has(m)) expect(jour - vu.get(m)!, m).toBeGreaterThanOrEqual(m.includes("legendes") ? 3 : 5);
              vu.set(m, jour);
            }
          }
          if (jour) expect([e.une.manchette, e.une.titre]).not.toEqual([numeros[jour - 1].une.manchette, numeros[jour - 1].une.titre]);
        });
      }
    });
  }

  it("raconte la seule partie du jour, et une seule fois", () => {
    for (const g of GRAINES.slice(0, 15)) {
      const a = calmer(inventer(g, FIN));
      const e = parutions({ ...a, parties: [...a.parties, duel(1, "nain", "chat", 0.2)] }, FIN, 20).at(-1)!;
      const neufs = e.articles.filter((x) => !CALMES.has(x.fait.type));
      expect(neufs.length).toBeGreaterThan(0);
      for (const x of neufs) expect(x.fait.qui).toEqual(expect.arrayContaining(["nain"]));
      expect(e.une.fait.type === "souvenir").toBe(false);
    }
  });

  it("reste vrai et léger quand personne n'a joué", () => {
    for (const g of GRAINES.slice(0, 15)) {
      const a = calmer(inventer(g, FIN));
      for (const e of parutions(a, FIN, 20).slice(-3)) {
        for (const x of e.articles) expect(CALMES.has(x.fait.type), x.titre).toBe(true);
        for (const t of textes(e)) expect(t).not.toMatch(REPROCHE);
      }
    }
  });

  it("ne change pas un numéro déjà paru", () => {
    const a = inventer(5, FIN);
    const l = parutions(a, FIN, 10);
    expect(edition(a, FIN, { passe: l.slice(0, -1).map(retenir) })).toEqual(l.at(-1));
  });

  it("oublie entièrement qui ne veut pas paraître", () => {
    for (const g of GRAINES) {
      const a = inventer(g, FIN);
      a.joueurs = a.joueurs.map((j) => (j.id === "ours" ? { ...j, retire: true } : j));
      const e = edition(a, FIN);
      expect(textes(e).join(" ")).not.toMatch(/(?<!\p{L})ours(?!\p{L})/iu);
      expect(JSON.stringify([e.articles, e.meteo, e.bourse, e.records, e.duels, e.presente, semaine(a, FIN)])).not.toContain('"ours"');
    }
  });

  it("ne parle que de lui-même le tout premier jour", () => {
    const e = edition(vide(), FIN);
    expect(e.articles.map((x) => [x.fait.type, x.fait.qui])).toEqual([["redaction", []]]);
    expect([e.valeurDuJour, e.recherche, e.meteo.length, e.annonces.length]).toEqual([null, null, 0, 0]);
    expect(semaine(vide(), FIN).places).toEqual([]);
  });

  it("compte juste : séries, face-à-face, météo", () => {
    const a = vide();
    a.parties = [5, 4, 3, 2, 1, 0.5].map((j, i) => duel(i, "nain", "chat", j));
    const faits = tousLesFaits(a, FIN);
    expect(faits.filter((f) => f.type === "serie-v").at(-1)).toMatchObject({ qui: ["nain", "chat"], n: { n: 6 } });
    expect(lignesDuels(a, FIN)[0]).toMatchObject({ va: expect.any(Number), vb: expect.any(Number) });
    expect([lignesDuels(a, FIN)[0].va, lignesDuels(a, FIN)[0].vb].sort()).toEqual([0, 6]);
    expect(meteo(a, FIN).map((m) => [m.qui, m.temps])).toEqual([["nain", "soleil"], ["chat", "orage"]]);
  });

  it("rend le record à la bonne personne, avec le bon écart", () => {
    const a = vide();
    const solo = (id: string, qui: string, score: number, j: number): Partie => ({ id, jeu: "neuf", le: FIN - j * JOUR, joueurs: [{ qui, score, rang: null, gagnant: null }] });
    a.parties = [solo("a", "ours", 40, 9), solo("b", "chat", 60, 6), solo("c", "nain", 71, 0.2)];
    expect(tousLesFaits(a, FIN).find((f) => f.type === "record" && f.n.valeur === 71)).toMatchObject({ qui: ["nain", "chat"], n: { valeur: 71, ancien: 60, ecart: 11, jours: 5 } });
    expect(lignesRecords(a, FIN)).toMatchObject([{ jeu: "neuf", qui: "nain", talonne: { qui: "chat" } }]);
    expect(edition(a, FIN).une?.fait.type).toBe("record");
  });

  it("calcule la Bourse sur les quatre dernières tierlists, sans regarder l'avenir", () => {
    const a = vide();
    a.classements = [4, 4, 0, 0, 0, 0].map((r, i) => ({ id: `t${i}`, titre: "x", par: "chat", le: FIN - (6 - i) * JOUR, places: { nain: r } }));
    expect(cours(a, FIN)[0]).toMatchObject({ figurine: "nain", cours: 100, variation: 25 });
    expect(cours(a, FIN - 4.5 * JOUR)[0].cours).toBe(0);
  });

  it("met l'événement du moment à la une de l'édition spéciale", () => {
    const a = inventer(3, FIN);
    a.parties.push(duel(999, "nain", "ours", 0, { id: "special", joueurs: [{ qui: "nain", score: 9, rang: 1, gagnant: true }, { qui: "ours", score: 0, rang: 2, gagnant: false }] }));
    const e = edition(a, FIN + 2000, { speciale: true });
    expect(e.une?.fait.le).toBe(FIN + 999);
    expect(e.une?.fait.qui).toEqual(expect.arrayContaining(["nain", "ours"]));
  });
});
