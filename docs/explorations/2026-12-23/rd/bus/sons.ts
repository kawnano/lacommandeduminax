/** Les sons du bus : le moteur et la pluie qui ne s'arrêtent pas, le doigt sur la vitre, les portes, le ding, la mer au bout. */
import { audio, note, quandSon, souffle } from "../commun/son";

type Fond = { moteur: GainNode; ton: OscillatorNode[]; filtre: BiquadFilterNode; pluie: GainNode; mer: GainNode; doigt: GainNode; doigtF: BiquadFilterNode; roule: GainNode };
let fond: Fond | null = null;

function lancer() {
  const a = audio();
  if (!a || fond) return;
  const { c, sortie, bruit } = a;
  const gain = (v: number, vers: AudioNode = sortie) => {
    const g = c.createGain();
    g.gain.value = v;
    g.connect(vers);
    return g;
  };
  const filtre = (type: BiquadFilterType, f: number, vers: AudioNode, q = 0.7) => {
    const b = c.createBiquadFilter();
    b.type = type;
    b.frequency.value = f;
    b.Q.value = q;
    b.connect(vers);
    return b;
  };
  const source = (vers: AudioNode, vitesse = 1) => {
    const s = c.createBufferSource();
    s.buffer = bruit;
    s.loop = true;
    s.playbackRate.value = vitesse;
    s.connect(vers);
    s.start(0, Math.random());
  };
  // Le moteur : deux notes graves presque pareilles, et le roulement.
  const moteur = gain(0);
  const f = filtre("lowpass", 190, moteur, 1.5);
  const ton = [41, 41.6, 82.5].map((h, i) => {
    const o = c.createOscillator();
    o.type = i === 2 ? "triangle" : "sawtooth";
    o.frequency.value = h;
    o.connect(gain(i === 2 ? 0.35 : 0.5, f));
    o.start();
    return o;
  });
  const roule = gain(0);
  source(filtre("lowpass", 230, roule), 0.6);
  // La pluie : un voile, et des gouttes sur la tôle.
  const pluie = gain(0);
  source(filtre("highpass", 2600, gain(0.32, pluie)));
  source(filtre("bandpass", 900, gain(0.22, pluie), 0.5), 0.8);
  const mer = gain(0);
  source(filtre("lowpass", 620, mer), 0.7);
  const doigt = gain(0);
  const doigtF = filtre("bandpass", 1300, doigt, 5);
  source(doigtF);
  fond = { moteur, ton, filtre: f, pluie, mer, doigt, doigtF, roule };
}
quandSon(lancer);

/** À chaque image : la vitesse (0 à 1), la pluie, la mer, le doigt (0 à 1). */
export function regler(t: number, { vitesse, pluie, mer, doigt, marche }: { vitesse: number; pluie: number; mer: number; doigt: number; marche: number }) {
  const a = audio();
  if (!a) return;
  if (!fond) lancer();
  if (!fond) return;
  const n = a.c.currentTime;
  fond.moteur.gain.setTargetAtTime((0.065 + vitesse * 0.04) * marche, n, 0.3);
  fond.roule.gain.setTargetAtTime(vitesse * 0.15 * marche, n, 0.3);
  fond.filtre.frequency.setTargetAtTime(130 + vitesse * 130, n, 0.3);
  fond.ton.forEach((o, i) => o.frequency.setTargetAtTime([34, 34.7, 68.6][i] * (1 + vitesse * 0.55), n, 0.4));
  fond.pluie.gain.setTargetAtTime(pluie * 0.075, n, 0.5);
  fond.mer.gain.setTargetAtTime(mer * (0.1 + 0.08 * Math.sin(t * 0.7)), n, 0.4);
  fond.doigt.gain.setTargetAtTime(doigt * 0.16, n, 0.03);
  fond.doigtF.frequency.setTargetAtTime(950 + doigt * 900, n, 0.05);
}
export const sons = {
  couic: (x: number) => note(780 + x * 420, 0.09, 0.018, { vers: 1050 + x * 500, attaque: 0.02 }),
  ding() {
    note(1318, 1.1, 0.16, { echo: true });
    note(1318 * 2.76, 0.4, 0.03, { echo: true });
    note(1046, 1.5, 0.15, { dans: 0.24, echo: true });
  },
  clac: () => souffle(0.05, 0.16, { f: 2100, q: 1.5 }),
  portes(ouvre: boolean) {
    souffle(0.55, 0.13, { type: "highpass", f: ouvre ? 1700 : 1200, vers: ouvre ? 4200 : 900, attaque: 0.03 });
    souffle(0.16, 0.2, { type: "lowpass", f: 240, dans: 0.5 });
  },
  bip: () => [0, 0.16].forEach((d) => note(1760, 0.08, 0.035, { forme: "square", dans: d })),
  /** Le bus d'à côté dit bonjour. */
  klaxon: () => [0, 0.3].forEach((d) => [349, 440].forEach((f) => note(f, d ? 0.42 : 0.16, 0.035, { forme: "triangle", dans: 0.5 + d, attaque: 0.02, echo: true }))),
  frein: () => note(1450, 1.1, 0.011, { vers: 1180, attaque: 0.4, echo: true }),
  assis: () => souffle(0.16, 0.12, { type: "lowpass", f: 380, vers: 150 }),
  pas: () => souffle(0.05, 0.045, { type: "lowpass", f: 420 }),
  ronfle: (grave: number) => {
    souffle(0.9, 0.035, { f: 230 * grave, vers: 340 * grave, q: 4, attaque: 0.35 });
    souffle(0.8, 0.016, { f: 900, vers: 500, q: 1, attaque: 0.2, dans: 1.1 });
  },
  bulle: () => note(620, 0.09, 0.07, { vers: 1500 }),
  canette: () => {
    note(2300, 0.09, 0.014, { forme: "triangle" });
    note(3170, 0.07, 0.01, { forme: "triangle", dans: 0.03 });
  },
  tube: () => [0, 0.09, 0.16].forEach((d) => souffle(0.03, 0.05, { f: 5200, q: 3, dans: d })),
  oiseaux: () => [0, 0.14, 0.3, 0.9, 1.02].forEach((d, i) => note(2600 + (i % 3) * 420, 0.1, 0.018, { vers: 3300 + (i % 2) * 300, dans: d, echo: true })),
  matin: () => [392, 523, 659, 784].forEach((f, i) => note(f, 3.4, 0.05, { forme: "triangle", dans: i * 0.28, attaque: 0.12, echo: true })),
};
