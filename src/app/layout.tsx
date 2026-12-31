import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import "./globals.css";
import { Son } from "@/components/son/Son";
import { TempsPasse } from "@/components/site/TempsPasse";
import { ReposerApparence } from "@/components/site/ReposerApparence";
import { COULEUR_BARRE, SCRIPT_APPARENCE } from "@/components/site/apparence";
import { SCRIPT_MENU } from "@/components/site/menu";
import { SCRIPT_MISE_EN_PAGE } from "@/components/site/mise-en-page";
import { SCRIPT_PERIODE } from "@/components/site/periode";
import { HabitsDeSaison } from "@/components/site/HabitsDeSaison";
import { FermerFeuillesCachees } from "@/components/site/FermerFeuillesCachees";
import { partage } from "@/server/apercu/liens";

const DESCRIPTION = "The Jungles 2026, tierlists et jeux entre nous.";

/**
 * Titre, description et aperçu des liens partagés (Discord, WhatsApp, iMessage…). L'image vient de `partage`
 * (src/server/apercu/liens.ts), une par jeu et par grande page. Les adresses des images sont complètes : l'adresse du site est lue au lancement,
 * sinon celle de la production (la préproduction montre alors les images de la production).
 */
export const metadata: Metadata = {
  metadataBase: new URL(process.env.ORIGINE_SITE || "https://lacommandeduminax.com"),
  title: { default: "La Commande du Minax", template: "%s · La Commande du Minax" },
  description: DESCRIPTION,
  ...partage("La Commande du Minax", DESCRIPTION, "site"),
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: COULEUR_BARRE.clair,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr" className="h-full antialiased" suppressHydrationWarning>
      <head>
        {/* Une feuille de style qui manque ou arrive vide est redemandée toute seule (src/components/site/mise-en-page.ts). */}
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_MISE_EN_PAGE }} />
        {/* Clair, sombre ou automatique, posé avant le premier affichage (src/components/site/apparence.ts). */}
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_APPARENCE }} />
        {/* Noël, Nouvel An… : la période du jour à Paris, posée avant le premier affichage (src/components/site/periode.ts). */}
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_PERIODE }} />
        {/* Le menu de l'ordinateur, entier ou replié, posé avant le premier affichage (src/components/site/menu.ts). */}
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_MENU }} />
        {/* La police du comptoir arrive avec la page : pas d'affichage provisoire dans une autre police. */}
        <link rel="preload" href="/polices/geologica-400.woff2" as="font" type="font/woff2" crossOrigin="" />
        <link rel="preload" href="/polices/geologica-600.woff2" as="font" type="font/woff2" crossOrigin="" />
      </head>
      <body className="flex min-h-full flex-col">
        <ReposerApparence />
        <HabitsDeSaison />
        {/* Le son du site (musique, effets) : l'adresse de la page choisit l'ambiance. */}
        <Suspense fallback={null}>
          <Son />
        </Suspense>
        {/* Temps passé sur le site, pour les comptes : un petit envoi par minute, page visible seulement. */}
        <Suspense fallback={null}>
          <TempsPasse />
        </Suspense>
        {/* Une feuille restée ouverte sur la page quittée ne bloque pas la suivante. */}
        <Suspense fallback={null}>
          <FermerFeuillesCachees />
        </Suspense>
        {children}
      </body>
    </html>
  );
}
