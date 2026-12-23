import type { Metadata } from "next";
import { Suspense } from "react";
import { Bazar } from "@/components/bazar/Bazar";
import { Chargement } from "@/components/ui/Chargement";
import { Erreur } from "@/components/ui/Erreur";
import { moi } from "@/server/lecture/comptes";
import { commandeDuJour } from "@/server/progression/lecture";

export const metadata: Metadata = { title: "Le Bazar" };

export default function PageBazar({ searchParams }: PageProps<"/bazar">) {
  return (
    <Suspense fallback={<Chargement lignes={2} />}>
      <Contenu searchParams={searchParams} />
    </Suspense>
  );
}

async function Contenu({ searchParams }: Pick<PageProps<"/bazar">, "searchParams">) {
  const [m, { objet }] = await Promise.all([moi(), searchParams]);
  if (!m) return <Erreur titre="Le Bazar" erreur="NON_CONNECTE" message="Le Bazar habille ta figurine. Il te faut un compte." />;
  const commande = await commandeDuJour(m.compteId);
  if (!commande) return <Erreur titre="Le Bazar" erreur="INTROUVABLE" message="Le Bazar est fermé un instant." />;
  const depart = typeof objet === "string" ? objet : null;
  return <Bazar key={depart} initiale={commande} figurine={m.figurine} depart={depart} />;
}
