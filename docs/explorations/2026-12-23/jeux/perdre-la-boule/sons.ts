/** Les bruits de la pâtisserie et sa petite valse de boîte à musique. */
import { hz, note, souffle, type Voies } from "@/components/son/bruitages";
import { boucler, jouer } from "../socle/sons";

const SONS = {
  tir: (v: Voies, t: number, f: number) => {
    souffle(v, t, 0.22, 0.12 + f * 0.2, { f: 500 + f * 900, vers: 2400 });
    note(v, 190 + f * 120, t, 0.14, 0.24, { vers: 90 });
  },
  mur: (v: Voies, t: number, f: number) => {
    const k = Math.min(1, f / 10);
    note(v, 1100 + Math.random() * 260, t, 0.09, 0.05 + k * 0.1, { forme: "triangle", vers: 760, echo: 0.15 });
    note(v, 300, t, 0.08, 0.1 + k * 0.2, { vers: 150 });
  },
  gelee: (v: Voies, t: number) => {
    note(v, 170, t, 0.32, 0.34, { vers: 460 });
    note(v, 340, t + 0.05, 0.26, 0.12, { forme: "triangle", vers: 700, echo: 0.2 });
  },
  fouet: (v: Voies, t: number) => {
    [2100, 2760, 3390].forEach((f) => note(v, f, t, 0.35, 0.05, { forme: "triangle", echo: 0.25 }));
    note(v, 210, t, 0.14, 0.4, { vers: 80 });
  },
  tete: (v: Voies, t: number, f: number) => {
    note(v, 620, t, 0.07, 0.16 + Math.min(0.2, f * 0.02), { forme: "triangle", vers: 380 });
    note(v, 240, t, 0.12, 0.35, { vers: 110 });
  },
  tombe: (v: Voies, t: number, f: number) => {
    note(v, 150, t, 0.13, Math.min(0.4, 0.06 * f), { vers: 60 });
    souffle(v, t, 0.08, Math.min(0.16, 0.02 * f), { f: 700 });
  },
  saut: (v: Voies, t: number) => note(v, 300, t, 0.2, 0.2, { forme: "triangle", vers: 720 }),
  chocolat: (v: Voies, t: number) => {
    note(v, 210, t, 0.3, 0.4, { vers: 46 });
    souffle(v, t, 0.45, 0.32, { f: 480, vers: 150, q: 0.6 });
    [0.42, 0.58, 0.7].forEach((d, i) => note(v, 150 + i * 60, t + d, 0.1, 0.16, { vers: 330 + i * 90 }));
  },
  trou: (v: Voies, t: number) => {
    note(v, 520, t, 0.3, 0.26, { forme: "triangle", vers: 130 });
    souffle(v, t + 0.75, 0.6, 0.1, { f: 700, vers: 2600 });
  },
  revisse: (v: Voies, t: number) => {
    [0, 0.05, 0.1].forEach((d) => souffle(v, t + d, 0.03, 0.18, { f: 1800 }));
    [72, 76, 79, 84, 88].forEach((n, i) => note(v, hz(n), t + 0.12 + i * 0.075, i === 4 ? 0.9 : 0.24, 0.14, { forme: "triangle", echo: 0.4 }));
  },
  rate: (v: Voies, t: number) => [67, 66, 65, 60].forEach((n, i) => note(v, hz(n), t + i * 0.18, i === 3 ? 0.6 : 0.2, 0.13, { forme: "triangle", vers: hz(n) * 0.98 })),
  cran: (v: Voies, t: number, f: number) => note(v, 420 + f * 700, t, 0.035, 0.05, { forme: "triangle" }),
  fin: (v: Voies, t: number) => [60, 64, 67, 72, 67, 72, 76, 79].forEach((n, i) => note(v, hz(n + 12), t + i * 0.11, i === 7 ? 1.2 : 0.3, 0.13, { forme: "triangle", echo: 0.45 })),
};
export const bruit = (s: keyof typeof SONS, force = 1) => jouer((v, t) => void SONS[s](v, t, force));

// Une valse en fa : la basse sur un, les cloches sur deux et trois, et une mélodie de manège qui revient toutes les seize mesures.
const ACCORDS = [
  [41, 69, 72],
  [36, 70, 72],
  [41, 69, 72],
  [36, 67, 70],
  [46, 70, 74],
  [41, 69, 72],
  [43, 71, 77],
  [36, 70, 76],
];
const CHANT = [84, 0, 81, 82, 0, 79, 81, 0, 77, 76, 79, 82, 86, 0, 82, 84, 0, 81, 83, 81, 79, 84, 0, 0, 84, 0, 81, 82, 0, 79, 81, 77, 81, 82, 79, 76, 74, 77, 82, 81, 77, 72, 79, 76, 79, 77, 0, 0];
export function musique() {
  boucler(132, (v, n, t, d) => {
    if (n % 4) return;
    const c = n / 4;
    const [b, x, y] = ACCORDS[Math.floor(c / 3) % 8];
    if (c % 3 === 0) note(v, hz(b), t, 0.5, 0.26, { forme: "triangle" });
    else for (const k of [x, y]) note(v, hz(k), t, 0.16, 0.05, { forme: "triangle", echo: 0.2 });
    const m = CHANT[c % 48];
    if (m) {
      note(v, hz(m), t, 0.7, 0.1, { echo: 0.35 });
      note(v, hz(m + 12), t, 0.4, 0.035, { forme: "triangle", echo: 0.35 });
      if (c % 12 === 0) note(v, hz(m + 7), t + d * 2, 0.4, 0.05, { echo: 0.3 });
    }
  });
}
