import type { Metadata, Viewport } from "next";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import "@/styles/poids-lourd.css";
import { SalonPoidsLourd } from "@/components/poids-lourd/SalonPoidsLourd";
import { lireCode } from "@/lib/balance";
import { modeSimulation } from "@/server/mode";
import { identiteDuCompte, jetonAppareil } from "@/server/salons/joueur";
import * as poids from "@/server/salons/poids-lourd/service";

const apercu = { title: "Le poids lourd : monte sur le ring", description: "Le dernier debout gagne la ceinture. Sans compte." };
export const metadata: Metadata = {
  title: "Le poids lourd",
  description: apercu.description,
  openGraph: { type: "website", locale: "fr_FR", siteName: "La Commande du Minax", ...apercu },
  twitter: { card: "summary_large_image", ...apercu },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#220b2a" };

/** Un combat à distance, plein écran. Le lien d'invitation passe par /jouer/CODE, qui mène ici. */
export default function PageSalonPoidsLourd({ params }: PageProps<"/jeux/poids-lourd/[code]">) {
  return (
    <main className="pl-page">
      <Suspense fallback={<div className="pl-jeu" aria-busy="true" />}>
        <Combat params={params} />
      </Suspense>
    </main>
  );
}

async function Combat({ params }: { params: PageProps<"/jeux/poids-lourd/[code]">["params"] }) {
  await connection();
  const code = lireCode((await params).code);
  if (!code) redirect("/jeux/poids-lourd");
  const [compte, jeton] = await Promise.all([modeSimulation() ? null : identiteDuCompte(), jetonAppareil()]);
  return (
    <SalonPoidsLourd
      key={code}
      code={code}
      compte={compte ? { nom: compte.nom, figurine: compte.figurine } : null}
      present={!!jeton && poids.joueurPresent(code, jeton)}
      ferme={!poids.existe(code)}
    />
  );
}
