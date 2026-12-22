import { describe, expect, it } from "vitest";
import { creerFinesse } from "@/components/jeux/finesse";

/** Fait tourner la scène `secondes` : la durée d'une image dépend de la finesse. */
function tourner(f: ReturnType<typeof creerFinesse>, secondes: number, duree: (finesse: number) => number) {
  const vues = new Set<number>();
  for (let t = 0; t < secondes * 1000; ) {
    const ms = duree(f.valeur());
    t += ms;
    f.mesurer(ms);
    vues.add(f.valeur());
  }
  return vues;
}

describe("finesse des scènes 3D", () => {
  it("un appareil fluide reste au plus net", () => {
    const f = creerFinesse(() => 2);
    expect([...tourner(f, 60, () => 16.7)]).toEqual([2]);
  });

  it("un écran plafonné à 30 images par seconde (économie d'énergie) revient au net et y reste", () => {
    const f = creerFinesse(() => 2);
    tourner(f, 10, () => 33.3);
    expect([...tourner(f, 120, () => 33.3)]).toEqual([2]);
  });

  it("quelques à-coups ne changent rien", () => {
    const f = creerFinesse(() => 2);
    let n = 0;
    expect([...tourner(f, 60, () => (++n % 5 ? 16.7 : 120))]).toEqual([2]);
  });

  it("une scène trop lourde s'allège quand ça la rend fluide", () => {
    const f = creerFinesse(() => 2);
    tourner(f, 20, (x) => (x > 1.5 ? 30 : 16.7));
    expect(f.valeur()).toBe(1.5);
  });

  it("même très lente, l'image ne descend jamais sous un point par point d'écran", () => {
    for (const ecran of [1, 2, 3]) {
      const f = creerFinesse(() => ecran);
      expect(Math.min(...tourner(f, 120, (x) => 40 + 60 * x))).toBe(1);
      expect(f.traine(60)).toBe(true);
    }
  });

  it("très lent quoi qu'on dessine : l'image revient au net, et le jeu sait qu'il traîne", () => {
    const f = creerFinesse(() => 2);
    tourner(f, 60, () => 90);
    expect(f.valeur()).toBe(2);
    expect(f.traine(60)).toBe(true);
  });

  it("une page lente seulement pendant son chargement retrouve sa netteté", () => {
    const f = creerFinesse(() => 2);
    tourner(f, 3, () => 45);
    tourner(f, 30, () => 16.7);
    expect(f.valeur()).toBe(2);
  });

  it("un onglet laissé puis retrouvé ne compte pas", () => {
    const f = creerFinesse(() => 2);
    for (let i = 0; i < 100; i++) f.mesurer(5000);
    expect(f.valeur()).toBe(2);
  });
});
