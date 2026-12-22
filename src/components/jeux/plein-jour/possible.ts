/** L'appareil peut-il jouer un décor en 3D ? Un petit fichier à part : la question se pose avant de télécharger la 3D. */
import { logiciel } from "../carte-graphique";

/** `?<jeu>3d` dans l'adresse (`?file3d`) : la 3D même sans carte graphique (captures et tests). */
export const forcee = (jeu: string) => new URLSearchParams(location.search).has(`${jeu}3d`);
const garde = (jeu: string) => `${jeu}:a-plat`;
export const tropLent = (jeu: string) => {
  try {
    return sessionStorage.getItem(garde(jeu)) !== null;
  } catch {
    return false;
  }
};
export const noterTropLent = (jeu: string) => {
  try {
    sessionStorage.setItem(garde(jeu), "1");
  } catch {
    /* navigation privée : on réessaiera la 3D la prochaine fois */
  }
};

let carte: boolean | null = null;
/** Une vraie carte graphique, demandée une seule fois par visite. */
function carteGraphique(): boolean {
  if (typeof DecompressionStream === "undefined") return false;
  if (carte !== null) return carte;
  try {
    const gl = document.createElement("canvas").getContext("webgl2");
    carte = gl !== null && !logiciel(gl);
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
  } catch {
    carte = false;
  }
  return carte;
}

export const possible3d = (jeu: string) => forcee(jeu) || (!tropLent(jeu) && carteGraphique());
