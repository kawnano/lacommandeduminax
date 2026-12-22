/** Déroule la révélation dans la scène : les têtes, l'aiguille qui s'affole et s'arrête, les points. La même dans un salon et dans la démo. */
import type { SonPoste } from "../bruits";
import { deroule } from "./horloge";
import type { ScenePoste, Tete } from "./scene";

export type TeteRevelee = Tete & { points: number };

/** Rend `conduire(t)` : à appeler à chaque pas, `t` en secondes depuis l'annonce ; elle dit si les points sont montrés. */
export function conduireRevelation(scene: ScenePoste, { tetes, cible, passee, son }: { tetes: readonly TeteRevelee[]; cible: number; passee: boolean; son?: (s: SonPoste) => void }) {
  const d = deroule(tetes.length, passee);
  const { S } = scene;
  let posees = 0;
  let etape = 0;
  scene.ecrireZones(cible);
  return (t: number): boolean => {
    while (posees < tetes.length && t >= d.tete(posees)) {
      scene.poser(tetes[posees]);
      if (tetes[posees].id !== S.moi) son?.("tete");
      posees++;
    }
    if (etape === 0 && d.affole !== null && t >= d.affole && t < d.vise) {
      etape = 1;
      S.tremble = 1;
      son?.("affole");
    }
    if (etape <= 1 && t >= d.vise) {
      etape = 2;
      S.tremble = 0;
      S.aiguille = cible;
    }
    if (etape === 2 && t >= d.arret) {
      etape = 3;
      S.zones = 1;
      son?.("arret");
    }
    if (etape === 3 && t >= d.points) {
      etape = 4;
      for (const q of tetes) if (q.points) scene.sauter(q.id, 0.7);
      if (tetes.some((q) => q.points === 4)) {
        S.alerte = 1;
        scene.confettis(0, 5, 1, 110);
        son?.("mille");
      }
    }
    return etape === 4;
  };
}
