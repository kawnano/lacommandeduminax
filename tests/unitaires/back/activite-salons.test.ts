/** Les parties des salons (La balance, La file, le nain) arrivent dans l'historique des parties, une fois chacune. */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { VueFile } from "@/lib/file";
import type { VueNain } from "@/lib/nain";
import type { PartieFinie } from "@/server/activite/service";
import * as balance from "@/server/salons/moteur";
import * as file from "@/server/salons/file/moteur";
import * as nain from "@/server/salons/nain/moteur";
import { paquetDeTest } from "./questions-de-test";

const notees = vi.hoisted(() => [] as PartieFinie[]);
vi.mock("@/server/activite/service", async (original) => ({
  ...(await original<typeof import("@/server/activite/service")>()),
  noterPartie: (p: PartieFinie) => notees.push(p),
}));

const qui = (nom: string, compteId: string | null = null) => ({ nom, figurine: "nain", compteId, admin: false });

beforeEach(() => {
  vi.useFakeTimers();
  notees.length = 0;
});
afterEach(() => {
  balance._toutFermer();
  file._toutFermer();
  nain._toutFermer();
  vi.useRealTimers();
});

describe("historique des parties des salons", () => {
  it("La balance : une partie finie, avec les scores et les rangs ; un retour au salon en pleine partie la note interrompue", () => {
    balance.fournirClassiques(Array.from({ length: 10 }, (_, i) => ({ gauche: `G${i}`, droite: `D${i}` })));
    const code = balance.creerSalon(0);
    const jetons = ["a", "b", "c"];
    jetons.forEach((j, i) => {
      balance.rejoindre(code, j, qui(`Joueur ${i}`, i === 0 ? "compte-a" : null));
      balance.ecouter(code, j, () => {});
    });
    balance.lancer(code, "a", []);
    for (let i = 0; i < 3; i++) {
      balance.passer(code, "a");
      balance.suivante(code, "a");
    }
    expect(notees).toHaveLength(1);
    const p = notees[0];
    expect(p).toMatchObject({ jeu: "balance", resultat: { manches: 3, prevues: 3 }, reglages: { tours: 1 } });
    expect(p.joueurs.map((j) => [j.nom, j.compteId, j.score, j.rang, j.gagnant])).toEqual([
      ["Joueur 0", "compte-a", 0, 1, true],
      ["Joueur 1", null, 0, 1, true],
      ["Joueur 2", null, 0, 1, true],
    ]);
    // Rejouer après la fin : pas de deuxième note. En pleine partie : notée interrompue.
    balance.rejouer(code, "a");
    expect(notees).toHaveLength(1);
    balance.lancer(code, "a", []);
    balance.passer(code, "a");
    balance.rejouer(code, "a");
    expect(notees).toHaveLength(2);
    expect(notees[1].resultat).toMatchObject({ manches: 1, interrompue: true });
  });

  it("La file : le service terminé est noté gagné par toute l'équipe ; une partie qui s'arrête faute de joueurs est notée interrompue", () => {
    file.fournirCartes(Array.from({ length: 12 }, (_, i) => ({ paquet: i % 2 ? "bouffe" : "culture", question: `Question ${i}`, bas: "Peu", haut: "Beaucoup" })));
    const code = file.creerSalon();
    const jetons = ["a", "b"];
    jetons.forEach((j, i) => {
      file.rejoindre(code, j, qui(`Joueur ${i}`));
      file.ecouter(code, j, () => {});
    });
    file.regler(code, "a", { manches: 3, oral: true });
    file.lancer(code, "a");
    for (let manche = 1; manche <= 3; manche++) {
      file.passer(code, "a");
      file.passer(code, "a");
      vi.advanceTimersByTime(10_000);
      file.suivante(code, "a");
    }
    expect(notees).toHaveLength(1);
    expect(notees[0]).toMatchObject({ jeu: "file", resultat: { manches: 3 }, reglages: { manches: 3 } });
    expect(["termine", "ferme"]).toContain(notees[0].resultat!.issue);
    const gagne = notees[0].resultat!.issue === "termine";
    expect(notees[0].joueurs.map((j) => j.gagnant)).toEqual([gagne, gagne]);

    file.salon(code, "a");
    file.lancer(code, "a");
    file.quitter(code, "b");
    expect(notees).toHaveLength(2);
    expect(notees[1].resultat).toMatchObject({ issue: "interrompue", manches: 0 });
    expect(notees[1].joueurs.map((j) => j.gagnant)).toEqual([null]);
  });

  it("La file : un double appui sur « Ne plus attendre » ne saute qu'une étape", () => {
    file.fournirCartes(Array.from({ length: 12 }, (_, i) => ({ paquet: i % 2 ? "bouffe" : "culture", question: `Question ${i}`, bas: "Peu", haut: "Beaucoup" })));
    const code = file.creerSalon();
    let vue: VueFile | undefined;
    file.rejoindre(code, "a", qui("Hôte"));
    file.ecouter(code, "a", (v) => (vue = v));
    file.rejoindre(code, "b", qui("Ami"));
    file.ecouter(code, "b", () => {});
    file.lancer(code, "a");
    file.passer(code, "a", "ecrire");
    file.passer(code, "a", "ecrire");
    expect(vue?.phase).toBe("ranger");
    file.passer(code, "a", "ranger");
    expect(vue?.phase).toBe("appel");
  });

  it("Le nain : le duel fini est noté avec le vainqueur ; celui qui part en pleine partie la perd", () => {
    nain.fournirQuestions([...paquetDeTest(1, 6), ...paquetDeTest(2, 6), ...paquetDeTest(3, 6)]);
    const code = nain.creerSalon(null);
    const vues = new Map<string, VueNain>();
    nain.rejoindre(code, "a", qui("Le Nain", "compte-a"));
    nain.ecouter(code, "a", (v) => vues.set("a", v));
    nain.rejoindre(code, "b", qui("Le Chat", "compte-b"));
    nain.ecouter(code, "b", () => {});
    nain.lancer(code, "a");
    vi.advanceTimersByTime(3000);
    for (let i = 0; i < 5; i++) {
      const v = vues.get("a")!;
      nain.repondre(code, "a", v.question!.choix.indexOf("Oui"));
      nain.repondre(code, "b", v.question!.choix.indexOf("Non"));
      vi.advanceTimersByTime(3500 + 800 + 15_000);
    }
    expect(vues.get("a")!.phase).toBe("fin");
    expect(notees).toHaveLength(1);
    expect(notees[0]).toMatchObject({ jeu: "nain", resultat: { questions: 5, prevues: 5, justesParJoueur: [5, 0] } });
    expect(notees[0].joueurs.map((j) => [j.compteId, j.rang, j.gagnant])).toEqual([
      ["compte-a", 1, true],
      ["compte-b", 2, false],
    ]);
    expect(JSON.stringify(notees[0])).not.toContain("Question");

    nain.lancer(code, "a");
    vi.advanceTimersByTime(3000);
    nain.repondre(code, "b", vues.get("a")!.question!.choix.indexOf("Oui"));
    vi.advanceTimersByTime(15_000 + 400);
    nain.quitter(code, "b");
    expect(notees).toHaveLength(2);
    expect(notees[1].resultat).toMatchObject({ abandon: true, questions: 1 });
    expect(notees[1].joueurs.map((j) => [j.nom, j.rang, j.gagnant])).toEqual([
      ["Le Nain", 1, true],
      ["Le Chat", 2, false],
    ]);
  });
});
