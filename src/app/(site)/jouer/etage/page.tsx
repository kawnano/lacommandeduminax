import type { Metadata } from "next";
import { EntreeEtage } from "@/components/etage/EntreeEtage";
import { partage } from "@/server/apercu/liens";

export const metadata: Metadata = { title: "Dernier étage", description: "15 étages de quiz, de 1 à 8.", ...partage("Dernier étage", "15 étages de quiz, de 1 à 8.", "etage") };

/** L'accueil de Dernier étage : les règles en images, puis ouvrir une cabine et envoyer le lien. Avec ou sans compte. */
export default function PageEtage() {
  return <EntreeEtage />;
}
