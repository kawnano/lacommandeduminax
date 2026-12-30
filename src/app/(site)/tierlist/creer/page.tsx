import type { Metadata } from "next";
import { Suspense } from "react";
import { Creer } from "@/components/tierlist/Creer";
import { NomsBande } from "@/components/tierlist/noms";
import { nomsBande } from "@/server/lecture/bande";
import { partage } from "@/server/apercu/liens";

export const metadata: Metadata = { title: "Nouvelle tierlist", description: "Classe tout, de S à D.", ...partage("Tierlist", "Classe tout, de S à D.", "tierlist") };

export default function PageCreer() {
  return (
    <Suspense>
      <AvecNoms />
    </Suspense>
  );
}

/** Les surnoms des figurines (`src/lib/bande.ts`). */
async function AvecNoms() {
  return (
    <NomsBande noms={await nomsBande()}>
      <Creer />
    </NomsBande>
  );
}
