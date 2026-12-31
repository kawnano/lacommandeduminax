"use client";

import { useEffect, useRef, useState } from "react";
import type { RecoDTO } from "@/lib/recos";
import { useAmbiance } from "@/components/son/useAmbiance";
import { Icone } from "@/components/ui/Icone";
import { useRecos, type Ouverte } from "./contexte";
import { Objet, imageDe } from "./morceaux";

const LECTEUR = "https://www.youtube-nocookie.com";
export const surYoutube = (video: string) => `https://www.youtube.com/watch?v=${video}`;

/** Lance la bande-annonce : ici quand YouTube le permet, sinon chez lui. */
export function useAnnonce(r: RecoDTO, retour?: Ouverte) {
  const { ouvrir } = useRecos();
  return () => {
    if (!r.annonce) return;
    if (r.annonce.ici) ouvrir({ quoi: "annonce", id: r.id, retour });
    else window.open(surYoutube(r.annonce.video), "_blank", "noopener,noreferrer");
  };
}

/** La petite télé : un morceau de l'affiche passe dans son écran. La même lance la bande-annonce partout. */
export function Tele({ r, className = "" }: { r: RecoDTO; className?: string }) {
  const { src } = imageDe(r.genre, r.image);
  return (
    <span className={`tele ${className}`.trim()}>
      <i>
        {/* eslint-disable-next-line @next/next/no-img-element -- la même affiche, déjà chargée */}
        <img src={src} alt="" loading="lazy" decoding="async" draggable={false} />
      </i>
      <Objet nom="ecran" />
    </span>
  );
}

/** Le bouton posé à côté de « Regarder ». */
export function BoutonAnnonce({ r, retour }: { r: RecoDTO; retour?: Ouverte }) {
  const lancer = useAnnonce(r, retour);
  if (!r.annonce) return null;
  if (r.annonce.ici)
    return (
      <button type="button" onClick={lancer}>
        <Tele r={r} />
        <span>Bande-annonce</span>
      </button>
    );
  return (
    <a href={surYoutube(r.annonce.video)} target="_blank" rel="noopener noreferrer">
      <Tele r={r} />
      <span>
        Bande-annonce
        <small>YouTube</small>
      </span>
    </a>
  );
}

/**
 * La salle : la vidéo en grand devant les couleurs de l'affiche. Le lecteur de YouTube (version sans cookie, non modifiée)
 * ne se charge qu'ici, après le toucher. S'il refuse de la lire chez nous, il le dit par un message : on propose YouTube.
 */
export function Annonce({ r, video, retour }: { r: RecoDTO; video: string; retour?: Ouverte }) {
  const { ouvrir } = useRecos();
  const cadre = useRef<HTMLIFrameElement>(null);
  const [refusee, setRefusee] = useState(false);
  const { src } = imageDe(r.genre, r.image);

  // La musique du site se tait pendant la bande-annonce.
  useAmbiance(null);

  useEffect(() => {
    const ecouter = (e: MessageEvent) => {
      if (e.origin !== LECTEUR || e.source !== cadre.current?.contentWindow || typeof e.data !== "string") return;
      try {
        if ((JSON.parse(e.data) as { event?: string }).event === "onError") setRefusee(true);
      } catch {
        // Un autre message du lecteur : rien à faire.
      }
    };
    addEventListener("message", ecouter);
    return () => removeEventListener("message", ecouter);
  }, []);

  return (
    <div className="r-salle">
      {/* eslint-disable-next-line @next/next/no-img-element -- la même affiche, floue, pour le fond */}
      <img src={src} alt="" className="salle-fond" aria-hidden="true" />
      <button type="button" className="rond r-ferme" aria-label="Fermer" onClick={() => ouvrir(retour ?? null)}>
        <Icone nom="croix" />
      </button>
      {refusee ? (
        <a className="ecran refusee" href={surYoutube(video)} target="_blank" rel="noopener noreferrer">
          <Tele r={r} />
          Voir sur YouTube
        </a>
      ) : (
        <iframe
          ref={cadre}
          className="ecran"
          src={`${LECTEUR}/embed/${video}?autoplay=1&playsinline=1&rel=0&hl=fr&enablejsapi=1`}
          title={`Bande-annonce : ${r.titre}`}
          allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
          onLoad={() => cadre.current?.contentWindow?.postMessage(JSON.stringify({ event: "listening", id: 1, channel: "widget" }), LECTEUR)}
        />
      )}
      <h2>{r.titre}</h2>
    </div>
  );
}
