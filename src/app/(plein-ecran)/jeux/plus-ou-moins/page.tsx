import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { preload } from "react-dom";
import "@/styles/plus-ou-moins.css";
import { imageGorille } from "@/components/plus-ou-moins/gorille";
import { PlusOuMoins } from "@/components/plus-ou-moins/PlusOuMoins";
import { classementPlus, demosPlus } from "@/server/plus-ou-moins/lecture";
import { partage } from "@/server/apercu/liens";

export const metadata: Metadata = { title: "Plus ou moins", description: "Compare, charge la barre.", ...partage("Plus ou moins", "Compare, charge la barre.", "plus") };
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

/** Plus ou moins : plein écran, sans le haut du site, jouable sans compte (docs/design/plus-ou-moins/). */
export default function PagePlusOuMoins() {
  // Le Gorille est l'essentiel de l'écran : il part avec la page, sans attendre le classement.
  const { src, srcSet, sizes } = imageGorille("tient");
  preload(src, { as: "image", fetchPriority: "high", imageSrcSet: srcSet, imageSizes: sizes });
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
