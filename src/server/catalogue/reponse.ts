import "server-only";
import { plusTard } from "../dessin";
import { imageAServir } from "./images";

/** L'image d'un catalogue, relayée par notre serveur ; 404 si elle est refusée ou introuvable. */
export async function reponseImage(adresse: string | null, peutChercher?: () => boolean): Promise<Response> {
  let trop = false;
  const image = await imageAServir(adresse, () => !(trop = peutChercher ? !peutChercher() : false));
  if (trop) return plusTard(429);
  if (!image) return new Response(null, { status: 404, headers: { "Cache-Control": "private, max-age=600" } });
  return new Response(image.octets as BodyInit, {
    headers: {
      "Content-Type": image.mime,
      "Content-Length": String(image.octets.byteLength),
      // Gardée par le navigateur de la personne seulement ; Deezer : une journée, jamais sur notre disque.
      "Cache-Control": image.garder ? "private, max-age=2592000, immutable" : "private, max-age=86400",
      "X-Content-Type-Options": "nosniff",
      "Cross-Origin-Resource-Policy": "same-origin",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}
