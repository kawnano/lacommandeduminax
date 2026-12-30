import { connection } from "next/server";
import { lireCode } from "@/lib/balance";
import { imagePartie, TAILLE, TYPE } from "@/server/apercu/rendu";
import { jeuDuCode } from "@/server/salons/parties";

/** Comme le lien d'invitation (/jouer/CODE), qui mène ici : le jeu et son code, ou l'affiche seule quand la partie est finie. */
export const alt = "Le poids lourd";
export const size = TAILLE;
export const contentType = TYPE;

export default async function Image({ params }: { params: Promise<{ code: string }> }) {
  await connection();
  const code = lireCode((await params).code);
  return imagePartie("poids", code && jeuDuCode(code) === "poids" ? code : null);
}
