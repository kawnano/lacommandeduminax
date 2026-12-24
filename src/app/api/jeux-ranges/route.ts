import { lireMesJeux } from "@/server/jeux-ranges/lecture";
import { moi } from "@/server/lecture/comptes";

/** Favoris et derniers jeux joués, relus au retour sur la page Jeux : `MesJeuxDTO`, ou null si illisible. */
export async function GET(): Promise<Response> {
  return Response.json(await lireMesJeux((await moi())?.compteId ?? null), { headers: { "Cache-Control": "no-store" } });
}
