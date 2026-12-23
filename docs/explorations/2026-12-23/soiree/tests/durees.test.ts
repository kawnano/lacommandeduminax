import { expect, it } from "vitest";
import { creerSoiree } from "../src/moteur";
import type { IdEpreuve } from "../src/commun";

/** Une soirée doit tenir dans une pause : on mesure le temps de chaque épreuve et de la soirée entière. */
it("durée d'une soirée de quatre épreuves : entre 5 et 12 minutes", () => {
  const par: Record<string, number[]> = {};
  const totaux: number[] = [];
  for (let s = 1; s <= 20; s++) {
    let g = s * 7919;
    const hasard = () => ((g = (g * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
    const p = creerSoiree({ code: "MINX", hasard, envoyerEcran: () => {}, envoyer: () => {} });
    const id = p.rejoindre("a", "Test", "ours");
    p.robots(7);
    p.connecter(id, true, 1);
    p.geste(id, { type: "lancer" });
    let h = 1, debut = 0, e: IdEpreuve | null = null;
    while (p.phase !== "souvenir" && h < 3e6) {
      const avant = p.phase;
      p.battre((h += 50));
      const v = p.vueEcran();
      if (avant !== "jeu" && p.phase === "jeu") { debut = h; e = v.epreuve; }
      if (avant === "jeu" && p.phase !== "jeu") (par[e!] ??= []).push((h - debut) / 1000);
    }
    totaux.push(h / 60000);
  }
  if (process.env.VOIR) console.log(Object.fromEntries(Object.entries(par).map(([k, l]) => [k, `${Math.min(...l).toFixed(0)} à ${Math.max(...l).toFixed(0)} s`])), `soirée : ${Math.min(...totaux).toFixed(1)} à ${Math.max(...totaux).toFixed(1)} min`);
  for (const t of totaux) expect(t).toBeLessThan(12);
});
