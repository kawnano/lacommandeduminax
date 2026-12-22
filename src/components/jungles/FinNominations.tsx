"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import type { EditionDTO, PaquetDTO } from "@/lib/types";
import { EventailCartes } from "@/components/cartes/EventailCartes";
import { NomJungles } from "@/components/cartes/NomJungles";
import { Icone } from "@/components/ui/Icone";
import { aSonEnseigne, imageSoir } from "./decors";

/**
 * L'écran de fin, après « Terminer » (maquette des récaps en cartes validée le 18/12) : trois de mes cartes en éventail,
 * déjà retournées, et « Voir mes cartes » qui mène au paquet. Les cartes arrivent juste après (mes réponses viennent de changer).
 */
export function FinNominations({ edition, aFaire = 0, onAFaire }: { edition: EditionDTO; aFaire?: number; onAFaire?: () => void }) {
  const [paquet, setPaquet] = useState<PaquetDTO | null>(null);

  useEffect(() => {
    const arret = new AbortController();
    fetch(`/api/editions/${encodeURIComponent(edition.id)}/cartes`, { signal: arret.signal, cache: "no-store" })
      .then((r) => (r.ok ? (r.json() as Promise<PaquetDTO>) : null))
      .then((p) => p && setPaquet(p))
      .catch(() => {});
    return () => arret.abort();
  }, [edition.id]);

  const ouvertes = paquet?.cartes.filter((c) => !c.fermee).length ?? 0;
  // Au vote, des questions passées se disent d'abord, et le bouton rouge y ramène.
  const incomplet = edition.phase === "vote" && aFaire > 0 && Boolean(onAFaire);
  const reste = `${aFaire} question${aFaire > 1 ? "s" : ""} sans réponse`;
  return (
    <section className="fin-cartes gs-fin" aria-labelledby="fin-titre">
      <div className="gs-fin-scene">
        {/* eslint-disable-next-line @next/next/no-img-element -- la scène de l'affiche, déjà réduite */}
        <img src={imageSoir("scene-couche")} alt="" width={1120} height={963} decoding="async" draggable={false} />
        {aSonEnseigne(edition.nom) && (
          // eslint-disable-next-line @next/next/no-img-element -- le titre en ampoules, déjà réduit
          <img className="enseigne" src={imageSoir("enseigne")} alt={`${edition.nom} ${edition.annee}`} width={900} height={260} draggable={false} />
        )}
      </div>
      {!aSonEnseigne(edition.nom) && <NomJungles nom={edition.nom} annee={edition.annee} numero={edition.numero} forme="grand" />}
      <h1 id="fin-titre">{incomplet ? reste : edition.phase === "vote" ? "Ton vote est enregistré." : "Tes nominations sont envoyées."}</h1>
      {incomplet && (
        <button type="button" className="bouton" onClick={onAFaire}>
          Y répondre
          <Icone nom="droite" />
        </button>
      )}
      <div className="fin-cartes-eventail">{paquet && <EventailCartes paquet={paquet} />}</div>
      <p>{ouvertes ? `Ton récap est prêt : ${ouvertes} carte${ouvertes > 1 ? "s" : ""} à partager.` : "Modifiable jusqu'à la fin de l'étape."}</p>
      <Link href={`/recap/${encodeURIComponent(edition.id)}?depuis=jungles`} className={incomplet ? "bouton second" : "bouton"}>
        Voir mes cartes
      </Link>
      {!incomplet && aFaire > 0 && onAFaire && (
        <button type="button" className="bouton second" onClick={onAFaire}>
          {reste}
          <Icone nom="droite" />
        </button>
      )}
      <Link href="/" className="bouton texte">
        Retour à l&apos;accueil
      </Link>
    </section>
  );
}
