import { describe, expect, it } from "vitest";
import { MAX_JOUEURS, RYTHME_APPEL_MS } from "@/lib/file";
import { deroule, retournes } from "@/components/file/grandhuit/horloge";
import { PAS_WAGON, S_BOUCLE, S_DEPART, surLaVoie, VOIE } from "@/components/file/grandhuit/voie";

describe("l'appel, sur l'horloge du serveur", () => {
  it("retourne un ticket après l'autre, jamais plus qu'il n'y a de têtes", () => {
    expect(retournes(-1, 5)).toBe(0);
    expect(retournes(0, 5)).toBe(1);
    expect(retournes(RYTHME_APPEL_MS / 1000 + 0.01, 5)).toBe(2);
    expect(retournes(60, 5)).toBe(5);
  });

  it("marque les nuls une fois tous les tickets retournés, puis le train part, puis le résultat", () => {
    for (const nuls of [0, 1, 4, 11]) {
      const d = deroule(MAX_JOUEURS, nuls, true);
      expect(retournes(d.fini, MAX_JOUEURS)).toBe(MAX_JOUEURS);
      expect(d.depart!).toBeGreaterThan(d.fini);
      expect(d.verdict).toBeGreaterThan(d.depart!);
    }
  });

  it("sans descente, le résultat tombe avec les nuls", () => {
    const d = deroule(3, 1, false);
    expect(d.depart).toBeNull();
    expect(d.verdict).toBe(d.fini);
  });
});

describe("la voie", () => {
  it("fait le tour du parc sans trou ni demi-tour", () => {
    let avant = surLaVoie(0);
    for (let s = 0.25; s <= VOIE.longueur; s += 0.25) {
      const q = surLaVoie(s);
      expect(Math.hypot(...q.p.map((v, i) => v - avant.p[i]))).toBeLessThan(0.5);
      expect(q.t.reduce((a, v, i) => a + v * avant.t[i], 0)).toBeGreaterThan(0.8);
      avant = q;
    }
  });

  it("gare douze wagons dans la descente, le premier tout en bas", () => {
    let hauteur = -Infinity;
    for (let i = 0; i < MAX_JOUEURS; i++) {
      const y = surLaVoie(S_DEPART - i * PAS_WAGON).p[1];
      expect(y).toBeGreaterThan(hauteur);
      hauteur = y;
    }
  });

  it("retourne les wagons en haut de la boucle : c'est là que les nuls sont éjectés", () => {
    expect(surLaVoie(S_BOUCLE).h[1]).toBeLessThan(-0.9);
  });
});
