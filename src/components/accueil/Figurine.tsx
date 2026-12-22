"use client";

import { useEffect, useRef, useState } from "react";
import type { Scene, Tete } from "@/components/site/tetes3d";
import corps from "./corps.json";
import phrases from "./phrases.json";
import { habitDeSaison } from "@/components/site/periode";
import { rythme3d } from "@/components/site/rythme3d";
import type { Jeu, NomExpression } from "@/lib/expressions";
import { imageBande } from "@/lib/figurines";

/** Une phrase culte, le membre qui la dit (id de la bande) et la tête qu'il fait en la disant. La liste est dans `phrases.json`. */
type Replique = { membre: string; phrase: string; expression: NomExpression };
const REPLIQUES = phrases as Replique[];

/** Cadrage d'une figurine entière, debout, dans une toile en portrait (3 de large pour 4 de haut). */
const CADRE = { hauteur: 0.02, zoom: 4.85 };
const FACE = 0.3; // rad : de trois quarts, tournée vers le texte de l'affiche
const BALANCE = 0.09; // rad : elle bouge à peine, comme si elle respirait (le PO, 17/12 : « bougent trop »)
const PERIODE = 9000; // ms pour un aller-retour
const PAR_LETTRE = 75; // ms : la bouche bouge le temps de dire la phrase
const TIENT = 3200; // ms : puis son visage revient au repos

/**
 * Sur le côté de l'affiche, un membre de la bande en vrai modèle 3D, dessiné en direct, qui lâche sa phrase.
 * Un toucher passe à la réplique suivante. Le modèle ne se charge qu'une fois la page affichée.
 * Elle bouge à peine, mais son visage vit : elle cligne des yeux, suit le pointeur du regard et dit vraiment sa phrase. Sans 3D sur l'appareil : la photo de la figurine. Mouvements réduits : immobile.
 */
export function Figurine() {
  const toile = useRef<HTMLCanvasElement>(null);
  // Une seule scène 3D pour toute la vie de la toile, gardée quand Next cache la page puis la remontre (retour sur l'accueil) :
  // la fermer au départ rendait la toile inutilisable au retour, et l'accueil montrait la photo de secours, floue et coupée.
  const scene3d = useRef<{ toile: HTMLCanvasElement; scene: Scene; modeles: Map<string, Tete> } | null>(null);
  const [rang, setRang] = useState<number | null>(null);
  const [prete, setPrete] = useState(false);
  const [sans3d, setSans3d] = useState(false);
  const [parle, setParle] = useState(0);
  // Une toile dont le navigateur a repris la 3D (trop de toiles ouvertes) est remplacée par une neuve.
  const [toileNeuve, setToileNeuve] = useState(0);
  const essais = useRef(0);

  // Au hasard à chaque visite, une fois la page chargée.
  useEffect(() => {
    let attente = 0;
    const partir = () => {
      attente = window.setTimeout(() => setRang(Math.floor(Math.random() * REPLIQUES.length)), 150);
    };
    if (document.readyState === "complete") partir();
    else window.addEventListener("load", partir, { once: true });
    return () => {
      clearTimeout(attente);
      window.removeEventListener("load", partir);
    };
  }, []);

  const replique = rang === null ? null : REPLIQUES[rang];

  useEffect(() => {
    const c = toile.current;
    if (!c || !replique || sans3d) return;
    const calme = matchMedia("(prefers-reduced-motion: reduce)");
    const arret = new AbortController();
    let scene: Scene | null = scene3d.current?.toile === c ? scene3d.current.scene : null;
    let modele: Tete | null = null;
    let visage: { jeu: Jeu; traits: (t: number) => Float32Array } | null = null;
    let boucle = 0;
    let debut = 0;

    // La taille de la toile vient de sa boîte à l'écran, relue à chaque dessin : si la page bouge encore (police qui arrive,
    // fenêtre redimensionnée), le modèle reste entier et net. Une boîte pas encore posée ne se dessine pas.
    let derniere = 0;
    function dessiner(t: number): boolean {
      if (!scene || !modele || !c) return false;
      const boite = c.getBoundingClientRect();
      if (boite.width < 40) return false;
      const largeur = Math.round(boite.width * Math.min(devicePixelRatio || 1, 2));
      const hauteur = Math.round((largeur * 4) / 3);
      debut ||= t;
      derniere = t;
      const angle = calme.matches ? FACE : FACE + BALANCE * Math.sin(((t - debut) / PERIODE) * 2 * Math.PI);
      scene.effacer(largeur, hauteur);
      scene.dessiner(modele, -angle + (visage?.jeu.secousse(t).tourne ?? 0), 1, visage?.traits(t));
      return true;
    }
    // Sur un appareil qui peine, la respiration se redessine moins souvent (rythme3d.ts).
    const rythme = rythme3d();
    function image(t: number) {
      rythme.image(t);
      if (rythme.respirer(t) && dessiner(t)) rythme.dessine(t);
      if (!calme.matches) boucle = requestAnimationFrame(image);
    }
    function lancer() {
      cancelAnimationFrame(boucle);
      boucle = requestAnimationFrame(image);
    }
    // Mouvements réduits : une seule image, redessinée seulement quand la boîte change de taille.
    const taille = new ResizeObserver(() => {
      if (calme.matches) dessiner(derniere || performance.now());
    });
    taille.observe(c);
    // Ses yeux suivent le pointeur.
    function regarder(e: PointerEvent) {
      const b = c!.getBoundingClientRect();
      visage?.jeu.regarder((e.clientX - b.left - b.width / 2) / 260, (b.top + b.height * 0.35 - e.clientY) / 260);
    }
    if (!calme.matches) window.addEventListener("pointermove", regarder, { passive: true });

    // Un raté passager (le navigateur reprend la 3D d'une page cachée, un modèle qui n'arrive pas) : on repart sur une toile neuve,
    // deux fois au plus. La photo de secours ne sert qu'aux appareils vraiment sans 3D.
    let relance = 0;
    function rate() {
      if (arret.signal.aborted) return;
      scene3d.current = null;
      if (essais.current++ < 2) relance = window.setTimeout(() => setToileNeuve((n) => n + 1), 400);
      else setSans3d(true);
    }
    function perdue(e: Event) {
      e.preventDefault();
      rate();
    }
    c.addEventListener("webglcontextlost", perdue);

    setPrete(false);
    void import("@/components/figurines/vivante").then(async ({ creerScene, creerJeu, VISAGES }) => {
      if (arret.signal.aborted) return;
      if (scene?.perdue()) return rate();
      if (!scene) {
        scene = creerScene(c, CADRE);
        if (!scene) return typeof WebGL2RenderingContext === "undefined" ? setSans3d(true) : rate();
        scene3d.current = { toile: c, scene, modeles: new Map() };
      }
      const modeles = scene3d.current!.modeles;
      const sien = VISAGES[replique.membre];
      try {
        const charger = (habit: string) => scene!.charger(`/bande/visages/${replique.membre}${habit}.corps?v=${corps.version}`, arret.signal, sien);
        // Sans version de saison (une figurine pas encore habillée), celle de tous les jours.
        const habit = habitDeSaison();
        const m: Tete = modeles.get(replique.membre) ?? (await charger(habit).catch((e: unknown) => (habit && !arret.signal.aborted ? charger("") : Promise.reject(e))));
        modele = m;
        modeles.set(replique.membre, m);
      } catch {
        return rate();
      }
      await new Promise((ok) => setTimeout(ok, 0)); // le premier dessin, dans un temps à part
      if (arret.signal.aborted) return;
      essais.current = 0;
      const jeu = creerJeu({ graine: replique.membre.length, calme: calme.matches });
      visage = { jeu, traits: (t) => jeu.traits(sien, t) };
      const t = performance.now();
      jeu.jouer(replique.expression, t, { duree: calme.matches ? 0 : TIENT });
      jeu.parler(replique.phrase.length * PAR_LETTRE, t);
      setPrete(true);
      lancer();
    }, rate);
    calme.addEventListener("change", lancer);
    return () => {
      arret.abort();
      cancelAnimationFrame(boucle);
      calme.removeEventListener("change", lancer);
      taille.disconnect();
      window.removeEventListener("pointermove", regarder);
      clearTimeout(relance);
      c.removeEventListener("webglcontextlost", perdue);
    };
  }, [replique, sans3d, toileNeuve]);

  function suivante() {
    if (rang === null) return;
    setParle((p) => p + 1);
    if (REPLIQUES.length > 1) setRang((rang + 1) % REPLIQUES.length);
  }

  return (
    <div className={`perso${prete || sans3d ? " prete" : ""}`}>
      <button type="button" className="perso-bouton" onClick={suivante} aria-label="Une autre phrase">
        {sans3d && replique ? (
          // eslint-disable-next-line @next/next/no-img-element -- photo de la figurine, quand l'appareil n'a pas la 3D
          <img src={imageBande(`/bande/figurines/${replique.membre}.webp`)} alt="" width={176} height={176} />
        ) : (
          <canvas key={toileNeuve} ref={toile} aria-hidden="true" />
        )}
      </button>
      <p className="phrase" aria-live="polite">
        {replique && (prete || sans3d) ? <span key={`${rang}-${parle}`}>{replique.phrase}</span> : null}
      </p>
    </div>
  );
}
