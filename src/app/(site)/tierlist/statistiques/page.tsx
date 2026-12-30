import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Statistiques } from "@/components/tierlist/Statistiques";
import { Chargement } from "@/components/ui/Chargement";
import { Erreur } from "@/components/ui/Erreur";
import { Icone } from "@/components/ui/Icone";
import { statsTierlists } from "@/server/tierlist/lecture";
import { partage } from "@/server/apercu/liens";

export const metadata: Metadata = { title: "Statistiques des tierlists", description: "Classe tout, de S à D.", ...partage("Tierlist", "Classe tout, de S à D.", "tierlist") };

/** Les statistiques des tierlists sur les membres : un record par carte, puis chacun sur l'ardoise. Avec un compte. */
export default function PageStatistiques() {
  return (
    <>
      <div className="tl-large flex items-center gap-2">
        <Link href="/tierlist" className="rond -ml-2" aria-label="Accueil de la Tierlist">
          <Icone nom="gauche" />
        </Link>
        <h1 className="titre-page">Statistiques</h1>
      </div>
      <Suspense fallback={<Chargement lignes={6} />}>
        <Contenu />
      </Suspense>
    </>
  );
}

async function Contenu() {
  const r = await statsTierlists();
  if (!r.ok) return <Erreur erreur={r.erreur} message={r.message} />;
  if (!r.donnees.total)
    return (
      <div className="vide">
        <p className="doux">Personne n&apos;a encore classé les membres.</p>
        <Link href="/tierlist/creer" className="bouton">
          Créer une tierlist
        </Link>
      </div>
    );
  return <Statistiques stats={r.donnees} />;
}
