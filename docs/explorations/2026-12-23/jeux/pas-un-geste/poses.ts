/** Les poses de statue, absurdes mais tenues, et l'allure d'un voleur qui marche. */
import type { PoseFigurine } from "../socle/figurines";

export type Pose = Pick<PoseFigurine, "jA" | "jB" | "tangage" | "roulis" | "regard" | "ecrase">;
export const POSES: Pose[] = [
  { jA: 0, jB: 0, regard: 0.5 },
  { jA: 1.15, jB: -0.1, roulis: 0.2, regard: -0.3 },
  { jA: -0.95, jB: 0.45, tangage: 0.2, regard: 0.3 },
  { jA: -0.1, jB: 1.45, roulis: -0.16, regard: 0.6 },
  { jA: 0.95, jB: -0.95, tangage: 0.12, regard: -0.5 },
  { jA: 0.1, jB: -0.2, tangage: 0.42, regard: 0.15 },
];
/** Sur la pointe des pieds. */
export const pas = (marche: number, vite = 1): Pose => ({ jA: Math.sin(marche) * 0.95, jB: -Math.sin(marche) * 0.95, tangage: 0.12 * vite, roulis: Math.sin(marche) * 0.09, regard: Math.sin(marche * 0.5) * 0.25, ecrase: Math.abs(Math.cos(marche)) * 0.05 });
export const melerPose = (a: Pose, b: Pose, t: number): Pose => {
  const r: Pose = {};
  for (const k of ["jA", "jB", "tangage", "roulis", "regard", "ecrase"] as const) r[k] = (a[k] ?? 0) + ((b[k] ?? 0) - (a[k] ?? 0)) * t;
  return r;
};
