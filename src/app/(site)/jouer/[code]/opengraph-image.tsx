import { connection } from "next/server";
import { lireCode } from "@/lib/balance";
import { imagePartie, TAILLE, TYPE } from "@/server/apercu/rendu";
import { jeuDuCode } from "@/server/salons/parties";

/** L'image d'aperçu d'une invitation à une partie : le jeu et le code en grand. */
export const alt = "Rejoins ma partie";
export const size = TAILLE;
export const contentType = TYPE;

export default async function Image({ params }: { params: Promise<{ code: string }> }) {
  await connection();
  const code = lireCode((await params).code);
  const jeu = code ? jeuDuCode(code) : null;
  // Une partie finie n'a plus de code à montrer : son lien garde l'image d'un jeu, la même pour toutes.
  if (!code || !jeu) return imagePartie("balance", null);
  return imagePartie(jeu, code);
}
