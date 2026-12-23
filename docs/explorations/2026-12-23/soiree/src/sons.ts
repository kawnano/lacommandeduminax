/** Les bruitages du grand écran, tout bas (les téléphones se taisent) : écrits avec src/components/son/bruitages.ts. Aucune musique. */
import { hz, note, souffle } from "@/components/son/bruitages";
import { voiesAudio } from "@/components/son/moteur";

export type Son = "arrive" | "roue" | "choisie" | "pret" | "bon" | "rate" | "monte" | "tele" | "surprise" | "roulement" | "fanfare" | "declic" | "stop" | "avance" | "chute" | "prise" | "coffre" | "or";
let coupe = false;
export const couper = (oui: boolean) => void (coupe = oui);
/** Le volume de tout : à la fête, le son sort d'une télé. */
const V = 0.05;

export function jouer(s: Son) {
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
    case "coffre": for (let i = 0; i < 6; i++) note(v, 1900 + (i % 2) * 300, t + i * 0.3, 0.03, V * 0.6, { forme: "square" }); return;
    case "or": return suite([88, 91, 95, 91, 100], 0.05, 0.2, 0.7);
  }
}
