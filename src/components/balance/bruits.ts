/** Les bruits du poste, fabriqués dans le navigateur (aucun fichier) : les crans de l'aiguille, les jetons, l'aiguille affolée, la sirène. */
import { hz, note, souffle, type Voies } from "@/components/son/bruitages";
import { voiesAudio } from "@/components/son/moteur";
import { reglages } from "@/components/son/reglages";

export type SonPoste = "cran" | "tete" | "affole" | "arret" | "mille";

const BRUITS: Record<SonPoste, (v: Voies, t: number) => void> = {
  cran: (v, t) => note(v, 1500, t, 0.03, 0.03, { forme: "square" }),
  tete: (v, t) => {
    note(v, 260 + Math.random() * 160, t, 0.1, 0.09, { forme: "triangle" });
    souffle(v, t, 0.04, 0.1, { f: 1800, vers: 900, q: 2 });
  },
  affole: (v, t) => {
    for (let i = 0; i < 20; i++) {
      note(v, 1300 + Math.random() * 500, t + i * 0.065, 0.025, 0.03, { forme: "square" });
      souffle(v, t + i * 0.065, 0.05, 0.05, { f: 2600, vers: 1800, q: 3 });
    }
  },
  arret: (v, t) => {
    [1, 2.76, 5.4, 8.9].forEach((k, i) => note(v, 210 * k, t, 0.9 / (i + 1), 0.13 / (i + 1.4)));
    note(v, 80, t, 0.25, 0.25);
  },
  mille: (v, t) => {
    [72, 76, 79, 84].forEach((m, i) => note(v, hz(m), t + i * 0.08, 0.4, 0.08, { forme: "triangle", echo: 0.3 }));
    for (let i = 0; i < 4; i++) note(v, i % 2 ? 580 : 435, t + 0.4 + i * 0.22, 0.2, 0.025, { forme: "sawtooth" });
  },
};

export function bruit(s: SonPoste) {
  const r = reglages();
  if (!r.effets || r.volumeEffets === 0) return;
  const v = voiesAudio();
  if (v) BRUITS[s](v, v.c.currentTime);
}
