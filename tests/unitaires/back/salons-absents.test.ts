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
  MAX_SALONS: number;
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

  it("plus de place : les salons sans personne ferment pour en ouvrir un nouveau, pas les autres", () => {
    vi.setSystemTime(0);
    const habite = m.creerSalon();
    m.rejoindre(habite, "a", qui("Un"));
    m.ecouter(habite, "a", () => {});
    for (let i = 1; i < m.MAX_SALONS; i++) m.creerSalon();
    vi.setSystemTime(30_000);
    expect(() => m.creerSalon()).toThrow(/Trop de/);
    vi.setSystemTime(61_000);
    const neuf = m.creerSalon();
    expect([m.existe(habite), m.existe(neuf)]).toEqual([true, true]);
  });
});

describe("La balance : un devin parti", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    balance.fournirClassiques(Array.from({ length: 30 }, (_, i) => ({ gauche: `Gauche ${i}`, droite: `Droite ${i}` })));
  });
  afterEach(() => {
    balance._toutFermer();
    vi.useRealTimers();
  });

  it("sans minuteur, la cible apparaît quand ceux qui sont là ont posé", () => {
    const code = balance.creerSalon(0);
    const jetons = ["a", "b", "c", "d"];
    const partir = new Map(jetons.map((j) => [j, (balance.rejoindre(code, j, qui(j)), balance.ecouter(code, j, () => {}))]));
    balance.regler(code, "a", { tempsPose: 0 });
    balance.lancer(code, "a", []);
    const v = balance._vue(code, "a");
    const laBalance = v.joueurs.find((j) => j.id === v.manche!.balanceId)!.nom;
    balance.donnerIndice(code, laBalance, { genre: "mot", texte: "Indice" });
    const [absent, ...la] = jetons.filter((j) => j !== laBalance);
    partir.get(absent)!();
    vi.advanceTimersByTime(5_000);
    balance.poser(code, la[0], 40, true);
    expect(balance._vue(code, "a").phase).toBe("poser");
    balance.poser(code, la[1], 60, true);
    expect(balance._vue(code, "a").phase).toBe("revele");
  });
});

describe("La lucarne : un réseau qui flanche en plein match", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });
  afterEach(() => {
    lucarne._toutFermer();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });
  function match() {
    const code = lucarne.creerSalon();
    lucarne.rejoindre(code, "a", qui("Un"));
    lucarne.rejoindre(code, "b", qui("Deux"));
    lucarne.ecouter(code, "a", () => {});
    const partir = lucarne.ecouter(code, "b", () => {});
    lucarne.lancer(code, "a");
    return { code, partir };
  }

  it("revenu puis reparti : l'abandon se compte depuis le dernier départ", () => {
    const { code, partir } = match();
    partir();
    vi.advanceTimersByTime(10_000);
    const repartir = lucarne.ecouter(code, "b", () => {});
    vi.advanceTimersByTime(2_000);
    repartir();
    vi.advanceTimersByTime(12_000);
    expect(lucarne._vue(code, "a").phase).toBe("match");
    vi.advanceTimersByTime(8_000);
    expect(lucarne._vue(code, "a")).toMatchObject({ phase: "fin", abandon: expect.any(String) });
  });

  it("un envoi en retard ne remplace pas un plus récent : la touche relâchée reste relâchée", () => {
    const { code } = match();
    const touches = { d: false, saut: false, frappe: false, pouvoir: false, appuis: [0, 0, 0] as [number, number, number] };
    lucarne.entree(code, "a", { n: 2, g: false, ...touches });
    lucarne.entree(code, "a", { n: 1, g: true, ...touches });
    lucarne._avancer(code, 50);
    expect(lucarne._match(code)!.joueurs[0].entree.g).toBe(false);
    // Un écran rechargé recompte depuis zéro, et ses touches comptent.
    lucarne.ecouter(code, "a", () => {});
    lucarne.entree(code, "a", { n: 1, g: true, ...touches });
    lucarne._avancer(code, 50);
    expect(lucarne._match(code)!.joueurs[0].entree.g).toBe(true);
  });

  it("un match qui ne peut plus avancer ramène au salon au lieu de rester figé", () => {
    const erreurs = vi.spyOn(console, "error").mockImplementation(() => {});
    const { code } = match();
    (lucarne._match(code) as { joueurs: unknown }).joueurs = null;
    vi.advanceTimersByTime(200);
    expect(lucarne._vue(code, "a").phase).toBe("attente");
    expect(erreurs).toHaveBeenCalledTimes(1);
    lucarne.lancer(code, "a");
    expect(lucarne._vue(code, "a").phase).toBe("match");
  });
});
