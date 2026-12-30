import type { Metadata, Viewport } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import "@/styles/poids-lourd.css";
import { PoidsLourd } from "@/components/poids-lourd/PoidsLourd";
import { modeSimulation } from "@/server/mode";
import { identiteDuCompte } from "@/server/salons/joueur";
import { partage } from "@/server/apercu/liens";

export const metadata: Metadata = { title: "Le poids lourd", description: "Tous sur le ring. Le dernier debout gagne la ceinture.", ...partage("Le poids lourd", "Tous sur le ring. Le dernier debout gagne la ceinture.", "poids") };
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#220b2a" };

/** Le poids lourd : plein écran, sans le haut du site, jouable sans compte. */
export default function PagePoidsLourd() {
  return (
    <main className="pl-page">
      <Suspense fallback={<div className="pl-jeu" aria-busy="true" />}>
        <Jeu />
      </Suspense>
    </main>
  );
}

async function Jeu() {
  // À la demande : le compte se lit au moment de la visite, jamais dans la page préparée d'avance.
  await connection();
  const compte = modeSimulation() ? null : await identiteDuCompte().catch(() => null);
  return <PoidsLourd figurineCompte={compte?.figurine ?? null} />;
}
