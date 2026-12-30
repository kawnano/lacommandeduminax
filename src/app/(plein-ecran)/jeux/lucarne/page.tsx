import type { Metadata, Viewport } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import "@/styles/lucarne.css";
import { Lucarne } from "@/components/lucarne/Lucarne";
import { donnerBillet } from "@/server/billet";
import { classementLucarne, compteursLucarne } from "@/server/lucarne/lecture";
import { modeSimulation } from "@/server/mode";
import { identiteDuCompte } from "@/server/salons/joueur";
import { partage } from "@/server/apercu/liens";

export const metadata: Metadata = { title: "La lucarne", description: "Foot à grosses têtes, un contre un.", ...partage("La lucarne", "Foot à grosses têtes, un contre un.", "lucarne") };
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover", themeColor: "#0b1030" };

/** La lucarne : plein écran, sans le haut du site, jouable sans compte (le PO, 19/12). */
export default function PageLucarne() {
  return (
    <main className="lu-page">
      <Suspense fallback={<div className="lu-jeu" aria-busy="true" />}>
        <Jeu />
      </Suspense>
    </main>
  );
}

async function Jeu() {
  // À la demande : le compte se lit au moment de la visite, jamais dans la page préparée d'avance.
  await connection();
  const [r, compte, c] = await Promise.all([classementLucarne(), modeSimulation() ? null : identiteDuCompte().catch(() => null), compteursLucarne()]);
  return <Lucarne classementInitial={r.ok ? r.donnees : { lignes: [], moi: null, connecte: false }} figurineCompte={compte?.figurine ?? null} compteursCompte={c.ok ? c.donnees : null} billet={donnerBillet("lucarne")} />;
}
