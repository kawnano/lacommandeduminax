import { origineAcceptee } from "@/server/auth/requete";
import { repondu } from "@/server/salons/flux";

/** L'écran d'un joueur répond au « la » de son flux (src/server/salons/flux.ts) : il est toujours là. 404 : ce flux n'existe plus. */
export async function POST(requete: Request): Promise<Response> {
  if (!origineAcceptee(requete.headers.get("origin"))) return new Response(null, { status: 403 });
  const corps = (await requete.json().catch(() => null)) as { id?: unknown } | null;
  const connu = typeof corps?.id === "string" && repondu(corps.id);
  return new Response(null, { status: connu ? 204 : 404, headers: { "Cache-Control": "no-store" } });
}
