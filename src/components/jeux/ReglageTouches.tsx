"use client";

import { useEffect, useState } from "react";
import { ACTIONS, changerTouches, direTouche, donnerTouche, ecrireTouche, lireTouche, TOUCHES_DEPART, touchesDe, useTouches, type JeuClavier } from "./touches";

type Case = { action: string; place: number };

/**
 * Les touches d'un jeu, dans la feuille des réglages : une ligne par action. On touche une case, on appuie sur la nouvelle
 * touche, c'est fait. Échap ou un clic ailleurs annule. Une touche déjà prise change de place avec l'ancienne.
 */
export function ReglageTouches({ jeu }: { jeu: JeuClavier }) {
  const t = useTouches(jeu);
  const [attente, setAttente] = useState<Case | null>(null);

  useEffect(() => {
    if (!attente) return;
    // Pendant l'attente, le clavier n'est qu'à cette case : ni la feuille, ni le jeu, ni le bouton ne reçoivent l'appui.
    let prise: string | null = null;
    const bas = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (prise || e.repeat) return;
      const touche = e.key === "Escape" ? null : lireTouche(e);
      if (!touche && e.key !== "Escape") return;
      prise = e.code;
      if (touche) changerTouches(jeu, donnerTouche(touchesDe(jeu), attente.action, attente.place, touche));
    };
    // On rend le clavier au lâcher seulement : sinon Espace, en se relevant, cliquerait de nouveau sur la case.
    const haut = (e: KeyboardEvent) => {
      e.preventDefault();
      e.stopImmediatePropagation();
      if (prise === e.code) setAttente(null);
    };
    const ailleurs = (e: PointerEvent) => {
      if (!(e.target instanceof Element && e.target.closest("[data-attente]"))) setAttente(null);
    };
    const parti = () => setAttente(null);
    addEventListener("keydown", bas, true);
    addEventListener("keyup", haut, true);
    addEventListener("pointerdown", ailleurs, true);
    addEventListener("blur", parti);
    return () => {
      removeEventListener("keydown", bas, true);
      removeEventListener("keyup", haut, true);
      removeEventListener("pointerdown", ailleurs, true);
      removeEventListener("blur", parti);
    };
  }, [attente, jeu]);

  return (
    <div className="reglage-touches">
      <ul>
        {ACTIONS[jeu].map((a) => (
          <li key={a.id}>
            <span>{a.libelle}</span>
            {t[a.id].map((touche, place) => {
              const ici = attente?.action === a.id && attente.place === place;
              return (
                <button
                  key={place}
                  type="button"
                  className="case-touche"
                  data-son="toucher"
                  data-attente={ici ? "" : undefined}
                  data-fleche={touche.startsWith("Arrow") ? "" : undefined}
                  aria-label={ici ? `${a.libelle} : appuie sur une touche` : `${a.libelle} : ${direTouche(touche)}, changer`}
                  onClick={() => setAttente(ici ? null : { action: a.id, place })}
                >
                  {ici ? "Appuie" : ecrireTouche(touche)}
                </button>
              );
            })}
          </li>
        ))}
      </ul>
      {t !== TOUCHES_DEPART[jeu] && (
        <button type="button" className="bouton texte petit" onClick={() => changerTouches(jeu, null)}>
          Touches de départ
        </button>
      )}
    </div>
  );
}
