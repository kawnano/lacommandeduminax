"use client";

import { useEffect, useRef, useState } from "react";
import { toileRendue } from "@/components/jeux/toile-rendue";
import { Sonnette } from "@/components/ui/Icone";
import bande from "./bande.json";
import { habitDeSaison, suivrePeriode } from "./periode";
import { rythme3d } from "./rythme3d";
import type { Scene, Tete } from "./tetes3d";

const DEMI_TOUR = 2800; // durée, en ms, pour passer d'un visage au suivant
const DE_FACE = 1200; // la première tête reste de face : la suivante ne se charge qu'ensuite, sans alourdir l'arrivée
const { ids, version } = bande;
const RELANCES = [400, 1500, 5000, 15000, 60000]; // attente, en ms, avant de redessiner une tête perdue (1re fois, 2e…)

/**
 * Le logo : une tête de la bande qui tourne comme une planète, la suivante arrive par derrière.
 * Ce sont les vrais modèles 3D des figurines, dessinés en direct : nets à toutes les tailles.
 * L'icône de l'onglet suit, un visage à la fois (Safari garde l'icône fixe).
 * La page arrive avec la sonnette, sans image : le moteur et les têtes ne se chargent qu'une fois la page finie,
 * une par une, la suivante pendant que la précédente tourne. Sans 3D sur l'appareil, la sonnette reste.
 * À Noël, les têtes portent le bonnet (modèles <id>-noel.tete) ; si on coupe le décor, le logo repart sans.
 */
export function LogoBande({ className }: { className?: string }) {
  const toile = useRef<HTMLCanvasElement>(null);
  const [pageFinie, setPageFinie] = useState(false);
  const [essai, setEssai] = useState(0);
  const pertes = useRef(0); // pertes de suite, remises à zéro quand une tête a tenu un moment

  // Le logo passe après la page : rien n'est demandé ni dessiné tant qu'elle n'a pas fini de charger.
  useEffect(() => {
    let attente = 0;
    const demarrer = () => {
      attente = window.setTimeout(() => setPageFinie(true), 300);
    };
    if (document.readyState === "complete") demarrer();
    else window.addEventListener("load", demarrer, { once: true });
    return () => {
      clearTimeout(attente);
      window.removeEventListener("load", demarrer);
    };
  }, []);

  useEffect(() => {
    const c = toile.current;
    if (!c) return;
    // Page retrouvée (Next la gardait, cachée) : sa toile a été rendue, il en faut une neuve tout de suite.
    if (toileRendue(c)) return setEssai((n) => n + 1);
    const calme = matchMedia("(prefers-reduced-motion: reduce)");
    const arret = new AbortController();
    const tetes = new Map<number, Tete | null>(); // null : demandée, pas encore arrivée
    let scene: Scene | null = null;
    let personne = 0;
    let avance = 0; // de 0 à 1 dans le demi-tour en cours
    let avant = 0;
    let montree = 0; // heure à laquelle la première tête est apparue
    let boucle = 0;
    let dernier = ""; // ce qui est à l'écran : rien à redessiner tant que rien ne bouge
    // Sur un appareil qui peine, le tour se dessine moins souvent (rythme3d.ts) : il garde sa vitesse, la page garde la main.
    const rythme = rythme3d();
    const habit = habitDeSaison();
    const sansHabit = new Set<number>(); // têtes sans version de saison : celle de tous les jours

    /** La tête si elle est arrivée ; sinon la demande (une nouvelle fois après un échec). */
    function prete(i: number): Tete | null {
      const n = i % ids.length;
      const t = tetes.get(n);
      if (t !== undefined || !scene) return t ?? null;
      tetes.set(n, null);
      scene.charger(`/bande/${ids[n]}${sansHabit.has(n) ? "" : habit}.tete?v=${version}`, arret.signal).then(
        (tete) => {
          tetes.set(n, tete);
          if (calme.matches) lancer();
        },
        () => {
          if (habit && !sansHabit.has(n)) {
            sansHabit.add(n);
            tetes.delete(n);
          } else window.setTimeout(() => tetes.delete(n), 5000);
        },
      );
      return null;
    }

    function poser(tete: Tete, suivante: Tete | null, t: number) {
      if (scene!.perdue()) return perdue();
      const cle = `${c!.clientWidth}:${personne}:${avance}:${suivante ? 1 : 0}`;
      if (cle === dernier) return;
      dernier = cle;
      rythme.dessine(t);
      // Lent de face, vif de profil : on a le temps de reconnaître chacun.
      const angle = Math.PI * (avance - (0.45 * Math.sin(2 * Math.PI * avance)) / (2 * Math.PI));
      scene!.effacer(Math.round(c!.clientWidth * Math.min(devicePixelRatio || 1, 3)));
      scene!.dessiner(tete, -angle, taille(Math.PI - angle));
      if (suivante) scene!.dessiner(suivante, Math.PI - angle, taille(angle));
      c!.dataset.pret = "";
    }

    function image(t: number) {
      // Perdue sans prévenir (cela arrive avec Safari) : même chose que l'évènement.
      if (scene?.perdue()) return perdue();
      boucle = requestAnimationFrame(image);
      rythme.image(t);
      const ecart = Math.min(t - avant, 100);
      avant = t;
      const tete = prete(personne);
      if (!tete) return;
      montree ||= t;
      if (t - montree > 30000) pertes.current = 0;
      // Tant que la suivante n'est pas là, on attend de face.
      const suivante = t - montree < DE_FACE ? null : prete(personne + 1);
      if (suivante) avance += ecart / DEMI_TOUR;
      if (avance < 1) {
        // Derrière un jeu en plein écran (navigation.css), personne ne le voit : seule l'icône de l'onglet change encore, une fois par tour.
        const cache = c!.dataset.pret !== undefined && c!.checkVisibility?.({ visibilityProperty: true }) === false;
        if (!cache && rythme.respirer(t)) poser(tete, suivante, t);
        return;
      }
      avance = 0;
      personne = (personne + 1) % ids.length;
      poser(suivante!, null, t);
      iconeOnglet(c!);
    }

    function lancer() {
      cancelAnimationFrame(boucle);
      if (!calme.matches) {
        boucle = requestAnimationFrame(image);
        return;
      }
      // Mouvements réduits : une tête, de face, qui ne bouge pas.
      avance = 0;
      const tete = prete(personne);
      dernier = "";
      if (tete) poser(tete, null, performance.now());
    }

    // Safari et les téléphones reprennent parfois la carte graphique (trop de 3D ouvertes, onglet mis de côté) :
    // la toile devient vide. La sonnette revient tout de suite, puis on repart sur une toile neuve, de plus en plus tard.
    let relance = 0;
    function perdue(e?: Event) {
      e?.preventDefault();
      if (arret.signal.aborted) return;
      arret.abort();
      cancelAnimationFrame(boucle);
      delete c!.dataset.pret;
      const attente = RELANCES[Math.min(pertes.current++, RELANCES.length - 1)];
      relance = window.setTimeout(() => setEssai((n) => n + 1), attente);
    }
    c.addEventListener("webglcontextlost", perdue);

    void import("./tetes3d").then(({ creerScene }) => {
      if (arret.signal.aborted) return;
      scene = creerScene(c);
      if (scene) lancer();
      // Pas de toile 3D alors que l'appareil sait en faire : le navigateur en a déjà trop d'ouvertes, on réessaie plus tard.
      else if (typeof WebGL2RenderingContext !== "undefined") perdue();
    }, () => {});
    calme.addEventListener("change", lancer);
    return () => {
      arret.abort();
      cancelAnimationFrame(boucle);
      clearTimeout(relance);
      c.removeEventListener("webglcontextlost", perdue);
      calme.removeEventListener("change", lancer);
      scene?.fermer();
    };
  }, [pageFinie, essai]);

  // Revenu sur l'onglet ou sur la page : si la tête s'était perdue, on la relance sans attendre.
  useEffect(() => {
    if (!pageFinie) return;
    function retour() {
      if (document.visibilityState !== "visible") return;
      const c = toile.current;
      if (c && !c.dataset.pret) setEssai((n) => n + 1);
    }
    document.addEventListener("visibilitychange", retour);
    window.addEventListener("pageshow", retour);
    const arreter = suivrePeriode(() => setEssai((n) => n + 1));
    return () => {
      arreter();
      document.removeEventListener("visibilitychange", retour);
      window.removeEventListener("pageshow", retour);
    };
  }, [pageFinie]);

  return (
    <span className={`logo-bande ${className ?? ""}`} aria-hidden="true">
      <Sonnette />
      {pageFinie && <canvas key={essai} ref={toile} />}
    </span>
  );
}

/** Le visage de derrière reste caché par celui de devant : il grandit en arrivant sur le côté. */
function taille(reste: number): number {
  const t = Math.min(1, reste / 1.25);
  return 0.55 + 0.45 * t * t * (3 - 2 * t);
}

/** Met le visage, vu de face, dans l'icône de l'onglet. */
function iconeOnglet(toile: HTMLCanvasElement) {
  const lien = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
  if (!lien) return;
  const c = document.createElement("canvas");
  c.width = c.height = 64;
  const bord = toile.width * 0.14;
  c.getContext("2d")?.drawImage(toile, bord, bord, toile.width - 2 * bord, toile.width - 2 * bord, 0, 0, 64, 64);
  lien.type = "image/png";
  lien.removeAttribute("sizes");
  lien.href = c.toDataURL("image/png");
}
