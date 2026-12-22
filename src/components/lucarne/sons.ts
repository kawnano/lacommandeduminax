/**
 * Les sons du match de La lucarne, fabriqués dans le navigateur par le moteur du site (voie des effets, son volume
 * et son réglage) : frappe, tête, poteau, sifflet, but, et un son par pouvoir. Aucun fichier. Avec les effets coupés, rien ne sonne.
 */
import { voiesAudio } from "@/components/son/moteur";
import { hz, note, relier, souffle, type Voies } from "@/components/son/bruitages";
import { reglages } from "@/components/son/reglages";
import type { Evenement } from "@/lib/lucarne/regles";

function sifflet(v: Voies, t: number) {
  const o = v.c.createOscillator();
  const l = v.c.createOscillator();
  const lg = v.c.createGain();
  const g = v.c.createGain();
  o.frequency.value = 2850;
  l.frequency.value = 28;
  lg.gain.value = 140;
  l.connect(lg).connect(o.frequency);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0.09, t + 0.02);
  g.gain.setValueAtTime(0.09, t + 0.32);
  g.gain.linearRampToValueAtTime(0, t + 0.4);
  o.connect(g);
  relier(v, g, 0.2);
  o.start(t);
  l.start(t);
  o.stop(t + 0.45);
  l.stop(t + 0.45);
}

function miaule(v: Voies, t: number) {
  const o = v.c.createOscillator();
  const g = v.c.createGain();
  o.type = "triangle";
  o.frequency.setValueAtTime(620, t);
  o.frequency.linearRampToValueAtTime(1050, t + 0.12);
  o.frequency.linearRampToValueAtTime(560, t + 0.38);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(0.09, t + 0.04);
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
  o.connect(g);
  relier(v, g, 0.2);
  o.start(t);
  o.stop(t + 0.45);
}

export type SonLucarne = Evenement["type"] | "clic" | "gagne" | "perdu" | "encaisse" | "debloque";

const EFFETS: Partial<Record<SonLucarne, (v: Voies, t: number, e?: Evenement) => void>> = {
  frappe: (v, t) => {
    note(v, 150, t, 0.13, 0.5, { vers: 48 });
    souffle(v, t, 0.04, 0.25, { type: "highpass", f: 2200 });
  },
  tete: (v, t) => {
    note(v, 430, t, 0.12, 0.25, { forme: "triangle", vers: 250 });
    note(v, 170, t, 0.08, 0.2, { vers: 90 });
  },
  corps: (v, t) => note(v, 160, t, 0.08, 0.18, { vers: 80 }),
  rebond: (v, t, e) => note(v, 190, t, 0.08, Math.min(0.16, 0.02 * (e?.force ?? 4)), { vers: 95 }),
  barre: (v, t) => {
    note(v, 1240, t, 0.5, 0.12, { echo: 0.3 });
    note(v, 1870, t, 0.35, 0.06);
  },
  elan: (v, t) => souffle(v, t, 0.12, 0.06, { f: 700, vers: 2200 }),
  saut: (v, t) => note(v, 260, t, 0.1, 0.06, { vers: 420 }),
  atterrit: (v, t) => note(v, 90, t, 0.07, 0.15, { vers: 50 }),
  sifflet: (v, t) => sifflet(v, t),
  finMatch: (v, t) => {
    for (let i = 0; i < 3; i++) sifflet(v, t + i * 0.45);
  },
  but: (v, t) => {
    souffle(v, t, 2.4, 0.22, { f: 900, q: 0.5, attaque: 0.35, echo: 0.4 });
    souffle(v, t + 0.1, 1.8, 0.1, { f: 2400, q: 0.7, attaque: 0.3 });
    [64, 67, 71, 76].forEach((n, i) => note(v, hz(n), t + 0.05 + i * 0.09, 0.5, 0.07, { forme: "sawtooth", echo: 0.3 }));
  },
  encaisse: (v, t) => [67, 63, 60].forEach((n, i) => note(v, hz(n), t + i * 0.18, 0.5, 0.06, { forme: "triangle", echo: 0.3 })),
  pouvoir: (v, t) => {
    souffle(v, t, 0.4, 0.16, { f: 400, vers: 3200, q: 1.2 });
    [72, 79, 84].forEach((n, i) => note(v, hz(n), t + i * 0.06, 0.3, 0.05, { echo: 0.4 }));
  },
  tour: (v, t) => {
    souffle(v, t, 0.7, 0.25, { type: "lowpass", f: 260, q: 0.6, attaque: 0.08 });
    note(v, 70, t, 0.6, 0.2, { vers: 55 });
  },
  pierre: (v, t) => {
    note(v, 300, t, 0.08, 0.2, { forme: "triangle", vers: 120 });
    souffle(v, t, 0.07, 0.15, { f: 1400 });
  },
  chat: (v, t) => miaule(v, t),
  miaou: (v, t) => {
    miaule(v, t);
    note(v, 220, t + 0.05, 0.25, 0.1, { vers: 120 });
  },
  valise: (v, t) => souffle(v, t, 0.5, 0.1, { f: 600, vers: 1600 }),
  pose: (v, t) => {
    note(v, 110, t, 0.12, 0.25, { vers: 60 });
    [88, 93, 91].forEach((n, i) => note(v, hz(n), t + 0.08 + i * 0.07, 0.2, 0.04));
  },
  billets: (v, t) => {
    for (let i = 0; i < 6; i++) note(v, hz(86 + ((i * 5) % 9)), t + i * 0.05, 0.15, 0.04);
  },
  transfert: (v, t) => {
    note(v, 300, t, 0.22, 0.12, { forme: "triangle", vers: 1800 });
    note(v, 1800, t + 0.22, 0.2, 0.08, { forme: "triangle", vers: 300 });
  },
  seisme: (v, t) => {
    note(v, 72, t, 0.8, 0.45, { vers: 34 });
    souffle(v, t, 0.7, 0.3, { type: "lowpass", f: 300, attaque: 0.01 });
  },
  grizzli: (v, t) => {
    note(v, 110, t, 0.5, 0.2, { forme: "sawtooth", vers: 70 });
    souffle(v, t, 0.5, 0.12, { type: "lowpass", f: 500 });
  },
  galerie: (v, t) => souffle(v, t, 0.9, 0.2, { type: "lowpass", f: 180, attaque: 0.05 }),
  surgit: (v, t) => {
    souffle(v, t, 0.25, 0.2, { type: "lowpass", f: 600 });
    note(v, 140, t, 0.15, 0.25, { vers: 420 });
  },
  fee: (v, t) => {
    [84, 88, 91, 96, 100].forEach((n, i) => note(v, hz(n), t + i * 0.045, 0.3, 0.05, { echo: 0.5 }));
    note(v, 500, t + 0.15, 0.1, 0.25, { forme: "triangle", vers: 180 });
  },
  bonneteau: (v, t) => {
    for (let i = 0; i < 3; i++) note(v, 900 + i * 220, t + i * 0.06, 0.06, 0.08, { forme: "square" });
  },
  pschitt: (v, t) => souffle(v, t, 0.22, 0.12, { type: "highpass", f: 3000 }),
  // Les personnages à gagner.
  sprint: (v, t) => {
    souffle(v, t, 0.35, 0.12, { f: 900, vers: 3400 });
    note(v, 520, t, 0.18, 0.07, { forme: "triangle", vers: 1300 });
  },
  amende: (v, t) => {
    note(v, 1900, t, 0.06, 0.08, { forme: "square" });
    note(v, 80, t + 0.07, 0.12, 0.3, { vers: 45 });
    souffle(v, t + 0.07, 0.12, 0.12, { f: 2500 });
  },
  bug: (v, t) => {
    for (let i = 0; i < 5; i++) note(v, 300 + ((i * 7) % 5) * 260, t + i * 0.045, 0.04, 0.06, { forme: "square" });
    souffle(v, t, 0.25, 0.08, { type: "highpass", f: 4000 });
  },
  grosbras: (v, t) => {
    souffle(v, t, 0.6, 0.28, { type: "lowpass", f: 220, q: 0.6, attaque: 0.06 });
    note(v, 62, t, 0.5, 0.3, { vers: 44 });
  },
  colis: (v, t) => souffle(v, t, 0.5, 0.08, { f: 1800, vers: 500 }),
  livre: (v, t) => {
    note(v, 120, t, 0.14, 0.32, { vers: 60 });
    souffle(v, t, 0.12, 0.2, { type: "lowpass", f: 900 });
    [79, 84].forEach((n, i) => note(v, hz(n), t + 0.12 + i * 0.08, 0.2, 0.05));
  },
  carton: (v, t) => {
    sifflet(v, t);
    sifflet(v, t + 0.45);
  },
  retour: (v, t) => note(v, 300, t, 0.15, 0.07, { forme: "triangle", vers: 700 }),
  neige: (v, t) => [96, 91, 88, 84, 91, 96].forEach((n, i) => note(v, hz(n), t + i * 0.07, 0.4, 0.04, { forme: "triangle", echo: 0.5 })),
  copie: (v, t) => [79, 86, 91].forEach((n, i) => note(v, hz(n), t + i * 0.05, 0.3, 0.05, { echo: 0.4 })),
  debloque: (v, t) => [72, 76, 79, 84, 88, 91].forEach((n, i) => note(v, hz(n), t + i * 0.08, 0.6, 0.06, { forme: "triangle", echo: 0.4 })),
  butEnOr: (v, t) => [76, 79, 83, 88].forEach((n, i) => note(v, hz(n), t + i * 0.1, 0.4, 0.06, { forme: "sawtooth", echo: 0.3 })),
  clic: (v, t) => note(v, 1500, t, 0.035, 0.05, { forme: "triangle" }),
  gagne: (v, t) => [67, 72, 76, 79, 84].forEach((n, i) => note(v, hz(n), t + i * 0.1, 0.5, 0.07, { forme: "sawtooth", echo: 0.35 })),
  perdu: (v, t) => [67, 63, 60].forEach((n, i) => note(v, hz(n), t + i * 0.18, 0.5, 0.06, { forme: "triangle", echo: 0.3 })),
};

const derniers = new Map<SonLucarne, number>();

/** Joue un son du match ; le même son ne se répète pas à moins de 50 ms (pas de mitraillette). */
export function jouerSon(nom: SonLucarne, e?: Evenement) {
  const r = reglages();
  if (!r.effets || r.volumeEffets === 0) return;
  const v = voiesAudio();
  const f = EFFETS[nom];
  if (!v || v.c.state !== "running" || !f) return;
  const t = v.c.currentTime;
  if (t - (derniers.get(nom) ?? -1) < 0.05) return;
  derniers.set(nom, t);
  f(v, t + 0.01, e);
}
