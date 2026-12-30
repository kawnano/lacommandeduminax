"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { LONGUEUR_PHRASE, LONGUEUR_POINT, MAX_POINTS, type Avis } from "@/lib/recos";
import { useRecos } from "./contexte";
import { Objet, Tete } from "./morceaux";
import { Fleche } from "./Reactions";

type Sorte = "plus" | "moins";
const SORTES: [Sorte, string, string][] = [
  ["plus", "Les plus", "Un plus"],
  ["moins", "Les moins", "Un moins"],
];

/** Une phrase se lit en gros ; au-delà, c'est un texte. */
const LONG = 80;
/** Fermé, on voit le début du texte et les premiers points. */
const POINTS_VUS = 2;

const vide = (a: Avis) => !a.phrase && !a.plus.length && !a.moins.length;

/** Ce qu'il en dit : l'essentiel d'abord, tout le reste d'un toucher. */
export function TexteAvis({ avis }: { avis: Avis }) {
  const boite = useRef<HTMLDivElement>(null);
  const [ouvert, setOuvert] = useState(false);
  const [coupe, setCoupe] = useState(false);
  const cache = SORTES.some(([s]) => avis[s].length > POINTS_VUS);

  useEffect(() => {
    const b = boite.current;
    if (!b || ouvert) return;
    const voir = () => setCoupe([...b.querySelectorAll("[data-coupe]")].some((e) => e.scrollHeight > e.clientHeight + 2));
    const taille = new ResizeObserver(voir);
    taille.observe(b);
    return () => taille.disconnect();
  }, [ouvert, avis]);

  if (vide(avis)) return null;
  const points = SORTES.flatMap(([s, , un]) => (ouvert ? avis[s] : avis[s].slice(0, POINTS_VUS)).map((texte, i) => ({ s, un, i, texte })));
  return (
    <div ref={boite} className="avis" data-ouvert={ouvert ? "" : undefined} data-long={avis.phrase.length > LONG || avis.phrase.includes("\n") ? "" : undefined} data-points={points.length ? "" : undefined}>
      {avis.phrase && (
        <p className="avis-texte" data-coupe="">
          {avis.phrase}
        </p>
      )}
      {points.length > 0 && (
        <ul className="points">
          {points.map(({ s, un, i, texte }) => (
            <li key={s + i}>
              <Objet nom={`les-${s}`} />
              <span data-coupe="">
                <span className="cache">{un} : </span>
                {texte}
              </span>
            </li>
          ))}
        </ul>
      )}
      {(ouvert || coupe || cache) && (
        <button
          type="button"
          className="tout-lire"
          aria-expanded={ouvert}
          onClick={() => {
            flushSync(() => setOuvert(!ouvert));
            if (ouvert) boite.current?.scrollIntoView({ block: "nearest" });
          }}
        >
          {ouvert ? "Réduire" : "Tout lire"}
        </button>
      )}
    </div>
  );
}

/** Ce qu'on était en train d'écrire, gardé si la feuille se ferme par mégarde. */
const brouillons = new Map<string, Avis>();
const RIEN: Avis = { phrase: "", plus: [], moins: [] };

export function useAvis(cle: string) {
  const [avis, setAvis] = useState(() => brouillons.get(cle) ?? RIEN);
  return {
    avis,
    changer: (a: Avis) => {
      brouillons.set(cle, a);
      setAvis(a);
    },
    /** Parti : le brouillon ne sert plus. Rend l'erreur telle quelle. */
    parti: (erreur: string | null) => {
      if (!erreur) brouillons.delete(cle);
      return erreur;
    },
  };
}

/** Un champ qui grandit avec son texte, aussi là où `field-sizing` n'existe pas. */
function Texte({ ref, ...props }: Omit<React.ComponentProps<"textarea">, "ref"> & { ref?: React.RefObject<HTMLTextAreaElement | null> }) {
  const ici = useRef<HTMLTextAreaElement>(null);
  const champ = ref ?? ici;
  useLayoutEffect(() => {
    const c = champ.current;
    if (!c || CSS.supports("field-sizing", "content")) return;
    c.style.height = "auto";
    c.style.height = `${c.scrollHeight}px`;
  }, [champ, props.value]);
  return <textarea ref={champ} {...props} />;
}

/** Une ligne par point : la suivante arrive dès qu'on écrit, une ligne vide ne compte pas. */
function Points({ sorte, un, points, changer }: { sorte: Sorte; un: string; points: string[]; changer: (l: string[]) => void }) {
  const liste = useRef<HTMLUListElement>(null);
  const lignes = points.at(-1)?.trim() && points.length < MAX_POINTS ? [...points, ""] : points;
  const aller = (i: number) => liste.current?.querySelectorAll("textarea")[i]?.focus();
  return (
    <ul ref={liste} className="points" data-sorte={sorte}>
      {lignes.map((texte, i) => (
        <li key={i}>
          <Objet nom={`les-${sorte}`} />
          <Texte
            rows={1}
            maxLength={LONGUEUR_POINT}
            enterKeyHint="next"
            aria-label={`${un}, ${i + 1}`}
            placeholder={un}
            value={texte}
            onChange={(e) => changer(lignes.with(i, e.target.value.replace(/\n/g, " ")))}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.nativeEvent.isComposing) {
                e.preventDefault();
                aller(i + 1);
              } else if (e.key === "Backspace" && !texte && i > 0) {
                e.preventDefault();
                aller(i - 1);
                changer(lignes.toSpliced(i, 1));
              }
            }}
          />
        </li>
      ))}
    </ul>
  );
}

/** Mon avis, dans la bulle de ma figurine : dire pourquoi, noter les plus et les moins si on veut, et la flèche pour envoyer. */
export function MonAvis({ avis, changer, envoie, erreur, focus = false }: { avis: Avis; changer: (a: Avis) => void; envoie: boolean; erreur: string | null; focus?: boolean }) {
  const { moi } = useRecos();
  const champ = useRef<HTMLTextAreaElement>(null);
  const bulle = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (focus) champ.current?.focus({ preventScroll: true });
  }, [focus]);
  return (
    <>
      <div className="parole mienne">
        <Tete de={moi} />
        <div ref={bulle} className="mon-avis">
          <Texte ref={champ} rows={2} maxLength={LONGUEUR_PHRASE} placeholder="Dis pourquoi…" aria-label="Ton avis" value={avis.phrase} onChange={(e) => changer({ ...avis, phrase: e.target.value })} />
          {SORTES.map(([s, , un]) => avis[s].length > 0 && <Points key={s} sorte={s} un={un} points={avis[s]} changer={(l) => changer({ ...avis, [s]: l })} />)}
          <div className="bas-avis">
            {SORTES.map(
              ([s, nom]) =>
                !avis[s].length && (
                  <button
                    key={s}
                    type="button"
                    className="geste"
                    onClick={() => {
                      flushSync(() => changer({ ...avis, [s]: [""] }));
                      bulle.current?.querySelector<HTMLTextAreaElement>(`[data-sorte=${s}] textarea`)?.focus();
                    }}
                  >
                    <Objet nom={`les-${s}`} />
                    {nom}
                  </button>
                ),
            )}
            <button className="rond envoi" aria-label="Envoyer" disabled={envoie} aria-busy={envoie}>
              <Fleche />
            </button>
          </div>
        </div>
      </div>
      {erreur && (
        <p className="sous" role="alert">
          {erreur}
        </p>
      )}
    </>
  );
}
