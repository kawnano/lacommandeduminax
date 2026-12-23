/**
 * Les sons des prototypes, tous fabriqués dans le navigateur : bruitages, ambiances, et la voix des figurines, un charabia
 * qui suit les voyelles du texte, avec une hauteur et un débit par personnage.
 */
import { $ } from "./kit";

let c: AudioContext | null = null;
let sortie: GainNode;
let echo: ConvolverNode;
let actif = true;
const auSon = new Set<(oui: boolean) => void>();
let bruitBlanc: AudioBuffer;

function creer() {
  c = new AudioContext();
  const fin = c.createDynamicsCompressor();
  fin.threshold.value = -16;
  fin.ratio.value = 5;
  fin.connect(c.destination);
  sortie = c.createGain();
  sortie.gain.value = actif ? 0.8 : 0;
  sortie.connect(fin);
  bruitBlanc = c.createBuffer(1, c.sampleRate * 2, c.sampleRate);
  const d = bruitBlanc.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const n = c.sampleRate * 1.6;
  const salle = c.createBuffer(2, n, c.sampleRate);
  for (const k of [0, 1]) {
    const s = salle.getChannelData(k);
    for (let i = 0; i < n; i++) s[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3;
  }
  echo = c.createConvolver();
  echo.buffer = salle;
  const g = c.createGain();
  g.gain.value = 0.35;
  echo.connect(g).connect(sortie);
}
/** Le contexte audio une fois que la personne a touché la page ; null avant. */
export function audio() {
  return c && c.state === "running" ? { c, sortie, echo, bruit: bruitBlanc } : null;
}
const ouvrir = () => {
  if (!c) creer();
  if (c!.state !== "running") void c!.resume().then(() => auSon.forEach((f) => f(actif)));
};
addEventListener("pointerdown", ouvrir, true);
addEventListener("keydown", ouvrir, true);
document.addEventListener("visibilitychange", () => c && void (document.hidden ? c.suspend() : c.resume()));
/** Prévenu quand le son s'ouvre, se coupe ou revient : lancer là une ambiance. */
export const quandSon = (f: (oui: boolean) => void) => void auSon.add(f);

/** Branche le bouton `.son` de la page. */
export function boutonSon() {
  const b = $<HTMLButtonElement>(".son");
  b.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9.5v5h3.5L12 18.5v-13L7.500 9.500z" fill="currentColor"/><g class="ondes"><path d="M15.500 9a4.200 4.200 0 0 1 0 6"/><path d="M18 6.500a7.800 7.800 0 0 1 0 11"/></g><path class="barre" d="m16 9.500 5 5m0-5-5 5"/></svg>`;
  const dire = () => {
    b.setAttribute("aria-pressed", String(actif));
    b.setAttribute("aria-label", actif ? "Couper le son" : "Remettre le son");
  };
  dire();
  b.addEventListener("click", () => {
    actif = !actif;
    if (c) sortie.gain.setTargetAtTime(actif ? 0.8 : 0, c.currentTime, 0.05);
    auSon.forEach((f) => f(actif));
    dire();
  });
}

type Note = { forme?: OscillatorType; vers?: number; attaque?: number; echo?: boolean; dans?: number };
export function note(f: number, duree: number, volume: number, { forme = "sine", vers, attaque = 0.005, echo: e = false, dans = 0 }: Note = {}) {
  const a = audio();
  if (!a) return;
  const t = a.c.currentTime + dans;
  const o = a.c.createOscillator();
  const g = a.c.createGain();
  o.type = forme;
  o.frequency.setValueAtTime(f, t);
  if (vers) o.frequency.exponentialRampToValueAtTime(vers, t + duree * 0.85);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(volume, t + attaque);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
  o.connect(g).connect(a.sortie);
  if (e) g.connect(a.echo);
  o.start(t);
  o.stop(t + duree + 0.05);
}
type Souffle = { type?: BiquadFilterType; f?: number; vers?: number; q?: number; attaque?: number; echo?: boolean; dans?: number };
export function souffle(duree: number, volume: number, { type = "bandpass", f = 1000, vers, q = 0.8, attaque = 0.01, echo: e = false, dans = 0 }: Souffle = {}) {
  const a = audio();
  if (!a) return;
  const t = a.c.currentTime + dans;
  const s = a.c.createBufferSource();
  s.buffer = a.bruit;
  s.loop = true;
  const b = a.c.createBiquadFilter();
  b.type = type;
  b.Q.value = q;
  b.frequency.setValueAtTime(f, t);
  if (vers) b.frequency.exponentialRampToValueAtTime(vers, t + duree);
  const g = a.c.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(volume, t + attaque);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
  s.connect(b).connect(g).connect(a.sortie);
  if (e) g.connect(a.echo);
  s.start(t, Math.random());
  s.stop(t + duree + 0.05);
}

/** Les trois résonances de la bouche pour chaque voyelle : c'est ce qui fait entendre un « a » ou un « i ». */
const VOYELLES: Record<string, [number, number, number]> = {
  a: [760, 1350, 2500], e: [420, 1550, 2450], i: [290, 2150, 2950], o: [440, 880, 2400], u: [300, 1750, 2300], y: [290, 2150, 2950], w: [320, 780, 2300],
};
/** La voix de chacun : hauteur (Hz), syllabes par seconde, taille de la bouche (plus petit : plus aigu), grain, chant de la phrase. */
export const VOIX: Record<string, { h: number; debit: number; bouche: number; grain: OscillatorType; chant: number }> = {
  nain: { h: 205, debit: 7.6, bouche: 0.9, grain: "sawtooth", chant: 0.28 },
  gobelin: { h: 255, debit: 8.4, bouche: 0.8, grain: "square", chant: 0.4 },
  chat: { h: 330, debit: 6.6, bouche: 0.74, grain: "triangle", chant: 0.5 },
  parrain: { h: 88, debit: 5.2, bouche: 1.16, grain: "sawtooth", chant: 0.14 },
  randonneur: { h: 158, debit: 6.6, bouche: 0.98, grain: "sawtooth", chant: 0.22 },
  coureur: { h: 178, debit: 9.6, bouche: 0.94, grain: "sawtooth", chant: 0.3 },
  gorille: { h: 74, debit: 5.6, bouche: 1.25, grain: "square", chant: 0.12 },
  ours: { h: 98, debit: 4.6, bouche: 1.2, grain: "sawtooth", chant: 0.2 },
  durag: { h: 124, debit: 7, bouche: 1.04, grain: "sawtooth", chant: 0.18 },
  fee: { h: 390, debit: 8, bouche: 0.7, grain: "triangle", chant: 0.35 },
  rat: { h: 290, debit: 10, bouche: 0.76, grain: "square", chant: 0.35 },
  controleur: { h: 132, debit: 6, bouche: 1.02, grain: "square", chant: 0.06 },
};
export const syllabes = (texte: string) => (texte.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().match(/[aeiouy]+|[.,!?…]/g) ?? []);
/** Combien de temps dure une réplique, en secondes (la bouche et la bulle s'y accordent, même sans le son). */
export function dureeVoix(qui: string, texte: string) {
  const v = VOIX[qui] ?? VOIX.nain;
  return Math.max(0.7, syllabes(texte).reduce((s, x) => s + (/[.,!?…]/.test(x) ? 1.3 : x.length > 1 ? 1.35 : 1) / v.debit, 0) + 0.15);
}
/** Fait parler une figurine. `force` : de 0,5 (murmure) à 1,5 (crie). */
export function parler(qui: string, texte: string, force = 1) {
  const a = audio();
  if (!a) return;
  const v = VOIX[qui] ?? VOIX.nain;
  const liste = syllabes(texte);
  const question = /\?\s*$/.test(texte);
  let t = a.c.currentTime + 0.03;
  liste.forEach((s, i) => {
    if (/[.,!?…]/.test(s)) {
      t += 1.3 / v.debit;
      return;
    }
    const d = (s.length > 1 ? 1.35 : 1) / v.debit;
    const fin = i / Math.max(1, liste.length - 1);
    const pente = question ? fin ** 3 * 0.45 : -fin * 0.16;
    const f0 = v.h * (1 + pente + (Math.sin(i * 2.3 + texte.length) * 0.5 + (Math.random() - 0.5) * 0.5) * v.chant * 0.5) * (0.92 + force * 0.08);
    const o = a.c.createOscillator();
    o.type = v.grain;
    o.frequency.setValueAtTime(f0 * 1.05, t);
    o.frequency.linearRampToValueAtTime(f0 * 0.96, t + d);
    const g = a.c.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(0.5 * force, t + d * 0.16);
    g.gain.setValueAtTime(0.42 * force, t + d * 0.6);
    g.gain.linearRampToValueAtTime(0, t + d * 0.94);
    const F = VOYELLES[s[0]] ?? VOYELLES.e;
    const G = VOYELLES[s[s.length - 1]] ?? F;
    [1, 0.55, 0.22].forEach((k, n) => {
      const b = a.c.createBiquadFilter();
      b.type = "bandpass";
      b.Q.value = 7 + n * 3;
      b.frequency.setValueAtTime(F[n] / v.bouche, t);
      b.frequency.linearRampToValueAtTime(G[n] / v.bouche, t + d);
      const e = a.c.createGain();
      e.gain.value = k * 1.5;
      o.connect(b).connect(e).connect(g);
    });
    g.connect(a.sortie);
    g.connect(a.echo);
    // Une consonne : un petit souffle au départ de la syllabe.
    if (Math.random() < 0.6) souffle(0.045, 0.05 * force, { f: 2600 / v.bouche, q: 1.2, dans: t - a.c.currentTime });
    o.start(t);
    o.stop(t + d + 0.02);
    t += d;
  });
}
