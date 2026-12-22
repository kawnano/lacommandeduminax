import { estCode } from "@/lib/balance";
import { consommer } from "@/server/auth/limiteur";
import { adresseIp, origineAcceptee } from "@/server/auth/requete";
import { jetonAppareil } from "@/server/salons/joueur";
import { montrerSurAccueil, visibleSurAccueil } from "@/server/salons/parties";

/** « Sur l'accueil : Visible / Cachée », le même réglage pour tous les jeux en salon. Seul l'hôte le lit et le change. Réponse : `{ visible }`, null pour les autres. */
type Contexte = { params: Promise<{ code: string }> };
const repondre = (visible: boolean | null) => Response.json({ visible }, { status: visible === null ? 403 : 200, headers: { "Cache-Control": "no-store" } });

export async function GET(_: Request, { params }: Contexte): Promise<Response> {
  const { code } = await params;
  const jeton = await jetonAppareil();
  return repondre(jeton && estCode(code) ? visibleSurAccueil(code, jeton) : null);
}

export async function POST(requete: Request, { params }: Contexte): Promise<Response> {
  const { code } = await params;
  const jeton = await jetonAppareil();
  if (!origineAcceptee(requete.headers.get("origin")) || !jeton || !estCode(code) || !consommer(`salon:geste:${await adresseIp()}`, 240, 60_000)) return repondre(null);
  const corps = (await requete.json().catch(() => null)) as { visible?: unknown } | null;
  if (typeof corps?.visible !== "boolean") return repondre(null);
  return repondre(montrerSurAccueil(code, jeton, corps.visible) ? corps.visible : null);
}
