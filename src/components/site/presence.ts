"use client";

import { useCallback, useSyncExternalStore } from "react";
import { jeuSeulDe, type Presence } from "@/lib/presence";

/**
 * Le seul lecteur de GET /api/presence pour toute la page : qui est en ligne, les parties en cours, les défis reçus. Lire, c'est aussi
 * se signaler. Il tourne tant qu'un écran s'en sert, au rythme du plus pressé, et s'arrête quand l'onglet est caché.
 * Membres connectés seulement : ne pas l'appeler pour un visiteur.
 */
const RYTHME_MS = 20_000;
/** Deux écrans qui arrivent ensemble ne font qu'une lecture. */
const ENSEMBLE_MS = 1_000;

let etat: Presence | null = null;
let luLe = -1e9;
let jeuLu: string | null = null;
let minuterie: ReturnType<typeof setTimeout> | undefined;
const abonnes = new Map<() => void, number>();

async function lire() {
  if (!document.hidden) {
    luLe = performance.now();
    jeuLu = jeuSeulDe(location.pathname);
    try {
      const p = (await (await fetch(`/api/presence${jeuLu ? `?jeu=${jeuLu}` : ""}`, { cache: "no-store" })).json()) as Presence;
      if (Array.isArray(p.defis)) {
        etat = p;
        for (const dire of abonnes.keys()) dire();
      }
    } catch {
      /* réseau coupé : on garde ce qu'on sait, on réessaiera */
    }
  }
  programmer();
}

function programmer() {
  clearTimeout(minuterie);
  if (abonnes.size) minuterie = setTimeout(lire, Math.max(0, luLe + Math.min(...abonnes.values()) - performance.now()) || RYTHME_MS);
}

const retour = () => !document.hidden && void lire();

function suivre(dire: () => void, rythme: number) {
  if (!abonnes.size) document.addEventListener("visibilitychange", retour);
  abonnes.set(dire, rythme);
  if (performance.now() - luLe > ENSEMBLE_MS || jeuLu !== jeuSeulDe(location.pathname)) void lire();
  else programmer();
  return () => {
    abonnes.delete(dire);
    if (abonnes.size) return;
    clearTimeout(minuterie);
    document.removeEventListener("visibilitychange", retour);
  };
}

/** Ce qu'on sait maintenant ; null avant la première réponse. `rythme` : au plus tard toutes les … ms. */
export function usePresence(rythme = RYTHME_MS): Presence | null {
  return useSyncExternalStore(
    useCallback((dire) => suivre(dire, rythme), [rythme]),
    () => etat,
    () => null,
  );
}

/** Relire tout de suite : ce qu'on a le droit de voir vient de changer (« Visible en ligne »). */
export function relirePresence() {
  if (abonnes.size) void lire();
}

/** Dans une page sans en-tête (les jeux en plein écran) : rester en ligne, et dire quel jeu on a ouvert. */
export function EnLigne() {
  usePresence();
  return null;
}
