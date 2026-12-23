"use client";

import { useLayoutEffect, useRef } from "react";
import { aUneTete, type CarteDTO, type Places } from "@/lib/tierlist";
import { useGlisser } from "./glisser";
import { NomSousTete, Visuel } from "./Visuel";

type Proprietes = {
  lignes: string[];
  cartes: CarteDTO[];
  places: Places;
  /** Toucher une ligne : y poser la carte en cours (ou celle choisie). */
  surLigne?: (n: number) => void;
  /** Toucher une carte posée : la choisir pour la déplacer. */
  surCarte?: (id: string) => void;
  choisie?: string | null;
  /** Faire glisser une carte posée jusqu'à une autre ligne ; `depart` : là où elle a été lâchée. */
  surDepot?: (id: string, ligne: number, depart: DOMRect) => void;
  /** Une petite pastille sur certaines cartes : la ligne où tu l'as mise, quand tu regardes le classement d'un ami. */
  pastilles?: Places;
};

/** Entre deux cartes, et la plus grande taille d'une carte (téléphone, ordinateur). */
const ECART = 6;
const PLUS_GRANDE = [82, 118];

/** Le côté des `n` cartes d'une ligne pour qu'elles y tiennent toutes, sur autant de rangées qu'il faut, le plus grand possible. */
export function coteDesCartes(n: number, l: number, h: number, max: number): number {
  let mieux = 0;
  for (let rangees = 1; rangees <= n; rangees++) {
    const parRangee = Math.ceil(n / rangees);
    mieux = Math.max(mieux, Math.min((h - ECART * (rangees + 1)) / rangees, (l - ECART * (parRangee - 1)) / parRangee));
  }
  return Math.max(16, Math.floor(Math.min(mieux, max)));
}

/** L'ardoise : une ligne par rang, les cartes posées dessus. */
export function Ardoise({ lignes, cartes, places, surLigne, surCarte, choisie, surDepot, pastilles }: Proprietes) {
  const attraper = useGlisser(surDepot);
  const ardoise = useRef<HTMLElement>(null);
  // Tout tient sans défiler : chaque ligne donne à ses cartes la plus grande taille possible.
  useLayoutEffect(() => {
    const e = ardoise.current;
    if (!e) return;
    const ajuster = () => {
      for (const l of e.querySelectorAll<HTMLElement>(".tl-cartes")) {
        const n = l.childElementCount;
        const { paddingLeft, paddingRight } = getComputedStyle(l);
        // La vraie taille, à la fraction de pixel : arrondie, la dernière carte d'une ligne pleine passait au rang suivant.
        const { width, height } = l.getBoundingClientRect();
        const place = width - parseFloat(paddingLeft) - parseFloat(paddingRight);
        if (n) l.style.setProperty("--cote", `${coteDesCartes(n, place, height, PLUS_GRANDE[innerWidth < 760 ? 0 : 1])}px`);
      }
    };
    ajuster();
    const o = new ResizeObserver(ajuster);
    o.observe(e);
    return () => o.disconnect();
  }, [places, cartes]);
  return (
    <section className="tl-ardoise" aria-label="Tierlist" data-son={surLigne ? "aucun" : undefined} ref={ardoise}>
      <div className="tl-rangs">
        {lignes.map((l, n) => {
          const posees = cartes.filter((c) => places[c.id] === n);
          const contenu = (
            <>
              {surLigne ? (
                <button
                  type="button"
                  className={`tl-lettre${l.length > 2 ? " mot" : ""}`}
                  data-ligne={n}
                  aria-label={`Poser en ${l}`}
                  onClick={(e) => {
                    e.stopPropagation();
                    surLigne(n);
                  }}
                >
                  {l}
                </button>
              ) : (
                <span className={`tl-lettre${l.length > 2 ? " mot" : ""}`}>{l}</span>
              )}
              <span className="tl-cartes">
                {posees.map((c) => {
                  const pastille = pastilles?.[c.id];
                  const interieur = (
                    <>
                      <Visuel carte={c} />
                      <NomSousTete carte={c} />
                      {pastille !== undefined && (
                        <i className="tl-pastille" data-n={pastille}>
                          {lignes[pastille].slice(0, 1)}
                        </i>
                      )}
                    </>
                  );
                  return surCarte ? (
                    <button
                      key={c.id}
                      type="button"
                      className={`tl-vignette${aUneTete(c) ? " est-tete" : ""}`}
                      data-carte={c.id}
                      aria-pressed={choisie === c.id}
                      aria-label={`${c.titre}, déplacer`}
                      onPointerDown={(e) => attraper(e, c.id)}
                      onDragStart={(e) => e.preventDefault()}
                      onClick={(e) => {
                        // Une autre carte est déjà en main : l'appui compte pour la ligne, et l'y pose.
                        if (choisie && choisie !== c.id) return;
                        e.stopPropagation();
                        surCarte(c.id);
                      }}
                    >
                      {interieur}
                    </button>
                  ) : (
                    <span key={c.id} className={`tl-vignette${aUneTete(c) ? " est-tete" : ""}`} data-carte={c.id} title={c.titre}>
                      {interieur}
                      <span className="cache">{c.titre}</span>
                    </span>
                  );
                })}
              </span>
            </>
          );
          // Toute la ligne se touche ; au clavier, c'est la lettre (un bouton) qui pose la carte.
          return surLigne ? (
            <div key={n} className="tl-rang actif" data-n={n} onClick={() => surLigne(n)}>
              {contenu}
            </div>
          ) : (
            <div key={n} className="tl-rang" data-n={n}>
              {contenu}
            </div>
          );
        })}
      </div>
    </section>
  );
}
