/**
 * Les bruits des Neuf vies, fabriqués dans le navigateur (aucun fichier) : les pattes, les griffes, le store, les sardines,
 * la savate, et les miaulements. La musique, « À pas de chat », est dans src/components/son/musique.ts.
 */
import { hz, note, relier, souffle, type Voies } from "@/components/son/bruitages";
import { voiesAudio } from "@/components/son/moteur";
import { reglages } from "@/components/son/reglages";
import type { Evenement } from "@/lib/neuf-vies/jeu";

/** Un miaulement : h, la hauteur de la voix. */
function miaou(v: Voies, t: number, h = 1, volume = 0.09) {
  const o = v.c.createOscillator();
  const b = v.c.createBiquadFilter();
  const g = v.c.createGain();
  o.type = "sawtooth";
  o.frequency.setValueAtTime(420 * h, t);
  o.frequency.linearRampToValueAtTime(680 * h, t + 0.13);
  o.frequency.linearRampToValueAtTime(390 * h, t + 0.46);
  b.type = "bandpass";
  b.Q.value = 2.4;
  b.frequency.setValueAtTime(700, t);
  b.frequency.linearRampToValueAtTime(1900, t + 0.16);
  b.frequency.linearRampToValueAtTime(800, t + 0.46);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(volume * 1.6, t + 0.05);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5);
  o.connect(b).connect(g);
  relier(v, g, 0.3);
  o.start(t);
  o.stop(t + 0.55);
}

const GAMME = [74, 76, 77, 79, 81, 82, 85, 86, 89, 93];
/** L'élan : une note de plus en plus haute à chaque cran. */
const ELAN = [69, 74, 78, 81, 86];
export type SonNeufVies = Evenement["type"] | "depasse" | "palier";

/** `n` : la sardine attrapée (1 à 20), le cran d'élan (1 à 5), ou la force d'une réception (0 à 1). */
const EFFETS: Record<SonNeufVies, (v: Voies, t: number, n: number) => void> = {
  saut: (v, t) => note(v, 250, t, 0.11, 0.08, { vers: 430 }),
  mur: (v, t) => {
    note(v, 300, t, 0.12, 0.09, { vers: 540 });
    souffle(v, t, 0.06, 0.08, { f: 2600 });
  },
  griffe: (v, t) => {
    for (let i = 0; i < 3; i++) souffle(v, t + i * 0.03, 0.09, 0.05, { type: "highpass", f: 3200 });
  },
  pose: (v, t, n) => note(v, 105, t, 0.09, 0.1 + 0.2 * n, { vers: 50 }),
  store: (v, t) => {
    note(v, 180, t, 0.26, 0.2, { vers: 620, forme: "triangle" });
    note(v, 90, t, 0.12, 0.2, { vers: 60 });
  },
  fumee: (v, t) => souffle(v, t, 0.7, 0.1, { f: 400, vers: 1500, attaque: 0.1 }),
  craque: (v, t) => {
    for (let i = 0; i < 4; i++) souffle(v, t + i * 0.05, 0.03, 0.14, { f: 900 + i * 260, q: 3 });
  },
  elan: (v, t, n) => {
    const m = ELAN[Math.max(1, Math.min(ELAN.length, n)) - 1];
    note(v, hz(m), t, 0.16, 0.05 + n * 0.006, { forme: "triangle", echo: 0.25 });
    if (n >= ELAN.length) note(v, hz(m + 7), t + 0.04, 0.2, 0.035, { echo: 0.35 });
  },
  palier: (v, t) => [74, 81, 86, 93].forEach((m, i) => note(v, hz(m), t + i * 0.055, 0.4, 0.06, { echo: 0.5 })),
  sardine: (v, t, n) => {
    const m = GAMME[(Math.max(1, n) - 1) % GAMME.length];
    note(v, hz(m), t, 0.35, 0.08, { echo: 0.4 });
    note(v, hz(m + 12), t + 0.05, 0.25, 0.03, { echo: 0.4 });
  },
  vie: (v, t) => {
    miaou(v, t, 1.35);
    [74, 77, 81, 86].forEach((m, i) => note(v, hz(m), t + 0.1 + i * 0.07, 0.5, 0.06, { echo: 0.5 }));
  },
  allume: (v, t) => {
    note(v, 1400, t, 0.03, 0.06, { forme: "square" });
    note(v, 150, t + 0.1, 0.25, 0.09, { forme: "triangle", vers: 105 });
  },
  savate: (v, t) => souffle(v, t, 0.4, 0.13, { f: 600, vers: 2400 }),
  touche: (v, t) => {
    note(v, 200, t, 0.14, 0.3, { vers: 80, forme: "triangle" });
    souffle(v, t, 0.05, 0.25, { f: 1500 });
    miaou(v, t + 0.05, 1.2, 0.07);
  },
  perdue: (v, t) => {
    souffle(v, t, 0.9, 0.2, { type: "lowpass", f: 700, vers: 200 });
    miaou(v, t + 0.12, 1, 0.1);
  },
  depose: (v, t) => [86, 81, 89].forEach((m, i) => note(v, hz(m), t + i * 0.06, 0.4, 0.05, { echo: 0.5 })),
  // Un nouveau quartier : la cloche sonne trois fois.
  quartier: (v, t) => {
    for (let i = 0; i < 3; i++)
      for (const [h, volume] of [
        [1, 0.09],
        [2.76, 0.035],
        [5.4, 0.014],
      ])
        note(v, 294 * h, t + i * 0.7, 1.9, volume, { echo: 0.5 });
  },
  depasse: (v, t) => [81, 86, 89].forEach((m, i) => note(v, hz(m), t + i * 0.08, 0.35, 0.06, { forme: "triangle", echo: 0.4 })),
  fin: (v, t) => {
    miaou(v, t, 0.8, 0.1);
    [74, 73, 72, 69].forEach((m, i) => note(v, hz(m - 12), t + 0.4 + i * 0.22, 0.6, 0.08, { forme: "triangle", echo: 0.4 }));
  },
};

const derniers = new Map<SonNeufVies, number>();

/** Joue un bruit ; le même ne se répète pas à moins de 50 ms. */
export function jouerSon(nom: SonNeufVies, n = 0) {
  const r = reglages();
  if (!r.effets || r.volumeEffets === 0) return;
  const v = voiesAudio();
  if (!v) return;
  const t = v.c.currentTime;
  if (t - (derniers.get(nom) ?? -1) < 0.05) return;
  derniers.set(nom, t);
  EFFETS[nom](v, t + 0.01, n);
}
