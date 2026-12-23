import "server-only";
import { randomUUID } from "node:crypto";

/**
 * Le flux d'un joueur (Server-Sent Events, `EventSource` du navigateur), le même pour tous les salons : sa vue à chaque changement,
 * et les images du match pour les jeux en direct. L'écran qui le lit : src/components/jeux/flux.ts.
 * Toutes les 6 s, le serveur dit « la » et l'écran répond (/api/flux). Un téléphone qui perd le réseau ne ferme pas sa connexion :
 * sans ces réponses, il resterait « en ligne » un quart d'heure, et les autres l'attendraient.
 */
export const BATTEMENT_MS = 6_000;
/** Un écran qui a déjà répondu et ne répond plus depuis ce temps-là est parti. */
const SILENCE_MS = 20_000;
/** Octets qu'un écran n'a pas encore pris : au-delà, il saute des images du match ; bien au-delà, on le coupe (il reviendra avec une vue fraîche). */
const RETARD_IMAGES = 64 * 1024;
const RETARD_MAX = 512 * 1024;
/** Flux ouverts en même temps par un appareil (un par onglet) : au-delà, le plus ancien est fermé. */
export const MAX_FLUX = 12;

type Flux = { jeton: string; reponduLe: number | null; fermer: () => void };
const CLE = Symbol.for("minax.salons.flux");
type Etat = { ouverts: Map<string, Flux>; arret: boolean };
type AvecEtat = typeof globalThis & { [CLE]?: Etat };

function etat(): Etat {
  const g = globalThis as AvecEtat;
  if (!g[CLE]) {
    g[CLE] = { ouverts: new Map(), arret: false };
    // Une mise à jour du site : le serveur attend la fin des requêtes en cours pour s'arrêter, et un flux ne finit jamais.
    process.once("SIGTERM", fermerTout);
  }
  return g[CLE];
}

/** Le serveur s'arrête : tous les flux se ferment, aucun ne s'ouvre plus. Les écrans se reconnectent d'eux-mêmes. */
export function fermerTout() {
  const e = etat();
  e.arret = true;
  for (const f of [...e.ouverts.values()]) f.fermer();
}

/** L'écran a répondu ; false si ce flux n'existe plus (il doit en ouvrir un autre). */
export function repondu(id: string, maintenant = Date.now()): boolean {
  const f = etat().ouverts.get(id);
  if (f) f.reponduLe = maintenant;
  return !!f;
}

export const sansFlux = (statut = 404) => new Response(null, { status: statut, headers: { "Cache-Control": "no-store", ...(statut === 503 ? { Connection: "close" } : {}) } });

const estImage = (message: unknown) => typeof message === "string" && message.startsWith('{"k":"m"');

/** Ouvre le flux. `present` : ce joueur est-il toujours dans ce salon ? `ecouter` : l'inscrit au moteur du jeu (une vue, ou un message déjà en texte). */
export function ouvrirFlux<T>(requete: Request, jeton: string, present: () => boolean, ecouter: (recevoir: (message: T) => void) => () => void): Response {
  const e = etat();
  if (e.arret) return sansFlux(503);
  const siens = [...e.ouverts.values()].filter((f) => f.jeton === jeton);
  if (siens.length >= MAX_FLUX) siens[0].fermer();
  const id = randomUUID();
  const encodeur = new TextEncoder();
  let fin = () => {};
  const corps = new ReadableStream<Uint8Array>(
    {
      start(controleur) {
        let ouvert = true;
        let desinscrire = () => {};
        const battement: { id?: ReturnType<typeof setInterval> } = {};
        const f: Flux = { jeton, reponduLe: null, fermer };
        e.ouverts.set(id, f);
        fin = fermer;
        /** `net` : couper sans finir d'envoyer ce qui attend. */
        function fermer(net = false) {
          if (!ouvert) return;
          ouvert = false;
          clearInterval(battement.id);
          e.ouverts.delete(id);
          desinscrire();
          try {
            if (net) controleur.error(new DOMException("Écran trop en retard", "AbortError"));
            else controleur.close();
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
        function recevoir(message: T) {
          const place = controleur.desiredSize ?? 0;
          if (place < RETARD_IMAGES - RETARD_MAX) return fermer(true);
          if (place <= 0 && estImage(message)) return;
          ecrire(`data: ${typeof message === "string" ? message : JSON.stringify(message)}\n\n`);
        }
        function battre() {
          // Salon fermé, ou place quittée depuis un autre onglet : l'écran l'apprend, au lieu de rester figé.
          if (!present()) {
            ecrire("event: ferme\ndata: 1\n\n");
            return fermer();
          }
          if (f.reponduLe !== null && Date.now() - f.reponduLe > SILENCE_MS) return fermer(true);
          ecrire(`event: la\ndata: ${id}\n\n`);
        }
        ecrire("retry: 2000\n\n");
        try {
          desinscrire = ecouter(recevoir);
        } catch {
          return fermer();
        }
        battre();
        battement.id = setInterval(battre, BATTEMENT_MS);
        battement.id.unref?.();
        requete.signal.addEventListener("abort", () => fermer());
      },
      cancel() {
        fin();
      },
    },
    new ByteLengthQueuingStrategy({ highWaterMark: RETARD_IMAGES }),
  );
  return new Response(corps, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      // « no-transform » : aucune compression ne retient les messages.
      "Cache-Control": "no-cache, no-transform",
      // Un flux fini ne laisse pas sa connexion ouverte : elle retiendrait un serveur qui s'arrête.
      Connection: "close",
      "X-Accel-Buffering": "no",
    },
  });
}
