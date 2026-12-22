import { describe, expect, it } from "vitest";
import { habitDuJour, jourAParis, periodeDuJour, SCRIPT_PERIODE, scriptPeriode } from "@/components/site/periode";

/** Rejoue le script du <head> dans un faux navigateur, à une date donnée. */
function jouerScript({ date, adresse = "", decor = null as string | null, onglet = {} as Record<string, string>, script = SCRIPT_PERIODE }: { date: string; adresse?: string; decor?: string | null; onglet?: Record<string, string>; script?: string }) {
  const dataset: Record<string, string> = {};
  const memoire = (m: Record<string, string>) => ({ getItem: (k: string) => m[k] ?? null, setItem: (k: string, v: string) => void (m[k] = v), removeItem: (k: string) => void delete m[k] });
  const local: Record<string, string> = decor ? { "minax:decor": decor } : {};
  const Fausse = class extends Date {
    constructor(ms?: number) {
      super(ms ?? date);
    }
    static now = () => +new Date(date);
  };
  new Function("document", "location", "sessionStorage", "localStorage", "Date", script)({ documentElement: { dataset } }, { search: adresse }, memoire(onglet), memoire(local), Fausse);
  return dataset;
}

describe("le site selon la période", () => {
  it("Noël du 1er au 26 décembre, Nouvel An du 27 décembre au 2 janvier, rien le reste de l'année", () => {
    expect(periodeDuJour(11, 30)).toBeNull();
    expect(periodeDuJour(12, 1)).toBe("noel");
    expect(periodeDuJour(12, 26)).toBe("noel");
    expect(periodeDuJour(12, 27)).toBe("nouvel-an");
    expect(periodeDuJour(1, 1)).toBe("nouvel-an");
    expect(periodeDuJour(1, 2)).toBe("nouvel-an");
    expect(periodeDuJour(1, 3)).toBeNull();
    expect(periodeDuJour(7, 14)).toBeNull();
  });

  it("compte les jours à l'heure de Paris, quel que soit le fuseau de l'appareil", () => {
    expect(jourAParis(new Date("2026-12-26T23:30:00Z"))).toEqual([12, 27]);
    expect(jourAParis(new Date("2026-11-30T22:59:00Z"))).toEqual([11, 30]);
    expect(jourAParis(new Date("2026-11-30T23:00:00Z"))).toEqual([12, 1]);
  });

  it("le script du <head> habille la page, sauf si le décor est coupé sur l'appareil", () => {
    expect(jouerScript({ date: "2026-12-18T12:00:00Z" })).toEqual({ saison: "noel", periode: "noel" });
    expect(jouerScript({ date: "2026-12-18T12:00:00Z", decor: "non" })).toEqual({ saison: "noel" });
    expect(jouerScript({ date: "2026-12-31T12:00:00Z" })).toEqual({ saison: "nouvel-an", periode: "nouvel-an" });
    expect(jouerScript({ date: "2026-06-18T12:00:00Z" })).toEqual({});
  });

  it("le script compte l'heure de Paris comme le serveur, changements d'heure compris", () => {
    for (let annee = 2026; annee <= 2032; annee++) {
      // Chaque quart d'heure autour de minuit, avant et après chaque changement d'heure, et aux bords des périodes.
      for (const jour of [`${annee}-01-02`, `${annee}-03-24`, `${annee}-03-31`, `${annee}-07-14`, `${annee}-10-24`, `${annee}-10-31`, `${annee}-11-30`, `${annee}-12-26`]) {
        for (let q = -4 * 24 * 7; q <= 4 * 24 * 2; q++) {
          const date = new Date(+new Date(`${jour}T22:00:00Z`) + q * 900_000);
          const heure = date.getUTCHours();
          if (heure < 21) continue;
          const auJour = jourAParis(date);
          const script = scriptPeriode([{ periode: "noel", du: auJour, au: auJour }]);
          expect(jouerScript({ date: date.toISOString(), script }).saison, date.toISOString()).toBe("noel");
        }
      }
    }
  });

  it("?periode= dans l'adresse montre une période à l'avance, gardée le temps de l'onglet", () => {
    const onglet: Record<string, string> = {};
    expect(jouerScript({ date: "2026-06-18T12:00:00Z", adresse: "?periode=noel", onglet })).toEqual({ saison: "noel", periode: "noel" });
    expect(jouerScript({ date: "2026-06-18T12:00:00Z", onglet })).toEqual({ saison: "noel", periode: "noel" });
    expect(jouerScript({ date: "2026-12-18T12:00:00Z", adresse: "?periode=aucune", onglet })).toEqual({});
    expect(jouerScript({ date: "2026-12-18T12:00:00Z", adresse: "?periode=auto", onglet })).toEqual({ saison: "noel", periode: "noel" });
  });
});

describe("habit du jour (serveur)", () => {
  it("le bonnet du 1er au 26 décembre, à l'heure de Paris", () => {
    expect(habitDuJour(new Date("2026-12-18T12:00:00Z"))).toBe("-noel");
    expect(habitDuJour(new Date("2026-11-30T23:30:00Z"))).toBe("-noel"); // déjà le 1er décembre à Paris
    expect(habitDuJour(new Date("2026-12-26T23:30:00Z"))).toBe(""); // le 27 à Paris : Nouvel An
    expect(habitDuJour(new Date("2026-07-14T12:00:00Z"))).toBe("");
  });
});
