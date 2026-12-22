/**
 * Les sons du combat du Poids lourd, fabriqués dans le navigateur par le moteur du site (voie des effets, son volume et son
 * réglage) : la cloche, les chocs, les cordes qui lâchent, la clameur du public. Aucun fichier. Avec les effets coupés, rien ne sonne.
 */
import { voiesAudio } from "@/components/son/moteur";
import { reglages } from "@/components/son/reglages";

type Voies = NonNullable<ReturnType<typeof voiesAudio>>;
type Note = { forme?: OscillatorType; vers?: number; attaque?: number; echo?: number };
type Souffle = { type?: BiquadFilterType; f?: number; vers?: number; q?: number; echo?: number; attaque?: number };

const hz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

let bruit: AudioBuffer | null = null;
function tamponBruit(c: BaseAudioContext): AudioBuffer {
  if (bruit && bruit.sampleRate === c.sampleRate) return bruit;
  bruit = c.createBuffer(1, c.sampleRate, c.sampleRate);
  const d = bruit.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return bruit;
}

function relier(v: Voies, noeud: AudioNode, echo: number) {
  noeud.connect(v.effets);
  if (echo > 0) {
    const e = v.c.createGain();
    e.gain.value = echo;
    noeud.connect(e).connect(v.echoEffets);
  }
}

function note(v: Voies, f: number, t: number, duree: number, volume: number, { forme = "sine", vers, attaque = 0.004, echo = 0 }: Note = {}) {
  const o = v.c.createOscillator();
  const g = v.c.createGain();
  o.type = forme;
  o.frequency.setValueAtTime(f, t);
  if (vers) o.frequency.exponentialRampToValueAtTime(vers, t + duree * 0.8);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(volume, t + attaque);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
  o.connect(g);
  relier(v, g, echo);
  o.start(t);
  o.stop(t + duree + 0.05);
}

function souffle(v: Voies, t: number, duree: number, volume: number, { type = "bandpass", f = 1000, vers, q = 0.8, echo = 0, attaque = 0.01 }: Souffle = {}) {
  const s = v.c.createBufferSource();
  s.buffer = tamponBruit(v.c);
  const bq = v.c.createBiquadFilter();
  bq.type = type;
  bq.frequency.setValueAtTime(f, t);
  bq.Q.value = q;
  if (vers) bq.frequency.exponentialRampToValueAtTime(vers, t + duree);
  const g = v.c.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(volume, t + attaque);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
  s.connect(bq).connect(g);
  relier(v, g, echo);
  s.start(t, Math.random() * 0.5);
  s.stop(t + duree + 0.05);
}

export type SonPoids =
  | "gong"
  | "fin"
  | "choc"
  | "ruee"
  | "prise"
  | "jet"
  | "tapis"
  | "corde"
  | "cordes"
  | "dehors"
  | "glisse"
  | "chaise"
  | "chaiseCoup"
  | "poulet"
  | "grossir"
  | "alerte"
  | "tuile"
  | "lance"
  | "lutte"
  | "libere"
  | "pret"
  | "clic"
  | "gagne"
  | "perdu";

const metal = (v: Voies, t: number, base: number, duree: number, volume: number) =>
  [1, 1.51, 2.07, 2.74, 3.9].forEach((h, i) => note(v, base * h, t, duree / (1 + i * 0.35), volume / (1 + i * 0.5), { forme: "triangle", echo: 0.4 }));
const clameur = (v: Voies, t: number, duree: number, volume: number) => {
  souffle(v, t, duree, volume, { f: 850, q: 0.5, attaque: duree * 0.18, echo: 0.4 });
  souffle(v, t + 0.06, duree * 0.8, volume * 0.45, { f: 2300, q: 0.7, attaque: duree * 0.15 });
};
const EFFETS: Record<SonPoids, (v: Voies, t: number, k: number) => void> = {
  gong: (v, t) => {
    metal(v, t, 520, 1.6, 0.16);
    metal(v, t + 0.16, 520, 1.8, 0.14);
  },
  fin: (v, t) => {
    for (let i = 0; i < 3; i++) metal(v, t + i * 0.24, 520, 1.8, 0.15);
  },
  choc: (v, t, k) => {
    note(v, 170, t, 0.12 + 0.1 * k, 0.28 + 0.3 * k, { vers: 42 });
    souffle(v, t, 0.05 + 0.05 * k, 0.16 + 0.16 * k, { f: 1500, q: 0.6 });
    if (k > 0.65) clameur(v, t + 0.05, 0.7, 0.06);
  },
  ruee: (v, t, k) => souffle(v, t, 0.18, 0.05 + 0.06 * k, { f: 500, vers: 2400 }),
  prise: (v, t) => {
    note(v, 190, t, 0.16, 0.12, { forme: "triangle", vers: 330 });
    souffle(v, t, 0.1, 0.06, { f: 1200 });
  },
  jet: (v, t) => {
    souffle(v, t, 0.38, 0.12, { f: 420, vers: 2600 });
    clameur(v, t + 0.1, 0.9, 0.06);
  },
  tapis: (v, t) => {
    note(v, 80, t, 0.22, 0.4, { vers: 38 });
    souffle(v, t, 0.1, 0.14, { type: "lowpass", f: 700 });
  },
  corde: (v, t) => {
    note(v, 620, t, 0.5, 0.12, { forme: "sawtooth", vers: 90 });
    souffle(v, t, 0.05, 0.2, { type: "highpass", f: 2500 });
    clameur(v, t, 0.9, 0.08);
  },
  cordes: (v, t) => note(v, 130, t, 0.22, 0.09, { forme: "triangle", vers: 230 }),
  dehors: (v, t) => {
    note(v, 95, t, 0.25, 0.32, { vers: 40 });
    clameur(v, t, 1.9, 0.16);
  },
  glisse: (v, t) => note(v, 1300, t, 0.5, 0.07, { forme: "triangle", vers: 260 }),
  chaise: (v, t) => metal(v, t, 900, 0.35, 0.09),
  chaiseCoup: (v, t) => {
    metal(v, t, 640, 0.5, 0.16);
    souffle(v, t, 0.08, 0.2, { f: 2600 });
  },
  poulet: (v, t) => {
    souffle(v, t, 0.09, 0.12, { f: 1700 });
    souffle(v, t + 0.12, 0.09, 0.1, { f: 1400 });
    note(v, 220, t + 0.22, 0.3, 0.12, { forme: "triangle", vers: 120 });
  },
  grossir: (v, t) => [55, 60, 64, 67].forEach((n, i) => note(v, hz(n), t + 0.1 + i * 0.07, 0.26, 0.07, { forme: "sawtooth", echo: 0.2 })),
  alerte: (v, t) => {
    for (let i = 0; i < 4; i++) note(v, i % 2 ? 660 : 880, t + i * 0.17, 0.15, 0.06, { forme: "square" });
  },
  tuile: (v, t) => {
    souffle(v, t, 0.12, 0.12, { type: "lowpass", f: 520 });
    note(v, 120, t, 0.12, 0.12, { vers: 55 });
  },
  lance: (v, t) => note(v, 420, t, 0.4, 0.04, { forme: "triangle", vers: 760 }),
  lutte: (v, t) => note(v, 300, t, 0.06, 0.08, { forme: "triangle", vers: 420 }),
  libere: (v, t) => note(v, 330, t, 0.2, 0.1, { forme: "triangle", vers: 800 }),
  pret: (v, t) => note(v, 980, t, 0.08, 0.05, { forme: "triangle" }),
  clic: (v, t) => note(v, 1500, t, 0.035, 0.05, { forme: "triangle" }),
  gagne: (v, t) => {
    clameur(v, t, 3, 0.2);
    [59, 64, 67, 71, 76].forEach((n, i) => {
      note(v, hz(n), t + i * 0.12, 0.6, 0.07, { forme: "sawtooth", echo: 0.35 });
      note(v, hz(n - 12), t + i * 0.12, 0.6, 0.05, { forme: "sawtooth" });
    });
  },
  perdu: (v, t) => {
    clameur(v, t, 2, 0.12);
    [64, 62, 59].forEach((n, i) => note(v, hz(n), t + i * 0.18, 0.5, 0.06, { forme: "triangle", echo: 0.3 }));
  },
};

const derniers = new Map<SonPoids, number>();

/** Joue un son du combat (`k` : sa force, de 0 à 1) ; le même ne se répète pas à moins de 50 ms (pas de mitraillette). */
export function jouerSon(nom: SonPoids, k = 0.5) {
  const r = reglages();
  if (!r.effets || r.volumeEffets === 0) return;
  const v = voiesAudio();
  if (!v || v.c.state !== "running") return;
  const t = v.c.currentTime;
  if (t - (derniers.get(nom) ?? -1) < 0.05) return;
  derniers.set(nom, t);
  EFFETS[nom](v, t + 0.01, k);
}
