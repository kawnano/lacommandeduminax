import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Paquet } from "@/components/cartes/Paquet";
import { Erreur } from "@/components/ui/Erreur";
import { paquetTous } from "@/lib/cartes";
import { palmares } from "@/server/lecture/palmares";

export const metadata: Metadata = { title: "Le récap de tout le monde" };
export const viewport: Viewport = { themeColor: "#f1d68c", viewportFit: "cover" };

/** Le récap de tout le monde d'une édition publiée (archive comprise), en paquet de cartes comme le mien. */
export default function PageRecapTous({ params }: PageProps<"/recap/bande/[id]">) {
  return (
    <Suspense fallback={<main className="kc-racine" />}>
      <Contenu params={params} />
    </Suspense>
  );
}

async function Contenu({ params }: Pick<PageProps<"/recap/bande/[id]">, "params">) {
  const { id } = await params;
  const retour = `/historique/${encodeURIComponent(id)}`;
  const p = await palmares(id);
  if (!p.ok || p.donnees.edition.phase !== "publiee") {
    return (
      <main className="page pile flex-1 content-center py-10">
        <div className="awards">
          <Erreur titre="Le récap de tout le monde" erreur={p.ok ? "MAUVAISE_PHASE" : p.erreur} message={p.ok ? "Les gagnants ne sont pas encore publiés." : p.message} retour="/historique" />
        </div>
      </main>
    );
  }
  return <Paquet paquet={paquetTous(p.donnees)} retour={retour} />;
}
