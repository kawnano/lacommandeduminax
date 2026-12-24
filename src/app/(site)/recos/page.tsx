import type { Metadata } from "next";
import { Suspense } from "react";
import { Recos } from "@/components/recos/Recos";
import { Chargement } from "@/components/ui/Chargement";
import { Erreur } from "@/components/ui/Erreur";
import { filRecos } from "@/server/recos/lecture";

export const metadata: Metadata = { title: "Recos" };

export default function PageRecos({ searchParams }: PageProps<"/recos">) {
  return (
    <Suspense fallback={<Chargement lignes={3} />}>
      <Contenu searchParams={searchParams} />
    </Suspense>
  );
}

async function Contenu({ searchParams }: Pick<PageProps<"/recos">, "searchParams">) {
  const [r, { importer, youtube }] = await Promise.all([filRecos(), searchParams]);
  if (!r.ok) return <Erreur titre="Recos" erreur={r.erreur} message={r.erreur === "NON_CONNECTE" ? "Films, sons, restos, bons plans : ce que tes amis conseillent. Il te faut un compte." : r.message} />;
  return <Recos initial={r.donnees} importer={typeof importer === "string" ? importer : null} refus={youtube === "refuse"} />;
}
