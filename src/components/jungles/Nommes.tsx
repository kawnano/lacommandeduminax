"use client";

import Link from "next/link";
import { useEffect, useRef, useState, type TouchEvent } from "react";
import type { EditionDTO } from "@/lib/types";
import { consigneDatee, detailCandidat, nomCandidat } from "@/components/libelles";
import { Icone } from "@/components/ui/Icone";
import { Visuel, formeDe } from "./champs/ChoixCandidats";
import { Animateur } from "./Animateur";
import { decorDuTheme } from "./decors";
import { Piste } from "./Piste";

/**
 * Étape « nominations » : les nommés, un thème par écran, avec la même piste qu'aux propositions.
 * La même disposition que les questions : la figurine et le décor du thème, chaque nommé dans son cadre d'or.
 * On passe d'un thème à l'autre par la piste, les boutons du bas ou en glissant le doigt.
 */
export function Nommes({ edition }: { edition: EditionDTO }) {
  const themes = edition.themes
    .map((t, numero) => ({ nom: t.nom, numero, categories: t.questions.filter((q) => q.type === "categorie") }))
    .filter((t) => t.categories.length > 0);
  const [ici, setIci] = useState(0);
  const [sens, setSens] = useState<"avant" | "arriere">("avant");
  const toucher = useRef<{ x: number; y: number; t: number } | null>(null);
  const premier = useRef(true);

  useEffect(() => {
    if (premier.current) {
      premier.current = false;
      return;
    }
    window.scrollTo({ top: 0 });
  }, [ici]);

  if (themes.length === 0) return <p className="doux">Pas de nommés.</p>;
  const theme = themes[ici];
  const dernier = ici === themes.length - 1;
  const animateur = { rang: theme.numero, theme: theme.nom, cle: theme.nom, choix: 0, phrase: "Et les nommés sont…" };

  function aller(i: number) {
    if (i < 0 || i >= themes.length || i === ici) return;
    setSens(i > ici ? "avant" : "arriere");
    setIci(i);
  }
  function finGlisse(e: TouchEvent) {
    const d = toucher.current;
    toucher.current = null;
    if (!d) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - d.x;
    if (Math.abs(dx) < 70 || Math.abs(dx) < 2 * Math.abs(t.clientY - d.y) || Date.now() - d.t > 700) return;
    aller(dx < 0 ? ici + 1 : ici - 1);
  }

  return (
    <div
      className="questionnaire gs-nommes"
      data-decor={decorDuTheme(theme.nom, theme.numero).id}
      onTouchStart={(e) => (toucher.current = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: Date.now() })}
      onTouchEnd={finGlisse}
    >
      <div className="avancement">
        <div className="flex items-baseline justify-between gap-3">
          <h1 className="fort">Les nommés</h1>
          <span className="petit doux">{consigneDatee("nominations", edition.calendrier).replace("Les nommés sont connus. ", "")}</span>
        </div>
        <Piste
          themes={themes.map((t, k) => ({ nom: t.nom, numero: k, indices: t.categories.map((_, j) => j) }))}
          actuel={ici}
          faitesDuTheme={() => 0}
          onOuvrir={(t) => aller(t.numero)}
        />
      </div>

      <section key={ici} className={`question-corps pile glisse ${sens}`} aria-labelledby="nommes-theme">
        <div className="tete-question">
          <h2 id="nommes-theme" className="titre-question">
            {theme.nom}
          </h2>
          <Animateur {...animateur} variante="titre" />
        </div>
        {theme.categories.map((q) => {
          const nommes = edition.nommes[q.id] ?? [];
          const forme = formeDe(q);
          return (
            <section key={q.id} className="pile-serree">
              <h3 className="fort">{q.titre}</h3>
              {nommes.length === 0 ? (
                <p className="petit doux">Pas de nommés.</p>
              ) : (
                <ul className="mur">
                  {nommes.map((c) => {
                    const detail = detailCandidat(c);
                    return (
                      <li key={c.cle}>
                        <span className="tuile">
                          <span className={`tuile-image forme-${forme}`}>
                            <Visuel candidat={c} />
                          </span>
                          <b>{nomCandidat(c)}</b>
                          {detail && <span className="tuile-detail">{detail}</span>}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          );
        })}
      </section>

      <aside className="ta-commande">
        <Animateur {...animateur} variante="scene" />
        <nav aria-label="Thèmes" className="bas-questions">
        <button type="button" className="rond" onClick={() => aller(ici - 1)} disabled={ici === 0} aria-label="Thème précédent">
          <Icone nom="gauche" />
        </button>
        {dernier ? (
          <Link href="/" className="bouton second">
            Retour à l&apos;accueil
          </Link>
        ) : (
          <button type="button" className="bouton second" onClick={() => aller(ici + 1)}>
            {themes[ici + 1].nom}
            <Icone nom="droite" />
          </button>
        )}
        </nav>
      </aside>
    </div>
  );
}
