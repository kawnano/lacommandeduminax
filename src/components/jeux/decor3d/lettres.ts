/**
 * La texture des lettres de la rue 3D : un mot par ligne, centré. Les enseignes des immeubles (./immeubles.ts) puis les
 * mots des objets (./objets.ts). Un bandeau prend au centre de sa ligne une zone de son propre rapport largeur / hauteur.
 * Sans navigateur (atelier en arrière-plan) : `zone` seule suffit ; le dessin de la texture se fait dans la page.
 */
import { ENSEIGNES } from "./immeubles";
import { ETIQUETTES } from "./objets";

export const TEXTES: readonly string[] = [...ENSEIGNES, ...Object.keys(ETIQUETTES)];
const LARGE = 1024,
  HAUT = 2048,
  LIGNE = 56,
  RAPPORT = LARGE / LIGNE;

/** La zone (u0, v0, u1, v1) du mot n° i pour un bandeau de ce rapport. */
export function zone(i: number, rapport: number) {
  const du = Math.min(1, rapport / RAPPORT) / 2;
  return [0.5 - du, (i * LIGNE) / HAUT, 0.5 + du, ((i + 1) * LIGNE) / HAUT] as const;
}
export const zoneMot = (mot: string, rapport: number) => zone(Math.max(0, TEXTES.indexOf(mot)), rapport);

/** Dessine la texture (blanc cassé sur transparent ; le dessin 3D recolore selon l'encre de chaque bandeau). */
export function dessinerLettres(): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = LARGE;
  c.height = HAUT;
  const x = c.getContext("2d")!;
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.fillStyle = "#f7f1e3";
  TEXTES.forEach((e, i) => {
    // assez petit pour tenir dans le plus étroit des bandeaux qui l'affichent
    const place = Math.min(400, (ETIQUETTES[e] ?? RAPPORT) * LIGNE * 0.86);
    let fs = LIGNE * 0.62;
    x.font = `400 ${fs}px Bungee,Geologica,sans-serif`;
    const w = x.measureText(e).width;
    if (w > place) fs *= place / w;
    x.font = `400 ${fs}px Bungee,Geologica,sans-serif`;
    x.fillText(e, LARGE / 2, i * LIGNE + LIGNE / 2 + fs * 0.06);
  });
  return c;
}
