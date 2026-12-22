/** Les petites pièces qui volent dans une scène (confettis, boulons, débris) : lancées, elles retombent et disparaissent. */
import type { P3 } from "../ville3d/briques";
import type { Piece } from "./moteur";

export type PieceLancee = Piece & { vx: number; vy: number; vz: number; va: number; vb: number; vie: number };

const MAX = 400;
export const aleatoire = (large: number) => (Math.random() - 0.5) * large;

export function creerPieces(couleurs: readonly P3[]) {
  let liste: PieceLancee[] = [];
  const lancer = (p: PieceLancee) => {
    liste.push(p);
    if (liste.length > MAX) liste = liste.slice(-MAX);
  };
  return {
    toutes: (): readonly PieceLancee[] => liste,
    vider: () => void (liste = []),
    lancer,
    confettis(x: number, y: number, z: number, n: number) {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * 6.28;
        const f = 2 + Math.random() * 6;
        lancer({
          x,
          y,
          z,
          vx: Math.cos(a) * f * 0.8,
          vy: 3 + Math.random() * 7,
          vz: Math.sin(a) * f * 0.5,
          a: Math.random() * 6,
          b: Math.random() * 6,
          va: aleatoire(12),
          vb: aleatoire(12),
          e: 0.13 + Math.random() * 0.1,
          c: couleurs[i % couleurs.length],
          vie: 2.4 + Math.random() * 1.6,
        });
      }
    },
    avancer(dt: number) {
      for (const c of liste) {
        c.vy -= 9 * dt;
        c.vx *= 1 - dt * 1.2;
        c.vz *= 1 - dt * 1.2;
        c.vy *= 1 - dt * 0.9;
        c.x += c.vx * dt;
        c.y += c.vy * dt;
        c.z += c.vz * dt;
        c.a += c.va * dt;
        c.b += c.vb * dt;
        c.vie -= dt;
      }
      if (liste.length) liste = liste.filter((c) => c.vie > 0);
    },
  };
}
