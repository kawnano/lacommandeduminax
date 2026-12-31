"use client";

import { useEffect, useRef } from "react";
import { imageSite } from "@/lib/images";
import { THEME_DE, quand, type RecoDTO } from "@/lib/recos";
import { Icone } from "@/components/ui/Icone";
import { TexteAvis } from "./Avis";
import { useRecos } from "./contexte";
import { DECORS, caler } from "./decor";
import { ImageOeuvre, Ou, Tete } from "./morceaux";
import { Dire, Mots, Reactions, useRepartie } from "./Reactions";

/** Ce que dit celui qui conseille, avec sa tête. */
export function Parole({ r, repartie }: { r: RecoDTO; repartie?: string | null }) {
  const { nom, maintenant } = useRecos();
  return (
    <div className="parole">
      <Tete de={r.de} />
      <div className="r-dit" data-repartie={repartie ? "" : undefined}>
        <TexteAvis avis={r} />
        {repartie && <p className="r-reagit">{repartie}</p>}
        <small>
          {nom(r.de)} · {quand(r.creeLe, maintenant)}
        </small>
        <small className="r-titre">{[r.titre, r.precision].filter(Boolean).join(", ")}</small>
      </div>
    </div>
  );
}

/** L'œuvre en grand, dans le lieu en 3D de son genre. */
export function EnGrand({ r, deListe }: { r: RecoDTO; deListe: boolean }) {
  const { ouvrir } = useRecos();
  const boite = useRef<HTMLElement>(null);
  const decor = useRef<HTMLImageElement>(null);
  const oeuvre = useRef<HTMLDivElement>(null);
  const bande = useRef<HTMLDivElement>(null);
  const [repartie, repondre] = useRepartie(r.de);
  const theme = THEME_DE[r.genre];

  useEffect(() => {
    const [b, d, o, t] = [boite.current, decor.current, oeuvre.current, bande.current];
    if (!b || !d || !o || !t) return;
    const taille = new ResizeObserver(() => caler(b, { decor: d, oeuvre: o }, theme, t.offsetTop));
    taille.observe(b);
    taille.observe(t);
    return () => taille.disconnect();
  }, [theme]);

  return (
    <article ref={boite} className="lieu" data-lieu={theme} style={{ "--sol": DECORS[theme].sol } as React.CSSProperties} aria-label={r.titre}>
      {/* eslint-disable-next-line @next/next/no-img-element -- décor fixe servi par notre serveur */}
      <img ref={decor} src={imageSite(`/recos/lieu-${theme}.webp`)} alt="" className="r-decor" draggable={false} />
      <i className="nuit" />
      <div ref={oeuvre} className="r-oeuvre">
        <ImageOeuvre genre={r.genre} image={r.image} pressee />
      </div>
      <button type="button" className="rond r-ferme" aria-label={deListe ? "Retour à ma liste" : "Fermer"} onClick={() => ouvrir(deListe ? { quoi: "liste" } : null)}>
        <Icone nom="croix" />
      </button>
      <div ref={bande} className="r-bande">
        <Parole r={r} repartie={repartie} />
        <Ou r={r} retour={{ quoi: "grand", id: r.id, deListe }} />
        <Reactions r={r} cible={oeuvre} repondre={repondre} />
        <div className="dire">
          <Mots r={r} derniers={1} />
          <Dire r={r} />
        </div>
      </div>
    </article>
  );
}
