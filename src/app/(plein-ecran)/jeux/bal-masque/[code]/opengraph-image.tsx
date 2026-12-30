import Image from "@/app/(site)/jouer/[code]/opengraph-image";
import { TAILLE, TYPE } from "@/server/apercu/rendu";

/** La même image que le lien d'invitation (/jouer/CODE), qui mène ici. */
export const alt = "Rejoins ma partie";
export const size = TAILLE;
export const contentType = TYPE;
export default Image;
