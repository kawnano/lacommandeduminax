import type { Metadata } from "next";
import { Suspense } from "react";
import { Jeu } from "@/components/tierlist/Jeu";
import { NomsBande } from "@/components/tierlist/noms";
import { Chargement } from "@/components/ui/Chargement";
import { Erreur } from "@/components/ui/Erreur";
import { nomsBande } from "@/server/lecture/bande";
import { pageTierlist } from "@/server/tierlist/lecture";
import { partage } from "@/server/apercu/liens";

export const metadata: Metadata = { title: "Tierlist", description: "Classe tout, de S à D.", ...partage("Tierlist", "Classe tout, de S à D.", "tierlist") };

export default function PageTierlist({ params }: PageProps<"/tierlist/[id]">) {
  return (
    <Suspense fallback={<Chargement lignes={6} />}>
      <Contenu params={params} />
    </Suspense>
  );
}

async function Contenu({ params }: { params: PageProps<"/tierlist/[id]">["params"] }) {
  const { id } = await params;
  const r = await pageTierlist(id);
  if (!r.ok) return <Erreur erreur={r.erreur} message={r.message} />;
  // Une clé par compte et par tierlist : changer de compte repart d'un jeu propre.
  return (
    <NomsBande noms={await nomsBande()}>
      <Jeu key={`${r.donnees.tierlist.id}:${r.donnees.moi?.id ?? "visiteur"}`} page={r.donnees} />
    </NomsBande>
  );
}
