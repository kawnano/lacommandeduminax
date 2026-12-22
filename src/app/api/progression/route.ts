import { moi } from "@/server/lecture/comptes";
import { commandeDuJour, commandeVisiteur } from "@/server/progression/lecture";

/** La commande du jour, relue au retour d'un jeu : `CommandeDTO` avec un compte (null si illisible), `VisiteurDTO` sans compte. */
export async function GET(): Promise<Response> {
  const m = await moi();
  return Response.json(m ? await commandeDuJour(m.compteId) : await commandeVisiteur(), { headers: { "Cache-Control": "no-store" } });
}
