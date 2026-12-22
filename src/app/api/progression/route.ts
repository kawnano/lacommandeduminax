import { moi } from "@/server/lecture/comptes";
import { commandeDuJour } from "@/server/progression/lecture";

/** La commande du jour de la personne connectée (`CommandeDTO`), relue au retour d'un jeu ; null sans compte. */
export async function GET(): Promise<Response> {
  const m = await moi();
  return Response.json(m ? await commandeDuJour(m.compteId) : null, { headers: { "Cache-Control": "no-store" } });
}
