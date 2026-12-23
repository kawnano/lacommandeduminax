"use client";

import { useEffect, useEffectEvent, useRef } from "react";
import { useRelance } from "@/components/jeux/plein-jour/useRelance";
import type { VueSalon } from "@/lib/balance";
import type { Lien } from "./poste/lien";
import type { PartiePoste } from "./poste/partie";

/**
 * Le poste de police derrière la partie (docs/design/la-balance/README.md). Le moteur 3D n'est téléchargé qu'ici, quand la partie commence.
 * `surPanne` : l'appareil ne sait pas faire (ou peine trop), le jeu continue à plat.
 */
export function Poste({ vue, noms, lien, calme, surPanne }: { vue: VueSalon; noms: Record<string, string>; lien: Lien; calme: boolean; surPanne: () => void }) {
  const hote = useRef<HTMLDivElement>(null);
  const partie = useRef<PartiePoste | null>(null);
  const suivre = useEffectEvent(() => partie.current?.suivre({ vue, noms }));
  const [neuve, relancer] = useRelance(surPanne);
  const panne = useEffectEvent(relancer);

  useEffect(() => {
    const el = hote.current;
    const racine = el?.parentElement;
    if (!el || !racine) return;
    let parti = false;
    import("./poste/partie")
      .then(({ creerPartie }) => {
        if (parti) return;
        partie.current = creerPartie(el, racine, { calme, lien, surPanne: (perdue) => panne(perdue) });
        if (partie.current) suivre();
        else panne();
      })
      .catch(() => !parti && panne());
    return () => {
      parti = true;
      partie.current?.arreter();
      partie.current = null;
    };
  }, [calme, lien, neuve]);

  useEffect(() => suivre(), [vue, noms]);

  return <div ref={hote} className="bp-decor" aria-hidden="true" />;
}
