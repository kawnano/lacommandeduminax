/** Les bruits de l'avion et sa bossa d'aéroport. */
import { hz, note, souffle, type Voies } from "@/components/son/bruitages";
import { boucler, jouer } from "../socle/sons";

const SONS = {
  // Deux notes de haut-parleur, comme avant une annonce.
  annonce: (v: Voies, t: number) => [76, 72].forEach((n, i) => note(v, hz(n), t + i * 0.22, 0.6, 0.16, { echo: 0.5 })),
  balise: (v: Voies, t: number) => {
    [0, 0.07, 0.16].forEach((d) => souffle(v, t + d, 0.03, 0.1, { f: 3200 }));
    note(v, 118, t + 0.2, 0.7, 0.07, { forme: "sawtooth" });
    note(v, hz(81), t + 0.22, 0.4, 0.09, { forme: "triangle", echo: 0.4 });
  },
  passager: (v: Voies, t: number) => [0, 0.13].forEach((d, i) => note(v, 420 + i * 190, t + d, 0.12, 0.2, { forme: "triangle", vers: 560 + i * 240 })),
  panne: (v: Voies, t: number) => {
    [0, 0.17, 0.3, 0.52].forEach((d) => {
      note(v, 130, t + d, 0.11, 0.4, { vers: 52 });
      souffle(v, t + d, 0.09, 0.22, { f: 420 });
    });
    [0.1, 0.42].forEach((d) => note(v, 880, t + d, 0.13, 0.07, { forme: "square" }));
  },
  manche: (v: Voies, t: number) => {
    note(v, 210, t, 0.09, 0.22, { vers: 130 });
    souffle(v, t + 0.03, 0.5, 0.1, { f: 420, vers: 1100 });
  },
  touche: (v: Voies, t: number) => note(v, 330, t, 0.06, 0.18, { forme: "triangle", vers: 210 }),
  klaxon: (v: Voies, t: number) => [0, 0.17].forEach((d) => [233, 294].forEach((f) => note(v, f, t + d, 0.13, 0.12, { forme: "sawtooth", vers: f * 0.92 }))),
  bon: (v: Voies, t: number) => [72, 76, 79, 84].forEach((n, i) => note(v, hz(n), t + i * 0.06, i === 3 ? 0.5 : 0.14, 0.13, { forme: "triangle", echo: 0.35 })),
  frayeur: (v: Voies, t: number) => {
    souffle(v, t, 0.9, 0.55, { f: 2600, vers: 90, q: 0.5 });
    note(v, 92, t, 0.8, 0.5, { vers: 34 });
    [0.1, 0.15, 0.2].forEach((d, i) => note(v, 900 + i * 210, t + d, 0.5, 0.05, { forme: "triangle", vers: 1500 + i * 160 }));
  },
  tire: (v: Voies, t: number) => [0, 0.8, 1.6, 2.4, 3.2].forEach((d, i) => note(v, hz(i === 4 ? 84 : 72), t + d, i === 4 ? 0.4 : 0.09, 0.14, { forme: "triangle" })),
  pose: (v: Voies, t: number) => {
    [0, 0.09].forEach((d) => souffle(v, t + d, 0.14, 0.32, { f: 1900, vers: 700 }));
    [67, 72, 76, 79, 84].forEach((n, i) => note(v, hz(n), t + 0.35 + i * 0.09, i === 4 ? 1 : 0.2, 0.14, { forme: "triangle", echo: 0.45 }));
  },
  patates: (v: Voies, t: number) => [0, 0.42, 0.75, 0.98].forEach((d, i) => {
    note(v, 140 - i * 12, t + d, 0.2, 0.5 - i * 0.1, { vers: 40 });
    souffle(v, t + d, 0.12, 0.24, { f: 900, vers: 300 });
  }),
  foin: (v: Voies, t: number) => {
    note(v, 1500, t, 0.9, 0.12, { forme: "triangle", vers: 180 });
    note(v, 90, t + 0.9, 0.35, 0.5, { vers: 36 });
    souffle(v, t + 0.9, 0.8, 0.3, { f: 2200, vers: 900 });
  },
  page: (v: Voies, t: number) => souffle(v, t, 0.14, 0.13, { f: 2600, vers: 1300 }),
};
export const bruit = (s: keyof typeof SONS) => jouer((v, t) => void SONS[s](v, t));

// Une bossa de hall d'aéroport : la basse, la caisse claire au bord, l'orgue sur les contretemps, un vibraphone qui se promène.
const ACCORDS = [
  [38, 65, 69, 72, 76],
  [43, 65, 69, 71, 76],
  [36, 64, 67, 71, 74],
  [45, 64, 67, 73, 76],
];
const CHANT = [81, 0, 0, 79, 0, 0, 76, 0, 0, 77, 0, 76, 0, 0, 0, 0, 74, 0, 0, 76, 0, 0, 72, 0, 71, 0, 0, 0, 0, 0, 0, 0, 79, 0, 0, 76, 0, 0, 74, 0, 0, 76, 0, 71, 0, 0, 0, 0, 73, 0, 76, 0, 0, 79, 0, 0, 77, 0, 76, 0, 0, 0, 0, 0];
export function musique() {
  boucler(138, (v, n, t, d) => {
    const p = n % 16;
    const [b, ...k] = ACCORDS[Math.floor(n / 16) % 4];
    if (p === 0 || p === 8) note(v, hz(b), t, 0.36, 0.3, { forme: "triangle" });
    if (p === 6 || p === 14) note(v, hz(b + 7), t, 0.2, 0.24, { forme: "triangle" });
    if ([0, 3, 6, 10, 13].includes(p)) note(v, 1700, t, 0.035, 0.05, { forme: "triangle", vers: 900 });
    if (p % 2 === 0) souffle(v, t, 0.03, p % 4 === 2 ? 0.045 : 0.025, { f: 7000 });
    if ([2, 5, 10, 12].includes(p)) for (const q of k) note(v, hz(q), t, 0.15, 0.028, { forme: "triangle", echo: 0.15 });
    const c = CHANT[n % 64];
    if (c && Math.floor(n / 64) % 3 !== 2) {
      note(v, hz(c), t, 0.7, 0.085, { echo: 0.4 });
      note(v, hz(c + 12), t + d * 0.02, 0.3, 0.025, { echo: 0.4 });
    }
  });
}
