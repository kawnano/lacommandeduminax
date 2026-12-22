"use client";

import Link from "next/link";
import { useEffect } from "react";
import { imageBande } from "@/lib/figurines";

/** Quelque chose a cassé pendant l'affichage : on le dit en français, et on peut réessayer sans perdre la page. */
export default function PageEnPanne({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <main className="page etroit introuvable">
      {/* eslint-disable-next-line @next/next/no-img-element -- image de notre serveur */}
      <img src={imageBande("/bande/entiere/gorille.webp")} alt="" width={480} height={640} />
      <h1 className="titre-question">Quelque chose a cassé.</h1>
      <p className="doux">Ce n&apos;est pas toi. Réessaie.</p>
      <button type="button" className="bouton" onClick={retry}>
        Réessayer
      </button>
      <Link href="/" className="bouton texte">
        Retour à l&apos;accueil
      </Link>
    </main>
  );
}
