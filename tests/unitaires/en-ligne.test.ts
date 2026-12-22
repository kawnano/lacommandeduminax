import { describe, expect, it } from "vitest";
import { ilYa, joueA } from "@/lib/en-ligne";

describe("dernière connexion", () => {
  const maintenant = new Date("2026-12-22T14:00:00Z"); // 15 h à Paris
  const avant = (minutes: number) => ilYa(new Date(maintenant.getTime() - minutes * 60_000), maintenant);

  it("dit la durée le jour même, puis le jour, puis la date", () => {
    expect(avant(0)).toBe("à l'instant");
    expect(avant(20)).toBe("il y a 20 min");
    expect(avant(3 * 60 + 40)).toBe("il y a 3 h");
    expect(avant(14 * 60)).toBe("il y a 14 h");
    expect(avant(20 * 60)).toBe("hier");
    expect(avant(3 * 24 * 60)).toBe("il y a 3 jours");
    expect(avant(10 * 24 * 60)).toBe("le 12 déc.");
  });

  it("après minuit, quelqu'un vu tard le soir n'est pas encore « hier »", () => {
    const nuit = new Date("2026-12-22T00:30:00Z"); // 1 h 30 à Paris
    expect(ilYa(new Date("2026-12-21T21:30:00Z"), nuit)).toBe("il y a 3 h");
    expect(ilYa(new Date("2026-12-21T12:00:00Z"), nuit)).toBe("hier");
  });

  it("nomme le jeu ouvert, et rien pour un jeu inconnu", () => {
    expect(joueA("balance")).toBe("Joue à La balance");
    expect(joueA(null)).toBeNull();
    expect(joueA("constructor-inconnu")).toBeNull();
  });
});
