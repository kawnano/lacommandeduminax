import type { Metadata } from "next";
import Link from "next/link";
import { NomEdition } from "@/components/accueil/NomEdition";
import { Suspense } from "react";
import { Palmares } from "@/components/palmares/Palmares";
import { Chargement } from "@/components/ui/Chargement";
import { Erreur } from "@/components/ui/Erreur";
import { Icone } from "@/components/ui/Icone";
import { palmares } from "@/server/lecture/palmares";

export const metadata: Metadata = { title: "Les gagnants" };

export default function PagePalmares({ params }: PageProps<"/historique/[id]">) {
  return (
    <div className="awards">
      <Suspense fallback={<Chargement lignes={5} />}>
        <Contenu params={params} />
      </Suspense>
    </div>
  );
}

async function Contenu({ params }: { params: PageProps<"/historique/[id]">["params"] }) {
  const { id } = await params;
  const r = await palmares(id);
  if (!r.ok) return <Erreur erreur={r.erreur} message={r.message} />;
  const e = r.donnees.edition;
  return (
    <>
      <div className="pile-serree justify-items-start">
        <Link href="/historique" className="rond -ml-2" aria-label="Toutes les éditions">
          <Icone nom="gauche" />
        </Link>
        <div className="titre-edition">
          <NomEdition nom={e.nom} annee={e.annee} numero={e.numero} Balise="h1" />
        </div>
        <div className="grid w-full gap-1 sm:flex sm:w-auto sm:items-center sm:gap-2">
          <Link href={`/recap/bande/${encodeURIComponent(e.id)}`} className="bouton">
            Voir le récap
          </Link>
          <div className="flex flex-wrap gap-2">
            <Link href={`/ceremonie?edition=${encodeURIComponent(e.id)}`} className="bouton texte petit">
              Revoir en diaporama
            </Link>
            <a href={`/api/editions/${encodeURIComponent(e.id)}/palmares/image`} download={`${e.nom}-${e.annee}.png`} className="bouton texte petit">
              Télécharger l&apos;image
            </a>
          </div>
        </div>
      </div>
      <Palmares palmares={r.donnees} />
    </>
  );
}
