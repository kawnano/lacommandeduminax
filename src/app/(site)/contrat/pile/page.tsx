import type { Metadata } from "next";
import { Suspense } from "react";
import { Pile } from "@/components/contrat/Pile";
import { Chargement } from "@/components/ui/Chargement";
import { Erreur } from "@/components/ui/Erreur";
import { pileContrat } from "@/server/contrat/lecture";

export const metadata: Metadata = { title: "La pile du parrain" };

export default function PagePile() {
  return (
    <Suspense fallback={<Chargement lignes={6} />}>
      <Contenu />
    </Suspense>
  );
}

/** Admin : la pile du parrain, pour retirer une mission (jamais l'auteur, jamais qui l'a reçue). */
async function Contenu() {
  const r = await pileContrat();
  if (!r.ok) return <Erreur titre="La pile du parrain" erreur={r.erreur} message={r.message} />;
  return <Pile missions={r.donnees} />;
}
