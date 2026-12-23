import { ouvrirFlux, sansFlux } from "@/server/salons/flux";
import { ecouter, flux, joueurPresent } from "@/server/salons/poids-lourd/service";

/** Le flux d'un joueur : sa vue du salon à chaque changement, et les images du combat. 404 : pas de salon, ou pas de place ici. */
export async function GET(requete: Request, contexte: { params: Promise<{ code: string }> }): Promise<Response> {
  const { code } = await contexte.params;
  const acces = await flux(code);
  if (!acces) return sansFlux();
  return ouvrirFlux(requete, acces.jeton, () => joueurPresent(code, acces.jeton), (recevoir: Parameters<typeof ecouter>[2]) => ecouter(code, acces.jeton, recevoir));
}
