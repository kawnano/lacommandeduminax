import { ErreurAcces } from "@/server/acces";
import { consommer } from "@/server/auth/limiteur";
import { reponseImage } from "@/server/catalogue/reponse";
import { membreConnecte } from "@/server/fichiers/acces";

/**
 * Image d'une œuvre venue d'un catalogue externe, relayée par notre serveur (`?u=<adresse chez le catalogue>`).
 * Seuls les serveurs d'images connus sont acceptés. Réservée aux membres connectés, comme les photos.
 */
export async function GET(requete: Request): Promise<Response> {
  let qui: string;
  try {
    qui = await membreConnecte();
  } catch (e) {
    if (e instanceof ErreurAcces) return new Response(null, { status: e.code === "NON_CONNECTE" ? 401 : 403 });
    throw e;
  }
  return reponseImage(new URL(requete.url).searchParams.get("u"), () => consommer(`catalogue:image-neuve:${qui}`, 200, 60_000));
}
