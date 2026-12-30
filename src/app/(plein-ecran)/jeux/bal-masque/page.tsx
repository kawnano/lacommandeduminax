import type { Metadata, Viewport } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import "@/styles/bal-masque.css";
import { BalMasque } from "@/components/bal-masque/BalMasque";
import { modeSimulation } from "@/server/mode";
import { identiteDuCompte } from "@/server/salons/joueur";
import { partage } from "@/server/apercu/liens";

export const metadata: Metadata = { title: "Le bal masqué", description: "Un mot chacun. L'intrus n'a pas le même. À toi de le démasquer.", ...partage("Le bal masqué", "Un mot chacun. L'intrus n'a pas le même. À toi de le démasquer.", "bal") };
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#0a231e" };

/** Le bal masqué : plein écran, sans le haut du site, jouable sans compte. */
export default function PageBalMasque() {
  return (
    <main className="bm-page">
      <Suspense fallback={<div className="bm-jeu" aria-busy="true" />}>
        <Jeu />
      </Suspense>
    </main>
  );
}

async function Jeu() {
  // À la demande : le compte se lit au moment de la visite, jamais dans la page préparée d'avance.
  await connection();
  const compte = modeSimulation() ? null : await identiteDuCompte().catch(() => null);
  return <BalMasque figurineCompte={compte?.figurine ?? null} />;
}
