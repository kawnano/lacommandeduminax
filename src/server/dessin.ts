import "server-only";
import { ImageResponse } from "next/og";
import { setTimeout as attendre } from "node:timers/promises";

/**
 * Le moteur d'image (next/og) occupe tout le serveur pendant qu'il dessine : 150 à 350 ms par image, où plus personne n'est servi,
 * parties en direct comprises. Les images se font donc une à la fois, et le serveur répond aux autres entre deux.
 */
let file: Promise<unknown> = Promise.resolve();

/** Répondre à quelqu'un demande plusieurs allers-retours (connexion, session, base) : il faut un vrai répit, pas un simple tour. */
const REPIT_MS = 30;

export function dessiner(vue: React.ReactElement, options: NonNullable<ConstructorParameters<typeof ImageResponse>[1]>): Promise<Uint8Array<ArrayBuffer>> {
  const image = file.then(async () => new Uint8Array(await new ImageResponse(vue, options).arrayBuffer()));
  file = image.catch(() => undefined).then(() => attendre(REPIT_MS));
  return image;
}

/** L'image dessinée, en réponse à une demande. */
export async function reponsePng(vue: React.ReactElement, { headers, ...options }: Omit<Parameters<typeof dessiner>[1], "headers"> & { headers?: Record<string, string> }): Promise<Response> {
  return new Response(await dessiner(vue, options), { headers: { "Content-Type": "image/png", ...headers } });
}
