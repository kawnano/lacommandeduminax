/** L'appareil peut-il jouer un décor en 3D ? Un petit fichier à part : la question se pose avant de télécharger la 3D. */
import { LOGICIELS, logiciel } from "../carte-graphique";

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

/**
 * La même question, posée par la page elle-même avant que React arrive (3 s sur un téléphone moyen) : sans 3D, l'élément juste avant
 * le script prend la classe `j-sans3d`, et le dessin à plat déjà dans la page s'affiche tout de suite.
 */
export const scriptSans3d = (jeu: string) =>
  `(()=>{var p=document.currentScript.previousElementSibling,j=${JSON.stringify(jeu)},lent=null;if(new URLSearchParams(location.search).has(j+"3d"))return;try{lent=sessionStorage.getItem(j+":a-plat")}catch(e){}try{var g=document.createElement("canvas").getContext("webgl2"),x=g.getExtension("WEBGL_debug_renderer_info"),n=String(g.getParameter(x?x.UNMASKED_RENDERER_WEBGL:g.RENDERER)),k=g.getExtension("WEBGL_lose_context");k&&k.loseContext();if(lent===null&&window.DecompressionStream&&!${LOGICIELS}.test(n))return}catch(e){}p.className="j-sans3d"})()`;
