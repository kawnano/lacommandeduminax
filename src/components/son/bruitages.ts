/**
 * De quoi fabriquer un bruitage dans le navigateur, sans fichier : une note et un souffle, sur la voie des effets du site
 * (son volume et son réglage). Chaque jeu écrit les siens avec : src/components/lucarne/sons.ts, src/components/neuf-vies/sons.ts.
 */
import { voiesAudio } from "./moteur";

export type Voies = NonNullable<ReturnType<typeof voiesAudio>>;
type Note = { forme?: OscillatorType; vers?: number; attaque?: number; echo?: number };
type Souffle = { type?: BiquadFilterType; f?: number; vers?: number; q?: number; echo?: number; attaque?: number };

/** La fréquence d'une note MIDI (69 = la). */
export const hz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

let bruit: AudioBuffer | null = null;
function tamponBruit(c: BaseAudioContext): AudioBuffer {
  if (bruit && bruit.sampleRate === c.sampleRate) return bruit;
  bruit = c.createBuffer(1, c.sampleRate, c.sampleRate);
  const d = bruit.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return bruit;
}

export function relier(v: Voies, noeud: AudioNode, echo: number) {
  noeud.connect(v.effets);
  if (echo > 0) {
    const e = v.c.createGain();
    e.gain.value = echo;
    noeud.connect(e).connect(v.echoEffets);
  }
}

export function note(v: Voies, f: number, t: number, duree: number, volume: number, { forme = "sine", vers, attaque = 0.004, echo = 0 }: Note = {}) {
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

export function souffle(v: Voies, t: number, duree: number, volume: number, { type = "bandpass", f = 1000, vers, q = 0.8, echo = 0, attaque = 0.01 }: Souffle = {}) {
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
