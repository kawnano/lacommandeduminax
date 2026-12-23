/** Les bruitages du grand écran, tout bas (les téléphones se taisent) : écrits avec src/components/son/bruitages.ts. Aucune musique. */
import { hz, note, souffle } from "@/components/son/bruitages";
import { voiesAudio } from "@/components/son/moteur";

export type Son = "arrive" | "roue" | "choisie" | "pret" | "bon" | "rate" | "monte" | "tele" | "surprise" | "roulement" | "fanfare" | "declic" | "stop" | "avance" | "chute" | "prise" | "butin" | "alarme" | "or" | "plouf" | "fleur" | "nuit" | "vole" | "pris" | "bagarre" | "planche" | "voix";
let coupe = false;
export const couper = (oui: boolean) => void (coupe = oui);
/** Le volume de tout : à la fête, le son sort d'une télé. */
const V = 0.05;

export function jouer(s: Son, n = 0) {
  const v = voiesAudio();
  if (!v || coupe) return;
  const t = v.c.currentTime + 0.01;
  const suite = (l: number[], pas: number, d: number, vol = 1, forme: OscillatorType = "triangle") => l.forEach((n, i) => note(v, hz(n), t + i * pas, d, V * vol, { forme, echo: 0.12 }));
  switch (s) {
    case "arrive": return suite([72, 79], 0.07, 0.16);
    case "roue": return note(v, hz(84), t, 0.04, V * 0.5, { forme: "triangle" });
    case "choisie": return suite([67, 72, 76, 79], 0.06, 0.3);
    case "pret": return note(v, hz(76), t, 0.12, V * 0.7, { forme: "triangle" });
    case "bon": return suite([76, 83], 0.08, 0.28);
    case "rate": return suite([55, 51], 0.12, 0.2, 0.8);
    case "monte": note(v, 160, t, 0.9, V * 0.8, { forme: "triangle", vers: 420, attaque: 0.05 }); return souffle(v, t, 0.9, V * 0.5, { f: 500, vers: 1600 });
    case "tele": return souffle(v, t, 0.3, V * 0.9, { f: 2400, vers: 500 });
    case "surprise": return suite([60, 66, 60, 66], 0.14, 0.16, 0.9);
    case "roulement": for (let i = 0; i < 22; i++) souffle(v, t + i * 0.055, 0.05, V * (0.25 + i * 0.03), { f: 320, q: 1.4 }); return;
    case "fanfare": suite([67, 67, 67, 72], 0.13, 0.22); [72, 76, 79].forEach((n) => note(v, hz(n), t + 0.52, 1.1, V * 0.8, { forme: "triangle", echo: 0.25 })); return;
    case "declic": souffle(v, t, 0.09, V * 2.2, { f: 3200, q: 0.6 }); return souffle(v, t + 0.09, 0.12, V * 1.2, { f: 1500 });
    case "stop": return suite([50, 50], 0.1, 0.14, 1.1, "square");
    case "avance": return note(v, hz(81), t, 0.09, V * 0.6, { forme: "triangle" });
    case "chute": return note(v, 520, t, 0.5, V, { forme: "triangle", vers: 90 });
    case "prise": return souffle(v, t, 0.12, V, { f: 420 });
    case "butin": return note(v, hz(84 + Math.min(14, n)), t, 0.07, V * 0.55, { forme: "triangle" });
    case "alarme": for (let i = 0; i < 4; i++) note(v, i % 2 ? 622 : 784, t + i * 0.24, 0.22, V * 0.55, { forme: "square" }); return;
    case "plouf": note(v, 300, t, 0.12, V * 0.8, { forme: "triangle", vers: 90 }); return souffle(v, t, 0.14, V * 1.1, { f: 700, q: 0.7 });
    case "fleur": return suite([88, 93], 0.06, 0.16, 0.5);
    // Le bateau : on souffle les lanternes, puis des pas ; repris du jeu « Le magot », en bien plus bas.
    case "nuit": souffle(v, t, 0.6, V * 1.4, { f: 1200, vers: 160 }); for (let i = 0; i < 5; i++) note(v, 105 + (i % 2) * 20, t + 0.55 + i * 0.2, 0.08, V * 1.3, { forme: "triangle", vers: 62 }); return;
    case "vole": return suite([62, 65, 68, 74], 0.1, 0.3, 0.8);
    case "pris": souffle(v, t, 0.14, V * 1.3, { f: 1300 }); return suite([74, 81, 86], 0.09, 0.3, 0.7);
    case "bagarre": for (let i = 0; i < 8; i++) { souffle(v, t + i * 0.12, 0.08, V * 1.2, { f: 400 + ((i * 370) % 1100), q: 1.2 }); note(v, 130 + ((i * 53) % 120), t + i * 0.12, 0.08, V * 0.7, { forme: "triangle", vers: 70 }); } return;
    case "planche": note(v, 1500, t + 2.7, 0.75, V * 0.6, { forme: "triangle", vers: 380 }); note(v, 300, t + 3.6, 0.3, V * 1.4, { vers: 50 }); return souffle(v, t + 3.62, 0.7, V * 1.6, { f: 2600, vers: 300 });
    case "voix": for (let i = 0; i < 4; i++) note(v, (130 + n * 14) * (i % 2 ? 1.1 : 0.95), t + i * 0.1, 0.09, V * 0.6, { forme: "triangle", attaque: 0.012 }); return;
    case "or": return suite([88, 91, 95, 91, 100], 0.05, 0.2, 0.7);
  }
}
