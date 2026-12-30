import type { Metadata } from "next";
import { Suspense } from "react";
import { Jeu } from "@/components/tierlist/Jeu";
import { NomsBande } from "@/components/tierlist/noms";
import { Chargement } from "@/components/ui/Chargement";
import { Erreur } from "@/components/ui/Erreur";
import { nomsBande } from "@/server/lecture/bande";
import { pageTierlist } from "@/server/tierlist/lecture";

export const metadata: Metadata = { title: "Tierlist" };

export default function PageTierlist({ params, searchParams }: PageProps<"/tierlist/[id]">) {
  return (
    <Suspense fallback={<Chargement lignes={6} />}>
      <Contenu params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function Contenu({ params, searchParams }: Pick<PageProps<"/tierlist/[id]">, "params" | "searchParams">) {
  const [{ id }, { de, p }] = await Promise.all([params, searchParams]);
  const r = await pageTierlist(id, { de: typeof de === "string" ? de : undefined, p: typeof p === "string" ? p : undefined });
  if (!r.ok) return <Erreur erreur={r.erreur} message={r.message} />;
  // Une clé par compte et par tierlist : changer de compte repart d'un jeu propre.
  return (
    <NomsBande noms={await nomsBande()}>
      <Jeu key={`${r.donnees.tierlist.id}:${r.donnees.moi?.id ?? "visiteur"}`} page={r.donnees} />
    </NomsBande>
  );
}
