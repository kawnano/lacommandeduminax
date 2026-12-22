"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Next garde la page quittée dans le document, cachée (display: none). Une feuille (<dialog> ouverte en modale) restée
 * ouverte sur cette page continuerait de bloquer tout le reste du site : on la ferme à chaque changement de page.
 * Ne dessine rien.
 */
export function FermerFeuillesCachees() {
  const chemin = usePathname();
  useEffect(() => {
    for (const d of document.querySelectorAll<HTMLDialogElement>("dialog[open]")) {
      if (d.closest('[style*="display: none"]')) d.close();
    }
  }, [chemin]);
  return null;
}
