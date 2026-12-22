/**
 * Tout ce qu'il faut pour une figurine dont le visage vit : le dessin, le visage modelé et les expressions.
 * À charger d'un coup, une fois la page affichée : `import("@/components/figurines/vivante")`.
 */
import { creerScene as creer, type Cadre } from "@/components/site/tetes3d";
import { creerVisage3dDoucement } from "./visage3d";

export { creerJeu } from "@/lib/expressions";
export { VISAGES } from "@/lib/visages";

/** Une scène dont les modèles arrivent avec leur visage (public/bande/visages/). */
export const creerScene = (toile: HTMLCanvasElement, cadre?: Cadre) => creer(toile, cadre, creerVisage3dDoucement);
