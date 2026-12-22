import { ecouter, flux } from "@/server/salons/poids-lourd/service";

/**
 * Le flux d'un joueur (Server-Sent Events, `EventSource` du navigateur) : sa vue du salon à chaque changement, et les images du combat.
 * Un commentaire toutes les 15 s garde la connexion ouverte. « no-transform » : aucune compression ne retient les messages.
 */
export async function GET(requete: Request, contexte: { params: Promise<{ code: string }> }): Promise<Response> {
  const { code } = await contexte.params;
  const acces = await flux(code);
  if (!acces) return new Response(null, { status: 404, headers: { "Cache-Control": "no-store" } });
  const encodeur = new TextEncoder();
  let fin: (() => void) | null = null;
  const corps = new ReadableStream<Uint8Array>({
    start(controleur) {
      let ouvert = true;
      let desinscrire = () => {};
      const battement: { id?: ReturnType<typeof setInterval> } = {};
      function fermer() {
        if (!ouvert) return;
        ouvert = false;
        clearInterval(battement.id);
        desinscrire();
        try {
          controleur.close();
        } catch {
          /* déjà fermé */
        }
      }
      function ecrire(t: string) {
        if (!ouvert) return;
        try {
          controleur.enqueue(encodeur.encode(t));
        } catch {
          fermer();
        }
      }
      fin = fermer;
      ecrire("retry: 2000\n\n");
      try {
        desinscrire = ecouter(code, acces.jeton, (message) => ecrire(`data: ${message}\n\n`));
      } catch {
        return fermer();
      }
      battement.id = setInterval(() => ecrire(": la\n\n"), 15_000);
      requete.signal.addEventListener("abort", fermer);
    },
    cancel() {
      fin?.();
    },
  });
  return new Response(corps, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}
