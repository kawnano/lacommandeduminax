/** Les bruits du biscuit : la croûte, le papier, le plateau, le vent du destin, et trois notes pincées qui se méfient. */
import { audio, note, quandSon, souffle } from "../commun/son";

/** `n` : le combientième coup. */
export function craquer(n: number) {
  for (let i = 0; i < 3 + n * 3; i++) souffle(0.03 + Math.random() * 0.03, 0.22 + n * 0.05, { type: "highpass", f: 1800 + Math.random() * 3800, dans: i * 0.016 + Math.random() * 0.02, attaque: 0.001 });
  note(170 - n * 14, 0.13, 0.35, { forme: "triangle", vers: 70 });
}
export function eclater() {
  craquer(4);
  for (let i = 0; i < 26; i++) souffle(0.025, 0.16 * (1 - i / 30), { type: "bandpass", f: 2200 + Math.random() * 4200, q: 3, dans: 0.05 + Math.random() * 0.75, attaque: 0.001 });
  note(120, 0.3, 0.5, { forme: "sine", vers: 45 });
  [523, 659, 784, 1047].forEach((f, i) => note(f, 0.9, 0.09, { dans: 0.12 + i * 0.07, echo: true, forme: "triangle" }));
}
export const poser = () => (note(240, 0.1, 0.3, { forme: "triangle", vers: 120 }), note(1900, 0.25, 0.07, { echo: true }), souffle(0.05, 0.12, { f: 2600 }));
export const papier = () => (souffle(0.28, 0.16, { type: "highpass", f: 2600, vers: 5200, attaque: 0.06 }), souffle(0.14, 0.1, { type: "highpass", f: 4200, dans: 0.16 }));
export const tic = () => souffle(0.02, 0.12, { f: 1500, q: 2, attaque: 0.001 });
export function tourner() {
  souffle(0.75, 0.16, { type: "lowpass", f: 420, vers: 160, attaque: 0.08 });
  for (let i = 0; i < 5; i++) note(2300 + Math.random() * 900, 0.12, 0.018, { dans: 0.1 + i * 0.09 + Math.random() * 0.05, echo: true });
}
export const jour = () => [392, 587].forEach((f, i) => note(f, 1.4, 0.12, { forme: "triangle", dans: i * 0.09, echo: true }));
export const louche = () => [220, 233, 196].forEach((f, i) => note(f, 0.32, 0.17, { forme: "triangle", dans: i * 0.17, echo: true }));
export const secret = () => [146.8, 174.6, 220, 277.2].forEach((f, i) => note(f, 2.2, 0.1, { forme: "triangle", dans: i * 0.12, echo: true, attaque: 0.03 }));
export const reussi = () => [392, 494, 587, 784].forEach((f, i) => note(f, 0.5, 0.13, { forme: "triangle", dans: i * 0.075, echo: true }));
export const manque = () => [294, 277, 233].forEach((f, i) => note(f, 0.4, 0.15, { forme: "triangle", dans: i * 0.16, vers: f * 0.94 }));
export const coeur = () => (note(62, 0.16, 0.6, { vers: 42 }), note(56, 0.2, 0.45, { vers: 38, dans: 0.19 }));
export const alerte = () => (note(110, 0.7, 0.3, { forme: "sawtooth", vers: 82, echo: true }), note(116.5, 0.7, 0.24, { forme: "sawtooth", vers: 87, echo: true }));
export const tampon = () => (note(95, 0.22, 0.8, { vers: 40 }), souffle(0.09, 0.42, { type: "lowpass", f: 900, attaque: 0.001 }));
export const vent = () => (souffle(4.6, 0.3, { type: "bandpass", f: 260, vers: 780, q: 3.5, attaque: 1.4, echo: true }), souffle(5, 0.12, { type: "bandpass", f: 900, vers: 420, q: 6, attaque: 1.9 }));
export const lever = () => (souffle(0.3, 0.2, { type: "lowpass", f: 320, attaque: 0.03 }), [262, 330, 392, 523, 659].forEach((f, i) => note(f, 0.8, 0.13, { forme: "triangle", dans: 0.1 + i * 0.06, echo: true })));

/** L'ambiance : quelques notes graves, très espacées, et un tintement de vaisselle au loin. `calme` la fait taire pendant un secret. */
export function ambiance(taire: () => boolean) {
  const gamme = [110, 130.8, 146.8, 164.8, 196, 220, 261.6];
  let parti = false;
  quandSon((oui) => {
    if (!oui || parti) return;
    parti = true;
    let n = 0;
    setInterval(() => {
      if (!audio() || document.hidden || taire()) return;
      n++;
      if (n % 4 !== 3) note(gamme[(n * 3 + (n >> 2)) % gamme.length], 1.1, 0.055, { forme: "triangle", echo: true });
      if (Math.random() < 0.18) note(2600 + Math.random() * 1400, 0.2, 0.01, { echo: true, dans: Math.random() * 0.4 });
    }, 620);
  });
}
