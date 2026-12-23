/**
 * Les sons du plateau, tous fabriqués ici : un public de dix-huit voix qui rit, s'étonne et applaudit, un grillon, la porte, le clap,
 * et le générique funk avec sa basse claquée.
 */
import { audio, note, quandSon, souffle } from "../commun/son";
import type { Public } from "./episode";

const TAU = Math.PI * 2;
const HZ = 24000;
const h = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
type Stereo = [Float32Array, Float32Array];

/** Une résonance de bouche. */
function resonance(f: number, q: number) {
  const w = (TAU * Math.min(f, HZ * 0.45)) / HZ;
  const a = Math.sin(w) / (2 * q);
  const [b0, a1, a2] = [a / (1 + a), (-2 * Math.cos(w)) / (1 + a), (1 - a) / (1 + a)];
  let [x1, x2, y1, y2] = [0, 0, 0, 0];
  return (x: number) => {
    const y = b0 * (x - x2) - a1 * y1 - a2 * y2;
    x2 = x1;
    x1 = x;
    y2 = y1;
    y1 = y;
    return y;
  };
}
const BOUCHES = { a: [780, 1300, 2600], e: [600, 1750, 2600], o: [480, 850, 2500], u: [340, 760, 2300] } as const;

/** Une foule : chaque voix suit `f0(t)` et `force(t)`, avec un peu de souffle, à sa place entre la gauche et la droite. */
function foule(duree: number, voix: readonly { f0: (t: number) => number; force: (t: number) => number; souffle: (t: number) => number; bouche: keyof typeof BOUCHES; taille: number; cote: number; vol: number }[]): Stereo {
  const n = Math.floor(duree * HZ);
  const s: Stereo = [new Float32Array(n), new Float32Array(n)];
  let graine = 1;
  for (const v of voix) {
    const F = BOUCHES[v.bouche].map((f, i) => resonance(f / v.taille, 6 + i * 2));
    let phase = h(graine) * 1;
    const [g, d] = [Math.cos(v.cote * 1.57) * v.vol, Math.sin(v.cote * 1.57) * v.vol];
    let filtre = 0;
    for (let i = 0; i < n; i++) {
      const t = i / HZ;
      const f = v.force(t);
      const b = v.souffle(t);
      if (f < 0.001 && b < 0.001) {
        phase = 0;
        F[0](0);
        F[1](0);
        F[2](0);
        continue;
      }
      phase = (phase + v.f0(t) / HZ) % 1;
      graine = (graine * 16807) % 2147483647;
      const bruit = graine / 1073741823 - 1;
      // Une impulsion de gorge, adoucie
      const brut = phase < 0.6 ? Math.sin((phase / 0.6) * Math.PI) ** 2 - phase * 0.4 : -0.24;
      filtre += (brut - filtre) * 0.55;
      const x = filtre * f + bruit * (b + f * 0.07);
      const y = F[0](x) + F[1](x) * 0.6 + F[2](x) * 0.28;
      s[0][i] += y * g;
      s[1][i] += y * d;
    }
  }
  return s;
}
function egaliser(s: Stereo, crete: number): Stereo {
  let m = 0;
  for (const c of s) for (const x of c) m = Math.max(m, Math.abs(x));
  // Personne ne s'arrête net : la salle s'éteint sur la dernière demi-seconde
  const queue = 0.55 * HZ;
  for (const c of s) for (let i = 0; i < c.length; i++) c[i] = Math.tanh((c[i] / (m || 1)) * 1.5) * crete * Math.min(1, (c.length - i) / queue);
  return s;
}
/** Un rire de salle : chacun part quand il comprend, « ha » après « ha », en descendant. */
export function rire(graine: number, duree: number, combien: number): Stereo {
  return egaliser(
    foule(
      duree,
      Array.from({ length: combien }, (_, i) => {
        const r = (k: number) => h(graine * 31 + i * 7.3 + k);
        const femme = i % 2 === 0;
        const base = femme ? 235 + r(1) * 120 : 118 + r(1) * 75;
        const depart = r(2) ** 2 * 0.5;
        const debit = 4.4 + r(3) * 2.2;
        const nb = Math.round((duree - depart - 0.25) * debit * (0.55 + r(4) * 0.45));
        const ouvert = 0.42 + r(5) * 0.2;
        const ou = (t: number) => {
          const u = (t - depart) * debit * (1 - Math.max(0, t - depart) * 0.045);
          const k = Math.floor(u);
          return u < 0 || k >= nb ? null : { k, x: u - k };
        };
        return {
          f0: (t: number) => {
            const o = ou(t);
            return o ? base * (1.22 - 0.42 * (o.k / nb)) * (1.1 - o.x * 0.28) * (1 + 0.05 * Math.sin(o.k * 2.1 + i)) : base;
          },
          force: (t: number) => {
            const o = ou(t);
            if (!o || o.x < 0.13 || o.x > 0.13 + ouvert) return 0;
            const x = (o.x - 0.13) / ouvert;
            return Math.sin(Math.min(1, x * 3.2) * 1.57) * (1 - x) ** 0.5 * (1 - 0.65 * (o.k / nb)) * (o.k === 0 ? 0.7 : 1);
          },
          souffle: (t: number) => {
            const o = ou(t);
            return o && o.x < 0.2 ? 0.16 * Math.sin((o.x / 0.2) * Math.PI) : 0;
          },
          bouche: (["a", "a", "e", "a", "o"] as const)[i % 5],
          taille: femme ? 0.86 : 1.04 + r(6) * 0.1,
          cote: 0.08 + r(7) * 0.84,
          vol: 0.35 + r(8) * 0.65,
        };
      }),
    ),
    0.85,
  );
}
/** « Oooooh » : ça monte, ça tient, ça retombe. */
export function etonnement(duree: number): Stereo {
  return egaliser(
    foule(
      duree,
      Array.from({ length: 18 }, (_, i) => {
        const r = (k: number) => h(i * 5.7 + k + 90);
        const femme = i % 2 === 0;
        const base = femme ? 250 + r(1) * 90 : 125 + r(1) * 55;
        const depart = r(2) * 0.16;
        const fin = duree - 0.1 - r(3) * 0.35;
        return {
          f0: (t: number) => base * (0.9 + 0.36 * Math.sin(Math.min(1, Math.max(0, (t - depart) / (fin - depart))) * Math.PI) ** 1.4) * (1 + 0.012 * Math.sin(t * 33 + i)),
          force: (t: number) => (t < depart || t > fin ? 0 : Math.min(1, (t - depart) / 0.16) * Math.min(1, (fin - t) / 0.5)),
          souffle: () => 0,
          bouche: i % 3 ? "o" : "u",
          taille: femme ? 0.88 : 1.06,
          cote: 0.1 + r(4) * 0.8,
          vol: 0.4 + r(5) * 0.6,
        } as const;
      }),
    ),
    0.72,
  );
}
/** Des applaudissements : cinquante paires de mains, et deux sifflets. */
export function mains(duree: number): Stereo {
  const n = Math.floor(duree * HZ);
  const s: Stereo = [new Float32Array(n), new Float32Array(n)];
  let g = 7;
  for (let p = 0; p < 50; p++) {
    const r = (k: number) => h(p * 3.3 + k + 500);
    const periode = 0.19 + r(1) * 0.11;
    const [gauche, droite] = [Math.cos(r(2) * 1.57), Math.sin(r(2) * 1.57)];
    const vol = 0.3 + r(3) * 0.7;
    const f = 850 + r(4) * 1500;
    for (let t = r(5) * 0.4; t < duree - 0.15 - r(6) * 0.7; t += periode * (0.92 + h(t * 91 + p) * 0.16)) {
      const F = resonance(f * (0.94 + h(t * 17) * 0.12), 1.6);
      const debut = Math.floor(t * HZ);
      const force = vol * Math.min(1, 0.35 + t * 1.6) * Math.min(1, (duree - t) / 0.9);
      for (let i = 0; i < 620 && debut + i < n; i++) {
        g = (g * 16807) % 2147483647;
        const y = F((g / 1073741823 - 1) * Math.exp(-i / 130)) * force;
        s[0][debut + i] += y * gauche;
        s[1][debut + i] += y * droite;
      }
    }
  }
  egaliser(s, 0.7);
  for (const [t0, f, c] of [[0.5, 1900, 0.25], [1.25, 2250, 0.8]]) {
    let phase = 0;
    for (let i = 0; i < 0.42 * HZ; i++) {
      const u = i / (0.42 * HZ);
      const k = Math.floor(t0 * HZ) + i;
      if (k >= n) break;
      phase += (f * (1 + 0.32 * Math.sin(u * Math.PI * 1.35))) / HZ;
      const y = Math.sin(phase * TAU) * Math.sin(u * Math.PI) * 0.055;
      s[0][k] += y * (1 - c);
      s[1][k] += y * c;
    }
  }
  return s;
}
/** Le grillon du silence gênant. */
export function grillon(duree: number): Stereo {
  const n = Math.floor(duree * HZ);
  const s: Stereo = [new Float32Array(n), new Float32Array(n)];
  for (const t0 of [0.55, 1.45, 2.35])
    for (let k = 0; k < 3; k++) {
      const d = Math.floor((t0 + k * 0.095) * HZ);
      for (let i = 0; i < 0.075 * HZ && d + i < n; i++) {
        const t = i / HZ;
        const e = Math.sin((t / 0.075) * Math.PI) * (0.6 + 0.4 * Math.sin(t * TAU * 95));
        const y = (Math.sin(TAU * 4350 * t) + 0.35 * Math.sin(TAU * 8700 * t)) * e * 0.12;
        s[0][d + i] += y * 0.8;
        s[1][d + i] += y * 0.45;
      }
    }
  return s;
}

type Reserve = { petits: AudioBuffer[]; grands: AudioBuffer[]; oooh: AudioBuffer; mains: AudioBuffer; grillon: AudioBuffer };
let reserve: Partial<Reserve> | null = null;
function mettre(s: Stereo): AudioBuffer {
  const b = audio()!.c.createBuffer(2, s[0].length, HZ);
  s.forEach((c, i) => b.getChannelData(i).set(c));
  return b;
}
/** Prépare la salle dès que le son s'ouvre, un son à la fois pour ne pas figer l'image. */
function preparer() {
  if (reserve || !audio()) return;
  const r: Partial<Reserve> = (reserve = { petits: [], grands: [] });
  const file: (() => void)[] = [
    () => void (r.mains = mettre(mains(3.4))),
    () => void r.grands!.push(mettre(rire(1, 2.5, 18))),
    () => void r.petits!.push(mettre(rire(4, 1.8, 10))),
    () => void (r.grillon = mettre(grillon(3))),
    () => void r.grands!.push(mettre(rire(2, 2.6, 18))),
    () => void (r.oooh = mettre(etonnement(1.8))),
    () => void r.petits!.push(mettre(rire(9, 1.9, 11))),
    () => void r.grands!.push(mettre(rire(3, 2.8, 20))),
  ];
  const suite = () => {
    if (!audio()) return void setTimeout(suite, 200);
    file.shift()?.();
    if (file.length) setTimeout(suite, 30);
  };
  suite();
}
quandSon((oui) => oui && preparer());
// Un contexte ouvert d'emblée ne prévient personne : on guette aussi le premier appui
addEventListener("pointerdown", () => setTimeout(preparer, 250));

let enCours: { s: AudioBufferSourceNode; g: GainNode }[] = [];
function lire(b: AudioBuffer | undefined, vol: number) {
  const a = audio();
  if (!a || !b) return;
  const s = a.c.createBufferSource();
  s.buffer = b;
  s.playbackRate.value = 0.96 + Math.random() * 0.08;
  const g = a.c.createGain();
  g.gain.value = vol;
  s.connect(g).connect(a.sortie);
  const e = a.c.createGain();
  e.gain.value = 0.5;
  g.connect(e).connect(a.echo);
  s.start();
  const x = { s, g };
  enCours.push(x);
  s.onended = () => (enCours = enCours.filter((y) => y !== x));
}
export function public_(quoi: Public, fort = true) {
  const r = reserve;
  if (!r) return preparer();
  const un = <T,>(l: readonly T[] | undefined) => l?.[Math.floor(Math.random() * l.length)];
  if (quoi === "rires") lire(un(fort ? r.grands : r.petits) ?? un(r.grands), fort ? 0.62 : 0.5);
  else if (quoi === "applaudissements") lire(r.mains, 0.6);
  else if (quoi === "oooh") lire(r.oooh, 0.5);
  else lire(r.grillon, 0.75);
}

/* ---------- La musique ---------- */
let bus: GainNode | null = null;
type Jeu = (t: number, sortie: AudioNode) => void;
const freq = (demi: number) => 55 * 2 ** (demi / 12); // 0 : la grave
function env(c: AudioContext, t: number, d: number, v: number, a = 0.003) {
  const g = c.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(v, t + a);
  g.gain.exponentialRampToValueAtTime(0.0005, t + d);
  return g;
}
/** La basse claquée : le pouce (grave, rond) ou l'index qui tire la corde (aigu, sec). */
const basse =
  (n: number, d: number, tire = false): Jeu =>
  (t, s) => {
    const { c, bruit } = audio()!;
    const f = freq(n);
    const l = c.createBiquadFilter();
    l.type = "lowpass";
    l.Q.value = tire ? 5 : 3;
    l.frequency.setValueAtTime(tire ? 5200 : 2600, t);
    l.frequency.exponentialRampToValueAtTime(tire ? 900 : 320, t + 0.13);
    const g = env(c, t, d, tire ? 0.34 : 0.5, 0.002);
    for (const [forme, k, v] of [["sawtooth", 1, 0.7], ["square", 1.003, 0.35], ["sine", 1, 0.8]] as const) {
      const o = c.createOscillator();
      o.type = forme;
      o.frequency.setValueAtTime(f * k * 1.03, t);
      o.frequency.exponentialRampToValueAtTime(f * k, t + 0.03);
      const w = c.createGain();
      w.gain.value = v;
      o.connect(w).connect(l);
      o.start(t);
      o.stop(t + d + 0.05);
    }
    l.connect(g).connect(s);
    // Le claquement de la corde sur la touche
    const b = c.createBufferSource();
    b.buffer = bruit;
    const p = c.createBiquadFilter();
    p.type = "bandpass";
    p.frequency.value = tire ? 3800 : 2300;
    p.Q.value = 1.4;
    b.connect(p).connect(env(c, t, 0.035, tire ? 0.5 : 0.32, 0.001)).connect(s);
    b.start(t, Math.random());
    b.stop(t + 0.05);
  };
const cuivres =
  (notes: readonly number[], d: number, v = 0.085): Jeu =>
  (t, s) => {
    const { c } = audio()!;
    const l = c.createBiquadFilter();
    l.type = "lowpass";
    l.Q.value = 1.2;
    l.frequency.setValueAtTime(700, t);
    l.frequency.exponentialRampToValueAtTime(3600, t + 0.05);
    l.frequency.exponentialRampToValueAtTime(1300, t + d);
    const g = env(c, t, d + 0.06, v, 0.018);
    for (const n of notes)
      for (const k of [0.996, 1.004]) {
        const o = c.createOscillator();
        o.type = "sawtooth";
        o.frequency.setValueAtTime(freq(n) * k * 0.97, t);
        o.frequency.exponentialRampToValueAtTime(freq(n) * k, t + 0.04);
        o.connect(l);
        o.start(t);
        o.stop(t + d + 0.12);
      }
    l.connect(g).connect(s);
    g.connect(audio()!.echo);
  };
const clavinet =
  (n: number): Jeu =>
  (t, s) => {
    const { c } = audio()!;
    const o = c.createOscillator();
    o.type = "square";
    o.frequency.value = freq(n);
    const b = c.createBiquadFilter();
    b.type = "bandpass";
    b.Q.value = 2.2;
    b.frequency.setValueAtTime(2600, t);
    b.frequency.exponentialRampToValueAtTime(900, t + 0.09);
    o.connect(b).connect(env(c, t, 0.1, 0.13)).connect(s);
    o.start(t);
    o.stop(t + 0.14);
  };
const batterie =
  (quoi: "k" | "s" | "h" | "H"): Jeu =>
  (t, s) => {
    const { c, bruit } = audio()!;
    if (quoi === "k" || quoi === "s") {
      const o = c.createOscillator();
      o.type = quoi === "k" ? "sine" : "triangle";
      o.frequency.setValueAtTime(quoi === "k" ? 135 : 260, t);
      o.frequency.exponentialRampToValueAtTime(quoi === "k" ? 46 : 170, t + 0.09);
      o.connect(env(c, t, quoi === "k" ? 0.2 : 0.1, quoi === "k" ? 0.75 : 0.28, 0.001)).connect(s);
      o.start(t);
      o.stop(t + 0.25);
    }
    if (quoi !== "k") {
      const b = c.createBufferSource();
      b.buffer = bruit;
      const f = c.createBiquadFilter();
      f.type = "highpass";
      f.frequency.value = quoi === "s" ? 1500 : 7500;
      b.connect(f).connect(env(c, t, quoi === "s" ? 0.16 : quoi === "H" ? 0.2 : 0.045, quoi === "s" ? 0.3 : 0.11, 0.001)).connect(s);
      b.start(t, Math.random());
      b.stop(t + 0.25);
    }
  };
/** Une double croche, à 112 à la noire. */
export const PAS_MUSIQUE = 60 / 112 / 4;
const LA9 = [22, 26, 28, 31];
const RE9 = [21, 27, 31, 36];
const MI7 = [23, 26, 29, 35];
function mesure(k: number): [number, Jeu][] {
  // Le couplet : la, la, ré, mi, et chaque mesure a sa réponse de cuivres
  const m = k % 4;
  const r = [0, 0, 5, 7][m];
  const ligne: [number, number, number, boolean?][] = m === 1 ? [[0, 0, 0.2], [2, 12, 0.12, true], [3, 0, 0.12], [6, 10, 0.13, true], [7, 12, 0.14, true], [10, 3, 0.13], [11, 4, 0.2], [14, 7, 0.16, true]] : [[0, r, 0.22], [3, r + 12, 0.12, true], [6, r - 2, 0.12], [7, r, 0.2], [10, r + 3, 0.12], [11, r + 4, 0.13], [13, r + 10, 0.12, true], [14, r + 12, 0.16, true]];
  const accord = [LA9, LA9, RE9, MI7][m];
  const c: [number, Jeu][] = ligne.map(([p, n, d, t]) => [p, basse(n, d, t)]);
  for (const p of [0, 7, 10]) c.push([p, batterie("k")]);
  for (const p of [4, 12]) c.push([p, batterie("s")]);
  for (let p = 0; p < 16; p += 2) c.push([p, batterie(p === 14 ? "H" : "h")]);
  for (const p of [1, 3, 5, 9, 11, 13]) c.push([p, clavinet(accord[(p * 3) % 4])]);
  if (m % 2) c.push([10, cuivres(accord, 0.1)], [12, cuivres(accord.map((x) => x + 2), 0.1)], [14, cuivres(accord.map((x) => x + 3), 0.16)]);
  else c.push([2, cuivres(accord, 0.09)], [5, cuivres(accord, 0.2)]);
  return c;
}
/** Le bouquet final. */
const finale: [number, Jeu][] = [[0, basse(0, 0.7)], [0, cuivres([22, 25, 28, 31, 36], 0.55, 0.1)], [0, batterie("k")], [0, batterie("H")], [0, batterie("s")]];

export function couperMusique(vite = 0.15) {
  const a = audio();
  if (!a || !bus) return;
  bus.gain.setTargetAtTime(0, a.c.currentTime, vite);
  const vieux = bus;
  bus = null;
  setTimeout(() => vieux.disconnect(), 1500);
}
/** Joue `n` mesures, puis le bouquet. Le son peut mettre un instant à s'ouvrir après le premier appui. */
export function musique(n: number, volume = 0.75, essais = 12) {
  const a = audio();
  if (!a) return void (essais && setTimeout(() => musique(n, volume, essais - 1), 60));
  couperMusique(0.05);
  const b = (bus = a.c.createGain());
  b.gain.value = volume;
  b.connect(a.sortie);
  const t0 = a.c.currentTime + 0.05;
  // Par petites poignées, pour ne pas tout calculer d'un coup
  const poser = (k: number) => {
    if (bus !== b || !audio()) return;
    for (const [p, jouer] of k < n ? mesure(k) : finale) {
      const t = t0 + (k * 16 + p) * PAS_MUSIQUE;
      if (t > a.c.currentTime) jouer(t, b);
    }
    if (k < n) setTimeout(() => poser(k + 1), Math.max(0, (t0 + (k + 0.4) * 16 * PAS_MUSIQUE - a.c.currentTime) * 1000));
  };
  poser(0);
}
/** Entre deux scènes : la basse seule, le temps d'une coupe. */
export function virgule(n = 0) {
  const a = audio();
  if (!a) return;
  const t = a.c.currentTime + 0.02;
  const phrases: [number, number, boolean?][][] = [
    [[0, 0], [2, 12, true], [3, 10, true], [5, 7], [6, 12, true]],
    [[0, 7], [1, 7], [3, 10, true], [4, 12, true], [6, 0]],
    [[0, 12, true], [2, 10, true], [3, 7], [4, 5], [6, 0]],
  ];
  for (const [p, note_, tire] of phrases[n % phrases.length]) basse(note_, 0.2, tire)(t + p * PAS_MUSIQUE, a.sortie);
}

/* ---------- Les bruits du plateau ---------- */
export const ouvrirPorte = (clochette: boolean) => {
  souffle(0.05, 0.3, { type: "lowpass", f: 900, attaque: 0.001 });
  note(310, 0.35, 0.03, { forme: "sawtooth", vers: 460, attaque: 0.08, dans: 0.05 });
  if (clochette) [2637, 3322, 2960].forEach((f, i) => note(f, 0.9, 0.05, { dans: 0.05 + i * 0.09, echo: true }));
};
export const fermerPorte = () => (note(105, 0.16, 0.5, { vers: 55 }), souffle(0.07, 0.3, { type: "lowpass", f: 800, attaque: 0.001 }));
export const claquerPorte = () => (note(92, 0.3, 1, { vers: 38 }), souffle(0.16, 0.9, { type: "lowpass", f: 1500, attaque: 0.001, echo: true }), note(620, 0.12, 0.08, { forme: "triangle", dans: 0.22 }), note(540, 0.12, 0.05, { forme: "triangle", dans: 0.36 }));
export const claquerClap = () => (souffle(0.05, 1.1, { type: "bandpass", f: 1900, q: 0.7, attaque: 0.001, echo: true }), note(420, 0.05, 0.4, { forme: "square", vers: 180 }));
export const pas = () => souffle(0.05, 0.12, { type: "lowpass", f: 520, attaque: 0.002 });
export const toc = () => note(520, 0.06, 0.12, { forme: "triangle", vers: 700 });
export const photo = () => (souffle(0.03, 0.4, { type: "highpass", f: 3200, attaque: 0.001 }), souffle(0.04, 0.3, { type: "highpass", f: 2200, dans: 0.07, attaque: 0.001 }));
