/** Les bruits du parc, fabriqués dans le navigateur (aucun fichier) : la chaîne du train, la descente et ses cris, les boulons, le palet. */
import { hz, note, souffle, type Voies } from "@/components/son/bruitages";
import { voiesAudio } from "@/components/son/moteur";
import { reglages } from "@/components/son/reglages";

export type SonFile = "saute" | "palet" | "cliquet" | "descente" | "ejecte" | "boulon" | "photo" | "parfait";

function cris(v: Voies, t: number, duree: number) {
  for (let i = 0; i < 6; i++) {
    const f = 620 + Math.random() * 520;
    note(v, f, t + Math.random() * 0.25, duree * (0.7 + Math.random() * 0.4), 0.014, { forme: "sawtooth", vers: f * (1.15 + Math.random() * 0.3), attaque: 0.08, echo: 0.3 });
  }
  souffle(v, t, duree, 0.06, { f: 900, vers: 1900, attaque: 0.1 });
}

const BRUITS: Record<SonFile, (v: Voies, t: number) => void> = {
  saute: (v, t) => note(v, 300, t, 0.16, 0.08, { forme: "triangle", vers: 620 }),
  palet: (v, t) => note(v, 260, t, 0.42, 0.05, { forme: "square", vers: 900 }),
  cliquet: (v, t) => {
    for (let i = 0; i < 9; i++) souffle(v, t + i * 0.09, 0.03, 0.14, { f: 1900, vers: 1200, q: 6 });
  },
  descente: (v, t) => {
    souffle(v, t, 3.4, 0.24, { f: 220, vers: 1500, q: 0.6, attaque: 0.5 });
    cris(v, t + 0.35, 1.5);
    cris(v, t + 2.2, 1.3);
  },
  ejecte: (v, t) => {
    note(v, 500, t, 0.5, 0.07, { vers: 1500 });
    note(v, 1500, t + 0.5, 0.7, 0.04, { vers: 500 });
  },
  boulon: (v, t) => [0, 0.13, 0.23, 0.3].forEach((d, i) => note(v, 1900 - i * 160, t + d, 0.12, 0.06 / (i + 1))),
  photo: (v, t) => souffle(v, t, 0.05, 0.25, { f: 3000, vers: 1500, q: 2 }),
  parfait: (v, t) => [72, 76, 79, 84, 88].forEach((m, i) => note(v, hz(m), t + i * 0.085, 0.45, 0.08, { forme: "triangle", echo: 0.3 })),
};

export function bruit(s: SonFile) {
  const r = reglages();
  if (!r.effets || r.volumeEffets === 0) return;
  const v = voiesAudio();
  if (v) BRUITS[s](v, v.c.currentTime);
}
