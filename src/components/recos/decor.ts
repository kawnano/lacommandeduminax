import type { Theme } from "@/lib/recos";
import decors from "./decors.json";

/** Chaque lieu en 3D (images-du-site.py) : une image de 3 sur 2, la place de son cadre en fractions de l'image, et la couleur de son sol. */
export const DECORS: Record<Theme, { x: number; y: number; l: number; h: number; sol: string }> = decors;

type Place = { decor: HTMLElement; oeuvre: HTMLElement };
const poser = ({ decor, oeuvre }: Place, d: { x: number; y: number }, x: number, y: number, l: number, h: number, haut: number) => {
  Object.assign(decor.style, { width: `${haut * 1.5}px`, height: `${haut}px`, left: `${x - d.x * haut * 1.5}px`, top: `${y - d.y * haut}px` });
  Object.assign(oeuvre.style, { width: `${l}px`, height: `${h}px`, left: `${x}px`, top: `${y}px` });
};

/** Dans le fil, sur grand écran : l'œuvre tombe pile dans le cadre du décor, et le décor couvre toute sa place. */
export function cadrer(boite: HTMLElement, place: Place, theme: Theme) {
  const d = DECORS[theme];
  const [L, H] = [boite.clientWidth, boite.clientHeight];
  if (!L || !H) return;
  const ratio = (1.5 * d.l) / d.h;
  const h = Math.max(Math.min(H * 0.84, (L * 0.8) / ratio), d.h * H, (d.h * L) / 1.5);
  const haut = h / d.h;
  const l = h * ratio;
  const x = Math.min(d.x * haut * 1.5, Math.max((L - l) / 2, L - haut * 1.5 + d.x * haut * 1.5));
  const y = Math.min(d.y * haut, Math.max((H - h) / 2, H - haut + d.y * haut));
  poser(place, d, x, y, l, h, haut);
}

/** En grand : l'œuvre se cale au-dessus des textes (`bas` : où ils commencent), le lieu remplit la fenêtre. */
export function caler(boite: HTMLElement, place: Place, theme: Theme, bas: number) {
  const d = DECORS[theme];
  const [L, H] = [boite.clientWidth, boite.clientHeight];
  if (!L || !H) return;
  const marge = 16 * parseFloat(getComputedStyle(boite).getPropertyValue("--haut"));
  const large = L >= 880;
  const ratio = (1.5 * d.l) / d.h;
  const carre = ratio > 0.9;
  const libre = bas - marge - (large ? 26 : 24);
  const voulu = large ? Math.min(libre, 0.58 * H) * (carre ? 0.84 : 1) : Math.min(libre, ((carre ? 0.76 : 0.68) * L) / ratio);
  const haut = Math.max(voulu / d.h, L / 1.5);
  const h = haut * d.h;
  const l = h * ratio;
  const y = Math.min(marge + Math.max(0, libre - h) * 0.5, d.y * haut);
  poser(place, d, (L - l) / 2, y, l, h, haut);
  boite.style.setProperty("--fin", `${Math.min(100, ((y - d.y * haut + haut) / H) * 100)}%`);
}
