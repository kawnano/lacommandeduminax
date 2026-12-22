"use client";

import { useEffect, useState } from "react";
import { imageSoir } from "@/components/jungles/decors";
import phrases from "./phrases.json";

/** Une phrase culte et la figurine qui la dit. La liste est dans `phrases.json`. */
type Replique = { membre: string; phrase: string };
const REPLIQUES = phrases as Replique[];

/** Quelle image de la scène : les mêmes seuils que dans src/styles/jungles-soir.css. */
const AFFICHE_HAUTE = {
  accueil: "(min-width: 68.75rem)",
  // Sur un très grand écran, l'affiche de la page The Jungles est plus large que haute.
  jungles: "(min-width: 68.75rem) and (max-width: 99.99rem)",
};
const TELEPHONE_COURT = "(max-width: 47.99rem) and (max-height: 50rem)";

/**
 * Le fond de l'affiche des Jungles : la scène, les neuf figurines et la coupe (docs/design/jungles-habillage/README.md).
 * Sur l'accueil (`parle`), une figurine lâche sa phrase dans une bulle au-dessus de sa tête ; un toucher passe à la suivante.
 */
export function SceneAffiche({ parle = false }: { parle?: boolean }) {
  return (
    <>
      <div className="gs-scene" aria-hidden="true">
        <picture>
          <source media={parle ? AFFICHE_HAUTE.accueil : AFFICHE_HAUTE.jungles} srcSet={imageSoir("scene-debout")} />
          <source media="(min-width: 48rem)" srcSet={imageSoir("scene-large")} />
          {parle && <source media={TELEPHONE_COURT} srcSet={imageSoir("scene-courte")} />}
          <img src={imageSoir("scene-couche")} alt="" fetchPriority="high" decoding="async" draggable={false} />
        </picture>
      </div>
      {parle && <Repliques />}
    </>
  );
}

function Repliques() {
  const [rang, setRang] = useState<number | null>(null);
  const [tour, setTour] = useState(0);

  // Au hasard à chaque visite, une fois la page posée.
  useEffect(() => {
    const t = window.setTimeout(() => setRang(Math.floor(Math.random() * REPLIQUES.length)), 500);
    return () => window.clearTimeout(t);
  }, []);

  function suivante() {
    setTour((n) => n + 1);
    setRang((r) => (r === null ? 0 : (r + 1) % REPLIQUES.length));
  }

  const replique = rang === null ? null : REPLIQUES[rang];
  return (
    <>
      <button type="button" className="gs-parler" onClick={suivante} aria-label="Une autre phrase" />
      <div className="gs-voix" aria-live="polite">
        {replique && (
          <p key={`${rang}-${tour}`} className="gs-bulle" data-membre={replique.membre}>
            {replique.phrase}
          </p>
        )}
      </div>
    </>
  );
}
