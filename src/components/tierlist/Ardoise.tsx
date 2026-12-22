"use client";

import type { ReactNode } from "react";
import type { CarteDTO, Places } from "@/lib/tierlist";
import { useGlisser } from "./glisser";
import { Visuel } from "./Visuel";

type Proprietes = {
  lignes: string[];
  cartes: CarteDTO[];
  places: Places;
  titre?: string;
  pied?: ReactNode;
  /** Toucher une ligne : y poser la carte en cours (ou celle choisie). */
  surLigne?: (n: number) => void;
  /** Toucher une carte posée : la choisir pour la déplacer. */
  surCarte?: (id: string) => void;
  choisie?: string | null;
  /** Faire glisser une carte posée jusqu'à une autre ligne ; `depart` : là où elle a été lâchée. */
  surDepot?: (id: string, ligne: number, depart: DOMRect) => void;
  /** Une petite pastille sur certaines cartes (ta ligne, quand tu regardes celle d'un ami). */
  pastilles?: Record<string, string>;
};

/** L'ardoise : une ligne par rang, les cartes posées dessus. */
export function Ardoise({ lignes, cartes, places, titre, pied, surLigne, surCarte, choisie, surDepot, pastilles }: Proprietes) {
  const attraper = useGlisser(surDepot);
  return (
    <section className="tl-ardoise" aria-label={titre ?? "Tierlist"} data-son={surLigne ? "aucun" : undefined}>
      {titre && <h2>{titre}</h2>}
      <div>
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
                      {pastille && <i className="tl-pastille">{pastille}</i>}
                    </>
                  );
                  return surCarte ? (
                    <button
                      key={c.id}
                      type="button"
                      className={`tl-vignette${c.genre === "bande" ? " est-tete" : ""}`}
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
                    <span key={c.id} className={`tl-vignette${c.genre === "bande" ? " est-tete" : ""}`} data-carte={c.id} title={c.titre}>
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
      {pied && <p className="tl-pied">{pied}</p>}
    </section>
  );
}
