import { connection } from "next/server";
import { lireCode } from "@/lib/balance";
import { imagePartie, TAILLE, TYPE } from "@/server/apercu/rendu";
import { jeuDuCode } from "@/server/salons/parties";

/** Comme le lien d'invitation (/jouer/CODE), qui mène ici : le jeu et son code, ou l'affiche seule quand la partie est finie. */
export const alt = "La lucarne";
export const size = TAILLE;
export const contentType = TYPE;

export default async function Image({ params }: { params: Promise<{ code: string }> }) {
  await connection();
  const code = lireCode((await params).code);
  return imagePartie("lucarne", code && jeuDuCode(code) === "lucarne" ? code : null);
}
