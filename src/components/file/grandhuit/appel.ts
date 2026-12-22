/** L'appel vu par la scène : à `t` secondes, qui est retourné, qui est nul, où en est le train. Commun à la partie et à la démo. */
import type { SonFile } from "../bruits";
import { A_LA_BOUCLE, deroule, LACHER, PHOTO, retournes } from "./horloge";
import type { SceneFile } from "./scene";
import { BOUCLE } from "./voie";

export type Moment = "appel" | "descente" | "boucle" | "verdict";

export function conduireAppel(scene: SceneFile, { file, nuls, descend, surPhoto, son }: { file: readonly string[]; nuls: readonly string[]; descend: boolean; surPhoto?: () => void; son?: (s: SonFile) => void }) {
  const d = deroule(file.length, nuls.length, descend);
  const ordreNuls = file.filter((id) => nuls.includes(id));
  const aEjecter = new Set(ordreNuls);
  const faits = new Set<string>();
  /** Une seule fois, au bon moment. */
  const a = (cle: string, oui: boolean, f: () => void) => {
    if (!oui || faits.has(cle)) return;
    faits.add(cle);
    f();
  };
  return (t: number): Moment => {
    const n = retournes(t, file.length);
    file.forEach((id, i) => {
      const g = scene.passager(id);
      if (g) g.retourne = i < n;
    });
    ordreNuls.forEach((id, k) => {
      const g = scene.passager(id);
      if (g) g.estNul = t >= d.fini + k * 0.35;
    });
    scene.S.siffle = t < 0.5;
    a("boulons", nuls.length > 0 && t >= d.fini + 0.25, () => {
      scene.boulons(nuls.length);
      son?.("boulon");
    });
    if (d.depart === null) {
      a("photo", t >= d.fini + 0.4, () => surPhoto?.());
      a("parfait", !nuls.length && t >= d.fini, () => son?.("parfait"));
      return t >= d.verdict ? "verdict" : "appel";
    }
    const e = t - d.depart;
    a("cliquet", e >= 0, () => {
      scene.S.signesBut = 0;
      son?.("cliquet");
    });
    a("lacher", e >= LACHER, () => {
      scene.S.roule = true;
      son?.("descente");
    });
    a("photo", e >= PHOTO, () => {
      surPhoto?.();
      son?.("photo");
    });
    if (e >= LACHER)
      for (const id of aEjecter)
        if (scene.dansLaBoucle(id)) {
          aEjecter.delete(id);
          scene.ejecter(id);
          son?.("ejecte");
        }
    a("parfait", !nuls.length && t >= d.verdict, () => {
      scene.confettis(BOUCLE.x, 7, 10, 160);
      son?.("parfait");
    });
    return e < 0 ? "appel" : e < A_LA_BOUCLE ? "descente" : t < d.verdict ? "boucle" : "verdict";
  };
}
