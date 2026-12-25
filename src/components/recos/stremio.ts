"use client";

import { useSyncExternalStore } from "react";
import type { Stremio } from "@/lib/recos";

const CLE = "minax:stremio";
const abonnes = new Set<() => void>();
let choisi: Stremio | null = null; // si l'appareil refuse de retenir, le choix vaut pour la visite

function lire(): Stremio | null {
  if (choisi) return choisi;
  try {
    const garde = localStorage.getItem(CLE);
    if (garde === "appli" || garde === "web") return garde;
  } catch {}
  // Sur iPhone, l'appli n'est pas dans l'App Store : on va droit à la version web, et « Mes applis » permet d'en changer.
  return /iPhone|iPod/.test(navigator.userAgent) ? "web" : null;
}

export function choisirStremio(s: Stremio) {
  choisi = s;
  try {
    localStorage.setItem(CLE, s);
  } catch {}
  for (const f of abonnes) f();
}

function suivre(f: () => void) {
  abonnes.add(f);
  return () => void abonnes.delete(f);
}

/** Où l'on regarde sur cet appareil, ou null tant qu'on n'a pas choisi. */
export const useStremio = () => useSyncExternalStore(suivre, lire, () => null);

/** Après un lien vers l'appli : prévient si rien ne s'est ouvert (la page est restée devant). */
export function siRienNeSOuvre(prevenir: () => void) {
  const fini = () => {
    clearTimeout(t);
    window.removeEventListener("blur", fini);
    document.removeEventListener("visibilitychange", fini);
  };
  const t = setTimeout(() => {
    fini();
    prevenir();
  }, 2500);
  window.addEventListener("blur", fini);
  document.addEventListener("visibilitychange", fini);
}
