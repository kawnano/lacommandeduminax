/** Ce qui arrive quand quelqu'un part, dans tous les salons : aucune partie ne reste bloquée par un absent. */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as bal from "@/server/salons/bal-masque/moteur";
import * as etage from "@/server/salons/etage/moteur";
import * as file from "@/server/salons/file/moteur";
import * as lucarne from "@/server/salons/lucarne/moteur";
import * as balance from "@/server/salons/moteur";
import * as nain from "@/server/salons/nain/moteur";
import * as poids from "@/server/salons/poids-lourd/moteur";

const qui = (nom: string) => ({ nom, figurine: "nain", compteId: null, admin: false });
type Vue = { joueurs: { nom: string; hote: boolean; enLigne: boolean }[] };
type Moteur = {
  creerSalon: () => string;
  rejoindre: (code: string, jeton: string, qui_: ReturnType<typeof qui>) => string;
  ecouter: (code: string, jeton: string, recevoir: () => void) => () => void;
  existe: (code: string) => boolean;
  _vue: (code: string, jeton: string) => Vue;
  _toutFermer: () => void;
};
const JEUX: [string, Moteur][] = [
  ["La balance", { ...balance, creerSalon: () => balance.creerSalon(0) }],
  ["La file", file],
  ["Le nain", { ...nain, creerSalon: () => nain.creerSalon() }],
  ["Dernier étage", etage],
  ["La lucarne", lucarne],
  ["Le poids lourd", poids],
  ["Le bal masqué", { ...bal, creerSalon: () => bal.creerSalon() }],
];

describe.each(JEUX)("%s : les absents", (_nom, m) => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    m._toutFermer();
    vi.useRealTimers();
  });
  const joueur = (code: string, jeton: string, nom: string) => m._vue(code, jeton).joueurs.find((j) => j.nom === nom)!;

  it("une place prise sans jamais ouvrir le flux n'est pas en ligne ; celui qui l'ouvre l'est", () => {
    const code = m.creerSalon();
    m.rejoindre(code, "a", qui("Un"));
    m.ecouter(code, "a", () => {});
    m.rejoindre(code, "b", qui("Deux"));
    vi.advanceTimersByTime(25_000);
    expect([joueur(code, "a", "Un").enLigne, joueur(code, "a", "Deux").enLigne]).toEqual([true, false]);
  });

  it("tout le monde coupé, l'hôte ne revient pas : la main passe à celui qui revient, après un délai", () => {
    const code = m.creerSalon();
    m.rejoindre(code, "a", qui("Un"));
    m.rejoindre(code, "b", qui("Deux"));
    const partir = ["a", "b"].map((j) => m.ecouter(code, j, () => {}));
    for (const p of partir) p();
    vi.advanceTimersByTime(60_000);
    m.ecouter(code, "b", () => {});
    vi.advanceTimersByTime(10_000);
    expect(joueur(code, "b", "Un").hote).toBe(true);
    vi.advanceTimersByTime(15_000);
    expect(joueur(code, "b", "Deux").hote).toBe(true);
  });

  it("l'hôte revenu à temps reste l'hôte", () => {
    const code = m.creerSalon();
    m.rejoindre(code, "a", qui("Un"));
    m.rejoindre(code, "b", qui("Deux"));
    const partir = ["a", "b"].map((j) => m.ecouter(code, j, () => {}));
    for (const p of partir) p();
    vi.advanceTimersByTime(60_000);
    m.ecouter(code, "b", () => {});
    vi.advanceTimersByTime(5_000);
    m.ecouter(code, "a", () => {});
    vi.advanceTimersByTime(60_000);
    expect(joueur(code, "b", "Un").hote).toBe(true);
  });
});
