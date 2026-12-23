import { connection } from "next/server";
import { lireCode } from "@/lib/balance";
import { imagePartie, TAILLE, TYPE } from "@/server/apercu/rendu";
import * as file from "@/server/salons/file/service";
import { salonExiste } from "@/server/salons/parties";

/** L'image d'aperçu d'une invitation à une partie : le jeu et le code en grand. */
export const alt = "Rejoins ma partie";
export const size = TAILLE;
export const contentType = TYPE;

export default async function Image({ params }: { params: Promise<{ code: string }> }) {
  await connection();
  const code = lireCode((await params).code);
  // Une partie finie n'a plus de code à montrer : son lien garde l'image du jeu, la même pour toutes.
  if (!code || !salonExiste(code)) return imagePartie("La balance", null);
  return imagePartie(file.existe(code) ? "La file" : "La balance", code);
}
