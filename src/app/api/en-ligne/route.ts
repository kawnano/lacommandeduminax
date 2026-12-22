import { derniersVus } from "@/server/en-ligne";

/** La dernière connexion des autres membres, demandée à l'ouverture de la liste (src/components/site/AmisEnLigne.tsx). Réponse : `MembreVu[]`. */
export async function GET(): Promise<Response> {
  return Response.json(await derniersVus(), { headers: { "Cache-Control": "no-store" } });
}
