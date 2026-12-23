import { imageSite } from "@/lib/images";

/**
 * Une pose du Gorille, à étaler sur un `<img>` : 714 px de large pour les téléphones, 1190 pour les ordinateurs, où il prend tout le mur.
 * `sizes` suit la place de .pm-porteur (plus-ou-moins.css).
 */
export const imageGorille = (pose: "tient" | "force" | "lache") => {
  const src = `/jeux/plus-ou-moins/gorille-${pose}.webp`;
  return { src: imageSite(src), srcSet: `${imageSite(src)} 714w, ${imageSite(src.replace(".webp", "-2x.webp"))} 1190w`, sizes: "(min-width: 60rem) 36vw, 61vw" };
};
