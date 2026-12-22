/**
 * Les sons du Bal masqué, fabriqués dans le navigateur par le moteur du site (voie des effets, son volume et son réglage) :
 * un carton, un indice, les jetons du vote, le roulement, le masque qui tombe. Aucun fichier. Effets coupés : rien ne sonne.
 */
import { voiesAudio } from "@/components/son/moteur";
import { reglages } from "@/components/son/reglages";

type Voies = NonNullable<ReturnType<typeof voiesAudio>>;
type Note = { forme?: OscillatorType; vers?: number; attaque?: number; echo?: number };
type Souffle = { type?: BiquadFilterType; f?: number; vers?: number; q?: number; echo?: number };

const hz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

let bruit: AudioBuffer | null = null;
function tamponBruit(c: BaseAudioContext): AudioBuffer {
  if (bruit && bruit.sampleRate === c.sampleRate) return bruit;
  bruit = c.createBuffer(1, c.sampleRate, c.sampleRate);
  const d = bruit.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return bruit;
}

/** Monte vite, retombe doucement, un peu d'écho de salle. */
function sortir(v: Voies, source: AudioScheduledSourceNode, noeud: AudioNode, t: number, duree: number, volume: number, attaque: number, echo: number) {
  const g = v.c.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(volume, t + attaque);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
  noeud.connect(g).connect(v.effets);
  if (echo > 0) {
    const e = v.c.createGain();
    e.gain.value = echo;
    g.connect(e).connect(v.echoEffets);
  }
  source.stop(t + duree + 0.05);
}
function note(v: Voies, f: number, t: number, duree: number, volume: number, { forme = "sine", vers, attaque = 0.004, echo = 0.2 }: Note = {}) {
  const o = v.c.createOscillator();
  o.type = forme;
  o.frequency.setValueAtTime(f, t);
  if (vers) o.frequency.exponentialRampToValueAtTime(vers, t + duree * 0.8);
  o.start(t);
  sortir(v, o, o, t, duree, volume, attaque, echo);
}
function souffle(v: Voies, t: number, duree: number, volume: number, { type = "bandpass", f = 1000, vers, q = 0.8, echo = 0.2 }: Souffle = {}) {
  const s = v.c.createBufferSource();
  s.buffer = tamponBruit(v.c);
  s.loop = true;
  const b = v.c.createBiquadFilter();
  b.type = type;
  b.frequency.setValueAtTime(f, t);
  b.Q.value = q;
  if (vers) b.frequency.exponentialRampToValueAtTime(vers, t + duree);
  s.connect(b);
  s.start(t, Math.random() * 0.5);
  sortir(v, s, b, t, duree, volume, 0.01, echo);
}

export type SonBal = "carton" | "mot" | "tour" | "choix" | "jeton" | "noir" | "roulement" | "projo" | "masque" | "invite" | "intrus" | "gagne" | "perdu";

/** `k` : le rang de celui qui parle ou qui vote (de plus en plus aigu), ou la durée du roulement. */
const EFFETS: Record<SonBal, (v: Voies, t: number, k: number) => void> = {
  carton: (v, t) => {
    souffle(v, t, 0.16, 0.1, { f: 1800, vers: 4200 });
    note(v, 880, t + 0.1, 0.4, 0.05);
    note(v, 1320, t + 0.17, 0.5, 0.04);
  },
  mot: (v, t, k) => {
    note(v, 520 + (k % 7) * 34, t, 0.16, 0.12, { forme: "triangle" });
    note(v, 780 + (k % 7) * 34, t + 0.05, 0.2, 0.06);
  },
  tour: (v, t) => [660, 880].forEach((f, i) => note(v, f, t + i * 0.12, 0.35, 0.07, { forme: "triangle", echo: 0.4 })),
  choix: (v, t) => note(v, 660, t, 0.1, 0.08, { forme: "triangle" }),
  jeton: (v, t, k) => note(v, 700 + k * 45, t, 0.08, 0.07, { forme: "triangle" }),
  noir: (v, t) => {
    note(v, 180, t, 0.7, 0.16, { vers: 60 });
    souffle(v, t, 0.5, 0.05, { type: "lowpass", f: 900, vers: 200 });
  },
  roulement: (v, t, k) => {
    const n = Math.floor(k * 22);
    for (let i = 0; i < n; i++) souffle(v, t + i / 22, 0.06, 0.018 + 0.05 * (i / n), { f: 320, q: 0.7, echo: 0.1 });
  },
  projo: (v, t) => note(v, 150, t, 0.07, 0.14, { forme: "square", vers: 90, echo: 0.1 }),
  masque: (v, t) => {
    note(v, 1400, t, 0.3, 0.06, { vers: 500 });
    [0.42, 0.62, 0.74].forEach((q, i) => {
      note(v, 2100 - i * 130, t + q, 0.16, 0.05 / (i + 1), { forme: "triangle" });
      souffle(v, t + q, 0.05, 0.08 / (i + 1), { f: 2600 });
    });
  },
  invite: (v, t) => [64, 60, 57].forEach((n, i) => note(v, hz(n), t + i * 0.17, 0.7, 0.09, { forme: "triangle", echo: 0.5 })),
  intrus: (v, t) =>
    [57, 60, 64, 69].forEach((n, i) => {
      note(v, hz(n), t + i * 0.07, 1, 0.055, { forme: "sawtooth", echo: 0.5 });
      note(v, hz(n + 12), t + i * 0.07, 1, 0.05, { echo: 0.5 });
    }),
  gagne: (v, t) => [57, 61, 64, 69, 73, 76].forEach((n, i) => note(v, hz(n + 12), t + i * 0.1, 1.1, 0.07, { forme: "triangle", echo: 0.6 })),
  perdu: (v, t) => [69, 65, 62, 57].forEach((n, i) => note(v, hz(n), t + i * 0.2, 0.8, 0.08, { forme: "triangle", echo: 0.5 })),
};

export function jouerSon(nom: SonBal, k = 0) {
  const r = reglages();
  if (!r.effets || r.volumeEffets === 0) return;
  const v = voiesAudio();
  if (v?.c.state === "running") EFFETS[nom](v, v.c.currentTime + 0.01, k);
}
