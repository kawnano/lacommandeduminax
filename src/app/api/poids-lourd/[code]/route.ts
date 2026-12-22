import type { Resultat } from "@/lib/types";
import { adresseIp, origineAcceptee } from "@/server/auth/requete";
import { echec } from "@/server/resultat";
import { agir } from "@/server/salons/poids-lourd/service";

const statut = (r: Resultat<unknown>) =>
  r.ok ? 200 : r.erreur === "INTROUVABLE" ? 404 : r.erreur === "INTERDIT" ? 403 : r.erreur === "TROP_DE_TENTATIVES" ? 429 : r.erreur === "MAUVAISE_PHASE" ? 409 : 400;

/** Un geste dans un salon du Poids lourd (`GestePoids` de src/lib/poids-lourd/melee.ts). Réponse : `Resultat`. L'état arrive par le flux. */
export async function POST(requete: Request, contexte: { params: Promise<{ code: string }> }): Promise<Response> {
  const { code } = await contexte.params;
  if (!origineAcceptee(requete.headers.get("origin"))) return Response.json(echec("INTERDIT", "Requête refusée."), { status: 403 });
  let corps: unknown;
  try {
    corps = await requete.json();
  } catch {
    return Response.json(echec("INVALIDE", "Requête illisible."), { status: 400 });
  }
  const r = await agir(code, corps, await adresseIp());
  return Response.json(r, { status: statut(r), headers: { "Cache-Control": "no-store" } });
}
