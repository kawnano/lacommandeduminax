import type { Metadata } from "next";
import { Entree } from "@/components/balance/Entree";
import { partage } from "@/server/apercu/liens";

export const metadata: Metadata = { title: "La balance", description: "Le cadran à deux bouts, de 2 à 12.", ...partage("La balance", "Le cadran à deux bouts, de 2 à 12.", "balance") };

/** Créer un salon de La balance, ou en rejoindre un avec son code. Sans compte aussi. */
export default function PageJouer() {
  return <Entree />;
}
