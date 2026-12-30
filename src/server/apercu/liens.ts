import "server-only";
import type { Metadata } from "next";

/**
 * L'aperçu d'un lien collé (WhatsApp, Discord, iMessage) : un titre, une phrase et une image 1200 × 630 de `public/partage/liens/`,
 * faite avec les affiches 3D (docs/design/partage/atelier/liens.mjs). The Jungles et les invitations à une partie ont une image
 * dessinée par le serveur (rendu.tsx).
 */
export type Lien = "site" | "jeux" | "recos" | "bal" | "balance" | "contrat" | "course" | "etage" | "file" | "lucarne" | "nain" | "neuf" | "plus" | "poids" | "tierlist" | "tour";

/** À augmenter quand une image change : les messageries gardent l'ancienne tant que son adresse est la même. */
const VERSION = 1;
export const imageLien = (nom: Lien) => `/partage/liens/${nom}.jpg?v=${VERSION}`;

/** Les réglages de partage d'une page. `image` à null : la page a sa propre image dessinée (`opengraph-image.tsx`). */
export function partage(title: string, description: string, image: Lien | null): Pick<Metadata, "openGraph" | "twitter"> {
  const images = image ? { images: [{ url: imageLien(image), width: 1200, height: 630, type: "image/jpeg", alt: title }] } : {};
  return {
    openGraph: { type: "website", locale: "fr_FR", siteName: "La Commande du Minax", title, description, ...images },
    twitter: { card: "summary_large_image", title, description, ...images },
  };
}
