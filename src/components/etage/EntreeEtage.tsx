"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { AccueilJeu, JaiUnCode, SaisieCode } from "@/components/jeux/accueil";
import { GestesQuiz } from "@/components/jeux/aide";
import { FicheJeu } from "@/components/jeux/fiche";
import { FICHES } from "@/components/jeux/fiches";
import { MessageErreur } from "@/components/ui/Erreur";
import { useAmbiance } from "@/components/son/useAmbiance";
import type { Resultat } from "@/lib/types";
import { DemoEtage } from "./DemoEtage";
import { Jouet } from "@/components/site/Jouet";

/** L'accueil du jeu : une montée se joue toute seule, puis « Ouvrir une cabine ». Avec ou sans compte. */
export function EntreeEtage() {
  const router = useRouter();
  const [envoi, setEnvoi] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  useAmbiance("etage");

  const ouvrir = async () => {
    setEnvoi(true);
    setErreur(null);
    try {
      const r = (await (await fetch("/api/etage", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" })).json()) as Resultat<{ code: string }>;
      if (r.ok) return router.push(`/jouer/${r.donnees.code}`);
      setErreur(r.message);
    } catch {
      setErreur("Réseau coupé. Réessaie.");
    }
    setEnvoi(false);
  };
  const bouton = (
    <button type="button" className="bouton large" disabled={envoi} aria-busy={envoi} onClick={() => void ouvrir()}>
      <Jouet nom="manette" />
      Ouvrir une cabine
    </button>
  );

  return (
    <AccueilJeu
      className="de"
      classeFeuille="de"
      clavier="quiz"
      titre="Dernier étage"
      phrase="Quinze étages. La majorité répond."
      demo={<DemoEtage />}
      aide={
        <>
          <FicheJeu fiche={FICHES.etage} />
          <GestesQuiz />
          <p>On peut descendre avant, avec le gain.</p>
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
