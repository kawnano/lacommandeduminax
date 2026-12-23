/** La voix du pigeon (un roucoulement contrarié) et les bruits de la partie, fabriqués dans le navigateur. */
import { audio, note, souffle } from "../commun/son";

type Roucoule = { f: number; vers: number; duree: number; volume?: number; dans?: number; r?: number };
/** Un « rrou » : une note ronde, roulée dans la gorge, qui gonfle puis retombe. */
function rou({ f, vers, duree, volume = 0.24, dans = 0, r = 27 }: Roucoule) {
  const a = audio();
  if (!a) return;
  const t = a.c.currentTime + dans;
  const o = a.c.createOscillator();
  const o2 = a.c.createOscillator();
  const gorge = a.c.createGain();
  const roule = a.c.createOscillator();
  const force = a.c.createGain();
  const g = a.c.createGain();
  const b = a.c.createBiquadFilter();
  o.type = "triangle";
  o2.type = "sine";
  for (const [q, k] of [[o, 1], [o2, 2.01]] as const) {
    q.frequency.setValueAtTime(f * k, t);
    q.frequency.linearRampToValueAtTime(((f + vers) / 2) * 1.12 * k, t + duree * 0.4);
    q.frequency.linearRampToValueAtTime(vers * k, t + duree);
  }
  b.type = "lowpass";
  b.frequency.value = 1300;
  roule.frequency.setValueAtTime(r, t);
  roule.frequency.linearRampToValueAtTime(r * 0.72, t + duree);
  force.gain.value = 0.42;
  gorge.gain.value = 0.58;
  roule.connect(force).connect(gorge.gain);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(volume, t + duree * 0.3);
  g.gain.linearRampToValueAtTime(0, t + duree);
  const o2g = a.c.createGain();
  o2g.gain.value = 0.22;
  o.connect(gorge);
  o2.connect(o2g).connect(gorge);
  gorge.connect(b).connect(g).connect(a.sortie);
  g.connect(a.echo);
  for (const q of [o, o2, roule]) {
    q.start(t);
    q.stop(t + duree + 0.05);
  }
}

/** Combien de temps dure une phrase du pigeon. */
export const dureeRoucoule = (texte: string) => 0.5 + (texte.match(/[aeiouyéèêàâîôûœ]+/gi)?.length ?? 1) * 0.13;
/** Il parle : un roucoulement par syllabe, vexé au bout. */
export function roucouler(texte: string) {
  const n = texte.match(/[aeiouyéèêàâîôûœ]+/gi)?.length ?? 1;
  const crie = texte === texte.toUpperCase();
  for (let i = 0; i < n; i++) {
    const fin = i / Math.max(1, n - 1);
    const f = (crie ? 620 : 345) * (1 + 0.16 * Math.sin(i * 2.4 + n) - fin * 0.2);
    rou({ f, vers: f * (/\?$/.test(texte) && i === n - 1 ? 1.35 : 0.84), duree: i === n - 1 ? 0.3 : 0.15, dans: i * 0.13, r: crie ? 46 : 25 + (i % 3) * 4 });
  }
}
export const rire = () => [0, 0.17, 0.34, 0.5, 0.64].forEach((dans, i) => rou({ f: 330 + (i % 2) * 90, vers: 300, duree: 0.15, dans, r: 34 }));
export const grogner = () => rou({ f: 230, vers: 150, duree: 0.75, volume: 0.32, r: 19 });
/** Attrapé : un cri, et des ailes qui claquent. */
export function crier() {
  rou({ f: 720, vers: 430, duree: 0.45, volume: 0.36, r: 52 });
  for (let i = 0; i < 9; i++) souffle(0.07, 0.2, { f: 620 + (i % 2) * 260, q: 0.7, dans: 0.05 + i * 0.075 });
}
export const griffe = (neige: boolean) => (neige ? souffle(0.07, 0.07, { f: 2600, q: 0.6 }) : note(1500 + Math.random() * 500, 0.03, 0.025, { forme: "triangle" }));
export const froisser = (s = 0.5) => {
  for (let i = 0; i < 9; i++) souffle(0.05 + Math.random() * 0.06, 0.05 + Math.random() * 0.1, { type: "highpass", f: 2200 + Math.random() * 3400, dans: Math.random() * s, attaque: 0.002 });
};
export const crayon = () => souffle(0.2, 0.12, { f: 3400, vers: 2200, q: 1.6 });
export const soulever = () => note(520, 0.09, 0.05, { forme: "triangle", vers: 680 });
export const jaillir = () => note(160, 0.28, 0.22, { forme: "triangle", vers: 520 });
export const juste = () => [659, 880, 1319].forEach((f, i) => note(f, 0.34, 0.12, { forme: "triangle", dans: i * 0.07, echo: true }));
export const faux = () => [311, 233].forEach((f, i) => note(f, 0.3, 0.14, { forme: "sawtooth", dans: i * 0.14 }));
export const basculer = () => {
  souffle(0.12, 0.14, { type: "highpass", f: 2400 });
  note(300, 0.1, 0.08, { forme: "triangle", vers: 210, dans: 0.12 });
};
export const chute = () => {
  note(196, 0.5, 0.2, { forme: "sawtooth", vers: 175, echo: true });
  note(147, 0.9, 0.22, { forme: "sawtooth", vers: 98, dans: 0.36, echo: true });
};
