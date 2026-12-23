import type { NextConfig } from "next";
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

/** Empreinte des images de la bande (portraits, figurines, têtes, danse, animateur, compagnons, têtes des figurines rapides) : leurs adresses changent (?v=) quand l'une d'elles change. */
function versionBande(): string {
  const h = createHash("sha256");
  for (const dossier of ["portraits", "figurines", "tetes", "danse", "animateur", "entiere", "tours", "compagnons", "visages/rapides"]) {
    const d = path.join(process.cwd(), "public/bande", dossier);
    if (!fs.existsSync(d)) continue;
    for (const f of fs.readdirSync(d).sort()) h.update(f).update(fs.readFileSync(path.join(d, f)));
  }
  return h.digest("hex").slice(0, 8);
}

const nextConfig: NextConfig = {
  // Serveur Node autonome : l'application tient dans une petite image Docker.
  output: "standalone",
  // N'annonce pas « Next.js » dans les réponses du serveur.
  poweredByHeader: false,
  // Les images de la bande changent d'adresse (?v=) quand elles changent : le navigateur peut les garder.
  env: { BANDE_VERSION: versionBande() },
  async headers() {
    return [
      { source: "/bande/:image*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
      // Les pages : jamais dans le cadre d'un autre site, aucun greffon, formulaires et adresse de base chez nous seulement.
      { source: "/((?!api/).*)", headers: [{ key: "Content-Security-Policy", value: "frame-ancestors 'none'; object-src 'none'; base-uri 'self'; form-action 'self'" }] },
    ];
  },
  // Nos images sont déjà réduites en WebP par sharp à l'envoi.
  images: { unoptimized: true },
  // Bibliothèques natives à charger telles quelles côté serveur.
  serverExternalPackages: ["sharp", "@node-rs/argon2"],
  // Les polices des images des récaps en cartes sont lues sur le disque : à copier dans la version autonome.
  // Idem pour les images d'aperçu des liens partagés (polices et figurines de src/server/apercu/images).
  outputFileTracingIncludes: {
    "/api/editions/\\[id\\]/cartes/**": ["src/server/cartes/polices/*"],
    "/**/opengraph-image*": ["src/server/cartes/polices/*", "src/server/apercu/images/*"],
    "/**/opengraph-image*/**": ["src/server/cartes/polices/*", "src/server/apercu/images/*"],
  },
  // Réglages par défaut de Next.js 16.5 (create-next-app).
  cacheComponents: true,
  partialPrefetching: true,
  // Tailwind CSS 4 passe par le chargeur Turbopack (méthode par défaut de Next.js 16.5).
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
