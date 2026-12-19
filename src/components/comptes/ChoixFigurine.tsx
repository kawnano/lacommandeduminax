"use client";

import { A_CHOISIR, FIGURINE_BASE } from "@/lib/figurines";
import { sansArticle, surnomDe } from "@/lib/bande";
import { Avatar } from "@/components/ui/Avatar";

/** Toutes les figurines qu'on peut prendre : la base d'abord, puis les membres et les spéciales. Plusieurs comptes peuvent avoir la même. */
const TOUTES = A_CHOISIR;

/**
 * Choisir sa figurine. `noms` : rôle → surnom, écrit sous chaque figurine ;
 * sans lui (inscription), la grille est serrée et le surnom reste pour les lecteurs d'écran.
 */
export function ChoixFigurine({
  choisie,
  onChoisir,
  noms,
  desactive = false,
}: {
  choisie: string;
  onChoisir: (figurine: string) => void;
  noms?: Record<string, string>;
  desactive?: boolean;
}) {
  const nom = (f: string) => (f === FIGURINE_BASE ? "Base" : (noms?.[f] ?? surnomDe(f)));
  return (
    <ul className={`figurines${noms ? "" : " serrees"}`} aria-label="Les figurines">
      {TOUTES.map((f) => (
        <li key={f}>
          <button
            type="button"
            className="figurine"
            aria-pressed={choisie === f}
            aria-label={nom(f)}
            onClick={() => onChoisir(f)}
            disabled={desactive}
          >
            <Avatar membre={{ figurine: f }} taille="xl" />
            {noms && <span className="truncate" aria-hidden="true">{sansArticle(nom(f))}</span>}
          </button>
        </li>
      ))}
    </ul>
  );
}
