import { decoder } from "@/lib/tierlist";
import { ErreurAcces } from "@/server/acces";
import { consommer } from "@/server/auth/limiteur";
import { adresseIp } from "@/server/auth/requete";
import { compteOuVisiteur } from "@/server/tierlist/lecture";
import { lire } from "@/server/tierlist/service";
import { imageTierlist } from "@/server/tierlist/image";

/**
 * L'image d'une tierlist classée, à partager : `?p=<un caractère par carte>` (voir `coder` dans src/lib/tierlist.ts).
 * Ouverte sans compte ; signée du nom du compte connecté, sinon « Tierlist ».
 */
export async function GET(requete: Request, contexte: { params: Promise<{ id: string }> }): Promise<Response> {
  if (!consommer(`tierlist:partage:${await adresseIp()}`, 30, 60_000)) return new Response(null, { status: 429 });
  const { id } = await contexte.params;
  try {
    const moi = await compteOuVisiteur();
    const t = await lire(id, moi !== null);
    const code = (new URL(requete.url).searchParams.get("p") ?? "").slice(0, 120);
    return imageTierlist(t, decoder(t.cartes, code, t.lignes.length), moi?.nomAffiche ?? null, {
      "Cache-Control": "private, no-store",
      "Content-Disposition": `inline; filename="tierlist.png"`,
      "X-Content-Type-Options": "nosniff",
    });
  } catch (e) {
    if (e instanceof ErreurAcces) return new Response(null, { status: 404 });
    throw e;
  }
}
