/** La buée de la grande vitre : les doigts qui l'essuient, les coulures qui partent du bas des traits, et elle qui revient. */
import { borne } from "./../commun/kit";
import type { P3 } from "@/components/jeux/ville3d/briques";
import { VITRE, type Perle, type Trait } from "./rendu";

/** En combien de secondes un trait s'est refermé. */
const RETOUR = 34;
export const DOIGT = 0.125;
type Coulure = { x: number; y: number; r: number; v: number; attend: number; reste: number; phase: number };

export function creerBuee() {
  let traits: Trait[] = [];
  let coulures: Coulure[] = [];
  let reste = 0;
  let vider = true;
  let depuis = 0;

  const couler = (x: number, y: number, fort = 1) => {
    if (coulures.length > 34 || y < VITRE.y0 + 0.25) return;
    coulures.push({ x, y, r: 0.018 + Math.random() * 0.018, v: 0, attend: 0.25 + Math.random() * 1.6, reste: (0.2 + Math.random() ** 2 * 1.7) * fort, phase: Math.random() * 6 });
  };
  /** Un bout de trait. `x, y` sur la vitre. */
  function tracer(x0: number, y0: number, x1: number, y1: number, r = DOIGT, coule = true, garde = 1) {
    const d = Math.hypot(x1 - x0, y1 - y0);
    traits.push({ x0, y0, x1, y1, r, force: 1, garde });
    depuis += d;
    if (!coule) return;
    // L'eau poussée par le doigt s'amasse sous le trait, puis coule.
    if (depuis > 1.1) {
      depuis = Math.random() * 0.3;
      couler(x1 + (Math.random() - 0.5) * r, y1 - r * 0.8);
    }
  }
  return {
    tracer,
    /** Le doigt se lève : la goutte du bout. */
    lever: (x: number, y: number) => couler(x, y - DOIGT * 0.8, 1.3),
    couler,
    nouvelleNuit() {
      vider = true;
      coulures = [];
      traits = [];
    },
    dans: (x: number, y: number) => x > VITRE.x0 + 0.05 && x < VITRE.x1 - 0.05 && y > VITRE.y0 + 0.02 && y < VITRE.y1 - 0.05,
    /** `secousse` : un coup de frein décroche les gouttes. Rend ce qu'il faut dessiner cette image. */
    avancer(dt: number, t: number, secousse: number, fige = false) {
      for (const c of coulures) {
        c.attend -= dt * (1 + Math.abs(secousse) * 2);
        if (c.attend > 0) continue;
        // Elle glisse, s'arrête, repart.
        const but = (0.5 + 0.5 * Math.sin(t * 2.1 + c.phase * 3)) ** 2 * 1.5 + 0.06;
        c.v += (but - c.v) * Math.min(1, dt * 5);
        const y = c.y - c.v * dt;
        const x = c.x + (Math.sin(c.y * 9 + c.phase) * 0.05 - secousse * 0.05) * c.v * dt * 2;
        traits.push({ x0: c.x, y0: c.y, x1: x, y1: y, r: c.r * 1.15, force: 0.92, garde: 0 });
        c.reste -= c.y - y;
        c.x = x;
        c.y = y;
      }
      coulures = coulures.filter((c) => c.reste > 0 && c.y > VITRE.y0 + 0.03);
      // Quand il y a quelque chose à voir, elle attend.
      if (!fige) reste += (dt * 255) / RETOUR;
      const n = vider ? -1 : Math.floor(reste);
      if (n > 0) reste -= n;
      vider = false;
      const faits = traits;
      traits = [];
      const perles: Perle[] = coulures.map((c) => {
        const k = c.attend > 0 ? borne(1 - c.attend / 1.4, 0.3, 1) : 1;
        return { x: c.x, y: c.y - c.r * 0.3, z: VITRE.z + 0.015, r: c.r * 1.9 * k, forme: [0.92, 1.12 + borne(c.v, 0, 1) * 0.35] };
      });
      return { traits: faits, buee: n, perles };
    },
  };
}
export type Buee = ReturnType<typeof creerBuee>;
export type Point = [number, number];
export type { P3 };
