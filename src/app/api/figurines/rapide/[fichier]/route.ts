import { lireRapide } from "@/lib/figurine-rapide";
import type { TaillePortrait } from "@/lib/figurines";
import { portraitRapide } from "@/server/figurine-rapide";

/**
 * Le portrait d'une figurine rapide : `/api/figurines/rapide/<cinq chiffres>-<taille>.webp`. Son adresse dit tout d'elle :
 * la même adresse donne toujours la même image, que le navigateur garde un an.
 */
const FORME = /^([0-9]{5})-(128|256|512)\.webp$/;

export async function GET(_requete: Request, contexte: { params: Promise<{ fichier: string }> }): Promise<Response> {
  const m = FORME.exec((await contexte.params).fichier);
  const r = m && lireRapide(`rapide.${m[1]}`);
  if (!m || !r) return new Response(null, { status: 404 });
  return new Response(await portraitRapide(r, Number(m[2]) as TaillePortrait), {
    headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=31536000, immutable", "X-Content-Type-Options": "nosniff", "Content-Security-Policy": "default-src 'none'; sandbox" },
  });
}
