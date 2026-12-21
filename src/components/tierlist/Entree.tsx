"use client";

import type { ReactNode } from "react";
import { AccueilJeu } from "@/components/jeux/accueil";
import { FicheJeu } from "@/components/jeux/fiche";
import { FICHES } from "@/components/jeux/fiches";
import { DemoTierlist } from "./DemoTierlist";

/**
 * L'accueil de la Tierlist (docs/design/accueil-jeux/) : une tierlist se joue toute seule, puis « Classer ».
 * Les actions viennent de la page (elles dépendent des tierlists en base) ; la liste complète est dans /tierlist/toutes.
 */
export function EntreeTierlist({ actions }: { actions: ReactNode }) {
  return (
    <AccueilJeu
      className="tl-accueil"
      titre="Tierlist"
      phrase="Classe tout, de S à D."
      demo={<DemoTierlist />}
      aide={
        <>
          <FicheJeu fiche={FICHES.tierlist} />
          <p>Sans compte, ton classement reste sur cet appareil. Avec un compte, tu vois qui pense comme toi.</p>
        </>
      }
      action={actions}
    />
  );
}
