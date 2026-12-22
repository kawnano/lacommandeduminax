"use client";

import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Icone } from "./Icone";

/** Un « ? » qui ouvre une explication courte (la bulle du comptoir). Au toucher, au clavier et à la souris. */
export function Infobulle({ texte, libelle = "Plus d'infos" }: { texte: string; libelle?: string }) {
  const [ouverte, setOuverte] = useState(false);
  const id = useId();
  const racine = useRef<HTMLSpanElement>(null);
  const bulle = useRef<HTMLSpanElement>(null);

  // Près d'un bord, la bulle se décale pour rester entière à l'écran ; sa pointe reste sur le « ? ».
  useLayoutEffect(() => {
    const b = bulle.current;
    if (!ouverte || !b) return;
    b.style.removeProperty("--decale");
    const { left, right } = b.getBoundingClientRect();
    const large = document.documentElement.clientWidth;
    const decale = left < 8 ? 8 - left : right > large - 8 ? large - 8 - right : 0;
    if (decale) b.style.setProperty("--decale", `${decale}px`);
  }, [ouverte]);

  useEffect(() => {
    if (!ouverte) return;
    const fermerDehors = (e: PointerEvent) => {
      if (!racine.current?.contains(e.target as Node)) setOuverte(false);
    };
    const fermerEchap = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOuverte(false);
    };
    document.addEventListener("pointerdown", fermerDehors);
    document.addEventListener("keydown", fermerEchap);
    return () => {
      document.removeEventListener("pointerdown", fermerDehors);
      document.removeEventListener("keydown", fermerEchap);
    };
  }, [ouverte]);

  return (
    <span ref={racine} className="infobulle">
      <button
        type="button"
        className="rond"
        aria-label={libelle}
        aria-expanded={ouverte}
        aria-controls={id}
        onClick={() => setOuverte((o) => !o)}
      >
        <Icone nom="aide" />
      </button>
      <span ref={bulle} id={id} role="tooltip" hidden={!ouverte} className="bulle">
        {texte}
      </span>
    </span>
  );
}
