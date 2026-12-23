/** Les bruits de la fouille et du musée. Tout est fabriqué dans le navigateur (../commun/son). */
import { audio, note, quandSon, souffle } from "../commun/son";
import type { Fiche } from "./objets";

let dernier = 0;
const libre = (ecart: number) => {
  const a = audio();
  if (!a || a.c.currentTime - dernier < ecart) return false;
  dernier = a.c.currentTime;
  return true;
};
const hasard = (a: number, b: number) => a + Math.random() * (b - a);

/** La truelle mord dans la terre : un craquement sourd et des grains. */
export function truelle(vite: number) {
  if (!libre(0.07)) return;
  const v = Math.min(1, 0.35 + vite * 0.12);
  souffle(0.12, 0.16 * v, { f: hasard(380, 620), vers: 220, q: 0.9 });
  souffle(0.05, 0.1 * v, { type: "highpass", f: hasard(2400, 4200), q: 0.4, dans: hasard(0, 0.04) });
  if (Math.random() < 0.3) note(hasard(70, 110), 0.09, 0.14 * v, { forme: "triangle", vers: 55 });
}
/** Le pinceau : un froissement clair, dans un sens puis dans l'autre. */
let sens = 0;
export function pinceau(vite: number) {
  if (!libre(0.085)) return;
  sens = 1 - sens;
  const v = Math.min(1, 0.3 + vite * 0.1);
  souffle(0.14, 0.12 * v, { f: sens ? 2500 : 3300, vers: sens ? 4200 : 2200, q: 0.7, attaque: 0.04 });
}
/** On touche l'objet : sa matière répond. */
export function choc(matiere: Fiche["matiere"], force = 1) {
  const v = force;
  if (matiere === "metal") for (const [k, g] of [[1, 0.16], [2.76, 0.08], [5.4, 0.04]]) note(620 * k * hasard(0.98, 1.02), 0.7, g * v, { echo: true });
  if (matiere === "cloche") for (const [k, g] of [[1, 0.2], [2, 0.1], [3.01, 0.07], [4.2, 0.04]]) note(1180 * k, 1.6, g * v, { echo: true });
  if (matiere === "cuir") note(130, 0.22, 0.4 * v, { vers: 70 });
  if (matiere === "terre") for (const k of [1, 2.3]) note(880 * k, 0.18, 0.12 * v, { forme: "triangle", echo: true });
  if (matiere === "plastique") for (const d of [0, 0.05]) note(hasard(420, 480), 0.07, 0.16 * v, { forme: "square", vers: 260, dans: d });
  if (matiere === "bois") note(310, 0.1, 0.32 * v, { forme: "triangle", vers: 200, echo: true });
  if (matiere === "tissu") souffle(0.18, 0.16 * v, { f: 700, vers: 1500, q: 0.6 });
  if (matiere === "papier") for (const d of [0, 0.04, 0.09]) souffle(0.05, 0.14 * v, { type: "highpass", f: 3200, dans: d });
  if (matiere !== "tissu" && matiere !== "papier") souffle(0.05, 0.12 * v, { f: 900 });
}
export const caillou = () => {
  note(hasard(700, 1100), 0.05, 0.12, { forme: "triangle", vers: 500 });
  note(hasard(600, 900), 0.05, 0.07, { forme: "triangle", vers: 400, dans: 0.12 });
};
/** L'objet sort : la terre gronde, puis il s'envole. */
export function lever() {
  souffle(1.1, 0.34, { type: "lowpass", f: 140, vers: 620, attaque: 0.3 });
  note(55, 0.9, 0.3, { vers: 95, attaque: 0.2 });
  [392, 523, 659, 784].forEach((f, i) => note(f, 1.3, 0.1, { forme: "triangle", dans: 0.55 + i * 0.09, echo: true }));
}
/** Le marteau de L'IA, puis le tampon. */
export function tampon() {
  note(95, 0.28, 0.6, { forme: "triangle", vers: 48 });
  souffle(0.09, 0.4, { f: 480, vers: 180 });
  souffle(0.2, 0.08, { type: "highpass", f: 3000, dans: 0.02 });
}
export const refus = () => {
  note(196, 0.16, 0.16, { forme: "square", vers: 180 });
  note(139, 0.34, 0.18, { forme: "square", vers: 118, dans: 0.15 });
};
/** La cloche de verre se pose. */
export function verre() {
  note(90, 0.2, 0.25, { vers: 60 });
  for (const [f, d] of [[1568, 0.02], [2349, 0.05], [3136, 0.09]]) note(f, 1.4, 0.06, { dans: d, echo: true });
}
export const tourner = () => souffle(0.28, 0.06, { f: 400, vers: 900, attaque: 0.1, q: 0.6 });
export function sacre() {
  [261, 329, 392, 523, 659, 784].forEach((f, i) => {
    note(f, 2.6, 0.12, { forme: "triangle", dans: i * 0.12, echo: true });
    note(f / 2, 2.4, 0.06, { forme: "sawtooth", dans: i * 0.12, attaque: 0.2, echo: true });
  });
}

// --- Le fond sonore : le vent du désert, ou la grande salle ---
type Fond = { arreter: () => void };
let fond: Fond | null = null;
let lieu: "chantier" | "musee" | null = null;
function vent(): Fond | null {
  const a = audio();
  if (!a) return null;
  const s = a.c.createBufferSource();
  s.buffer = a.bruit;
  s.loop = true;
  const f = a.c.createBiquadFilter();
  f.type = "bandpass";
  f.frequency.value = 420;
  f.Q.value = 0.7;
  const g = a.c.createGain();
  g.gain.setValueAtTime(0, a.c.currentTime);
  g.gain.linearRampToValueAtTime(0.035, a.c.currentTime + 2);
  const lfo = a.c.createOscillator();
  lfo.frequency.value = 0.11;
  const p = a.c.createGain();
  p.gain.value = 190;
  lfo.connect(p).connect(f.frequency);
  s.connect(f).connect(g).connect(a.sortie);
  s.start();
  lfo.start();
  return { arreter: () => (g.gain.setTargetAtTime(0, a.c.currentTime, 0.3), s.stop(a.c.currentTime + 2), lfo.stop(a.c.currentTime + 2)) };
}
function salle(): Fond | null {
  const a = audio();
  if (!a) return null;
  const g = a.c.createGain();
  g.gain.setValueAtTime(0, a.c.currentTime);
  g.gain.linearRampToValueAtTime(0.05, a.c.currentTime + 2.5);
  g.connect(a.sortie);
  g.connect(a.echo);
  const voix = [130.8, 196, 293.7, 329.6].map((f, i) => {
    const o = a.c.createOscillator();
    o.type = i ? "sine" : "triangle";
    o.frequency.value = f;
    const v = a.c.createGain();
    v.gain.value = 0.5;
    const l = a.c.createOscillator();
    l.frequency.value = 0.07 + i * 0.031;
    const p = a.c.createGain();
    p.gain.value = 0.35;
    l.connect(p).connect(v.gain);
    o.connect(v).connect(g);
    o.start();
    l.start();
    return [o, l];
  });
  return { arreter: () => (g.gain.setTargetAtTime(0, a.c.currentTime, 0.4), voix.flat().forEach((o) => o.stop(a.c.currentTime + 2.5))) };
}
export function ambiance(l: typeof lieu) {
  if (l === lieu && fond) return;
  lieu = l;
  fond?.arreter();
  fond = l === "chantier" ? vent() : l === "musee" ? salle() : null;
}
quandSon(() => {
  if (lieu && !fond) ambiance(lieu);
});
