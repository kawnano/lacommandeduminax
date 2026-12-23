import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Diaporama } from "@/components/ceremonie/Diaporama";
import { EnTete } from "@/components/site/EnTete";
import { Erreur } from "@/components/ui/Erreur";
import { editionEnCours } from "@/server/lecture/edition";
import { palmares } from "@/server/lecture/palmares";

export const metadata: Metadata = { title: "Cérémonie" };
export const viewport: Viewport = { themeColor: "#f1d68c" };

/** Plein écran, sans en-tête : c'est l'écran partagé sur Discord. */
export default function PageCeremonie({ searchParams }: PageProps<"/ceremonie">) {
  return (
    <Suspense fallback={<div className="ceremonie fixed inset-0" />}>
      <Contenu searchParams={searchParams} />
    </Suspense>
  );
}

async function Contenu({ searchParams }: { searchParams: PageProps<"/ceremonie">["searchParams"] }) {
  const demandee = (await searchParams).edition;
  let id = typeof demandee === "string" ? demandee : null;
  if (!id) {
    const e = await editionEnCours();
    if (!e.ok) return <Centre><Erreur titre="La cérémonie" erreur={e.erreur} message={e.message} /></Centre>;
    id = e.donnees?.id ?? null;
  }
  if (!id) return <Centre><p className="vide doux">Aucune édition.</p></Centre>;
  const r = await palmares(id);
  if (!r.ok) return <Centre><Erreur titre="La cérémonie" erreur={r.erreur} message={r.message} /></Centre>;
  const pas = Number((await searchParams).pas);
  return (
    <Diaporama
      palmares={r.donnees}
      retour={typeof demandee === "string" ? `/historique/${id}` : "/admin"}
      depart={Number.isInteger(pas) && pas > 0 ? pas : 0}
    />
  );
}

/** Rien à projeter (pas connecté, pas d'édition) : le haut du site revient, pour repartir. */
function Centre({ children }: { children: React.ReactNode }) {
  return (
    <>
      <EnTete />
      <main className="page flex flex-1 flex-col justify-center py-10">{children}</main>
    </>
  );
}
