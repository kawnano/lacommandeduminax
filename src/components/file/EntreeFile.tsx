"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AccueilJeu, SaisieCode, JaiUnCode } from "@/components/jeux/accueil";
import { FicheJeu } from "@/components/jeux/fiche";
import { FICHES } from "@/components/jeux/fiches";
import { useDepart } from "@/components/jeux/useDepart";
import type { Resultat } from "@/lib/types";
import { MessageErreur } from "@/components/ui/Erreur";
import { DemoFile } from "./DemoFile";
import { Jouet } from "@/components/site/Jouet";

/** L'accueil de La file : une manche du grand huit se joue toute seule, puis « Créer un salon » ; le code reçu, replié en dessous. */
export function EntreeFile() {
  const router = useRouter();
  const [erreur, setErreur] = useState<string | null>(null);
  const { enCours: cree, commencer, renoncer } = useDepart();

  async function creer() {
    commencer();
    try {
      const r = (await (await fetch("/api/file", { method: "POST" })).json()) as Resultat<{ code: string }>;
      if (r.ok) return router.push(`/jouer/${r.donnees.code}`);
      setErreur(r.message);
    } catch {
      setErreur("Réseau coupé. Réessaie.");
    }
    renoncer();
  }
  const bouton = (
    <button type="button" className="bouton large" aria-busy={cree} disabled={cree} onClick={creer}>
      <Jouet nom="manette" />
      Créer un salon
    </button>
  );

  return (
    <AccueilJeu
      className="lf lf-accueil"
      classeFeuille="lf"
      titre="La file"
      phrase="En équipe. Sans dire son numéro."
      demo={<DemoFile />}
      aide={
        <>
          <FicheJeu fiche={FICHES.file} />
          {bouton}
        </>
      }
      action={bouton}
      second={
        <>
          <JaiUnCode>{() => <SaisieCode />}</JaiUnCode>
          <MessageErreur texte={erreur} />
        </>
      }
    />
  );
}
