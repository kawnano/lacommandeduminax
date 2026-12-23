/**
 * Un plateau en vraie 3D avec le moteur du site (`plein-jour`) : la toile suit la page, les figurines arrivent avec leur visage,
 * la caméra glisse vers son cadre. Les ambiances d'intérieur sont ici ; le « soleil » est la lampe principale de la scène.
 */
import { creerPleinJour, type Ambiance, type Objet, type PanneauPose, type Vue } from "@/components/jeux/plein-jour/moteur";
import type { PoseFigurine } from "@/components/jeux/plein-jour/figurines";
import { creerTroupe } from "@/components/jeux/plein-jour/troupe";
import type { PieceLancee } from "@/components/jeux/plein-jour/pieces";
import type { NomExpression } from "@/lib/expressions";
import type { P3 } from "@/components/jeux/ville3d/briques";
import { boucle, doux, netteteSuivie, PAS_A_PAS } from "./kit";

export const INTERIEUR: Ambiance = {
  soleil: [-0.45, 0.75, 0.7],
  cSoleil: [2.1, 1.8, 1.35],
  ciel: [0.52, 0.52, 0.58],
  sol: [0.42, 0.33, 0.28],
  brume: [0.08, 0.05, 0.07],
  densite: 0.004,
  haut: [0.03, 0.02, 0.04],
  bas: [0.08, 0.05, 0.07],
  montee: 1,
};
export type Cadre = Omit<Vue, "marges"> & { marges?: Vue["marges"]; vite?: number };
export type Acteur = Partial<Omit<PoseFigurine, "modele" | "proportions" | "humeur">> & { qui: string; humeur?: NomExpression; parle?: boolean };
export type Image = { objets: Objet[]; panneaux: PanneauPose[]; acteurs: Acteur[]; pieces?: readonly PieceLancee[]; ambiance: Ambiance; ombre: { centre: P3; rayon: number } };

/**
 * `image(t, dt)` rend ce qu'il faut montrer. `hauteur` : celle des figurines, en unités de scène. Rend null si l'appareil n'a pas la 3D.
 */
export function creerPlateau(toile: HTMLCanvasElement, { hauteur, cadre, image }: { hauteur: number; cadre: Cadre; image: (t: number, dt: number) => Image }) {
  const moteur = creerPleinJour(toile, { forcer: true });
  if (!moteur) return null;
  const troupe = creerTroupe(moteur, hauteur, new AbortController().signal);
  const nettete = netteteSuivie();
  let but: Cadre = cadre;
  let vue: Vue = { ...cadre, marges: cadre.marges ?? [0, 0, 0, 0] };
  let t = 0;
  let courante: Image | null = null;
  const tailler = () => moteur.taille(toile.clientWidth, toile.clientHeight, nettete.valeur());
  new ResizeObserver(tailler).observe(toile);
  tailler();
  return {
    moteur,
    charger: (...qui: string[]) => qui.forEach(troupe.charger),
    /** Va vers un cadre ; `sec` : coupe franche, comme au montage. */
    viser(c: Partial<Cadre>, sec = false) {
      but = { ...but, ...c };
      if (sec) vue = { ...but, marges: but.marges ?? [0, 0, 0, 0] };
    },
    projeter: moteur.projeter,
    temps: () => t,
    /** Vrai quand toutes les figurines demandées sont là. */
    prete: (...qui: string[]) => qui.every((q) => troupe.poser(q, {}).length > 0),
    lancer() {
      boucle(
        (dt) => {
          t += dt;
          const k = 1 - Math.exp(-dt * (but.vite ?? 3));
          for (const c of ["lacet", "pente", "demiL", "demiH", "fov"] as const) vue[c] = doux(vue[c], but[c], dt, but.vite ?? 3);
          vue.cible = vue.cible.map((x, i) => x + (but.cible[i] - x) * k) as P3;
          vue.marges = vue.marges.map((m, i) => m + ((but.marges ?? [0, 0, 0, 0])[i] - m) * k) as Vue["marges"];
          courante = image(t, dt);
          if (nettete.mesurer(dt)) tailler();
        },
        () => {
          if (!courante || moteur.perdue()) return;
          const { acteurs, ...reste } = courante;
          const figurines = acteurs.flatMap(({ qui, humeur, parle, ...pose }, i) => troupe.poser(qui, { ...pose, humeur: { nom: humeur ?? "neutre", t: t * 1000, qui: i, parle } }));
          moteur.rendre({ ...reste, pieces: reste.pieces ?? [], figurines, vue, t });
        },
      );
    },
    PAS_A_PAS,
  };
}
