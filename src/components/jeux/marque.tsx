/* eslint-disable @next/next/no-img-element -- portraits déjà à la bonne taille */
/**
 * La couleur et l'étiquette d'un joueur, communes à tous les jeux (docs/design/reconnaitre-les-joueurs/README.md).
 * - `Tete` : la petite figurine sur sa couleur, avec les trois lettres au pied. Pour l'en-tête, une liste, les votes.
 * - `Nom` : le pseudo en étiquette, quand il y a la place (salon, podium, ordinateur).
 * - `teinte` : la couleur seule, à poser sur un portrait déjà en place (classe `mq-portrait`).
 * Une tête sans étiquette n'est pas un joueur : c'est une réponse ou un personnage du jeu.
 */
import "@/styles/marque.css";
import type { CSSProperties } from "react";
import { portraitFigurine } from "@/lib/figurines";
import { sigles, teinteJoueur } from "@/lib/joueurs";

export type JoueurMarque = { id: string; nom: string; figurine: string; couleur: number };

/** La variable CSS de la couleur du joueur. */
export const teinte = (couleur: number) => ({ "--mq": teinteJoueur(couleur) }) as CSSProperties;

/** Les trois lettres d'un joueur, ou TOI. */
export function Sigle({ joueurs, id, moi }: { joueurs: readonly JoueurMarque[]; id: string; moi?: string }) {
  const j = joueurs.find((x) => x.id === id);
  if (!j) return null;
  return (
    <span className="mq-sigle" style={teinte(j.couleur)} aria-hidden="true">
      {id === moi ? "TOI" : sigles(joueurs).get(id)}
    </span>
  );
}

export function Tete({ joueurs, id, moi, className }: { joueurs: readonly JoueurMarque[]; id: string; moi?: string; className?: string }) {
  const j = joueurs.find((x) => x.id === id);
  if (!j) return null;
  return (
    <span className={`mq-tete${className ? ` ${className}` : ""}`} style={teinte(j.couleur)}>
      <img className="mq-portrait" src={portraitFigurine(j.figurine, 128)} alt={id === moi ? "Toi" : j.nom} width={128} height={128} />
      <Sigle joueurs={joueurs} id={id} moi={moi} />
    </span>
  );
}

export function Nom({ couleur, children, className }: { couleur: number; children: string; className?: string }) {
  return (
    <span className={`mq-nom${className ? ` ${className}` : ""}`} style={teinte(couleur)}>
      {children}
    </span>
  );
}
