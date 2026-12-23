import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Paquet } from "@/components/cartes/Paquet";
import { Erreur } from "@/components/ui/Erreur";
import { paquetPerso } from "@/lib/cartes";
import { recap } from "@/server/lecture/recap";

export const metadata: Metadata = { title: "Mon récap" };
export const viewport: Viewport = { themeColor: "#f1d68c", viewportFit: "cover" };

/** Mon récap en paquet de cartes (sans le haut du site) : mes réponses, complétées après la cérémonie. */
export default function PageRecap({ params, searchParams }: PageProps<"/recap/[id]">) {
  return (
    <Suspense fallback={<main className="kc-racine" />}>
      <Contenu params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Contenu({ params, searchParams }: Pick<PageProps<"/recap/[id]">, "params" | "searchParams">) {
  const { id } = await params;
  const depuis = (await searchParams).depuis;
  const retour = depuis === "jungles" ? "/jungles?q=recap" : "/profil";
  const r = await recap(id);
  if (!r.ok) {
    return (
      <main className="page pile flex-1 content-center py-10">
        <div className="awards">
          <Erreur titre="Mon récap" erreur={r.erreur} message={r.message} retour={retour} />
        </div>
      </main>
    );
  }
  return <Paquet paquet={paquetPerso(r.donnees)} retour={retour} />;
}
