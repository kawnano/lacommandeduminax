"use client";

import { useState } from "react";
import { AccueilJeu, JaiUnCode, SaisieCode } from "@/components/jeux/accueil";
import { FicheJeu } from "@/components/jeux/fiche";
import { FICHES } from "@/components/jeux/fiches";
import { MessageErreur } from "@/components/ui/Erreur";
import { CreerSalon } from "./CreerSalon";
import { DemoBalance } from "./DemoBalance";

/** L'aide de La balance : sa fiche (src/components/jeux/fiches.tsx). */
export function AideBalance() {
  return <FicheJeu fiche={FICHES.balance} />;
}

/** L'accueil de La balance : une manche se joue toute seule, puis « Créer un salon » ; le code reçu, replié en dessous. */
export function Entree() {
  const [erreur, setErreur] = useState<string | null>(null);
  const bouton = <CreerSalon className="bouton large" echec={setErreur} />;
  return (
    <AccueilJeu
      className="bp bl-accueil"
      classeFeuille="bp"
      titre="La balance"
      phrase="Une cible cachée. Un seul indice."
      demo={<DemoBalance />}
      aide={
        <>
          <AideBalance />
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
