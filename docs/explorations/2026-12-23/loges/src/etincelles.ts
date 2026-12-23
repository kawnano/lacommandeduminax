/** Les petites choses qui s'envolent : cœurs, notes, étincelles, bulles, « z » du dormeur, poussière. */
import type { P3 } from "./format";
import type { Halo } from "./moteur";

type Grain = Halo & { vx: number; vy: number; vz: number; vt: number; age: number; vie: number; a0: number; pese: number; onde: number };
export const GENRE = { halo: 0, coeur: 1, etincelle: 2, note: 3, dodo: 4, bulle: 5 } as const;
const TEINTES: Record<keyof typeof GENRE, readonly P3[]> = {
  halo: [[0.9, 0.85, 0.78]],
  coeur: [[0.93, 0.22, 0.25], [0.98, 0.45, 0.52]],
  etincelle: [[1, 0.8, 0.3], [1, 0.92, 0.65], [0.98, 0.6, 0.3]],
  note: [[0.98, 0.76, 0.24], [0.9, 0.35, 0.3], [0.35, 0.65, 0.9], [0.45, 0.78, 0.5]],
  dodo: [[0.62, 0.72, 0.98]],
  bulle: [[0.5, 0.78, 0.98], [0.7, 0.9, 1]],
};
export type Gerbe = ReturnType<typeof creerGerbe>;
export function creerGerbe(calme: boolean) {
  let grains: Grain[] = [];
  function lancer(genre: keyof typeof GENRE, x: number, y: number, z: number, nb = 1, { force = 0.4, taille = 0.1, vie = 1.4, monte = 0.5, pese = 0, teintes = TEINTES[genre] }: { force?: number; taille?: number; vie?: number; monte?: number; pese?: number; teintes?: readonly P3[] } = {}) {
    for (let i = 0; i < (calme ? Math.min(nb, 1) : nb) && grains.length < 130; i++) {
      const t = Math.random() * 6.283;
      const f = force * (0.4 + Math.random() * 0.6);
      grains.push({
        x: x + (calme ? 0 : Math.cos(t) * 0.06), y, z: z + (calme ? 0 : Math.sin(t) * 0.06), e: taille * (0.75 + Math.random() * 0.5), c: teintes[Math.floor(Math.random() * teintes.length)], a: 0,
        a0: genre === "halo" ? 0.3 : 1, genre: GENRE[genre], tour: genre === "etincelle" ? t : (Math.random() - 0.5) * 0.5, vx: calme ? 0 : Math.cos(t) * f, vy: monte * (0.7 + Math.random() * 0.6), vz: calme ? 0 : Math.sin(t) * f,
        vt: calme ? 0 : (Math.random() - 0.5) * (genre === "etincelle" ? 5 : 0.8), age: 0, vie: vie * (0.75 + Math.random() * 0.5), pese, onde: calme || genre === "etincelle" || genre === "halo" ? 0 : 0.14,
      });
    }
  }
  function vivre(dt: number): Halo[] {
    grains = grains.filter((g) => (g.age += dt) < g.vie);
    for (const g of grains) {
      const k = g.age / g.vie;
      g.vy -= g.pese * dt;
      g.vx *= 1 - dt * 1.6;
      g.vz *= 1 - dt * 1.6;
      g.x += (g.vx + Math.cos(g.age * 4 + g.vie * 9) * g.onde) * dt;
      g.y += g.vy * dt;
      g.z += g.vz * dt;
      g.tour = (g.tour ?? 0) + g.vt * dt;
      g.a = g.a0 * Math.min(1, g.age * 9) * (k > 0.6 ? 1 - (k - 0.6) / 0.4 : 1);
    }
    return grains;
  }
  return { lancer, vivre, vider: () => void (grains = []) };
}
