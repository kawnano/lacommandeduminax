import type { Metadata } from "next";
import { Suspense } from "react";
import { Ecrire } from "@/components/contrat/Ecrire";
import { Chargement } from "@/components/ui/Chargement";
import { Erreur } from "@/components/ui/Erreur";
import { aViser } from "@/server/contrat/lecture";
import { connection } from "next/server";

export const metadata: Metadata = { title: "Écrire un contrat" };

export default function PageEcrire() {
  return (
    <Suspense fallback={<Chargement lignes={3} />}>
      <Contenu />
    </Suspense>
  );
}

async function Contenu() {
  await connection();
  const r = await aViser();
  if (!r.ok) return <Erreur titre="Écrire un contrat" erreur={r.erreur} message={r.message} />;
  return <Ecrire membres={r.donnees} />;
}
