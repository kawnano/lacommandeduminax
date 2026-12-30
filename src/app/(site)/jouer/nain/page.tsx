import type { Metadata } from "next";
import { connection } from "next/server";
import { Suspense } from "react";
import { EntreeNain } from "@/components/nain/EntreeNain";
import { Chargement } from "@/components/ui/Chargement";
import { modeSimulation } from "@/server/mode";
import { identiteDuCompte } from "@/server/salons/joueur";
import { partage } from "@/server/apercu/liens";

export const metadata: Metadata = { title: "Le nain et les 5 questions", description: "Un quiz en duel.", ...partage("Le nain et les 5 questions", "Un quiz en duel.", "nain") };

/** Défier quelqu'un en ligne, ou ouvrir un salon et envoyer le lien. Sans compte : le salon seulement. */
export default function PageNain() {
  return (
    <Suspense fallback={<Chargement lignes={3} />}>
      <Contenu />
    </Suspense>
  );
}

async function Contenu() {
  await connection();
  const compte = modeSimulation() ? null : await identiteDuCompte();
  return <EntreeNain connecte={!!compte} />;
}
