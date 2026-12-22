"use client";

import { useEffect } from "react";
import { habitDeSaison, suivrePeriode } from "./periode";

// Le Père Noël de La lucarne (pere-noel-<taille>.webp) porte déjà son bonnet : on ne le touche pas.
const PORTRAIT = /(\/bande\/portraits\/(?!pere-noel-)[a-z0-9]+?)(?:-noel)?-(128|256|512)\.webp/g;

/**
 * À Noël, les têtes des comptes portent le bonnet (le PO, 18/12) : partout où un portrait de figurine s'affiche
 * (public/bande/portraits/<id>-<taille>.webp), on prend sa version de saison (<id>-noel-<taille>.webp).
 * Le changement se fait dès que React a pris l'image en main (avant, React verrait une adresse qui n'est pas
 * la sienne), le plus tôt possible pour que le bonnet arrive avec la page, puis au fil des images ajoutées : les pages, le serveur
 * et le cache n'ont pas à connaître la date. Rien ne change hors période ou si le décor est coupé.
 */
export function HabitsDeSaison() {
  useEffect(() => {
    let habit = habitDeSaison();

    // Une image pas encore reprise par React (morceau de page qui arrive) : on y revient un peu plus tard.
    const enAttente = new Set<HTMLImageElement>();
    let relance = 0;
    let essais = 0;
    const reprendre = () => {
      relance = 0;
      const liste = [...enAttente];
      enAttente.clear();
      essais++;
      liste.forEach(habiller);
    };
    const habiller = (img: HTMLImageElement) => {
      if (habit && img.dataset.sansHabit !== undefined) return;
      if (essais < 100 && !Object.keys(img).some((k) => k.startsWith("__reactFiber"))) {
        enAttente.add(img);
        relance ||= window.setTimeout(reprendre, 100);
        return;
      }
      for (const attr of ["src", "srcset"] as const) {
        const v = img.getAttribute(attr);
        if (!v || !v.includes("/bande/portraits/")) continue;
        const neuf = v.replace(PORTRAIT, `$1${habit}-$2.webp`);
        if (neuf !== v) img.setAttribute(attr, neuf);
      }
    };
    const tout = (racine: ParentNode) => racine.querySelectorAll<HTMLImageElement>('img[src*="/bande/portraits/"]').forEach(habiller);

    const veille = new MutationObserver((changements) => {
      for (const c of changements) {
        if (c.type === "attributes") habiller(c.target as HTMLImageElement);
        else
          for (const n of c.addedNodes) {
            if (n instanceof HTMLImageElement) habiller(n);
            else if (n instanceof Element) tout(n);
          }
      }
    });
    const mettre = () => {
      veille.disconnect();
      // Sans décor aussi : des portraits de saison sont peut-être déjà là (changés ici avant que le décor ne soit coupé,
      // ou choisis par le serveur, comme la tête du Contrat), on les rend.
      tout(document);
      if (habit) veille.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["src", "srcset"] });
    };
    // Un portrait de saison qui manque (une nouvelle figurine pas encore habillée) : on garde celui de tous les jours.
    const rate = (e: Event) => {
      const img = e.target;
      if (!(img instanceof HTMLImageElement) || !/\/bande\/portraits\/[a-z0-9]+-noel-/.test(img.src)) return;
      img.dataset.sansHabit = "";
      for (const attr of ["src", "srcset"] as const) {
        const v = img.getAttribute(attr);
        if (v) img.setAttribute(attr, v.replace(PORTRAIT, "$1-$2.webp"));
      }
    };
    document.addEventListener("error", rate, true);
    mettre();
    const arreter = suivrePeriode(() => {
      habit = habitDeSaison();
      mettre();
    });
    return () => {
      document.removeEventListener("error", rate, true);
      clearTimeout(relance);
      arreter();
      veille.disconnect();
    };
  }, []);
  return null;
}
