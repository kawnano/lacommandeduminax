import { describe, expect, it } from "vitest";
import type { Geste } from "../src/commun";
import { creerSoiree } from "../src/moteur";

/** N'importe quoi envoyé par n'importe qui : la soirée refuse ou ignore, et continue. */
describe("Un téléphone qui envoie n'importe quoi", () => {
  it("ne casse jamais la soirée", () => {
    let g = 7;
    const hasard = () => ((g = (g * 48271) % 2147483647), g / 2147483647);
    const s = creerSoiree({ code: "ABCD", hasard, envoyerEcran: (m) => void JSON.stringify(m), envoyer: (_, m) => void JSON.stringify(m) });
    s.ecran(true, 0);
    const ids = ["a", "b", "c"].map((j, i) => s.rejoindre(j.repeat(16), `J${i}`, "nain"));
    ids.forEach((i) => s.connecter(i, true, 0));
    s.geste(ids[0], { type: "lancer" });
    const TYPES = ["reponse", "indice", "aiguille", "avancer", "voter", "sortir", "siffler", "jeter", "entree", "lancerSur", "proposer", "poser", "pret", "sauter", "applaudir", "magot", "designer", "regler", "inconnu"];
    const VALEURS = [undefined, null, NaN, Infinity, -1, 1e9, "", "x".repeat(5000), {}, [], true, "__proto__", ids[1]];
    const un = <T,>(l: T[]) => l[Math.floor(hasard() * l.length)];
    let t = 0;
    const impossibles: string[] = [];
    while (s.phase !== "souvenir" && t < 1_200_000) {
      t += 40;
      if (hasard() < 0.3) {
        const geste = JSON.parse(JSON.stringify({ type: un(TYPES), choix: un(VALEURS), texte: un(VALEURS), position: un(VALEURS), valide: un(VALEURS), tenu: un(VALEURS), n: un(VALEURS), id: un(VALEURS), quoi: un([...VALEURS, "tomate", "fleur"]), x: un(VALEURS), z: un(VALEURS), frappe: un(VALEURS), saisir: un(VALEURS), appuis: un(VALEURS), epreuve: un(VALEURS), pose: un(VALEURS), fait: un([...VALEURS, "voler"]), dit: un([...VALEURS, "partager"]), qui: un(VALEURS), reglages: un(VALEURS) ?? {} })) as Geste;
        try {
          s.geste(un(ids), geste);
        } catch (e) {
          impossibles.push(`${geste.type} : ${(e as Error).message}`);
        }
      }
      s.battre(t + 1);
    }
    expect(s.phase).toBe("souvenir");
    for (const j of s.vueEcran().joueurs) expect(Number.isFinite(j.points)).toBe(true);
    expect(impossibles).toEqual([]);
  });
});
