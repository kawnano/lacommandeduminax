import "server-only";
import { ImageResponse } from "next/og";
import { setTimeout as attendre } from "node:timers/promises";
import { ErreurAcces } from "./acces";

/**
 * Le moteur d'image (next/og) et les portraits des figurines rapides occupent tout le serveur pendant qu'ils dessinent : 50 à 350 ms par
 * image, où plus personne n'est servi, parties en direct comprises. Les images se font donc une à la fois, et le serveur répond aux
 * autres entre deux.
 */
let file: Promise<unknown> = Promise.resolve();
let enAttente = 0;
/** Au-delà, l'image est refusée tout de suite : la file reste courte pour les autres. */
const ATTENTE_MAX = 40;

/** Répondre à quelqu'un demande plusieurs allers-retours (connexion, session, base) : il faut un vrai répit, pas un simple tour. */
const REPIT_MS = 30;

/** Fait `faire` quand les dessins d'avant sont finis. */
export async function aSonTour<T>(faire: () => Promise<T>, { repit = REPIT_MS, attente = ATTENTE_MAX } = {}): Promise<T> {
  if (enAttente >= attente) throw new ErreurAcces("TROP_DE_TENTATIVES", "Trop d'images à la fois. Réessaie dans un instant.");
  enAttente++;
  const fait = file.then(faire);
  file = fait.catch(() => undefined).then(() => {
    enAttente--;
    return attendre(repit);
  });
  return fait;
}

/** « Pas maintenant » : la réponse à une image refusée par la file ou par une limite. */
export const plusTard = (statut: 429 | 503 = 503) => new Response(null, { status: statut, headers: { "Retry-After": "10", "Cache-Control": "no-store" } });

export function dessiner(vue: React.ReactElement, options: NonNullable<ConstructorParameters<typeof ImageResponse>[1]>): Promise<Uint8Array<ArrayBuffer>> {
  return aSonTour(async () => new Uint8Array(await new ImageResponse(vue, options).arrayBuffer()));
}

/** L'image dessinée, en réponse à une demande. */
export async function reponsePng(vue: React.ReactElement, { headers, ...options }: Omit<Parameters<typeof dessiner>[1], "headers"> & { headers?: Record<string, string> }): Promise<Response> {
  try {
    return new Response(await dessiner(vue, options), { headers: { "Content-Type": "image/png", ...headers } });
  } catch (e) {
    if (e instanceof ErreurAcces) return plusTard();
    throw e;
  }
}
