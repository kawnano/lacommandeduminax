"use client";

import { useId, useRef, useState, useSyncExternalStore, type ReactNode, type RefObject } from "react";
import { useClavier } from "@/components/jeux/aide";
import { ReglageTouches } from "@/components/jeux/ReglageTouches";
import type { JeuClavier } from "@/components/jeux/touches";
import { ReglageSon } from "@/components/son/ReglageSon";
import { reglages, suivreReglages, toutCoupe } from "@/components/son/reglages";
import { Icone } from "@/components/ui/Icone";
import { Jouet } from "./Jouet";
import { ChoixApparence } from "./ChoixApparence";
import { changerDecor, decorAllume, periodeDuMoment, suivrePeriode } from "./periode";

/**
 * Les réglages, au même endroit pour tout le monde (le PO, 18/12, docs/design/reglages/README.md) :
 * le son (musique, effets) et l'apparence (Automatique, Clair, Sombre, et le décor de saison pendant les fêtes). Un seul bouton, en haut
 * du site (dans la carte du compte sur ordinateur), et dans le coin des jeux en plein écran. Tout reste sur l'appareil, avec ou sans compte.
 * Dans un jeu qui se joue au clavier (`clavier`), la feuille montre aussi ses touches, à changer (le PO, 22/12).
 * `illustre` : la roue en relief du menu. `children` : ce qu'un écran ajoute en bas de la feuille.
 */
export function BoutonReglages({
  className = "rond bouton-reglages",
  illustre = false,
  clavier,
  avantOuvrir,
  children,
}: {
  className?: string;
  illustre?: boolean;
  clavier?: JeuClavier;
  avantOuvrir?: () => void;
  children?: ReactNode;
}) {
  const feuille = useRef<HTMLDialogElement>(null);
  const bouton = useRef<HTMLButtonElement>(null);
  const [ouvert, setOuvert] = useState(false);
  const coupe = useSyncExternalStore(suivreReglages, () => toutCoupe(reglages()), () => false);

  const ouvrir = () => {
    avantOuvrir?.();
    const d = feuille.current;
    const b = bouton.current;
    if (!d || !b) return;
    // Sur ordinateur, la feuille tombe sous le bouton (voir son.css), ou s'ouvre à côté quand il est dans la colonne ; au téléphone, elle monte du bas.
    const r = b.getBoundingClientRect();
    d.toggleAttribute("data-colonne", r.top > window.innerHeight / 2 && r.right < window.innerWidth / 2);
    d.style.setProperty("--sous-bouton", `${Math.round(r.bottom + 8)}px`);
    d.style.setProperty("--bord-droit", `${Math.max(12, Math.round(window.innerWidth - r.right))}px`);
    d.showModal();
    setOuvert(true);
  };

  return (
    <>
      <button ref={bouton} type="button" className={className} aria-label="Réglages" aria-haspopup="dialog" aria-expanded={ouvert} data-son="aucun" onClick={ouvrir}>
        {illustre ? <Jouet nom="reglages" /> : <Icone nom="reglages" />}
        {coupe && (
          <span className="signe-muet" aria-hidden="true">
            <Icone nom="muet" />
          </span>
        )}
      </button>
      <FeuilleReglages refFeuille={feuille} clavier={clavier} surFermeture={() => setOuvert(false)}>
        {children}
      </FeuilleReglages>
    </>
  );
}

/** La feuille elle-même, pour l'ouvrir d'ailleurs (le profil, par exemple) : `refFeuille.current.showModal()`. */
export function FeuilleReglages({ refFeuille, clavier, surFermeture, children }: { refFeuille: RefObject<HTMLDialogElement | null>; clavier?: JeuClavier; surFermeture?: () => void; children?: ReactNode }) {
  const titre = useId();
  const titreSon = useId();
  const titreApparence = useId();
  const titreTouches = useId();
  // Au doigt, pas de clavier : pas de touches à régler.
  const jeu = useClavier() ? clavier : undefined;
  return (
    <dialog
      ref={refFeuille}
      className={`feuille feuille-reglages${jeu ? " avec-touches" : ""}`}
      aria-labelledby={titre}
      onClose={surFermeture}
      onClick={(e) => {
        // Un toucher à côté de la feuille la ferme.
        const d = e.currentTarget;
        if (e.target !== d) return;
        const r = d.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close();
      }}
    >
      <header>
        <h2 id={titre} className="section">
          Réglages
        </h2>
        <button type="button" className="rond" aria-label="Fermer" data-son="aucun" onClick={() => refFeuille.current?.close()}>
          <Icone nom="croix" />
        </button>
      </header>
      <section className="partie-reglages" aria-labelledby={titreSon}>
        <h3 id={titreSon}>Son</h3>
        <ReglageSon />
      </section>
      <section className="partie-reglages" aria-labelledby={titreApparence}>
        <h3 id={titreApparence}>Apparence</h3>
        <ChoixApparence idTitre={titreApparence} />
        <ReglageDecor />
      </section>
      {jeu && (
        <section className="partie-reglages partie-touches" aria-labelledby={titreTouches}>
          <h3 id={titreTouches}>Touches</h3>
          <ReglageTouches jeu={jeu} />
        </section>
      )}
      {children}
    </dialog>
  );
}

/** Le décor de saison (Noël…) : allumé par défaut (le PO, 18/12), on peut le couper. Montré seulement pendant une période. */
function ReglageDecor() {
  const saison = useSyncExternalStore(suivrePeriode, periodeDuMoment, () => null);
  const allume = useSyncExternalStore(suivrePeriode, decorAllume, () => true);
  if (!saison) return null;
  return (
    <button type="button" role="switch" aria-checked={allume} className="bascule reglage-decor" onClick={() => changerDecor(!allume)}>
      Décor de saison
      <i aria-hidden="true" />
    </button>
  );
}
