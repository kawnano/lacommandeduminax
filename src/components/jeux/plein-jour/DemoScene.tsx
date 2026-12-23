"use client";

import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from "react";
import { useMouvementsReduits } from "@/components/ui/useMouvementsReduits";
import { possible3d, scriptSans3d } from "./possible";
import { useRelance } from "./useRelance";

/** Monte la démo d'un jeu dans `hote` ; `libre` : la place que l'interface lui laisse. Null si l'appareil ne sait pas faire. */
export type CreerDemo<L extends string> = (hote: HTMLElement, options: { libre: HTMLElement; calme: boolean; surLegende: (l: L | null) => void; surPanne: (perdue?: boolean) => void }) => { arreter: () => void } | null;

/**
 * La démo en 3D d'un jeu, derrière tout l'écran de son accueil : une manche se joue toute seule, sa légende dessous. Sans 3D, `aPlat`.
 * `charger` télécharge la démo, seulement quand elle s'affiche (une fonction du fichier, pas une fonction refaite à chaque rendu).
 * `jeu` : son nom court (`?<jeu>3d`). Les classes sont au jeu : `<prefixe>-demo` (la place), `<prefixe>-decor` (la toile), `<prefixe>-legende`.
 * `platTot` : le dessin à plat attend déjà dans la page, caché ; un appareil sans 3D le voit sans attendre React. Pour les dessins qui sont
 * le plus grand élément de la page (leurs images en `loading="lazy"` : rien n'est téléchargé tant qu'il est caché).
 * `surPlat` : la démo passe à plat.
 */
export function DemoScene<L extends string>({
  jeu,
  prefixe,
  charger,
  legendes,
  aPlat,
  platTot,
  surPlat,
}: {
  jeu: string;
  prefixe: string;
  charger: () => Promise<CreerDemo<L>>;
  legendes: Record<L, string>;
  aPlat: ReactNode;
  platTot?: boolean;
  surPlat?: () => void;
}) {
  const place = useRef<HTMLDivElement>(null);
  const fond = useRef<HTMLDivElement>(null);
  const [panne, setPanne] = useState(false);
  const [legende, setLegende] = useState<L | null>(null);
  const calme = useMouvementsReduits();
  const passerAPlat = () => {
    setPanne(true);
    surPlat?.();
  };
  const plat = useEffectEvent(passerAPlat);
  const [neuve, relancer] = useRelance(passerAPlat);
  const enPanne = useEffectEvent(relancer);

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
      if (!possible3d(jeu)) return plat();
      charger()
        .then((creer) => {
          if (parti) return;
          demo = creer(hote, { libre, calme, surLegende: setLegende, surPanne: (perdue) => enPanne(perdue) });
          if (!demo) plat();
        })
        .catch(() => !parti && plat());
    });
    regard.observe(libre);
    return () => {
      parti = true;
      regard.disconnect();
      demo?.arreter();
    };
  }, [calme, panne, charger, jeu, neuve]);

  const scene = (
    // Sa classe peut avoir été changée par le script, avant React : c'est elle qui compte.
    <div ref={place} className={`${prefixe}-demo`} aria-hidden="true" suppressHydrationWarning>
      <div ref={fond} className={`${prefixe}-decor`} />
      {legende && !calme && (
        <p key={legende} className={`${prefixe}-legende`}>
          {legendes[legende]}
        </p>
      )}
    </div>
  );
  if (!platTot) return panne ? aPlat : scene;
  return (
    <>
      {!panne && scene}
      {/* Seulement au premier affichage : dessiné dans le navigateur, un script ne s'exécute pas, et `possible3d` répond à sa place. */}
      {!panne && <script type={typeof window === "undefined" ? "text/javascript" : "text/plain"} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: scriptSans3d(jeu) }} />}
      <div className="j-a-plat" data-attente={panne ? undefined : ""}>
        {aPlat}
      </div>
    </>
  );
}
