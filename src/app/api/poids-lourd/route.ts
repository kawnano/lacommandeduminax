import type { Resultat } from "@/lib/types";
import { adresseIp, origineAcceptee } from "@/server/auth/requete";
import { echec } from "@/server/resultat";
import { ouvrir } from "@/server/salons/poids-lourd/service";

/** Ouvrir un salon du Poids lourd (avec ou sans compte). Réponse : `Resultat<{ code }>`. */
export async function POST(requete: Request): Promise<Response> {
  if (!origineAcceptee(requete.headers.get("origin"))) return Response.json(echec("INTERDIT", "Requête refusée."), { status: 403 });
  const r: Resultat<{ code: string }> = await ouvrir(await adresseIp());
  const statut = r.ok ? 200 : r.erreur === "TROP_DE_TENTATIVES" ? 429 : 400;
  return Response.json(r, { status: statut, headers: { "Cache-Control": "no-store" } });
}
