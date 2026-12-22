"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { suivrePeriode } from "@/components/site/periode";
import { ambiancePour } from "./ambiances";
import { jouerEffet, type Effet } from "./effets";
import { attenuer, deverrouiller } from "./moteur";
import { choisirAmbiance } from "./musique";

const CLIQUABLE = 'button, a[href], summary, [role="radio"], [role="switch"], [role="tab"], [role="option"], input[type="checkbox"], input[type="radio"]';

/** Le son de chaque geste : `data-son` sur l'élément (ou autour) le choisit ; « aucun » le coupe. */
function effetDuClic(cible: EventTarget | null): Effet | null {
  if (!(cible instanceof Element)) return null;
  const el = cible.closest(CLIQUABLE);
  if (!el || el.matches(":disabled, [aria-disabled=true]")) return null;
  const choisi = el.closest<HTMLElement>("[data-son]")?.dataset.son;
  if (choisi) return choisi === "aucun" ? null : (choisi as Effet);
  // Le bouton rouge, c'est la sonnette du comptoir.
  if (el.matches(".bouton:not(.second, .texte)")) return "sonnette";
  return "toucher";
}

/**
 * Le son du site, posé une fois pour toutes les pages : il s'ouvre au premier geste, choisit
 * l'ambiance de la page, fait sonner les boutons et prévient d'une erreur.
 */
export function Son() {
  const chemin = usePathname();

  useEffect(() => {
    choisirAmbiance(ambiancePour(chemin));
    // Le décor de saison coupé ou remis (Réglages) : la musique du comptoir suit.
    return suivrePeriode(() => choisirAmbiance(ambiancePour(chemin)));
  }, [chemin]);

  useEffect(() => {
    const geste = () => deverrouiller();
    const clic = (e: MouseEvent) => {
      const effet = effetDuClic(e.target);
      if (effet) jouerEffet(effet);
    };
    // Un message d'erreur qui s'écrit (role="alert" des formulaires et des jeux) : un petit son grave.
    let dernier = 0;
    const veille = new MutationObserver((changements) => {
      const alerte = changements.some((m) => {
        const el = m.target instanceof Element ? m.target : m.target.parentElement;
        const zone = el?.closest('[role="alert"]') ?? (m.addedNodes[0] instanceof Element ? m.addedNodes[0].closest('[role="alert"]') ?? m.addedNodes[0].querySelector('[role="alert"]') : null);
        return !!zone?.textContent?.trim();
      });
      if (alerte && Date.now() - dernier > 600) {
        dernier = Date.now();
        jouerEffet("erreur");
      }
    });
    veille.observe(document.body, { childList: true, subtree: true, characterData: true });
    // Une vidéo ou un son de la page qui joue : la musique se fait toute petite.
    const media = () => attenuer("page", [...document.querySelectorAll<HTMLMediaElement>("video, audio")].some((m) => !m.paused && !m.muted && !m.ended));
    document.addEventListener("play", media, true);
    document.addEventListener("pause", media, true);
    document.addEventListener("ended", media, true);
    document.addEventListener("pointerdown", geste, true);
    document.addEventListener("keydown", geste, true);
    document.addEventListener("click", clic, true);
    return () => {
      veille.disconnect();
      document.removeEventListener("play", media, true);
      document.removeEventListener("pause", media, true);
      document.removeEventListener("ended", media, true);
      document.removeEventListener("pointerdown", geste, true);
      document.removeEventListener("keydown", geste, true);
      document.removeEventListener("click", clic, true);
    };
  }, []);

  return null;
}
