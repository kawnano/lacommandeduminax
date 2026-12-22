"use client";

import { useSyncExternalStore } from "react";

const REQUETE = "(prefers-reduced-motion: reduce)";

function abonner(prevenir: () => void) {
  const m = matchMedia(REQUETE);
  m.addEventListener("change", prevenir);
  return () => m.removeEventListener("change", prevenir);
}

/** La personne a demandé moins de mouvements sur son appareil. Suivi en direct ; faux pendant le rendu sur le serveur. */
export const useMouvementsReduits = () =>
  useSyncExternalStore(
    abonner,
    () => matchMedia(REQUETE).matches,
    () => false,
  );
