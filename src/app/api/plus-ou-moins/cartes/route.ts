import { connection } from "next/server";
import { compterCartes } from "@/server/plus-ou-moins/reserve";

/** Combien de cartes par paquet, et combien ont une image : la réserve se remplit sur le serveur, on ne peut la compter que là. */
export async function GET(): Promise<Response> {
  await connection();
  return Response.json(await compterCartes(), { headers: { "Cache-Control": "no-store" } });
}
