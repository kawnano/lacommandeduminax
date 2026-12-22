import { consommer } from "@/server/auth/limiteur";
import { adresseIp } from "@/server/auth/requete";
import { reponseImage } from "@/server/catalogue/reponse";
import { imageDeCarte } from "@/server/plus-ou-moins/reserve";

/**
 * L'image d'une carte de Plus ou moins. Sans compte, comme le jeu : on ne peut demander que les cartes de notre réserve,
 * jamais une adresse de son choix (à la différence de /api/catalogue/image, réservée aux membres).
 */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }): Promise<Response> {
  if (!consommer(`plus-image:${await adresseIp()}`, 3000, 3_600_000)) return new Response(null, { status: 429 });
  return reponseImage(await imageDeCarte((await params).id));
}
