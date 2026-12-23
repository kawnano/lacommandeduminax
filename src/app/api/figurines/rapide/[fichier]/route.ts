import { lireRapide } from "@/lib/figurine-rapide";
import type { TaillePortrait } from "@/lib/figurines";
import { consommer } from "@/server/auth/limiteur";
import { adresseIp } from "@/server/auth/requete";
import { plusTard } from "@/server/dessin";
import { portraitPret, portraitRapide } from "@/server/figurine-rapide";

/**
 * Le portrait d'une figurine rapide : `/api/figurines/rapide/<cinq chiffres>-<taille>.webp`. Son adresse dit tout d'elle :
 * la même adresse donne toujours la même image, que le navigateur garde un an. Un portrait déjà dessiné est toujours servi ;
 * en dessiner de nouveaux est compté par visiteur, et les grands comptent quatre fois.
 */
const FORME = /^([0-9]{5})-(128|256|512)\.webp$/;

export async function GET(_requete: Request, contexte: { params: Promise<{ fichier: string }> }): Promise<Response> {
  const m = FORME.exec((await contexte.params).fichier);
  const r = m && lireRapide(`rapide.${m[1]}`);
  if (!m || !r) return new Response(null, { status: 404 });
  const taille = Number(m[2]) as TaillePortrait;
  if (!portraitPret(r, taille) && !consommer(`portrait:${await adresseIp()}`, 240, 60_000, Date.now(), taille === 512 ? 4 : 1)) return plusTard(429);
  return new Response(await portraitRapide(r, taille), {
    headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'; sandbox" },
  });
}
