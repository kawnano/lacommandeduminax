import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { preload } from "react-dom";
import "@/styles/plus-ou-moins.css";
import { PlusOuMoins } from "@/components/plus-ou-moins/PlusOuMoins";
import { classementPlus, demosPlus } from "@/server/plus-ou-moins/lecture";

export const metadata: Metadata = { title: "Plus ou moins" };
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

/** Plus ou moins : plein écran, sans le haut du site, jouable sans compte (docs/design/plus-ou-moins/). */
export default function PagePlusOuMoins() {
  // Le Gorille est l'essentiel de l'écran : il part avec la page, sans attendre le classement.
  preload("/jeux/plus-ou-moins/gorille-tient.webp", { as: "image", fetchPriority: "high" });
  return (
    <main className="pm-page">
      <Suspense fallback={<div className="pm-app" aria-busy="true" />}>
        <Jeu />
      </Suspense>
    </main>
  );
}

async function Jeu() {
  const [r, demos] = await Promise.all([classementPlus(), demosPlus()]);
  return <PlusOuMoins classementInitial={r.ok ? r.donnees : { lignes: [], moi: null, connecte: false }} demos={demos} />;
}
