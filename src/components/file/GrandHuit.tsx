"use client";

import { useEffect, useEffectEvent, useRef } from "react";
import { useRelance } from "@/components/jeux/plein-jour/useRelance";
import type { VueFile } from "@/lib/file";
import type { Agir, Decalage } from "./commun";
import type { PartieGrandHuit } from "./grandhuit/partie";

/**
 * Le grand huit derrière la partie (docs/design/la-file/univers.md). Le moteur 3D n'est téléchargé qu'ici, quand la partie commence.
 * `surPanne` : l'appareil ne sait pas faire (ou peine trop), le jeu continue à plat.
 */
export function GrandHuit({
  vue,
  noms,
  vu,
  agir,
  decalage,
  calme,
  surPanne,
  surPhoto,
}: {
  vue: VueFile;
  noms: Record<string, string>;
  vu: boolean;
  agir: Agir;
  decalage: Decalage;
  calme: boolean;
  surPanne: () => void;
  surPhoto: (image: string) => void;
}) {
  const hote = useRef<HTMLDivElement>(null);
  const partie = useRef<PartieGrandHuit | null>(null);
  const suivre = useEffectEvent(() => partie.current?.suivre({ vue, noms, vu }));
  const bouger = useEffectEvent((sens: -1 | 1) => void agir({ type: "bouger", sens }));
  const [neuve, relancer] = useRelance(surPanne);
  const panne = useEffectEvent(relancer);
  const photo = useEffectEvent(surPhoto);

  useEffect(() => {
    const el = hote.current;
    const racine = el?.parentElement;
    if (!el || !racine) return;
    let parti = false;
    import("./grandhuit/partie")
      .then(({ creerPartie }) => {
        if (parti) return;
        partie.current = creerPartie(el, racine, {
          calme,
          heure: () => Date.now() + decalage.current,
          bouger: (sens) => bouger(sens),
          surPanne: (perdue) => panne(perdue),
          surPhoto: (image) => photo(image),
        });
        if (partie.current) suivre();
        else panne();
      })
      .catch(() => !parti && panne());
    return () => {
      parti = true;
      partie.current?.arreter();
      partie.current = null;
    };
  }, [calme, decalage, neuve]);

  useEffect(() => suivre(), [vue, noms, vu]);

  return <div ref={hote} className="lf-decor" aria-hidden="true" />;
}
