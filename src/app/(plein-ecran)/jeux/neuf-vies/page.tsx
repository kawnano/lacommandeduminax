import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { preload } from "react-dom";
import "@/styles/neuf-vies.css";
import { adresseVisage } from "@/components/figurines/visage-jeu";
import { NeufVies } from "@/components/neuf-vies/NeufVies";
import { donnerBillet } from "@/server/billet";
import { classementNeufVies } from "@/server/neuf-vies/lecture";
import { partage } from "@/server/apercu/liens";

export const metadata: Metadata = { title: "Les neuf vies", description: "Grimpe avant la brume.", ...partage("Les neuf vies", "Grimpe avant la brume.", "neuf") };
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

/** Les neuf vies : plein écran, sans le haut du site, jouable sans compte (docs/design/neuf-vies/). */
export default function PageNeufVies() {
  // Le Chat est l'essentiel de l'écran : il part avec la page, sans attendre le classement.
  preload(adresseVisage("chat"), { as: "fetch", crossOrigin: "anonymous" });
  return (
    <main className="nv-page">
      <Suspense fallback={<div className="nv-jeu" aria-busy="true" />}>
        <Jeu />
      </Suspense>
    </main>
  );
}

async function Jeu() {
  const r = await classementNeufVies();
  return <NeufVies classementInitial={r.ok ? r.donnees : { lignes: [], moi: null, connecte: false }} billet={donnerBillet("neuf-vies")} />;
}
