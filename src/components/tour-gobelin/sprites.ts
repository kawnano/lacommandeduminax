/* Les gobelins du jeu : des images calculées une fois par Blender (docs/design/tour-gobelin/gobelins/gobelins.py),
   chargées à la demande. sprites.json donne pour chacune sa taille dans le monde (l, h, en unités : un gobelin
   mesure environ 2,4), le point sous ses pieds (cx : fraction de la largeur ; pied : fraction de la hauteur sous
   ce point) et sa version, pour que le navigateur reprenne une image redessinée. */
import CONTRAT from "./sprites.json";

type Infos = { l: number; h: number; cx: number; pied: number; v: string; sommet?: number };
export type Sprite = Infos & { im: HTMLImageElement };

const INFOS = CONTRAT as Record<string, Infos>;
const charges = new Map<string, Sprite>();

/** L'adresse d'une image de gobelin. */
export function adresseSprite(nom: string) {
  return `/jeux/tour-gobelin/gobelins/${nom}.webp?v=${INFOS[nom]?.v ?? ""}`;
}

/** Une image de gobelin : demandée au premier appel, dessinable dès qu'elle est arrivée. */
export function sprite(nom: string): Sprite | null {
  let s = charges.get(nom);
  if (!s) {
    const infos = INFOS[nom];
    if (!infos) return null;
    const im = new Image();
    im.decoding = "async";
    im.src = adresseSprite(nom);
    s = { ...infos, im };
    charges.set(nom, s);
  }
  return s;
}

/** Pose un gobelin : ses pieds en (x, y), `ppu` pixels par unité du monde. Rend la hauteur dessinée (0 s'il n'est pas encore là). */
export function poser(cx: CanvasRenderingContext2D, s: Sprite | null, x: number, y: number, ppu: number): number {
  if (!s || !s.im.complete || !s.im.naturalWidth) return 0;
  const w = s.l * ppu, h = s.h * ppu;
  cx.drawImage(s.im, x - w * s.cx, y - h * (1 - s.pied), w, h);
  return h;
}
