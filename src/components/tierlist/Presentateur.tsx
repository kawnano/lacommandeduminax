"use client";

/* eslint-disable @next/next/no-img-element -- portrait déjà à la bonne taille, servi par notre serveur */
import { useEffect, useState } from "react";
import { portrait } from "./portrait";

/**
 * Le Contrôleur, prof d'un jour : debout au bout du cadre (dans la salle sur un grand écran), il commente ce qu'on pose sur l'ardoise.
 * En volume, c'est la scène qui le dessine à cette place ; à plat, sa tête dépasse du cadre. Sa bulle est la même.
 */

/** Ce qu'il dit : un numéro qui change à chaque phrase, et la phrase. */
export type Parole = { n: number; texte: string };
/** Une carte vient d'être posée sur la ligne `rang` (sur `nb`). */
type Pose = { ligne: string; rang: number; nb: number };
export type Moment = keyof typeof PHRASES | Pose;

const PHRASES = {
  debut: ["Au tableau.", "Qui passe au tableau ?"],
  aveugle: ["Contrôle surprise."],
  passe: ["C'est noté.", "Hors programme."],
  efface: ["On efface."],
  fin: ["Posez vos craies."],
};
const AVIS = [
  ["Respect.", "Mérité.", "Félicitations du jury."],
  ["Bien vu.", "Tableau d'honneur."],
  ["Ça se défend.", "Dans la moyenne."],
  ["Peut mieux faire.", "Des efforts à fournir."],
  ["Sévère.", "Aïe.", "Convocation des parents."],
];
const auHasard = (l: readonly string[]) => l[Math.floor(Math.random() * l.length)];

export function mot(m: Moment): string {
  if (typeof m === "string") return auHasard(PHRASES[m]);
  const avis = auHasard(AVIS[m.nb <= 1 ? 0 : Math.round((m.rang / (m.nb - 1)) * 4)]);
  return `${m.ligne} ? ${avis}`;
}

/** Il se tait au bout de tant de ms. */
const DIT_MS = 2400;

export function Presentateur({ parole }: { parole: Parole | null }) {
  const [tu, setTu] = useState(0);
  const n = parole?.n ?? 0;
  useEffect(() => {
    if (!n) return;
    const fin = setTimeout(() => setTu(n), DIT_MS);
    return () => clearTimeout(fin);
  }, [n]);

  return (
    <span className="tl-presentateur" aria-hidden="true">
      {parole && tu !== n && (
        <span key={n} className="tl-bulle">
          {parole.texte}
        </span>
      )}
      <img {...portrait("controleur")} sizes="96px" alt="" width={96} height={96} decoding="async" data-sans-habit="" />
    </span>
  );
}
