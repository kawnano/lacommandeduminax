import "@/styles/atelier.css";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { APPARENCE_NEUTRE } from "@/lib/atelier";
import { Atelier } from "@/components/atelier/Atelier";
import { Chargement } from "@/components/ui/Chargement";
import { Erreur } from "@/components/ui/Erreur";
import { Icone } from "@/components/ui/Icone";
import { maFigurinePerso, moi } from "@/server/lecture/comptes";

export const metadata: Metadata = { title: "Ma figurine" };

/** L'atelier (maquette validée par le PO le 18/12, docs/design/atelier/) : créer ou modifier sa figurine, pas à pas. */
export default function PageAtelier() {
  return (
    <Suspense fallback={<Chargement />}>
      <Contenu />
    </Suspense>
  );
}

async function Contenu() {
  const m = await moi();
  if (!m) return <Erreur titre="Ma figurine" erreur="NON_CONNECTE" message="Connecte-toi pour créer ta figurine." />;
  const perso = await maFigurinePerso(m.compteId);
  return (
    <div className="at-page">
      <div className="at-tete">
        <Link href="/profil" className="rond" aria-label="Revenir au profil">
          <Icone nom="gauche" />
        </Link>
        <h1>Ma figurine</h1>
      </div>
      <Atelier depart={perso?.apparence ?? APPARENCE_NEUTRE} portee={!!perso && perso.id === m.figurine} nom={m.nomAffiche} />
    </div>
  );
}
