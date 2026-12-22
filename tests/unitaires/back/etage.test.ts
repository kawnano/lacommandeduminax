/** Dernier étage (docs/design/quiz-paliers/README.md) : les règles pures et le moteur des cabines, en mémoire. */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DESCENDRE, GAINS, decision, etageSur, gainA, niveauEtage, tempsEtage, type VueEtage } from "@/lib/etage";
import type { PartieFinie } from "@/server/activite/service";
import * as m from "@/server/salons/etage/moteur";
import { QUESTIONS_ETAGE, type QuestionEtage } from "@/server/salons/etage/questions";

const notees = vi.hoisted(() => [] as PartieFinie[]);
vi.mock("@/server/activite/service", async (original) => ({
  ...(await original<typeof import("@/server/activite/service")>()),
  noterPartie: (p: PartieFinie) => notees.push(p),
}));

// La bonne réponse est toujours « Oui » : on la retrouve après le mélange des choix.
const paquet = (n: number): QuestionEtage[] => Array.from({ length: 10 }, (_, i) => [`Niveau ${n}, question ${i}`, "Oui", "Non", "Peut-être", "Jamais"]);
const QUESTIONS = { 1: paquet(1), 2: paquet(2), 3: paquet(3) };
const qui = (nom: string, compteId: string | null = null) => ({ nom, figurine: "nain", compteId, admin: false });

describe("règles pures", () => {
  const votes = (o: Record<string, number>) => new Map(Object.entries(o));
  it("la majorité l'emporte ; le vote de confiance compte double ; personne : rien", () => {
    expect(decision(votes({ a: 1, b: 1, c: 2 }), { capitaine: "c", confiance: null })).toEqual({ choix: 1, egalite: false, voix: 2 });
    expect(decision(votes({ a: 1, b: 1, c: 2 }), { capitaine: "c", confiance: "c" })).toMatchObject({ choix: 2, egalite: true });
    expect(decision(votes({ a: 1, b: 2, c: 2 }), { capitaine: null, confiance: "a" }).egalite).toBe(true);
    expect(decision(new Map(), { capitaine: "a", confiance: null })).toEqual({ choix: null, egalite: false, voix: 0 });
  });
  it("à égalité, le capitaine tranche ; s'il n'en fait pas partie, le hasard", () => {
    expect(decision(votes({ a: 1, b: 2 }), { capitaine: "b", confiance: null })).toMatchObject({ choix: 2, egalite: true });
    expect(decision(votes({ a: 1, b: 2, c: 3 }), { capitaine: "c", confiance: null }).choix).toBe(3);
    expect(decision(votes({ a: 1, b: 1, c: 2, d: 2, e: DESCENDRE }), { capitaine: "e", confiance: null, hasard: () => 0.99 }).choix).toBe(2);
  });
  it("les étages : niveaux, temps, gains, étage de sécurité", () => {
    expect([1, 5, 6, 10, 11, 15].map(niveauEtage)).toEqual([1, 1, 2, 2, 3, 3]);
    expect(tempsEtage(1, "normal")).toBe(20);
    expect(tempsEtage(15, "normal")).toBe(45);
    expect(tempsEtage(1, "court")).toBeLessThan(20);
    expect(tempsEtage(15, "long")).toBeGreaterThan(45);
    expect([gainA(0), gainA(1), gainA(15)]).toEqual([0, 100, 1_000_000]);
    expect([etageSur(4, [5, 10]), etageSur(9, [5, 10]), etageSur(14, [5, 10]), etageSur(8, [5, 7, 10])]).toEqual([0, 5, 10, 7]);
  });
  it("a assez de questions par niveau, sans doublon, quatre choix distincts", () => {
    const toutes = [...QUESTIONS_ETAGE[1], ...QUESTIONS_ETAGE[2], ...QUESTIONS_ETAGE[3]];
    for (const n of [1, 2, 3] as const) expect(QUESTIONS_ETAGE[n].length).toBeGreaterThanOrEqual(30);
    expect(new Set(toutes.map((q) => q[0])).size).toBe(toutes.length);
    for (const q of toutes) expect(new Set(q.slice(1)).size, q[0]).toBe(4);
  });
});

describe("moteur de Dernier étage", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    notees.length = 0;
    m.fournirQuestions(QUESTIONS);
  });
  afterEach(() => {
    m._toutFermer();
    vi.useRealTimers();
  });

  function cabine(n = 1) {
    const code = m.creerSalon();
    const vues = new Map<string, VueEtage>();
    const ids: string[] = [];
    for (let i = 0; i < n; i++) {
      const jeton = `jeton-${i}`;
      ids.push(m.rejoindre(code, jeton, qui(`Joueur ${i}`, `compte-${i}`)));
      m.ecouter(code, jeton, (v) => vues.set(jeton, v));
    }
    return { code, vues, ids, v: (i = 0) => vues.get(`jeton-${i}`)! };
  }
  const bonne = (v: VueEtage) => v.question!.choix.indexOf("Oui");
  const fausse = (v: VueEtage) => (bonne(v) + 1) % 4;
  /** Les portes s'ouvrent. */
  const ouvrir = () => vi.advanceTimersByTime(1800);
  /** Tout le monde a voté : verrou, suspense, révélation, lecture, portes et trajet jusqu'à l'étage suivant. */
  const monter = () => vi.advanceTimersByTime(900 + 1900 + 2300);

  it("huit places ; l'hôte est le premier ; on peut monter en pleine partie", () => {
    const c = cabine(8);
    expect(() => m.rejoindre(c.code, "jeton-9", qui("Neuf"))).toThrow(/pleine/);
    expect(c.v(3).joueurs.find((j) => j.hote)?.id).toBe(c.ids[0]);
    const c2 = cabine(1);
    m.lancer(c2.code, "jeton-0");
    m.rejoindre(c2.code, "tard", qui("En retard"));
    expect(c2.v().joueurs).toHaveLength(2);
  });

  it("un minuteur en avance d'une milliseconde ne laisse pas la question vide", () => {
    const c = cabine(1);
    m.lancer(c.code, "jeton-0");
    const reel = Date.now.bind(Date);
    const decale = vi.spyOn(Date, "now").mockImplementation(() => reel() - 1);
    ouvrir();
    decale.mockRestore();
    vi.advanceTimersByTime(5);
    expect(c.v().question!.texte).not.toBe("");
  });

  it("chacun sa couleur ; elle ne bouge pas quand quelqu'un part, et le suivant prend la place libre", () => {
    const c = cabine(4);
    const couleurs = () => new Map(c.v().joueurs.map((j) => [j.id, j.couleur]));
    const avant = couleurs();
    expect(new Set(avant.values()).size).toBe(4);
    m.quitter(c.code, "jeton-1");
    const apres = couleurs();
    for (const i of [0, 2, 3]) expect(apres.get(c.ids[i])).toBe(avant.get(c.ids[i]));
    const tard = m.rejoindre(c.code, "tard", qui("En retard"));
    expect(couleurs().get(tard)).toBe(avant.get(c.ids[1]));
  });

  it("seul l'hôte lance ; on peut jouer seul ; rien à lire ni à voter portes fermées", () => {
    const c = cabine(2);
    expect(() => m.lancer(c.code, "jeton-1")).toThrow();
    m.lancer(c.code, "jeton-0");
    expect(c.v(1).phase).toBe("question");
    expect(c.v(1).question).toMatchObject({ etage: 1, texte: "" });
    expect(c.v(1).question!.choix).toEqual(["", "", "", ""]);
    expect(() => m.voter(c.code, "jeton-0", 0)).toThrow(/portes/);
    ouvrir();
    expect(c.v(1).question!.texte).toMatch(/^Niveau 1/);
  });

  it("les votes restent cachés jusqu'au verrou ; on change d'avis ; tout le monde a voté : la cabine verrouille, puis révèle", () => {
    const c = cabine(3);
    m.lancer(c.code, "jeton-0");
    ouvrir();
    const juste = bonne(c.v());
    m.voter(c.code, "jeton-0", fausse(c.v()));
    m.voter(c.code, "jeton-0", juste);
    m.voter(c.code, "jeton-1", juste);
    expect(c.v(2).question!.votes).toBeNull();
    expect(c.v(2).question!.monVote).toBeNull();
    expect(c.v(2).joueurs.filter((j) => j.aVote)).toHaveLength(2);
    expect(c.v().question!.monVote).toBe(juste);
    m.voter(c.code, "jeton-2", DESCENDRE === 4 ? fausse(c.v()) : 0);
    vi.advanceTimersByTime(899);
    expect(c.v().phase).toBe("question");
    vi.advanceTimersByTime(1);
    expect(c.v().phase).toBe("verrou");
    expect(c.v().question).toMatchObject({ groupe: juste, egalite: false, juste: null });
    expect(c.v().question!.votes).toEqual({ [c.ids[0]]: juste, [c.ids[1]]: juste, [c.ids[2]]: fausse(c.v()) });
    vi.advanceTimersByTime(1900);
    expect(c.v().phase).toBe("revele");
    expect(c.v().question!.juste).toBe(juste);
    expect(c.v().etage).toBe(1);
    expect(c.v().joueurs.map((j) => j.justes)).toEqual([1, 1, 0]);
  });

  it("une bonne réponse fait monter d'un étage ; le capitaine change à chaque étage ; Descendre n'existe pas au rez-de-chaussée", () => {
    const c = cabine(2);
    m.lancer(c.code, "jeton-0");
    ouvrir();
    expect(c.v().capitaine).toBe(c.ids[0]);
    expect(() => m.voter(c.code, "jeton-0", DESCENDRE)).toThrow(/existe pas/);
    m.voter(c.code, "jeton-0", bonne(c.v()));
    m.voter(c.code, "jeton-1", bonne(c.v()));
    monter();
    expect(c.v()).toMatchObject({ phase: "question", etage: 1, capitaine: c.ids[1], posees: 2 });
    expect(c.v().question!.etage).toBe(2);
  });

  it("une erreur : la cabine tombe au dernier étage de sécurité, avec son gain", () => {
    const c = cabine(1);
    m.lancer(c.code, "jeton-0");
    for (let e = 1; e <= 6; e++) {
      ouvrir();
      m.voter(c.code, "jeton-0", bonne(c.v()));
      monter();
    }
    expect(c.v().etage).toBe(6);
    ouvrir();
    m.voter(c.code, "jeton-0", fausse(c.v()));
    vi.advanceTimersByTime(900 + 1900);
    expect(c.v().phase).toBe("revele");
    vi.advanceTimersByTime(2300);
    expect(c.v().phase).toBe("chute");
    vi.advanceTimersByTime(1700);
    expect(c.v().phase).toBe("fin");
    expect(c.v().fin).toEqual({ comment: "chute", gain: GAINS[4], arrivee: 5, atteint: 6, posees: 7, unanimes: 6 });
    expect(notees).toHaveLength(1);
    expect(notees[0]).toMatchObject({ jeu: "etage", resultat: { fin: "chute", gain: GAINS[4], etage: 5, questions: 7 } });
    expect(notees[0].joueurs).toEqual([{ compteId: "compte-0", appareil: "jeton-0", nom: "Joueur 0", figurine: "nain", score: 6, rang: 1, gagnant: true }]);
    expect(JSON.stringify(notees[0])).not.toContain("Niveau");
  });

  it("Descendre : le groupe sort avec le gain de l'étage atteint", () => {
    const c = cabine(1);
    m.lancer(c.code, "jeton-0");
    ouvrir();
    m.voter(c.code, "jeton-0", bonne(c.v()));
    monter();
    ouvrir();
    m.voter(c.code, "jeton-0", DESCENDRE);
    vi.advanceTimersByTime(900);
    expect(c.v().question!.groupe).toBe(DESCENDRE);
    vi.advanceTimersByTime(1300);
    expect(c.v().fin).toMatchObject({ comment: "descendu", gain: 100, arrivee: 1 });
  });

  it("personne n'a voté : la cabine lâche, sans dévoiler la réponse", () => {
    const c = cabine(1);
    m.lancer(c.code, "jeton-0");
    vi.advanceTimersByTime(1800 + 20_000 + 400);
    expect(c.v().phase).toBe("verrou");
    expect(c.v().question!.groupe).toBeNull();
    vi.advanceTimersByTime(1300);
    expect(c.v().phase).toBe("chute");
    expect(c.v().question!.juste).toBeNull();
    vi.advanceTimersByTime(1700);
    expect(c.v().fin).toMatchObject({ comment: "chute", gain: 0, arrivee: 0 });
  });

  it("les jokers : seul le capitaine ; Confiance double un vote ; une fois chacun", () => {
    const c = cabine(3);
    m.lancer(c.code, "jeton-0");
    ouvrir();
    expect(() => m.jouerJoker(c.code, "jeton-1", "confiance", c.ids[2])).toThrow(/capitaine/);
    expect(() => m.jouerJoker(c.code, "jeton-0", "palier")).toThrow(/gardé/);
    m.jouerJoker(c.code, "jeton-0", "confiance", c.ids[2]);
    expect(c.v(1)).toMatchObject({ confiance: c.ids[2], jokers: { confiance: false, palier: true, service: true } });
    expect(c.v(1).annonce).toMatchObject({ joker: "confiance", par: c.ids[0], cible: c.ids[2] });
    expect(() => m.jouerJoker(c.code, "jeton-0", "confiance", c.ids[1])).toThrow(/déjà/);
    // Deux voix contre une, mais celle de confiance compte double : égalité, et le capitaine tranche.
    const juste = bonne(c.v());
    m.voter(c.code, "jeton-0", juste);
    m.voter(c.code, "jeton-1", fausse(c.v()));
    m.voter(c.code, "jeton-2", fausse(c.v()));
    vi.advanceTimersByTime(900);
    expect(c.v().question).toMatchObject({ groupe: fausse(c.v()), egalite: false });
  });

  it("Palier garde l'étage atteint ; Service pose une autre question au même étage, avec le même capitaine", () => {
    const c = cabine(2);
    m.lancer(c.code, "jeton-0");
    ouvrir();
    m.voter(c.code, "jeton-0", bonne(c.v()));
    m.voter(c.code, "jeton-1", bonne(c.v()));
    monter();
    ouvrir();
    // Étage 1 atteint : le capitaine est le deuxième joueur.
    m.jouerJoker(c.code, "jeton-1", "palier");
    expect(c.v().surs).toEqual([1, 5, 10]);
    const avant = c.v().question!;
    m.voter(c.code, "jeton-0", 0);
    m.jouerJoker(c.code, "jeton-1", "service");
    const apres = c.v().question!;
    expect(apres).toMatchObject({ etage: 2, service: true, texte: "", monVote: null });
    expect(c.v().capitaine).toBe(c.ids[1]);
    vi.advanceTimersByTime(1100);
    expect(c.v().question!.texte).not.toBe(avant.texte);
    m.voter(c.code, "jeton-0", fausse(c.v()));
    m.voter(c.code, "jeton-1", fausse(c.v()));
    vi.advanceTimersByTime(900 + 1900 + 2300 + 1700);
    expect(c.v().fin).toMatchObject({ comment: "chute", arrivee: 1, gain: 100 });
  });

  it("sans jokers : aucun n'est disponible", () => {
    const c = cabine(1);
    m.regler(c.code, "jeton-0", { jokers: false, rythme: "court" });
    m.lancer(c.code, "jeton-0");
    ouvrir();
    expect(c.v().jokers).toEqual({ confiance: false, palier: false, service: false });
    expect(() => m.jouerJoker(c.code, "jeton-0", "service")).toThrow(/déjà/);
  });

  it("le sommet : quinze bonnes réponses, un million ; puis on remonte depuis le rez-de-chaussée", () => {
    const c = cabine(1);
    m.lancer(c.code, "jeton-0");
    for (let e = 1; e <= 15; e++) {
      ouvrir();
      expect(c.v().question!.etage).toBe(e);
      m.voter(c.code, "jeton-0", bonne(c.v()));
      vi.advanceTimersByTime(900 + 1900);
      if (e < 15) vi.advanceTimersByTime(2300);
    }
    vi.advanceTimersByTime(1400);
    expect(c.v().fin).toMatchObject({ comment: "sommet", gain: 1_000_000, arrivee: 15, posees: 15, unanimes: 15 });
    m.lancer(c.code, "jeton-0");
    expect(c.v()).toMatchObject({ phase: "question", etage: 0, posees: 1, surs: [5, 10] });
    expect(c.v().joueurs[0].justes).toBe(0);
  });

  it("le dernier qui part ferme la cabine ; la partie est notée interrompue", () => {
    const c = cabine(1);
    m.lancer(c.code, "jeton-0");
    ouvrir();
    m.quitter(c.code, "jeton-0");
    expect(m.existe(c.code)).toBe(false);
    expect(notees).toHaveLength(1);
    expect(notees[0].resultat).toMatchObject({ fin: "abandon" });
    expect(notees[0].joueurs[0].gagnant).toBe(false);
  });
});
