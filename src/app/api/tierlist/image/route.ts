import { consommer } from "@/server/auth/limiteur";
import { adresseIp } from "@/server/auth/requete";
import { imageAServir } from "@/server/catalogue/images";
import { plusTard } from "@/server/dessin";

/**
 * Image d'une carte de tierlist venue d'un catalogue, relayée par notre serveur (`?u=<adresse chez le catalogue>`).
 * Lisible sans compte (les tierlists sont ouvertes à tous). Seuls les serveurs d'images connus sont acceptés.
 */
export async function GET(requete: Request): Promise<Response> {
  const ip = await adresseIp();
  if (!consommer(`tierlist:image:${ip}`, 600, 60_000)) return plusTard(429);
  let trop = false;
  const image = await imageAServir(new URL(requete.url).searchParams.get("u"), () => !(trop = !consommer(`tierlist:image-neuve:${ip}`, 200, 60_000)));
  if (trop) return plusTard(429);
  if (!image) return new Response(null, { status: 404, headers: { "Cache-Control": "public, max-age=600" } });
  return new Response(image.octets as BodyInit, {
    headers: {
      "Content-Type": image.mime,
      "Content-Length": String(image.octets.byteLength),
      "Cache-Control": image.garder ? "public, max-age=2592000, immutable" : "private, max-age=86400",
      "X-Content-Type-Options": "nosniff",
      "Cross-Origin-Resource-Policy": "same-origin",
      "Content-Security-Policy": "default-src 'none'; sandbox",
    },
  });
}
