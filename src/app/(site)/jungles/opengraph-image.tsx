import { imageJungles, TAILLE, TYPE } from "@/server/apercu/rendu";
import { vitrine } from "@/server/lecture/edition";

/** L'image d'aperçu d'un lien vers The Jungles : la grande soirée au théâtre (src/server/apercu/rendu.tsx). */
export const alt = "The Jungles : les neuf figurines sur la scène du théâtre, autour de la coupe";
export const size = TAILLE;
export const contentType = TYPE;

export default async function Image() {
  return imageJungles(await vitrine().catch(() => null));
}
