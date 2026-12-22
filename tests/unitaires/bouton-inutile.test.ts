import { describe, expect, it } from "vitest";
import { CHANCE_RARE, RARE, SURPRISES, tirer, type Surprise } from "@/components/bouton-inutile/tirage";

/** Un hasard qui se répète d'une fois sur l'autre. */
function hasard(graine: number) {
  let x = graine;
  return () => (x = (x * 16807) % 2147483647) / 2147483647;
}
/** `n` appuis de suite. */
function appuis(n: number, graine: number, possible?: (s: Surprise) => boolean) {
  const alea = hasard(graine);
  const tirees: Surprise[] = [];
  let sac: Surprise[] | null = null;
  let derniere: Surprise | null = null;
  for (let i = 0; i < n; i++) {
    const t = tirer(sac, derniere, possible, alea);
    tirees.push(t.surprise);
    sac = t.sac;
    derniere = t.surprise;
  }
  return tirees;
}

describe("le bouton inutile : quelle surprise ?", () => {
  it("montre toutes les surprises avant d'en répéter une", () => {
    for (let graine = 1; graine < 60; graine++) {
      const courantes = appuis(40, graine).filter((s) => s !== RARE);
      expect(new Set(courantes.slice(0, SURPRISES.length)).size).toBe(SURPRISES.length);
    }
  });

  it("ne donne jamais deux fois de suite la même, même en passant d'un sac au suivant", () => {
    for (let graine = 1; graine < 60; graine++) {
      const t = appuis(60, graine);
      expect(t.some((s, i) => i > 0 && s !== RARE && s === t[i - 1])).toBe(false);
    }
  });

  it("ne commence jamais par « Rien », ni par la rare", () => {
    for (let graine = 1; graine < 200; graine++) expect(["rien", RARE]).not.toContain(appuis(1, graine)[0]);
  });

  it("donne la rare environ une fois sur cent, sans la sortir du sac", () => {
    const n = 20000;
    const rares = appuis(n, 7).filter((s) => s === RARE).length;
    expect(rares / n).toBeGreaterThan(CHANCE_RARE * 0.7);
    expect(rares / n).toBeLessThan(CHANCE_RARE * 1.3);
    expect(tirer(["tour", "rien"], null, undefined, () => 0)).toEqual({ surprise: RARE, sac: ["tour", "rien"] });
  });

  it("passe celles que la page ne permet pas, et les garde pour plus tard", () => {
    const sansCasse = (s: Surprise) => s !== "casse";
    expect(appuis(50, 3, sansCasse)).not.toContain("casse");
    expect(tirer(["casse", "tour"], null, sansCasse, () => 0.5)).toEqual({ surprise: "tour", sac: ["casse"] });
  });
});
