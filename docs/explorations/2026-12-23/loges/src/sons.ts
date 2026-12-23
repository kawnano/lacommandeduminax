/** Les bruitages d'une loge : courts, ronds, très bas. Fabriqués dans le navigateur avec ceux du site. */
import { hz, note, souffle } from "@/components/son/bruitages";
import { deverrouiller, voiesAudio } from "@/components/son/moteur";

let muet = false;
let dernier = 0;
const jouer = (f: (v: NonNullable<ReturnType<typeof voiesAudio>>, t: number) => void) => {
  const v = muet ? null : voiesAudio();
  if (v) f(v, v.c.currentTime + 0.005);
};
const GAMME = [60, 62, 64, 67, 69, 72, 74, 76];
export const sons = {
  ouvrir: deverrouiller,
  couper: (oui: boolean) => void (muet = oui),
  prendre: () => jouer((v, t) => note(v, 420, t, 0.09, 0.1, { vers: 620 })),
  poser: (lourd = 0.5) =>
    jouer((v, t) => {
      note(v, 190 - lourd * 70, t, 0.13, 0.26, { vers: 80 });
      souffle(v, t, 0.06, 0.05, { type: "lowpass", f: 700 });
    }),
  tourner: () => jouer((v, t) => (note(v, 520, t, 0.05, 0.07, { forme: "triangle" }), note(v, 700, t + 0.045, 0.06, 0.06, { forme: "triangle" }))),
  non: () => jouer((v, t) => (note(v, 190, t, 0.1, 0.13), note(v, 160, t + 0.09, 0.13, 0.12))),
  ranger: () => jouer((v, t) => (note(v, 520, t, 0.14, 0.1, { vers: 210 }), souffle(v, t, 0.16, 0.04, { f: 900, vers: 300 }))),
  clic: () => jouer((v, t) => note(v, 640, t, 0.045, 0.08, { forme: "triangle" })),
  lampe: (oui: boolean) => jouer((v, t) => (souffle(v, t, 0.025, 0.09, { f: 2400, q: 2 }), note(v, oui ? 880 : 520, t + 0.02, 0.12, 0.05))),
  pas: () =>
    jouer((v, t) => {
      if (t - dernier < 0.12) return;
      dernier = t;
      note(v, 130 + Math.random() * 25, t, 0.05, 0.045, { vers: 80 });
    }),
  saut: () => jouer((v, t) => note(v, 250, t, 0.12, 0.07, { vers: 470 })),
  assis: () => jouer((v, t) => (souffle(v, t, 0.2, 0.06, { type: "lowpass", f: 480 }), note(v, 120, t, 0.12, 0.1, { vers: 70 }))),
  coeur: () => jouer((v, t) => (note(v, hz(76), t, 0.16, 0.06, { echo: 0.2 }), note(v, hz(81), t + 0.09, 0.22, 0.055, { echo: 0.25 }))),
  frappe: () => jouer((v, t) => (note(v, 110, t, 0.12, 0.26, { vers: 55 }), souffle(v, t, 0.07, 0.08, { type: "lowpass", f: 900 }))),
  croque: () => jouer((v, t) => (souffle(v, t, 0.05, 0.06, { f: 1300, q: 1.6 }), souffle(v, t + 0.1, 0.05, 0.05, { f: 1000, q: 1.6 }))),
  piano: () => jouer((v, t) => note(v, hz(GAMME[Math.floor(Math.random() * GAMME.length)]), t, 0.5, 0.075, { forme: "triangle", echo: 0.3 })),
  borne: () => jouer((v, t) => note(v, [520, 660, 780, 390][Math.floor(Math.random() * 4)], t, 0.05, 0.025, { forme: "square" })),
  cloche: () => jouer((v, t) => (note(v, hz(88), t, 0.9, 0.07, { echo: 0.3 }), note(v, hz(95), t, 0.6, 0.03, { echo: 0.3 }))),
  eau: () => jouer((v, t) => note(v, 700 + Math.random() * 500, t, 0.06, 0.03, { vers: 1300 })),
  magie: () => jouer((v, t) => [72, 76, 79, 84].forEach((m, i) => note(v, hz(m), t + i * 0.055, 0.3, 0.05, { echo: 0.3 }))),
  porte: () => jouer((v, t) => (note(v, 150, t, 0.2, 0.1, { vers: 210, forme: "triangle" }), souffle(v, t, 0.24, 0.05, { type: "lowpass", f: 600 }), note(v, hz(84), t + 0.16, 0.5, 0.05, { echo: 0.3 }))),
};
