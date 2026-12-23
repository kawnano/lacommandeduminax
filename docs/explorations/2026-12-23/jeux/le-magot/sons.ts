/** Les bruits du bateau et sa chanson de marin, fabriqués dans le navigateur. */
import { hz, note, souffle } from "@/components/son/bruitages";
import { boucler, jouer } from "../socle/sons";

const alea = (a: number, b: number) => a + Math.random() * (b - a);
let derniere = 0;

export const sons = {
  toucher: () => jouer((v, t) => (note(v, 520, t, 0.08, 0.08, { forme: "triangle", vers: 760 }), souffle(v, t, 0.04, 0.05, { f: 2600 }))),
  /** Les charnières, puis l'or qui brille. */
  coffre: () =>
    jouer((v, t) => {
      note(v, 95, t, 0.45, 0.07, { forme: "sawtooth", vers: 210, attaque: 0.1 });
      souffle(v, t, 0.4, 0.06, { f: 500, vers: 1500, q: 3, attaque: 0.1 });
      [76, 81, 85, 88, 93].forEach((m, i) => note(v, hz(m), t + 0.34 + i * 0.06, 0.55, 0.055, { forme: "triangle", echo: 0.35 }));
    }),
  /** Une pièce qui tombe sur le tas ; pas plus d'une à la fois. */
  piece: () =>
    jouer((v, t) => {
      if (t - derniere < 0.028) return;
      derniere = t;
      const f = alea(2300, 3300);
      note(v, f, t, 0.13, 0.045, { forme: "triangle" });
      note(v, f * 1.51, t + 0.012, 0.09, 0.025, { forme: "sine" });
    }),
  /** Une voix de jouet, plus ou moins grave, qui dit quelques syllabes. */
  voix: (grave: number, syllabes: number, louche: boolean) =>
    jouer((v, t) => {
      for (let i = 0; i < syllabes; i++) {
        const f = grave * alea(0.92, 1.14) * (louche && i === syllabes - 1 ? 1.35 : 1);
        note(v, f, t + i * 0.105, 0.1, 0.06, { forme: "square", vers: f * alea(0.86, 1.12), attaque: 0.012 });
        note(v, f * 2, t + i * 0.105, 0.09, 0.05, { forme: "triangle", attaque: 0.012 });
      }
    }),
  secret: () => jouer((v, t) => (note(v, hz(57), t, 0.4, 0.09, { forme: "triangle", vers: hz(50), echo: 0.4 }), souffle(v, t, 0.3, 0.05, { f: 900, vers: 300 }))),
  /** On souffle les lanternes. */
  noir: () => jouer((v, t) => (souffle(v, t, 0.7, 0.16, { type: "lowpass", f: 1800, vers: 160, attaque: 0.05 }), note(v, 70, t + 0.1, 1.6, 0.13, { vers: 46, attaque: 0.3, echo: 0.3 }))),
  /** Quelqu'un marche dans le noir… */
  pas: (n: number) =>
    jouer((v, t) => {
      for (let i = 0; i < n; i++) {
        const s = t + i * 0.19 + alea(0, 0.03);
        note(v, alea(100, 130), s, 0.08, 0.13, { vers: 62, echo: 0.25 });
        souffle(v, s, 0.05, 0.05, { f: 700 });
      }
    }),
  /** Le roulement avant la lumière. */
  roulement: (duree: number) =>
    jouer((v, t) => {
      const n = Math.floor(duree / 0.055);
      for (let i = 0; i < n; i++) souffle(v, t + i * 0.055, 0.06, 0.02 + 0.06 * (i / n), { f: 420, q: 0.6 });
    }),
  lumiere: () => jouer((v, t) => (souffle(v, t, 0.12, 0.12, { f: 3000 }), note(v, hz(74), t, 0.3, 0.08, { forme: "square", vers: hz(75) }))),
  vole: () => jouer((v, t) => [[62, 0], [65, 0.1], [68, 0.2], [74, 0.32]].forEach(([m, d]) => note(v, hz(m), t + d, 0.32, 0.085, { forme: "sawtooth", echo: 0.2 }))),
  pris: () =>
    jouer((v, t) => {
      souffle(v, t, 0.16, 0.2, { f: 1300 });
      [[74, 0], [81, 0.09], [86, 0.18]].forEach(([m, d]) => note(v, hz(m), t + d, 0.35, 0.08, { forme: "square", echo: 0.25 }));
      note(v, 210, t + 0.3, 0.5, 0.09, { forme: "sawtooth", vers: 78 });
    }),
  partage: () => jouer((v, t) => [62, 66, 69, 74].forEach((m, i) => note(v, hz(m), t + i * 0.075, 0.55, 0.08, { forme: "triangle", echo: 0.3 }))),
  soude: () =>
    jouer((v, t) => {
      [[62, 0], [66, 0.12], [69, 0.24], [74, 0.36], [78, 0.48], [81, 0.6]].forEach(([m, d]) => {
        note(v, hz(m), t + d, 0.6, 0.09, { forme: "sawtooth", echo: 0.3 });
        note(v, hz(m - 12), t + d, 0.6, 0.07, { forme: "triangle" });
      });
    }),
  bagarre: () =>
    jouer((v, t) => {
      for (let i = 0; i < 9; i++) {
        souffle(v, t + i * 0.12 + alea(0, 0.05), 0.09, 0.2, { f: alea(400, 1600), q: 1.2 });
        note(v, alea(120, 260), t + i * 0.12, 0.09, 0.11, { forme: "square", vers: 70 });
      }
    }),
  plouf: () =>
    jouer((v, t) => {
      note(v, 320, t, 0.3, 0.2, { vers: 50 });
      souffle(v, t + 0.02, 1.0, 0.3, { type: "lowpass", f: 3600, vers: 260, attaque: 0.02, echo: 0.25 });
      for (let i = 0; i < 7; i++) note(v, alea(300, 700), t + 0.4 + i * 0.09, 0.08, 0.05, { vers: 1200 });
    }),
  siffle: () => jouer((v, t) => note(v, 1900, t, 1.05, 0.06, { vers: 380, echo: 0.2, attaque: 0.05 })),
  planche: () => jouer((v, t) => note(v, alea(120, 160), t, 0.22, 0.05, { forme: "sawtooth", vers: alea(170, 230), attaque: 0.05 })),
  perroquet: () => jouer((v, t) => [0, 0.16].forEach((d) => (note(v, 1500, t + d, 0.14, 0.07, { forme: "sawtooth", vers: 820 }), souffle(v, t + d, 0.12, 0.07, { f: 2400, q: 3 })))),
  carnet: () => jouer((v, t) => (souffle(v, t, 0.18, 0.08, { f: 2200, vers: 900 }), note(v, hz(81), t + 0.12, 0.4, 0.06, { forme: "triangle", echo: 0.3 }), note(v, hz(86), t + 0.2, 0.5, 0.06, { forme: "triangle", echo: 0.3 }))),
  capitaine: () =>
    jouer((v, t) => {
      const air: [number, number, number][] = [[62, 0, 0.15], [62, 0.16, 0.15], [62, 0.32, 0.15], [69, 0.48, 0.45], [66, 0.96, 0.22], [69, 1.2, 0.9]];
      for (const [m, d, l] of air) for (const [k, f] of [[0, "sawtooth"], [4, "triangle"], [-12, "square"]] as const) note(v, hz(m + k), t + d, l + 0.15, k === 0 ? 0.075 : 0.045, { forme: f, echo: 0.25 });
    }),
  perdu: () => jouer((v, t) => [[65, 0], [64, 0.2], [62, 0.4], [57, 0.62]].forEach(([m, d]) => note(v, hz(m), t + d, 0.4, 0.08, { forme: "triangle", echo: 0.2 }))),
};

/** La hauteur de voix de chacun. */
export const GRAVES: Record<string, number> = { nain: 190, gobelin: 150, chat: 330, parrain: 105, randonneur: 230, coureur: 280, gorille: 95, ours: 125, durag: 170 };

/**
 * La chanson : une gigue de marin en ré mineur, un pas par croche, six croches par mesure, seize mesures. L'accordéon mène, la basse et
 * les talons marquent, la flûte n'arrive qu'au deuxième tour.
 */
const _ = 0;
const AIR = [
  [62, _, 65, 69, _, 69], [70, 69, 67, 69, _, _], [67, _, 64, 60, _, 64], [65, 64, 62, 62, _, _],
  [62, _, 65, 69, _, 69], [72, _, 72, 69, _, 65], [67, 69, 67, 64, _, 60], [62, _, _, 62, _, _],
  [74, _, 74, 72, _, 69], [70, _, 70, 69, _, 65], [67, _, 67, 65, _, 62], [64, _, 61, 57, _, _],
  [74, _, 74, 72, _, 69], [70, 72, 70, 69, _, 65], [67, 65, 64, 61, _, 64], [62, _, _, 62, _, _],
];
const ACCORDS = [[50, 57, 62, 65], [50, 57, 62, 65], [48, 55, 60, 64], [50, 57, 62, 65], [50, 57, 62, 65], [53, 57, 60, 65], [48, 55, 60, 64], [50, 57, 62, 65], [50, 57, 62, 65], [46, 58, 62, 65], [43, 55, 58, 62], [45, 57, 61, 64], [50, 57, 62, 65], [46, 58, 62, 65], [45, 57, 61, 64], [50, 57, 62, 65]];
export function chanson() {
  boucler(78, (v, n, t, d) => {
    const m = Math.floor(n / 6) % 16;
    const k = n % 6;
    const tour = Math.floor(n / 96) % 2;
    const [basse, ...accord] = ACCORDS[m];
    const a = AIR[m][k];
    if (a) {
      const long = d * (AIR[m][k + 1] === _ && k < 5 ? 1.9 : 0.95);
      note(v, hz(a), t, long, 0.05, { forme: "sawtooth", attaque: 0.03, echo: 0.15 });
      note(v, hz(a) * 1.006, t, long, 0.035, { forme: "square", attaque: 0.03 });
      if (tour) note(v, hz(a + 12), t, long, 0.035, { forme: "triangle", attaque: 0.02, echo: 0.3 });
    }
    if (k === 0 || k === 3) {
      note(v, hz(k ? basse + 7 - (basse > 48 ? 12 : 0) : basse - 12), t, d * 2, 0.13, { forme: "triangle" });
      souffle(v, t, 0.09, k ? 0.05 : 0.1, { type: "lowpass", f: 300 });
    }
    if (k === 2 || k === 5) for (const x of accord) note(v, hz(x), t, d * 0.8, 0.018, { forme: "sawtooth", attaque: 0.02 });
    if (k === 3) souffle(v, t, 0.07, 0.05, { f: 1900 });
  });
}
