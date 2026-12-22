"use client";

import { useEffect, useRef, useState, type ReactNode, type TouchEvent } from "react";
import { Piste } from "@/components/jungles/Piste";
import { SonArrivee } from "@/components/son/SonArrivee";
import { Icone } from "@/components/ui/Icone";

/**
 * Un thème par écran, avec la piste des thèmes en haut (comme aux propositions, au vote et aux nommés).
 * On passe d'un thème à l'autre par la piste, le bouton du bas ou en glissant le doigt.
 */
export function ParTheme({ groupes }: { groupes: { theme: string; contenu: ReactNode }[] }) {
  const [ici, setIci] = useState(0);
  const [sens, setSens] = useState<"avant" | "arriere">("avant");
  const toucher = useRef<{ x: number; y: number; t: number } | null>(null);
  const haut = useRef<HTMLDivElement>(null);
  const premier = useRef(true);

  useEffect(() => {
    if (premier.current) {
      premier.current = false;
      return;
    }
    haut.current?.scrollIntoView({ block: "start" });
  }, [ici]);

  if (groupes.length === 0) return null;
  const groupe = groupes[ici];

  function aller(i: number) {
    if (i < 0 || i >= groupes.length || i === ici) return;
    setSens(i > ici ? "avant" : "arriere");
    setIci(i);
  }
  function finGlisse(e: TouchEvent) {
    const d = toucher.current;
    toucher.current = null;
    if (!d || (e.target as HTMLElement).closest("details, a, button")) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - d.x;
    if (Math.abs(dx) < 70 || Math.abs(dx) < 2 * Math.abs(t.clientY - d.y) || Date.now() - d.t > 700) return;
    aller(dx < 0 ? ici + 1 : ici - 1);
  }

  return (
    <div
      ref={haut}
      className="par-theme flex flex-1 flex-col gap-4"
      onTouchStart={(e) => (toucher.current = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() })}
      onTouchEnd={finGlisse}
    >
      <SonArrivee effet="gagnants" />
      <Piste
        themes={groupes.map((g, k) => ({ nom: g.theme, numero: k, indices: [0] }))}
        actuel={ici}
        faitesDuTheme={() => 0}
        onOuvrir={(t) => aller(t.numero)}
      />
      <section key={ici} className={`pile glisse ${sens}`} aria-labelledby="par-theme-titre">
        <h2 id="par-theme-titre" className="titre-question">
          {groupe.theme}
        </h2>
        {groupe.contenu}
      </section>
      {groupes.length > 1 && (
        <nav aria-label="Thèmes" className="suite-themes">
          <button type="button" className="rond" onClick={() => aller(ici - 1)} disabled={ici === 0} aria-label="Thème précédent">
            <Icone nom="gauche" />
          </button>
          {ici < groupes.length - 1 && (
            <button type="button" className="bouton second" onClick={() => aller(ici + 1)}>
              {groupes[ici + 1].theme}
              <Icone nom="droite" />
            </button>
          )}
        </nav>
      )}
    </div>
  );
}
