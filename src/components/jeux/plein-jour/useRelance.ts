"use client";

import { useEffect, useRef, useState } from "react";

/** Une toile qui a tenu tout ce temps marchait bien : si la carte graphique est reprise ensuite, les essais repartent de zéro. */
const TENUE_MS = 10_000;
const ATTENTE_MS = 400;
const ESSAIS = 2;

/**
 * Le téléphone reprend parfois la carte graphique (application quittée un moment, mémoire courte) : la toile est vide pour de bon.
 * Plutôt que de finir la visite avec le dessin à plat, on remonte la scène sur une toile neuve, deux fois de suite au plus.
 * Rend le numéro de la toile, à mettre dans les dépendances de l'effet qui la monte, et ce que cet effet appelle dans son `surPanne`
 * (toile.ts), par un `useEffectEvent`. `aPlat` : la 3D ne reviendra pas.
 */
export function useRelance(aPlat: () => void): [number, (perdue?: boolean) => void] {
  const [neuve, setNeuve] = useState(0);
  const suite = useRef({ montee: 0, pertes: 0 });
  const attente = useRef(0);
  useEffect(() => {
    suite.current.montee = performance.now();
    return () => clearTimeout(attente.current);
  }, [neuve]);
  function enPanne(perdue?: boolean) {
    const s = suite.current;
    if (performance.now() - s.montee > TENUE_MS) s.pertes = 0;
    if (!perdue || s.pertes++ >= ESSAIS) return aPlat();
    attente.current = window.setTimeout(() => setNeuve((n) => n + 1), ATTENTE_MS);
  }
  return [neuve, enPanne];
}
