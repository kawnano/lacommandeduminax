/* eslint-disable @next/next/no-img-element -- objets du décor, petites images fixes chargées seulement pendant la période */
/**
 * Le décor de saison (src/components/site/periode.ts) : posé dans la page, caché hors de sa période par
 * src/styles/periodes.css. Presque aucun code dans le navigateur (seulement la place de la scène du bas,
 * place-scene.ts) : quelques formes, animées par la feuille de style seulement (coupées en mode « mouvements réduits »), et les objets de la scène du bas, dessinés par le moteur
 * des figurines (docs/design/comptoir/decor-noel/), téléchargés seulement pendant la période (loading="lazy").
 */

import { PlacerScene } from "./PlacerScene";
import { SCRIPT_SCENE } from "./place-scene";
import { imageSite } from "@/lib/images";

const COULEURS = ["rouge", "or", "vert", "bleu"] as const;
const ATTACHES = [
  { x: 33, y: 13.5, penche: -7 },
  { x: 66, y: 16, penche: 4 },
  { x: 99, y: 13.5, penche: 9 },
];
const MORCEAUX = 14; // 14 × 92 px : de quoi couvrir une tablette (sur ordinateur, la colonne est étroite)

/** La guirlande lumineuse en haut du site : un fil qui pend, des ampoules qui scintillent chacune à son rythme. */
export function Guirlande() {
  return (
    <div className="guirlande" aria-hidden="true">
      <svg width="0" height="0" className="absolute">
        <defs>
          {COULEURS.map((c) => (
            <radialGradient key={c} id={`halo-${c}`}>
              <stop offset="0" className={`halo-${c}`} stopOpacity=".9" />
              <stop offset="1" className={`halo-${c}`} stopOpacity="0" />
            </radialGradient>
          ))}
        </defs>
      </svg>
      {Array.from({ length: MORCEAUX }, (_, m) => (
        <svg key={m} viewBox="0 0 132 40" width="132" height="40">
          <path d="M0 4Q66 28 132 4" className="fil" />
          {ATTACHES.map(({ x, y, penche }, i) => {
            const n = m * ATTACHES.length + i;
            const couleur = COULEURS[(n * 3 + m) % COULEURS.length];
            return (
              <g key={i} transform={`translate(${x} ${y}) rotate(${penche})`} className={`ampoule ${couleur}`} style={{ animationDelay: `${-((n * 7) % 11) * 0.41}s` }}>
                <circle cy="12" r="11" fill={`url(#halo-${couleur})`} className="halo" />
                <rect x="-2.6" y="-1" width="5.2" height="6" rx="1.2" className="douille" />
                <path d="M0 4.5c4.3 0 5 4.6 5 8 0 4-2.4 6.5-5 6.5s-5-2.5-5-6.5c0-3.4.7-8 5-8z" className="verre" />
                <path d="M-2.2 8.5c.3-1.6 1-2.4 1.9-2.6" className="reflet" />
              </g>
            );
          })}
        </svg>
      ))}
    </div>
  );
}

/** La neige qui tombe derrière le contenu (deux voiles de flocons, l'un plus lent). */
export function Neige() {
  return <div className="neige" aria-hidden="true" />;
}

/** Les objets de la scène, de gauche à droite (images de public/decor/noel/, dans l'ordre d'affichage). */
const OBJETS = ["sapin", "cadeaux", "bonhomme", "pere-noel", "petit-sapin"] as const;

/** Au bas des pages, sur un banc de neige : un sapin, des cadeaux, un bonhomme de neige et le Père Noël. */
export function SceneDeSaison() {
  return (
    <div className="scene-saison" aria-hidden="true">
      {OBJETS.map((o) => (
        <img key={o} className={o} src={imageSite(`/decor/noel/${o === "petit-sapin" ? "sapin" : o}.webp`)} alt="" loading="lazy" decoding="async" draggable={false} />
      ))}
      <script dangerouslySetInnerHTML={{ __html: SCRIPT_SCENE }} />
      <PlacerScene />
    </div>
  );
}
