import { voiesAudio } from "@/components/son/moteur";

/** Quelques sons en plus de ceux du site, fabriqués de la même façon et aussi bas : ils suivent le volume des effets. */
type Reglages = { forme?: OscillatorType; /** fréquence d'arrivée */ vers?: number; /** passe-bande, du départ à l'arrivée */ filtre?: readonly [number, number?]; sortie?: AudioNode };

/** Une note : fréquence (Hz), départ dans `quand` secondes, durée, volume. */
export function note(f: number, quand: number, duree: number, volume: number, { forme = "sine", vers, filtre, sortie }: Reglages = {}) {
  const v = voiesAudio();
  if (!v) return;
  const t = v.c.currentTime + quand;
  const o = v.c.createOscillator();
  const g = v.c.createGain();
  o.type = forme;
  o.frequency.setValueAtTime(f, t);
  if (vers) o.frequency.exponentialRampToValueAtTime(vers, t + duree);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(volume, t + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
  let n: AudioNode = o;
  if (filtre) {
    const b = v.c.createBiquadFilter();
    b.type = "bandpass";
    b.Q.value = 3;
    b.frequency.setValueAtTime(filtre[0], t);
    b.frequency.linearRampToValueAtTime(filtre[1] ?? filtre[0], t + duree);
    n = o.connect(b);
  }
  n.connect(g).connect(sortie ?? v.effets);
  o.start(t);
  o.stop(t + duree + 0.05);
}

/** « Ha-bi-boo », en trois syllabes. `h` : la hauteur de la voix. */
export function habiboo(h = 1, volume = 0.3) {
  note(190 * h, 0, 0.13, volume, { forme: "sawtooth", filtre: [750, 900] });
  note(230 * h, 0.13, 0.12, volume, { forme: "sawtooth", filtre: [2100, 2300] });
  note(265 * h, 0.26, 0.42, volume, { forme: "sawtooth", vers: 180 * h, filtre: [420, 330] });
}

export const glisse = (de: number, a: number, duree = 0.5, volume = 0.1) => note(de, 0, duree, volume, { forme: "triangle", vers: a });

const BASSE = [55, 55, 65.4, 73.4, 49, 49, 55, 65.4];
const ACCORDS = [
  [220, 261.6, 329.6],
  [196, 246.9, 293.7],
];

/** La musique de la piste de danse : `temps` temps de `b` secondes. Rend de quoi la couper net. */
export function disco(temps: number, b: number): () => void {
  const v = voiesAudio();
  if (!v) return () => {};
  const sortie = v.c.createGain();
  sortie.connect(v.effets);
  for (let i = 0; i < temps; i++) {
    const q = i * b;
    note(120, q, 0.2, 0.42, { vers: 42, sortie });
    note(7000, q + b / 2, 0.05, 0.05, { forme: "square", filtre: [8000], sortie });
    if (i % 2) note(1800, q, 0.09, 0.12, { forme: "sawtooth", vers: 700, filtre: [2000], sortie });
    note(BASSE[i % 8], q, 0.2, 0.2, { forme: "triangle", sortie });
    note(BASSE[i % 8] * 2, q + b / 2, 0.2, 0.2, { forme: "triangle", sortie });
    if (i % 2 === 0) for (const f of ACCORDS[(i >> 2) % 2]) note(f * 2, q + b * 0.75, 0.16, 0.06, { forme: "sawtooth", filtre: [1700], sortie });
  }
  return () => {
    sortie.gain.setTargetAtTime(0, v.c.currentTime, 0.04);
    setTimeout(() => sortie.disconnect(), 400);
  };
}
