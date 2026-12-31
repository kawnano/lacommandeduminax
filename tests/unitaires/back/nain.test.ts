/** Le nain et les 5 questions (docs/design/nain-5-questions/README.md) : le moteur des duels, en mémoire. */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NB_QUESTIONS, pointsReponse, vainqueur, type VueNain } from "@/lib/nain";
import * as balance from "@/server/salons/moteur";
import * as m from "@/server/salons/nain/moteur";
import * as presence from "@/server/presence/memoire";
import { _oublier } from "@/server/salons/questions/vues";
import { paquetDeTest } from "./questions-de-test";

// La bonne réponse est toujours « Oui » : on la retrouve après le mélange des choix.
const QUESTIONS = [...paquetDeTest(1, 6), ...paquetDeTest(2, 6), ...paquetDeTest(3, 6)];
const qui = (nom: string, compteId: string | null = null) => ({ nom, figurine: "nain", compteId, admin: false });

describe("règles pures", () => {
  it("donne 1 000 tout de suite, 500 à la dernière seconde, rien si faux, le double à la dernière", () => {
    expect(pointsReponse(true, 0, 15, false)).toBe(1000);
    expect(pointsReponse(true, 15_000, 15, false)).toBe(500);
    expect(pointsReponse(true, 7_500, 15, false)).toBe(750);
    expect(pointsReponse(true, 99_000, 15, false)).toBe(500);
    expect(pointsReponse(false, 0, 15, false)).toBe(0);
    expect(pointsReponse(true, 0, 15, true)).toBe(2000);
  });
  it("désigne le vainqueur, ou personne à égalité", () => {
    expect(vainqueur([{ id: "a", score: 10 }, { id: "b", score: 30 }])).toBe("b");
    expect(vainqueur([{ id: "a", score: 10 }, { id: "b", score: 10 }])).toBeNull();
  });
});

describe("moteur du nain", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    m.fournirQuestions(QUESTIONS);
  });
  afterEach(() => {
    m._toutFermer();
    _oublier();
    balance._toutFermer();
    presence._oublierTout();
    vi.useRealTimers();
  });

  function duel(invite: Parameters<typeof m.creerSalon>[0] = null) {
    const code = m.creerSalon(invite);
    const vues = new Map<string, VueNain>();
    const a = m.rejoindre(code, "jeton-a", qui("Le Nain", "compte-a"));
    m.ecouter(code, "jeton-a", (v) => vues.set("a", v));
    return {
      code,
      vues,
      a,
      arrive() {
        const b = m.rejoindre(code, "jeton-b", qui("Le Chat", "compte-b"));
        m.ecouter(code, "jeton-b", (v) => vues.set("b", v));
        return b;
      },
    };
  }
  const bonne = (v: VueNain) => v.question!.choix.indexOf("Oui");

  it("deux places, pas plus ; l'hôte est le premier", () => {
    const d = duel();
    d.arrive();
    expect(() => m.rejoindre(d.code, "jeton-c", qui("Trois"))).toThrow(/complet/);
    expect(d.vues.get("b")!.joueurs.find((j) => j.hote)?.id).toBe(d.a);
    expect(new Set(d.vues.get("b")!.joueurs.map((j) => j.couleur)).size).toBe(2);
  });

  it("un minuteur en avance d'une milliseconde ne laisse pas la question vide", () => {
    const d = duel();
    d.arrive();
    m.lancer(d.code, "jeton-a");
    const reel = Date.now.bind(Date);
    const decale = vi.spyOn(Date, "now").mockImplementation(() => reel() - 1);
    vi.advanceTimersByTime(3000);
    decale.mockRestore();
    vi.advanceTimersByTime(5);
    expect(d.vues.get("b")!.question!.texte).not.toBe("");
  });

  it("il faut un adversaire, et seul l'hôte lance", () => {
    const d = duel();
    expect(() => m.lancer(d.code, "jeton-a")).toThrow(/adversaire/);
    d.arrive();
    expect(() => m.lancer(d.code, "jeton-b")).toThrow();
    m.lancer(d.code, "jeton-a");
    expect(d.vues.get("b")!.phase).toBe("question");
  });

  it("rien à lire ni à répondre pendant le compte à rebours", () => {
    const d = duel();
    d.arrive();
    m.lancer(d.code, "jeton-a");
    const v = d.vues.get("a")!;
    expect(v.question).toMatchObject({ numero: 1, total: 5, texte: "" });
    expect(v.question!.choix).toEqual(["", "", "", ""]);
    expect(() => m.repondre(d.code, "jeton-a", 0)).toThrow(/Pas encore/);
    vi.advanceTimersByTime(3000);
    expect(d.vues.get("a")!.question!.texte).toMatch(/^Niveau 1/);
  });

  it("cache la bonne réponse et le choix de l'autre jusqu'à la révélation, puis compte les points", () => {
    const d = duel();
    const b = d.arrive();
    m.lancer(d.code, "jeton-a");
    vi.advanceTimersByTime(3000);
    const juste = bonne(d.vues.get("a")!);
    vi.advanceTimersByTime(1000);
    m.repondre(d.code, "jeton-a", juste);
    const vb = d.vues.get("b")!;
    expect(vb.question!.juste).toBeNull();
    expect(vb.question!.choixDe).toBeNull();
    expect(vb.question!.monChoix).toBeNull();
    expect(vb.joueurs.find((j) => j.id === d.a)?.repondu).toBe(true);
    // Une seule réponse : la deuxième ne change rien.
    m.repondre(d.code, "jeton-a", (juste + 1) % 4);
    expect(d.vues.get("a")!.question!.monChoix).toBe(juste);

    vi.advanceTimersByTime(2000);
    m.repondre(d.code, "jeton-b", (juste + 1) % 4);
    const v = d.vues.get("b")!;
    expect(v.phase).toBe("revele");
    expect(v.question!.juste).toBe(juste);
    expect(v.question!.choixDe).toEqual({ [d.a]: juste, [b]: (juste + 1) % 4 });
    expect(v.joueurs.find((j) => j.id === d.a)?.score).toBe(pointsReponse(true, 1000, 15, false));
    expect(v.joueurs.find((j) => j.id === b)?.score).toBe(0);
  });

  it("le chrono ferme la question ; cinq questions, la dernière compte double, puis la fin", () => {
    const d = duel();
    d.arrive();
    m.lancer(d.code, "jeton-a");
    vi.advanceTimersByTime(3000 + 15_000 + 400);
    expect(d.vues.get("a")!.phase).toBe("revele");
    expect(d.vues.get("a")!.joueurs.every((j) => j.resultats[0]?.choix === null && j.score === 0)).toBe(true);
    for (let i = 1; i < 5; i++) {
      vi.advanceTimersByTime(3500 + 800);
      const v = d.vues.get("a")!;
      expect(v.question!.numero).toBe(i + 1);
      expect(v.question!.double).toBe(i === 4);
      m.repondre(d.code, "jeton-a", bonne(v));
      m.repondre(d.code, "jeton-b", bonne(v));
    }
    vi.advanceTimersByTime(3500);
    const fin = d.vues.get("a")!;
    expect(fin.phase).toBe("fin");
    expect(fin.joueurs[0].score).toBe(1000 * 3 + 2000);
  });

  it("on n'attend pas celui qui part en pleine question ; quitter donne la fin", () => {
    const d = duel();
    d.arrive();
    m.lancer(d.code, "jeton-a");
    vi.advanceTimersByTime(3000);
    m.quitter(d.code, "jeton-b");
    expect(d.vues.get("a")!.phase).toBe("fin");
    expect(d.vues.get("a")!.joueurs).toHaveLength(1);
  });

  it("le défi : l'invité le voit tant que l'hôte attend, puis il tombe quand l'invité arrive", () => {
    const d = duel({ compteId: "compte-b", nom: "Le Chat", figurine: "chat" });
    expect(m.defisPour("compte-b")).toEqual([{ code: d.code, nom: "Le Nain", figurine: "nain" }]);
    expect(m.defisPour("compte-c")).toEqual([]);
    expect(d.vues.get("a")!.invite).toEqual({ nom: "Le Chat", figurine: "chat" });
    d.arrive();
    expect(m.defisPour("compte-b")).toEqual([]);
    expect(d.vues.get("a")!.invite).toBeNull();
  });

  it("le défi expire après trois minutes", () => {
    const d = duel({ compteId: "compte-b", nom: "Le Chat", figurine: "chat" });
    vi.advanceTimersByTime(3 * 60_000 + 1);
    expect(m.defisPour("compte-b")).toEqual([]);
    expect(m.existe(d.code)).toBe(true);
  });

  it("la difficulté monte ; en revanche, aucune question déjà vue par l'un des deux ne revient", () => {
    const d = duel();
    d.arrive();
    const textes: string[] = [];
    for (let partie = 0; partie < 3; partie++) {
      m.lancer(d.code, "jeton-a");
      vi.advanceTimersByTime(3000);
      for (let i = 0; i < NB_QUESTIONS; i++) {
        textes.push(d.vues.get("b")!.question!.texte);
        vi.advanceTimersByTime(15_000 + 400 + 3500 + 800);
      }
      expect(d.vues.get("a")!.phase).toBe("fin");
    }
    expect(textes.slice(0, 5).map((t) => t.slice(0, 8))).toEqual(["Niveau 1", "Niveau 1", "Niveau 2", "Niveau 2", "Niveau 3"]);
    expect(new Set(textes).size).toBe(15);
  });

  it("revanche : l'hôte relance depuis la fin, scores à zéro", () => {
    const d = duel();
    d.arrive();
    m.lancer(d.code, "jeton-a");
    for (let i = 0; i < 10; i++) m._finChrono(d.code);
    expect(d.vues.get("a")!.phase).toBe("fin");
    m.lancer(d.code, "jeton-a");
    expect(d.vues.get("a")!.phase).toBe("question");
    expect(d.vues.get("a")!.joueurs.every((j) => j.score === 0 && j.resultats.length === 0)).toBe(true);
  });
});

describe("présence", () => {
  afterEach(() => presence._oublierTout());
  it("liste ceux vus depuis moins d'une minute, sauf soi", () => {
    const t = 1_000_000;
    presence.signaler({ id: "a", nom: "A", figurine: "nain", jeu: null }, t);
    presence.signaler({ id: "b", nom: "B", figurine: "chat", jeu: null }, t + 30_000);
    expect(presence.enLigne("a", t + 40_000).map((x) => x.id)).toEqual(["b"]);
    expect(presence.enLigne("c", t + 70_000).map((x) => x.id)).toEqual(["b"]);
    expect(presence.membreEnLigne("a", t + 70_000)).toBeNull();
  });
});
