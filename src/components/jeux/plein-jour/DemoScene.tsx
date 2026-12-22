"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useMouvementsReduits } from "@/components/ui/useMouvementsReduits";
import { possible3d } from "./possible";

/** Monte la démo d'un jeu dans `hote` ; `libre` : la place que l'interface lui laisse. Null si l'appareil ne sait pas faire. */
export type CreerDemo<L extends string> = (hote: HTMLElement, options: { libre: HTMLElement; calme: boolean; surLegende: (l: L | null) => void; surPanne: () => void }) => { arreter: () => void } | null;

/**
 * La démo en 3D d'un jeu, derrière tout l'écran de son accueil : une manche se joue toute seule, sa légende dessous. Sans 3D, `aPlat`.
 * `charger` télécharge la démo, seulement quand elle s'affiche (une fonction du fichier, pas une fonction refaite à chaque rendu).
 * `jeu` : son nom court (`?<jeu>3d`). Les classes sont au jeu : `<prefixe>-demo` (la place), `<prefixe>-decor` (la toile), `<prefixe>-legende`.
 */
export function DemoScene<L extends string>({ jeu, prefixe, charger, legendes, aPlat }: { jeu: string; prefixe: string; charger: () => Promise<CreerDemo<L>>; legendes: Record<L, string>; aPlat: ReactNode }) {
  const place = useRef<HTMLDivElement>(null);
  const fond = useRef<HTMLDivElement>(null);
  const [panne, setPanne] = useState(false);
  const [legende, setLegende] = useState<L | null>(null);
  const calme = useMouvementsReduits();

  useEffect(() => {
    const libre = place.current;
    const hote = fond.current;
    if (!libre || !hote || panne) return;
    let demo: { arreter: () => void } | null = null;
    let parti = false;
    let lancee = false;
    // Dans le salon, au téléphone, la démo n'est pas affichée : rien à télécharger ni à dessiner.
    const regard = new ResizeObserver(() => {
      if (lancee || libre.clientWidth < 40) return;
      lancee = true;
      // Demandé avant de télécharger la 3D : sinon le dessin à plat n'arrive qu'après elle, en retard.
      if (!possible3d(jeu)) return setPanne(true);
      charger()
        .then((creer) => {
          if (parti) return;
          demo = creer(hote, { libre, calme, surLegende: setLegende, surPanne: () => setPanne(true) });
          if (!demo) setPanne(true);
        })
        .catch(() => !parti && setPanne(true));
    });
    regard.observe(libre);
    return () => {
      parti = true;
      regard.disconnect();
      demo?.arreter();
    };
  }, [calme, panne, charger, jeu]);

  if (panne) return aPlat;
  return (
    <div ref={place} className={`${prefixe}-demo`} aria-hidden="true">
      <div ref={fond} className={`${prefixe}-decor`} />
      {legende && !calme && (
        <p key={legende} className={`${prefixe}-legende`}>
          {legendes[legende]}
        </p>
      )}
    </div>
  );
}
