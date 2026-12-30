import type { Metadata } from "next";
import { EntreeFile } from "@/components/file/EntreeFile";
import { partage } from "@/server/apercu/liens";

export const metadata: Metadata = { title: "La file", description: "Rangez-vous sans parler, de 2 à 12.", ...partage("La file", "Rangez-vous sans parler, de 2 à 12.", "file") };

/** Créer un salon de La file, ou en rejoindre un avec son code. Sans compte aussi. */
export default function PageFile() {
  return <EntreeFile />;
}
