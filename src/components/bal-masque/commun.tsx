"use client";

/* eslint-disable @next/next/no-img-element -- portraits déjà à la bonne taille */
import { useEffect, useRef, useState, useSyncExternalStore, type RefObject } from "react";
import { FicheJeu } from "@/components/jeux/fiche";
import { FICHES } from "@/components/jeux/fiches";
import { IDS, type IdBal, type MotIntrus, type Theme } from "@/lib/bal-masque/regles";
import { SURNOMS } from "@/lib/bande";
import { teinte } from "@/components/jeux/marque";
import { toileRendue } from "@/components/jeux/toile-rendue";
import { portraitNet } from "@/lib/figurines";
import { demarrerMoteur, type MoteurBal } from "./moteur";

/** Le portrait d'une figurine, comme partout sur le site ; `couleur` : celle du joueur, à distance. En 3D, pas d'habit de saison : le bonnet cacherait le masque. */
export function Tete({ id, nom, toi, couleur }: { id: IdBal; nom?: string; toi?: boolean; couleur?: number | null }) {
  const marque = typeof couleur === "number";
  return <img className={`bm-tete${marque ? " mq-portrait" : ""}`} style={marque ? teinte(couleur) : undefined} data-toi={toi || undefined} {...portraitNet(id, 128)} alt={nom ?? SURNOMS[id]} width={128} height={128} draggable={false} />;
}

const suivreToucher = (rappel: () => void) => {
  const m = matchMedia("(pointer: coarse)");
  m.addEventListener("change", rappel);
  return () => m.removeEventListener("change", rappel);
};
/** Au téléphone, on n'ouvre pas le clavier à la place du joueur. */
export const useTactile = () => useSyncExternalStore(suivreToucher, () => matchMedia("(pointer: coarse)").matches, () => false);

export type Scene = ReturnType<typeof useScene>;
/** Le moteur, démarré une fois avec sa toile. `toucherRef` : quoi faire quand on vise quelqu'un dans la salle. */
export function useScene() {
  const racine = useRef<HTMLDivElement>(null);
  const toile = useRef<HTMLCanvasElement>(null);
  const bulle = useRef<HTMLDivElement>(null);
  const noms = useRef<HTMLDivElement>(null);
  const moteur = useRef<MoteurBal | null>(null);
  const toucherRef = useRef<((id: IdBal) => void) | null>(null);
  const [etat, setEtat] = useState<"chargement" | "pret" | "echec">("chargement");
  /** Une page retrouvée a besoin d'une toile 3D neuve (../jeux/toile-rendue.ts). */
  const [neuve, setNeuve] = useState(0);
  const [legende, setLegende] = useState<string | null>(null);
  /** Le numéro de la partie dont le masque est tombé. */
  const [tombe, setTombe] = useState(0);
  useEffect(() => {
    if (toileRendue(toile.current!)) return setNeuve((n) => n + 1);
    const m = demarrerMoteur({
      toile: toile.current!,
      racine: racine.current!,
      bulle: bulle.current!,
      noms: noms.current!,
      surPret: () => setEtat("pret"),
      surEchec: () => setEtat("echec"),
      surLegende: setLegende,
      surTombe: setTombe,
    });
    if (!m) {
      setEtat("echec");
      return;
    }
    moteur.current = m;
    return () => {
      m.arreter();
      moteur.current = null;
      // Next garde la page quittée, cachée : si on y revient, la scène se recharge.
      setEtat("chargement");
      setTombe(0);
    };
  }, [neuve]);
  useClavierTelephone(racine);
  const decor = (
    <>
      <canvas
        key={neuve}
        ref={toile}
        className="bm-toile"
        aria-hidden="true"
        onClick={(e) => {
          const id = toucherRef.current && moteur.current?.toucher(e.clientX, e.clientY);
          if (id) toucherRef.current?.(id);
        }}
      />
      <div className="bm-voile" />
      <div ref={noms} className="bm-noms" aria-hidden="true" />
      <div ref={bulle} className="bm-bulle" data-vide="" aria-live="polite" />
    </>
  );
  return { racine, moteur, toucherRef, etat, legende, tombe, decor };
}

/** Le clavier du téléphone prend la moitié de l'écran : le jeu se serre au-dessus. */
function useClavierTelephone(racineRef: RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const v = window.visualViewport;
    const r = racineRef.current;
    if (!v || !r) return;
    const serrer = () => {
      const cache = v.scale > 1.01 ? 0 : innerHeight - v.height;
      r.style.height = cache > 80 ? `${v.height}px` : "";
      r.toggleAttribute("data-serre", (cache > 80 ? v.height : innerHeight) < 560 && innerWidth < 560);
      if (cache > 80) scrollTo(0, 0);
    };
    serrer();
    v.addEventListener("resize", serrer);
    return () => v.removeEventListener("resize", serrer);
  }, [racineRef]);
}

/** Les neuf figurines ; `prises` : déjà choisies par quelqu'un d'autre. */
export function Grille({ choisie, choisir, prises = [] }: { choisie: IdBal; choisir: (id: IdBal) => void; prises?: readonly IdBal[] }) {
  return (
    <div className="bm-grille" role="radiogroup" aria-label="Figurine">
      {IDS.map((id) => (
        <button key={id} type="button" role="radio" aria-checked={id === choisie} aria-label={`${SURNOMS[id]}${prises.includes(id) ? ", déjà prise" : ""}`} disabled={prises.includes(id)} onClick={() => choisir(id)}>
          <Tete id={id} nom="" />
        </button>
      ))}
    </div>
  );
}

/** Une ligne de réglage : son nom, puis quelques valeurs. */
export function Segments<T extends string | number>({ titre, valeurs, choisi, choisir, large, grille }: { titre: string; valeurs: readonly (readonly [T, string])[]; choisi: T; choisir: (v: T) => void; large?: boolean; /** Sur deux lignes au téléphone. */ grille?: boolean }) {
  return (
    <div className="bm-ligne" data-large={large || grille || undefined} data-grille={grille || undefined}>
      <span>{titre}</span>
      <div className="bm-seg" role="radiogroup" aria-label={titre}>
        {valeurs.map(([v, texte]) => (
          <button key={v} type="button" role="radio" aria-checked={v === choisi} onClick={() => choisir(v)}>
            {texte}
          </button>
        ))}
      </div>
    </div>
  );
}
export const NOMS_THEMES: readonly (readonly [Theme, string])[] = [
  ["melange", "Mélange"],
  ["personnages", "Personnages"],
  ["films", "Films"],
  ["series", "Séries"],
  ["musique", "Musique"],
  ["mots", "Mots"],
];
export const MOTS_INTRUS: readonly (readonly [MotIntrus, string])[] = [
  ["proche", "Mot proche"],
  ["parfois", "Parfois rien"],
  ["rien", "Toujours rien"],
];

/** Le contenu de « Comment jouer ». */
export const CommentJouer = () => (
  <>
    <FicheJeu fiche={FICHES.bal} />
    {/* La phrase de TMDB est imposée par ses conditions. */}
    <p className="bm-sources">
      Images : AniList, TMDB, Deezer. <span lang="en">This product uses the TMDB API but is not endorsed or certified by TMDB.</span>
    </p>
  </>
);

/** L'écran de chargement, et ce qu'on dit si la 3D ne marche pas. */
export function Chargement({ etat }: { etat: Scene["etat"] }) {
  if (etat === "pret") return null;
  return (
    <div className="bm-chargement" aria-busy={etat === "chargement"}>
      <span>Le bal masqué</span>
      {etat === "echec" ? <p>Ce navigateur ne sait pas afficher la 3D.</p> : <i />}
    </div>
  );
}
