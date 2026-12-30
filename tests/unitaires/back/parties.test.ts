/** Les parties en cours (docs/design/parties-en-cours/README.md) : qui les voit, et quand on peut les rejoindre. */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MAX_JOUEURS } from "@/lib/balance";
import * as balance from "@/server/salons/moteur";
import * as bal from "@/server/salons/bal-masque/moteur";
import * as etage from "@/server/salons/etage/moteur";
import * as file from "@/server/salons/file/moteur";
import * as lucarne from "@/server/salons/lucarne/moteur";
import * as nain from "@/server/salons/nain/moteur";
import * as poids from "@/server/salons/poids-lourd/moteur";
import { montrerSurAccueil, partiesPour, visibleSurAccueil } from "@/server/salons/parties";
import { paquetDeTest } from "./questions-de-test";

const qui = (nom: string, compteId: string | null = null) => ({ nom, figurine: "nain", compteId, admin: false });
const moi = { compteId: "compte-moi", jeton: "jeton-moi" };
const ouvrir = (m: (typeof JEUX)[keyof typeof JEUX]) => (m === balance ? balance.creerSalon(0) : (m as typeof file).creerSalon());
const JEUX = { balance, etage, file, lucarne, nain, poids, bal };

describe("les parties en cours", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    balance.fournirClassiques([{ gauche: "Froid", droite: "Chaud" }]);
    file.fournirCartes([{ paquet: "bizarre" as never, question: "Q", bas: "b", haut: "h" }]);
    nain.fournirQuestions([...paquetDeTest(1, 5), ...paquetDeTest(2, 5), ...paquetDeTest(3, 5)]);
  });
  afterEach(() => {
    for (const m of Object.values(JEUX)) m._toutFermer();
    vi.useRealTimers();
  });

  for (const [jeu, m] of Object.entries(JEUX))
    it(`${jeu} : un salon ouvert s'annonce, avec ceux qui y sont`, () => {
      const code = ouvrir(m);
      expect(partiesPour(moi), "personne n'est encore entré").toEqual([]);
      m.rejoindre(code, "a", qui("A", "ca"));
      expect(partiesPour(moi)).toEqual([expect.objectContaining({ code, jeu, etat: "salon", ou: "On attend", joueurs: [{ id: "ca", nom: "A", figurine: "nain" }], peutRejoindre: true })]);
    });

  it("La balance et La file, lancées : on entre encore, et on sait où ils en sont", () => {
    for (const [jeu, m] of [["balance", balance], ["file", file]] as const) {
      const code = ouvrir(m);
      m.rejoindre(code, "a", qui("A"));
      m.rejoindre(code, "b", qui("B"));
      if (jeu === "balance") balance.lancer(code, "a", []);
      else file.lancer(code, "a");
      expect(partiesPour(moi).find((p) => p.jeu === jeu)).toMatchObject({ etat: "enCours", ou: "Manche 1", peutRejoindre: true });
    }
  });

  it("Le poids lourd, en plein combat : on entre encore (pour le suivant), et on sait combien tiennent debout", () => {
    const code = poids.creerSalon();
    poids.rejoindre(code, "a", qui("A"));
    poids.rejoindre(code, "b", qui("B"));
    poids.lancer(code, "a");
    expect(partiesPour(moi)[0]).toMatchObject({ jeu: "poids", etat: "enCours", ou: "9 debout", places: 9, peutRejoindre: true });
  });

  it("les duels : plus personne n'entre une fois à deux, sauf celui qui y a sa place", () => {
    for (const m of [nain, lucarne]) {
      const code = ouvrir(m);
      m.rejoindre(code, "a", qui("A"));
      m.rejoindre(code, "b", qui("B", "cb"));
      m.lancer(code, "a");
      expect(partiesPour(moi)[0]).toMatchObject({ etat: "enCours", places: 2, peutRejoindre: false });
      expect(partiesPour({ compteId: "cb", jeton: "b" })[0]).toMatchObject({ joueurs: [{ nom: "A" }], peutRejoindre: true });
      m._toutFermer();
    }
  });

  it("un salon plein ne se rejoint pas", () => {
    const code = balance.creerSalon(0);
    for (let i = 0; i < MAX_JOUEURS; i++) balance.rejoindre(code, `j${i}`, qui(`J${i}`));
    expect(partiesPour(moi)[0].peutRejoindre).toBe(false);
  });

  it("un défi au nain garde la place de l'invité : il ne s'annonce pas", () => {
    const code = nain.creerSalon({ compteId: "invite", nom: "I", figurine: "chat" });
    nain.rejoindre(code, "a", qui("A"));
    expect(partiesPour(moi)).toEqual([]);
  });

  it("un salon où il n'y a que moi, ou que des absents, ne s'annonce pas", () => {
    const code = balance.creerSalon(0);
    balance.rejoindre(code, "autre-appareil", qui("Moi", moi.compteId));
    expect(partiesPour(moi)).toEqual([]);
    balance.rejoindre(code, "a", qui("A"));
    expect(partiesPour(moi)[0].joueurs.map((j) => j.nom)).toEqual(["A"]);
    balance.ecouter(code, "a", () => {})();
    vi.advanceTimersByTime(5_000);
    expect(partiesPour(moi)).toEqual([]);
  });

  it("la plus peuplée d'abord", () => {
    const petite = etage.creerSalon();
    etage.rejoindre(petite, "a", qui("A"));
    const grande = file.creerSalon();
    file.rejoindre(grande, "b", qui("B"));
    file.rejoindre(grande, "c", qui("C"));
    expect(partiesPour(moi).map((p) => p.code)).toEqual([grande, petite]);
  });

  it("« Cachée » : seul l'hôte la cache et la remontre", () => {
    const code = etage.creerSalon();
    etage.rejoindre(code, "hote", qui("A"));
    etage.rejoindre(code, "b", qui("B"));
    expect(visibleSurAccueil(code, "hote")).toBe(true);
    expect(visibleSurAccueil(code, "b")).toBeNull();
    expect(montrerSurAccueil(code, "b", false)).toBe(false);
    expect(partiesPour(moi)).toHaveLength(1);
    expect(montrerSurAccueil(code, "hote", false)).toBe(true);
    expect(partiesPour(moi)).toEqual([]);
    expect(montrerSurAccueil(code, "hote", true)).toBe(true);
    expect(partiesPour(moi)).toHaveLength(1);
    expect(visibleSurAccueil("ZZZZ", "hote")).toBeNull();
  });
});
