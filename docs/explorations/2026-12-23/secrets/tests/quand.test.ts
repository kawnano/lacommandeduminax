import { describe, expect, it } from "vitest";
import { jourDe, meriteDe, peutPartir, type Memoire } from "../src/quand";

const carnet = (depart: Record<string, string> = {}): Memoire & { contenu: Record<string, string> } => {
  const contenu = { ...depart };
  return { contenu, getItem: (k) => contenu[k] ?? null, setItem: (k, v) => void (contenu[k] = v) };
};
const le = (jour: number, h: number, m = 0) => new Date(2026, 11, jour, h, m);

describe("une fois par jour", () => {
  it("part la première fois, puis plus de la journée", () => {
    const m = carnet();
    expect(peutPartir("condoleances", le(23, 14), m)).toBe(true);
    expect(peutPartir("condoleances", le(23, 14, 30), m)).toBe(false);
    expect(peutPartir("condoleances", le(23, 23, 59), m)).toBe(false);
  });
  it("repart le lendemain", () => {
    const m = carnet();
    peutPartir("tapis", le(23, 14), m);
    expect(peutPartir("tapis", le(24, 14), m)).toBe(true);
  });
  it("compte une nuit pour un seul jour, même après minuit", () => {
    const m = carnet();
    expect(peutPartir("somnambule", le(23, 23, 40), m)).toBe(true);
    expect(peutPartir("somnambule", le(24, 0, 10), m)).toBe(false);
    expect(peutPartir("somnambule", le(24, 5, 20), m)).toBe(false);
    expect(peutPartir("somnambule", le(24, 23, 40), m)).toBe(true);
  });
  it("laisse les autres secrets libres, mais pas dans la même minute", () => {
    const m = carnet();
    peutPartir("condoleances", le(23, 14), m);
    expect(peutPartir("soleil", new Date(le(23, 14).getTime() + 30_000), m)).toBe(false);
    expect(peutPartir("soleil", le(23, 14, 2), m)).toBe(true);
  });
  it("ne note pas un refus : le secret retardé peut partir après", () => {
    const m = carnet();
    peutPartir("cavale", le(23, 14), m);
    peutPartir("soleil", new Date(le(23, 14).getTime() + 1000), m);
    expect(peutPartir("soleil", le(23, 15), m)).toBe(true);
  });
  it("ne se bloque pas si l'horloge de l'appareil recule", () => {
    const m = carnet();
    peutPartir("cavale", le(23, 14), m);
    expect(peutPartir("soleil", le(23, 13), m)).toBe(true);
  });
});

describe("la mémoire", () => {
  it("un carnet abîmé repart de zéro", () => {
    for (const v of ["pas du json", "[]", "null", '{"jour":"2026-12-23"}', '{"jour":"2026-12-23","vus":[3]}']) expect(peutPartir("tapis", le(23, 14), carnet({ "minax:secrets": v })), v).toBe(true);
  });
  it("sans mémoire, rien ne part tout seul", () => {
    const refuse = () => {
      throw new Error("bloqué");
    };
    expect(peutPartir("tapis", le(23, 14), { getItem: refuse, setItem: refuse })).toBe(false);
    expect(peutPartir("tapis", le(23, 14), { getItem: () => null, setItem: refuse })).toBe(false);
  });
  it("ne garde que la journée en cours", () => {
    const m = carnet();
    peutPartir("tapis", le(23, 14), m);
    peutPartir("cavale", le(24, 14), m);
    expect(JSON.parse(m.contenu["minax:secrets"])).toMatchObject({ jour: "2026-12-24", vus: ["cavale"] });
  });
});

describe("le jour", () => {
  it("change à 6 h, fins de mois et d'année comprises", () => {
    expect(jourDe(new Date(2027, 0, 1, 5, 59))).toBe("2026-12-31");
    expect(jourDe(new Date(2027, 0, 1, 6, 0))).toBe("2027-01-01");
  });
});

describe("les derniers résultats", () => {
  const P = "perdu" as const;
  const G = "gagne" as const;
  it("trois défaites de suite, ou cinq victoires", () => {
    expect(meriteDe([P, P, P])).toBe("condoleances");
    expect(meriteDe([P, P, P, P, G])).toBe("condoleances");
    expect(meriteDe([G, G, G, G, G, P])).toBe("tapis");
  });
  it("rien si la série est coupée ou trop courte", () => {
    for (const l of [[], [P], [P, P], [P, P, G, P], [G, P, P, P], [G, G, G, G], [G, G, G, G, P, G]]) expect(meriteDe(l), l.join()).toBeNull();
  });
});
