"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { A_CHOISIR, FIGURINE_BASE, imageBande, portraitFigurine } from "@/lib/figurines";
import { surnomDe } from "@/lib/bande";
import { Icone } from "@/components/ui/Icone";

/** Toutes les figurines qu'on peut prendre : la neutre d'abord, puis celles du groupe et les spéciales. Plusieurs comptes peuvent avoir la même. */
const TOUTES = A_CHOISIR;
const nomFigurine = (f: string) => (f === FIGURINE_BASE ? "Figurine neutre" : surnomDe(f));

const entiere = (f: string) => imageBande(`/bande/entiere/${f}.webp`);
const imagesDuTour = (f: string) => imageBande(`/bande/tours/${f}.webp`);
/** Le tour sur elle-même : 12 vues (6 × 2 dans l'image), en un peu plus d'une demi-seconde. */
const VUES = 12;
const DUREE_TOUR = 620;
/** Au-delà, on n'attend plus les vues du tour : la figurine saute seulement. */
const ATTENTE_MAX = 450;
const mouvementsReduits = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Les vues du tour déjà chargées (ou en cours), pour toute la page. */
const tours = new Map<string, Promise<boolean>>();
function chargerTour(f: string): Promise<boolean> {
  if (f === FIGURINE_BASE) return Promise.resolve(false);
  let p = tours.get(f);
  if (!p) {
    p = new Promise((ok) => {
      const image = new Image();
      image.onload = () => ok(true);
      image.onerror = () => ok(false);
      image.src = imagesDuTour(f);
    });
    tours.set(f, p);
  }
  return p;
}
const avant = (p: Promise<boolean>, ms: number) => Promise.race([p, new Promise<boolean>((ok) => setTimeout(() => ok(false), ms))]);

/** Faire rejouer une animation CSS déjà posée sur un élément. */
function rejouer(el: HTMLElement | null, classe: string) {
  if (!el || mouvementsReduits()) return;
  el.classList.remove(classe);
  void el.offsetWidth;
  el.classList.add(classe);
}

/**
 * La figurine en entier, posée sur le comptoir, avec le ticket où s'écrit le pseudo (docs/design/inscription/).
 * On la change par les flèches, en la faisant glisser, ou par le rail des têtes. Elle saute et fait un tour.
 * `secoue` : un nombre qui change à chaque erreur de pseudo, le ticket se secoue. `servi` : le compte est créé.
 */
export function SceneFigurine({
  choisie,
  onChoisir,
  pseudo,
  secoue = 0,
  servi = false,
  desactive = false,
}: {
  choisie: string;
  onChoisir: (figurine: string) => void;
  pseudo: string;
  secoue?: number;
  servi?: boolean;
  desactive?: boolean;
}) {
  const index = Math.max(0, TOUTES.indexOf(choisie));
  const [vue, setVue] = useState<{ f: string; k: number } | null>(null);
  const figure = useRef<HTMLDivElement>(null);
  const ticket = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const anim = useRef(0);
  const depart = useRef<number | null>(null);
  const touche = useRef(false);

  async function tourner(f: string) {
    if (mouvementsReduits()) return;
    rejouer(figure.current, "saute");
    if (!(await avant(chargerTour(f), ATTENTE_MAX))) return;
    cancelAnimationFrame(anim.current);
    const debut = performance.now();
    const pas = (t: number) => {
      if (t - debut >= DUREE_TOUR) return setVue(null);
      setVue({ f, k: Math.min(VUES - 1, Math.floor(((t - debut) / DUREE_TOUR) * VUES)) });
      anim.current = requestAnimationFrame(pas);
    };
    anim.current = requestAnimationFrame(pas);
  }

  function choisir(n: number) {
    const f = TOUTES[(n + TOUTES.length) % TOUTES.length];
    onChoisir(f);
    void tourner(f);
  }

  /** Dès qu'on touche l'écran : les tours des voisines se chargent, pour tourner sans attendre. */
  function preparer() {
    if (touche.current) return;
    touche.current = true;
    for (const d of [1, -1, 2]) void chargerTour(TOUTES[(index + d + TOUTES.length) % TOUTES.length]);
  }

  // La tête choisie reste au milieu du rail (sans faire défiler la page).
  useEffect(() => {
    const r = rail.current;
    const b = r?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (r && b && r.scrollWidth > r.clientWidth) r.scrollTo({ left: b.offsetLeft - (r.clientWidth - b.offsetWidth) / 2, behavior: mouvementsReduits() ? "auto" : "smooth" });
    // Les figurines d'à côté, en entier, prêtes pour la flèche suivante.
    for (const d of [1, -1]) new Image().src = entiere(TOUTES[(index + d + TOUTES.length) % TOUTES.length]);
  }, [index]);

  useEffect(() => {
    if (secoue) rejouer(ticket.current, "secoue");
  }, [secoue]);

  useEffect(() => {
    if (servi) void tourner(choisie);
    // Le tour de la fin, une seule fois, avec la figurine du moment.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [servi]);

  useEffect(() => () => cancelAnimationFrame(anim.current), []);

  function glisserDebut(e: PointerEvent<HTMLDivElement>) {
    preparer();
    depart.current = (e.target as HTMLElement).closest("button") ? null : e.clientX;
  }
  function glisserFin(e: PointerEvent<HTMLDivElement>) {
    if (depart.current === null || desactive) return;
    const d = e.clientX - depart.current;
    depart.current = null;
    if (Math.abs(d) > 36) choisir(index + (d < 0 ? 1 : -1));
  }

  const nom = nomFigurine(choisie);
  return (
    <>
      <div className="ins-scene" onPointerDown={glisserDebut} onPointerUp={glisserFin} onPointerCancel={() => (depart.current = null)} onFocus={preparer}>
        <div className="ins-comptoir" />
        <button type="button" className="ins-fleche g" aria-label="Figurine précédente" onClick={() => choisir(index - 1)} disabled={desactive}>
          <Icone nom="gauche" />
        </button>
        <div ref={figure} className={`ins-fig${vue ? " tourne" : ""}`}>
          {/* eslint-disable-next-line @next/next/no-img-element -- images déjà réduites, servies par notre serveur */}
          <img src={entiere(choisie)} alt={nom} width={480} height={640} fetchPriority="high" draggable={false} />
          {vue && (
            <div
              className="ins-tour"
              aria-hidden="true"
              style={{ backgroundImage: `url(${imagesDuTour(vue.f)})`, backgroundPosition: `${(vue.k % 6) * 20}% ${Math.floor(vue.k / 6) * 100}%` }}
            />
          )}
        </div>
        <button type="button" className="ins-fleche d" aria-label="Figurine suivante" onClick={() => choisir(index + 1)} disabled={desactive}>
          <Icone nom="droite" />
        </button>
        <div ref={ticket} className={`ins-ticket${servi ? " servi" : ""}`} aria-hidden="true">
          <small>{nom}</small>
          <b className={pseudo ? undefined : "ins-vide"}>{pseudo || "ton pseudo"}</b>
          <span className="ins-tampon">Servi</span>
        </div>
      </div>
      <div ref={rail} className="ins-rail" role="group" aria-label="Ta figurine" onPointerDown={preparer}>
        {TOUTES.map((f, k) => (
          <button key={f} type="button" className="ins-tete" aria-pressed={f === choisie} aria-label={nomFigurine(f)} onClick={() => choisir(k)} disabled={desactive}>
            {/* eslint-disable-next-line @next/next/no-img-element -- portraits déjà réduits */}
            <img src={portraitFigurine(f, 128)} alt="" width={128} height={128} draggable={false} />
          </button>
        ))}
      </div>
    </>
  );
}
