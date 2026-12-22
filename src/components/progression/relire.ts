"use client";

import { usePathname } from "next/navigation";
import { useEffect, useEffectEvent, useRef } from "react";

/** Pas pendant un jeu ni un salon : l'annonce d'un gain attend que l'on en sorte. */
const enJeu = (chemin: string) => /^\/(jouer|jeux\/(?!classements))/.test(chemin);

/** Relit la commande du jour à chaque changement de page hors des jeux, et au retour sur l'onglet. Rend vrai pendant un jeu. */
export function useRelecture<T>(poser: (lue: T) => void): boolean {
  const chemin = usePathname();
  const jeu = enJeu(chemin);
  const premiere = useRef(true);
  const recevoir = useEffectEvent(poser);

  useEffect(() => {
    if (jeu) return;
    let vivant = true;
    const lire = async () => {
      if (document.hidden) return;
      try {
        const r = await fetch("/api/progression", { cache: "no-store" });
        const lue = r.ok ? ((await r.json()) as T | null) : null;
        if (vivant && lue) recevoir(lue);
      } catch {
        /* réseau coupé : on relira à la prochaine page */
      }
    };
    // La première page arrive avec sa commande.
    if (premiere.current) premiere.current = false;
    else void lire();
    document.addEventListener("visibilitychange", lire);
    return () => {
      vivant = false;
      document.removeEventListener("visibilitychange", lire);
    };
  }, [chemin, jeu]);

  return jeu;
}
