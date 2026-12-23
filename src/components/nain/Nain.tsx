"use client";

import { imageSite } from "@/lib/images";

/* eslint-disable @next/next/no-img-element -- la figurine du nain, image fixe du jeu */
export type Humeur = "parle" | "content" | "boude";

/**
 * Le Nain, animateur du duel : debout entre les deux joueurs, une bulle au-dessus de la tête. En volume, c'est la mine qui le dessine
 * (mine/scene.ts) ; à plat, son image bouge un peu à chaque réplique. `cle` change à chaque nouvelle réplique.
 */
export function Nain({ texte, humeur = "parle", cle }: { texte: string; humeur?: Humeur; cle: string }) {
  return (
    <div className="nn-nain">
      <img key={cle} data-humeur={humeur} src={imageSite("/jeux/nain/nain.webp")} alt="" width={320} height={318} />
      <p className="nn-bulle" aria-live="polite">
        <span key={cle}>{texte}</span>
      </p>
    </div>
  );
}
