import type { NextRequest } from "next/server";
import { adresseIp } from "@/server/auth/requete";
import { presence } from "@/server/presence/service";

/** Un membre connecté se signale (toutes les 20 s au plus, `jeu` : le jeu ouvert seul) : qui est en ligne, les parties en cours, les défis qui l'attendent. Réponse : `Presence`. */
export async function GET(requete: NextRequest): Promise<Response> {
  return Response.json(await presence(await adresseIp(), requete.nextUrl.searchParams.get("jeu")), { headers: { "Cache-Control": "no-store" } });
}
