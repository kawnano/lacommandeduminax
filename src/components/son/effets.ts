/**
 * Les effets sonores du site, tous fabriqués dans le navigateur : courts, doux, et cohérents avec
 * le comptoir (la sonnette de service, le bois, le papier, le tampon). Sans geste préalable ou
 * avec les effets coupés, rien ne sonne.
 */
import { voiesAudio } from "./moteur";
import { reglages } from "./reglages";

export type Effet =
  | "toucher" // un bouton, un lien, un choix
  | "sonnette" // l'action principale (le bouton rouge)
  | "valider" // c'est fait, c'est envoyé
  | "erreur" // un refus, un champ à revoir
  | "carte" // une carte qui glisse, qui arrive
  | "pose" // un objet posé (une tête sur le cadran, une carte rangée)
  | "tampon" // un coup de tampon
  | "couvercle" // la cloche de service qui se pose sur l'assiette
  | "entree" // quelqu'un arrive dans le salon
  | "tic" // une seconde qui file
  | "compte" // un chiffre du compte à rebours
  | "cloche" // la sonnette, en grand (une cloche qui se lève)
  | "revele" // on découvre la réponse
  | "victoire" // le gagnant
  | "niveau" // un niveau de plus
  | "caisse" // un achat au Bazar : les pièces, puis le tiroir
  | "gagnants" // on arrive sur les gagnants d'une édition
  | "disque" // un disque de fonte qui glisse sur la barre
  | "tomate" // une tomate qui s'écrase (Recos)
  | "fracas"; // la barre et ses disques qui tombent

type Voies = NonNullable<ReturnType<typeof voiesAudio>>;
type Note = { forme?: OscillatorType; vers?: number; attaque?: number; echo?: number };

let bruit: AudioBuffer | null = null;
function tamponBruit(c: AudioContext): AudioBuffer {
  if (bruit && bruit.sampleRate === c.sampleRate) return bruit;
  bruit = c.createBuffer(1, c.sampleRate, c.sampleRate);
  const d = bruit.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return bruit;
}

function relier(v: Voies, noeud: AudioNode, echo: number) {
  noeud.connect(v.effets);
  if (echo > 0) {
    const envoi = v.c.createGain();
    envoi.gain.value = echo;
    noeud.connect(envoi).connect(v.echoEffets);
  }
}

/** Une note qui s'éteint ; `vers` la fait glisser jusqu'à une autre hauteur. */
function note(v: Voies, f: number, t: number, duree: number, volume: number, { forme = "sine", vers, attaque = 0.004, echo = 0 }: Note = {}) {
  const osc = v.c.createOscillator();
  const g = v.c.createGain();
  osc.type = forme;
  osc.frequency.setValueAtTime(f, t);
  if (vers) osc.frequency.exponentialRampToValueAtTime(vers, t + duree * 0.8);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(volume, t + attaque);
  g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
  osc.connect(g);
  relier(v, g, echo);
  osc.start(t);
  osc.stop(t + duree + 0.05);
}

/** Un souffle filtré (papier, frottement) ; `vers` fait glisser le filtre. */
function souffle(v: Voies, t: number, duree: number, volume: number, filtre: BiquadFilterType, f: number, vers?: number, q = 1) {
  const src = v.c.createBufferSource();
  src.buffer = tamponBruit(v.c);
  const bq = v.c.createBiquadFilter();
  bq.type = filtre;
  bq.Q.value = q;
  bq.frequency.setValueAtTime(f, t);
  if (vers) bq.frequency.exponentialRampToValueAtTime(vers, t + duree);
  const g = v.c.createGain();
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(volume, t + Math.min(0.02, duree / 3));
  g.gain.exponentialRampToValueAtTime(0.0001, t + duree);
  src.connect(bq).connect(g);
  relier(v, g, 0);
  src.start(t, Math.random() * 0.5);
  src.stop(t + duree + 0.05);
}

/** La sonnette du comptoir : une frappe métallique et ses harmoniques (un peu désaccordées, comme une vraie). */
export function sonnette(v: Voies, t: number, volume: number, duree = 1.4) {
  for (const [f, part, d] of [
    [2093, 1, 1],
    [2637 * 1.004, 0.42, 0.75],
    [4186 * 0.997, 0.22, 0.45],
    [5588, 0.1, 0.25],
  ] as const) {
    note(v, f, t, duree * d, volume * part, { attaque: 0.002, echo: 0.35 });
  }
  souffle(v, t, 0.02, volume * 0.6, "highpass", 6000);
}

const ACCORD = [523.25, 659.25, 783.99, 1046.5];

export function jouerEffet(effet: Effet) {
  const r = reglages();
  if (!r.effets || r.volumeEffets === 0) return;
  const v = voiesAudio();
  if (!v) return;
  const t = v.c.currentTime + 0.005;
  switch (effet) {
    case "toucher":
      note(v, 1350, t, 0.035, 0.07, { forme: "triangle" });
      souffle(v, t, 0.012, 0.05, "highpass", 3000);
      break;
    case "sonnette":
      sonnette(v, t, 0.07, 0.9);
      break;
    case "valider":
      note(v, 1318.5, t, 0.18, 0.08, { forme: "triangle", echo: 0.2 });
      note(v, 1975.5, t + 0.07, 0.35, 0.07, { forme: "triangle", echo: 0.3 });
      break;
    case "erreur":
      note(v, 220, t, 0.14, 0.12, { forme: "triangle", vers: 196 });
      note(v, 174.6, t + 0.11, 0.22, 0.12, { forme: "triangle", vers: 155 });
      break;
    case "carte":
      souffle(v, t, 0.16, 0.22, "bandpass", 1800, 4200, 0.8);
      break;
    case "pose":
      note(v, 320, t, 0.09, 0.2, { vers: 150 });
      souffle(v, t, 0.02, 0.06, "bandpass", 2500, undefined, 2);
      break;
    case "tampon":
      note(v, 140, t, 0.18, 0.35, { vers: 55 });
      souffle(v, t, 0.09, 0.22, "lowpass", 1400, 300);
      break;
    case "couvercle":
      note(v, 260, t, 0.08, 0.16, { vers: 130 });
      for (const [f, part] of [[1870, 1], [2990, 0.6], [4410, 0.35]] as const) note(v, f, t, 0.5, 0.035 * part, { attaque: 0.001, echo: 0.3 });
      break;
    case "entree":
      note(v, 420, t, 0.12, 0.12, { vers: 980 });
      note(v, 1568, t + 0.09, 0.2, 0.05, { forme: "triangle", echo: 0.25 });
      break;
    case "tic":
      note(v, 1760, t, 0.04, 0.06, { forme: "square", attaque: 0.001 });
      break;
    case "compte":
      note(v, 880, t, 0.12, 0.12, { forme: "triangle" });
      break;
    case "cloche":
      sonnette(v, t, 0.12);
      break;
    case "revele":
      ACCORD.forEach((f, i) => note(v, f, t + i * 0.06, 0.5, 0.06, { forme: "triangle", echo: 0.3 }));
      sonnette(v, t + 0.26, 0.06, 1);
      break;
    case "victoire":
      sonnette(v, t, 0.13);
      sonnette(v, t + 0.16, 0.13);
      for (const f of ACCORD) note(v, f, t + 0.3, 1.8, 0.05, { forme: "triangle", attaque: 0.02, echo: 0.4 });
      break;
    case "niveau":
      // Quatre marches montées vite, et l'accord qui reste.
      ACCORD.forEach((f, i) => note(v, f, t + i * 0.085, 0.22, 0.08, { forme: "triangle", echo: 0.2 }));
      for (const f of ACCORD) note(v, f * 1.5, t + 0.36, 1.1, 0.035, { forme: "triangle", attaque: 0.01, echo: 0.4 });
      break;
    case "caisse":
      [2489, 2960, 3322].forEach((f, i) => note(v, f, t + i * 0.055, 0.16, 0.05, { forme: "triangle", attaque: 0.001, echo: 0.2 }));
      note(v, 190, t + 0.2, 0.12, 0.2, { vers: 110 });
      sonnette(v, t + 0.22, 0.08, 0.9);
      break;
    case "gagnants":
      // Une petite fanfare : deux appels courts, puis la note tenue.
      [
        [392, 0, 0.13],
        [392, 0.15, 0.13],
        [523.25, 0.3, 0.9],
      ].forEach(([f, d, duree]) => {
        note(v, f, t + d, duree, 0.05, { forme: "sawtooth", attaque: 0.015, echo: 0.3 });
        note(v, f * 1.26, t + d, duree, 0.04, { forme: "triangle", attaque: 0.015, echo: 0.3 });
      });
      break;
    case "disque":
      // Des harmoniques désaccordées, comme une plaque de fonte.
      [1, 2.76, 5.4, 8.9].forEach((m, i) => note(v, 270 * m, t, 0.5 / (i + 1), 0.11 / (i + 1), { attaque: 0.002, echo: 0.15 }));
      break;
    case "tomate":
      note(v, 170, t, 0.13, 0.3, { vers: 60 });
      souffle(v, t, 0.2, 0.32, "lowpass", 1900, 260);
      souffle(v, t + 0.09, 0.22, 0.1, "bandpass", 900, 380, 1.4);
      break;
    case "fracas":
      // Elle rebondit deux fois.
      [0, 0.42, 0.6].forEach((r, i) => {
        note(v, 62, t + r, 0.35, 0.34 / (i + 1), { forme: "triangle" });
        for (const f of [210, 583, 1130]) note(v, f, t + r, 0.5, 0.06 / (i + 1), { attaque: 0.002, echo: 0.2 });
      });
      break;
  }
}
