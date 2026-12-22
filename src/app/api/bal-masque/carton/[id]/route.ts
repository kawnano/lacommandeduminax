import { consommer } from "@/server/auth/limiteur";
import { adresseIp } from "@/server/auth/requete";
import { reponseImage } from "@/server/catalogue/reponse";
import { imageDuCarton } from "@/server/salons/bal-masque/images";

/**
 * L'image d'un carton du Bal masqué. Sans compte, comme le jeu : on ne peut demander que nos cartons, jamais une adresse de son
 * choix. L'identifiant ne dit rien de l'autre carton de la partie.
 */
export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }): Promise<Response> {
  if (!consommer(`bal-image:${await adresseIp()}`, 1500, 3_600_000)) return new Response(null, { status: 429 });
  return reponseImage(await imageDuCarton((await params).id));
}
