import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import "@/styles/tour-gobelin.css";
import { TourGobelin } from "@/components/tour-gobelin/TourGobelin";
import { ouvrirTour } from "@/server/tour-gobelin/lecture";
import { partage } from "@/server/apercu/liens";

export const metadata: Metadata = { title: "La tour du Roi gobelin", description: "Pioche, recrute, règne.", ...partage("La tour du Roi gobelin", "Pioche, recrute, règne.", "tour") };
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

/** La tour du Roi gobelin : plein écran, sans le haut du site, jouable sans compte (docs/design/tour-gobelin/). */
export default function PageTourGobelin() {
  return (
    <main className="tg-page">
      <h1 className="cache">La tour du Roi gobelin</h1>
      <Suspense fallback={<div className="tg-jeu" aria-busy="true" />}>
        <Jeu />
      </Suspense>
    </main>
  );
}

async function Jeu() {
  const r = await ouvrirTour();
  return <TourGobelin ouverture={r.ok ? r.donnees : { compte: null, etat: null, classement: { lignes: [], moi: null, connecte: false } }} />;
}
