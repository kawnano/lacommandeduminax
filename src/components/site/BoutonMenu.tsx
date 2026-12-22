"use client";

import { useSyncExternalStore } from "react";
import { Icone } from "@/components/ui/Icone";
import { menuReplie, replierMenu, suivreMenu } from "./menu";

/** Replier ou déplier la colonne de gauche. Sur ordinateur seulement (navigation.css) : au téléphone, le menu est en bas. */
export function BoutonMenu() {
  const replie = useSyncExternalStore(suivreMenu, menuReplie, () => false);
  const nom = replie ? "Déplier le menu" : "Replier le menu";
  return (
    <button type="button" className="bouton-menu" aria-label={nom} aria-expanded={!replie} title={nom} onClick={() => replierMenu(!replie)}>
      <span>
        <Icone nom="gauche" />
      </span>
    </button>
  );
}
