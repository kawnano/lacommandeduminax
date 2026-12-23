/** Les bruits du musée la nuit, et sa petite musique : contrebasse pincée, claquements de doigts, vibraphone. */
import { hz, note, relier, souffle, type Voies } from "@/components/son/bruitages";
import { boucler, jouer } from "../socle/sons";

function sifflet(v: Voies, t: number, duree = 0.5) {
  const o = v.c.createOscillator();
  const l = v.c.createOscillator();
  const lg = v.c.createGain();
  const g = v.c.createGain();
  o.frequency.value = 2650;
  l.frequency.value = 26;
  lg.gain.value = 150;
  l.connect(lg).connect(o.frequency);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0.09, t + 0.02);
  g.gain.setValueAtTime(0.09, t + duree - 0.08);
  g.gain.linearRampToValueAtTime(0, t + duree);
  o.connect(g);
  relier(v, g, 0.35);
  for (const n of [o, l]) {
    n.start(t);
    n.stop(t + duree + 0.05);
  }
}
const pasDe = (v: Voies, t: number, f: number, volume: number) => {
  note(v, f, t, 0.07, volume, { vers: f * 0.5, echo: 0.25 });
  souffle(v, t, 0.03, volume * 0.5, { f: 1900, echo: 0.2 });
};
const SONS = {
  /** Le voleur, sur la pointe des pieds ; le gardien, en gros souliers. */
  pointe: (v: Voies, t: number) => pasDe(v, t, 320, 0.05),
  soulier: (v: Voies, t: number) => pasDe(v, t, 135, 0.16),
  galop: (v: Voies, t: number) => pasDe(v, t, 170, 0.24),
  /** Il se change en marbre. */
  pierre: (v: Voies, t: number) => {
    note(v, 1450, t, 0.09, 0.07, { forme: "triangle", vers: 900, echo: 0.3 });
    note(v, 240, t, 0.1, 0.16, { vers: 120 });
  },
  hum: (v: Voies, t: number) => {
    note(v, 150, t, 0.2, 0.16, { forme: "triangle", vers: 128, attaque: 0.03 });
    note(v, 128, t + 0.2, 0.32, 0.16, { forme: "triangle", vers: 205, attaque: 0.03 });
  },
  ouf: (v: Voies, t: number) => souffle(v, t, 0.5, 0.12, { f: 900, vers: 350, attaque: 0.08 }),
  coeur: (v: Voies, t: number) => {
    note(v, 74, t, 0.13, 0.42, { vers: 42 });
    note(v, 66, t + 0.17, 0.15, 0.32, { vers: 38 });
  },
  sifflet: (v: Voies, t: number) => sifflet(v, t),
  siffletCourt: (v: Voies, t: number) => sifflet(v, t, 0.28),
  prise: (v: Voies, t: number) => [76, 80, 83, 88].forEach((n, i) => note(v, hz(n), t + i * 0.06, 0.45, 0.12, { forme: "triangle", echo: 0.4 })),
  corde: (v: Voies, t: number) => {
    souffle(v, t, 0.45, 0.22, { f: 2600, vers: 300, echo: 0.3 });
    note(v, 95, t + 0.42, 0.2, 0.35, { vers: 50 });
  },
  /** Il se méfie : trois notes graves qui montent. */
  alerte: (v: Voies, t: number) => [40, 46, 52].forEach((n, i) => note(v, hz(n), t + i * 0.16, i === 2 ? 0.8 : 0.2, 0.2, { forme: "sawtooth", vers: hz(n) * 1.02, echo: 0.35 })),
  socle: (v: Voies, t: number) => note(v, 520, t, 0.12, 0.1, { forme: "triangle", vers: 780 }),
  attrape: (v: Voies, t: number) => {
    note(v, 110, t, 0.25, 0.5, { vers: 45 });
    souffle(v, t, 0.18, 0.4, { f: 500 });
    [64, 63, 62, 56].forEach((n, i) => note(v, hz(n), t + 0.35 + i * 0.22, i === 3 ? 0.9 : 0.24, 0.13, { forme: "sawtooth", vers: hz(n) * 0.97, echo: 0.3 }));
  },
  gagne: (v: Voies, t: number) => [64, 68, 71, 76, 80].forEach((n, i) => note(v, hz(n), t + i * 0.1, i === 4 ? 1.1 : 0.3, 0.14, { forme: "triangle", echo: 0.45 })),
  interrupteur: (v: Voies, t: number) => {
    souffle(v, t, 0.03, 0.4, { f: 2300 });
    note(v, 90, t, 0.08, 0.35, { vers: 60 });
  },
  vraie: (v: Voies, t: number) => {
    [1250, 1680, 2210].forEach((f, i) => note(v, f, t + 0.25 + i * 0.04, 0.35, 0.05, { forme: "triangle", echo: 0.4 }));
    souffle(v, t + 0.25, 0.25, 0.25, { f: 3200, vers: 900 });
  },
  compte: (v: Voies, t: number) => note(v, 880, t, 0.06, 0.06, { forme: "triangle" }),
};
export type Son = keyof typeof SONS;
export const bruit = (s: Son) => jouer((v, t) => void SONS[s](v, t));

// En mi mineur, sur la pointe des pieds : huit mesures, le contretemps un peu en retard.
const BASSE = [40, 0, 43, 0, 47, 0, 46, 45, 40, 0, 43, 0, 45, 0, 46, 47, 45, 0, 48, 0, 52, 0, 51, 50, 47, 0, 45, 0, 42, 0, 39, 0];
const CHANT: Record<number, number> = { 4: 71, 6: 74, 7: 76, 20: 71, 22: 74, 23: 70, 26: 69, 36: 72, 38: 76, 39: 79, 44: 78, 52: 75, 54: 71, 55: 69, 58: 66 };
export function musique() {
  boucler(112, (v, n, t, d) => {
    if (n % 2) return;
    const c = (n / 2) % 64;
    const x = t + (c % 2 ? d * 0.62 : 0);
    const b = BASSE[c % 32];
    if (b) {
      note(v, hz(b), x, 0.34, 0.34, { forme: "triangle", attaque: 0.008 });
      note(v, hz(b + 12), x, 0.08, 0.07, { forme: "square" });
    }
    if (c % 4 === 2) souffle(v, x, 0.05, 0.13, { f: 2400, q: 2.5, echo: 0.35 });
    if (CHANT[c]) {
      note(v, hz(CHANT[c]), x, 0.9, 0.11, { echo: 0.45 });
      note(v, hz(CHANT[c] + 24), x, 0.25, 0.025, { echo: 0.3 });
    }
  });
}
