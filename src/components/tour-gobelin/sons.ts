/** Les bruits de La tour du Roi gobelin, fabriqués dans le navigateur (aucun fichier). */
import { hz, note, souffle, type Voies } from "@/components/son/bruitages";
import { voiesAudio } from "@/components/son/moteur";
import { reglages } from "@/components/son/reglages";

export type SonTour = "clic" | "achat" | "grand" | "pepite" | "rat" | "tour";

const EFFETS: Record<SonTour, (v: Voies, t: number) => void> = {
  // Un coup de pioche : un choc sourd et un tintement d'or, jamais tout à fait le même.
  clic: (v, t) => {
    note(v, 520 + Math.random() * 120, t, 0.08, 0.12, { forme: "triangle" });
    note(v, 1300 + Math.random() * 200, t, 0.05, 0.04);
    souffle(v, t, 0.04, 0.05, { f: 1800 });
  },
  achat: (v, t) => {
    note(v, 988, t, 0.12, 0.09);
    note(v, 1319, t + 0.06, 0.16, 0.08, { echo: 0.2 });
  },
  grand: (v, t) => [72, 76, 79, 84].forEach((m, i) => note(v, hz(m), t + i * 0.07, 0.3, 0.06, { forme: "square", echo: 0.3 })),
  pepite: (v, t) => [91, 96, 100].forEach((m, i) => note(v, hz(m), t + i * 0.05, 0.5, 0.05, { echo: 0.5 })),
  rat: (v, t) => {
    note(v, 1800, t, 0.06, 0.04, { forme: "square" });
    note(v, 2200, t + 0.07, 0.06, 0.03, { forme: "square" });
  },
  tour: (v, t) => [67, 72, 76, 79, 84, 88].forEach((m, i) => note(v, hz(m), t + i * 0.09, 0.6, 0.06, { forme: "square", echo: 0.5 })),
};

const derniers = new Map<SonTour, number>();

/** Joue un bruit ; le même ne se répète pas à moins de 40 ms. */
export function jouerSon(nom: SonTour) {
  const r = reglages();
  if (!r.effets || r.volumeEffets === 0) return;
  const v = voiesAudio();
  if (!v) return;
  const t = v.c.currentTime;
  if (t - (derniers.get(nom) ?? -1) < 0.04) return;
  derniers.set(nom, t);
  EFFETS[nom](v, t + 0.01);
}
