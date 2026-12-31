"use client";

import { useEffect, useRef, useState } from "react";
import { imageSite } from "@/lib/images";
import { THEME_DE, quand, type GenreReco, type RecoDTO, type Verbe } from "@/lib/recos";
import { Icone } from "@/components/ui/Icone";
import { useAnnonce } from "./Annonce";
import { TexteAvis } from "./Avis";
import { useRecos } from "./contexte";
import { DECORS, cadrer } from "./decor";
import { ImageOeuvre, Objet, Ou, Tete, precisionDe } from "./morceaux";
import { Dire, Mots, Reactions, useRepartie } from "./Reactions";

const FORME: Partial<Record<GenreReco, number>> = { musique: 1, playlist: 1, resto: 0.926, bonplan: 0.926 };
const LARGE = "(min-width: 46rem)";

/** Encore dedans : c'est dit à côté de l'heure. */
const ENCORE: Record<Verbe, string> = { regarde: "le regarde", ecoute: "l'écoute", lit: "le lit", joue: "y joue" };

/** Une reco dans le fil : l'œuvre en entier, les réactions juste dessous, le titre, puis qui la conseille avec son avis, et les mots. */
export function Affiche({ r, neuve, premiere }: { r: RecoDTO; neuve: boolean; premiere: boolean }) {
  const { moi, admin, maintenant, nom, ouvrir } = useRecos();
  const lieu = useRef<HTMLSpanElement>(null);
  const decor = useRef<HTMLImageElement>(null);
  const oeuvre = useRef<HTMLSpanElement>(null);
  const champ = useRef<HTMLInputElement>(null);
  const [parle, setParle] = useState(false);
  const [repartie, repondre] = useRepartie(r.de);
  const theme = THEME_DE[r.genre];
  const nbMots = r.mots.length;
  const lancer = useAnnonce(r);

  useEffect(() => {
    const boite = lieu.current;
    if (!boite || !decor.current || !oeuvre.current) return;
    const place = { decor: decor.current, oeuvre: oeuvre.current };
    const large = matchMedia(LARGE);
    const ajuster = () => {
      if (large.matches) cadrer(boite, place, theme);
      else for (const e of [place.decor, place.oeuvre]) e.removeAttribute("style");
      boite.dataset.pret = "";
    };
    const taille = new ResizeObserver(ajuster);
    taille.observe(boite);
    large.addEventListener("change", ajuster);
    return () => {
      taille.disconnect();
      large.removeEventListener("change", ajuster);
    };
  }, [theme]);

  return (
    <article className={`post${neuve ? " neuve" : ""}`} data-reco={r.id} aria-label={r.titre}>
      <button type="button" className="r-visuel" style={{ "--sol": DECORS[theme].sol } as React.CSSProperties} aria-label={`${r.titre}, en grand`} onClick={(e) => ((e.target as Element).closest(".r-clap") ? lancer() : ouvrir({ quoi: "grand", id: r.id }))}>
        <span ref={lieu} className="lieu3d" data-lieu={theme} style={{ "--forme": FORME[r.genre] ?? 0.667 } as React.CSSProperties}>
          {/* eslint-disable-next-line @next/next/no-img-element -- décor fixe servi par notre serveur ; jamais chargé au téléphone, où il est caché */}
          <img ref={decor} src={imageSite(`/recos/lieu-${theme}.webp`)} alt="" className="r-decor" loading="lazy" decoding="async" draggable={false} />
          <span ref={oeuvre} className="r-oeuvre">
            <ImageOeuvre genre={r.genre} image={r.image} pressee={premiere} />
            {/* Le même geste que « Bande-annonce » sous le titre, à portée de doigt : le bouton nommé reste celui-là. */}
            {r.annonce && <Objet nom="clap" className="r-clap" />}
          </span>
        </span>
      </button>
      <div className="gestes">
        <Reactions r={r} cible={oeuvre} repondre={repondre} />
        <button
          type="button"
          className="jeton parler"
          aria-expanded={parle}
          aria-label={`Écrire un mot${nbMots ? `, ${nbMots}` : ""}`}
          onClick={() => {
            setParle(!parle);
            if (!parle) requestAnimationFrame(() => champ.current?.focus({ preventScroll: true }));
          }}
        >
          <Objet nom="bulle" className="jouet3d" />
          <b className="nb-mots">{nbMots || ""}</b>
        </button>
      </div>
      <div className="corps-post">
        <div className="nom-oeuvre">
          <h2>{r.titre}</h2>
          <small>{precisionDe(r)}</small>
          <Ou r={r} />
        </div>
        <div className="qui-dit">
          <header>
            <button type="button" className="de-qui" onClick={() => ouvrir({ quoi: "moment", de: r.de })}>
              <Tete de={r.de} />
              <span>
                <b>{nom(r.de)}</b>
                <small>
                  {quand(r.creeLe, maintenant)}
                  {r.encore && ` · ${ENCORE[r.encore]} en ce moment`}
                </small>
              </span>
            </button>
            {(r.de === moi || admin) && (
              <button type="button" className="rond retirer" aria-label={`Retirer ${r.titre}`} onClick={() => ouvrir({ quoi: "retirer", id: r.id })}>
                <Icone nom="poubelle" />
              </button>
            )}
          </header>
          {(repartie || r.phrase || r.plus.length > 0 || r.moins.length > 0) && (
            <div className="r-dit bulle-dit" data-repartie={repartie ? "" : undefined}>
              <TexteAvis avis={r} />
              {repartie && <p className="r-reagit">{repartie}</p>}
            </div>
          )}
        </div>
        <Mots r={r} derniers={2} />
        <div className="echange" data-ferme={parle ? undefined : ""}>
          <Dire r={r} champ={champ} />
        </div>
      </div>
    </article>
  );
}
