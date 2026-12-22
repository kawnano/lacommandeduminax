import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { preload } from "react-dom";
import "@/styles/neuf-vies.css";
import { adresseCorps } from "@/components/jeux/figurines3d";
import { NeufVies } from "@/components/neuf-vies/NeufVies";
import { classementNeufVies } from "@/server/neuf-vies/lecture";

export const metadata: Metadata = { title: "Les neuf vies" };
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

/** Les neuf vies : plein écran, sans le haut du site, jouable sans compte (docs/design/neuf-vies/). */
export default function PageNeufVies() {
  // Le Chat est l'essentiel de l'écran : il part avec la page, sans attendre le classement.
  preload(adresseCorps("chat"), { as: "fetch", crossOrigin: "anonymous" });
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
  return <NeufVies classementInitial={r.ok ? r.donnees : { lignes: [], moi: null, connecte: false }} />;
}
