"use client";

import dynamic from "next/dynamic";
import { usePathname } from "next/navigation";
import type { TomateDTO } from "@/lib/recos";

const TomatesRecues = dynamic(() => import("./TomatesRecues"), { ssr: false });

/** Les tomates reçues s'ouvrent à la visite suivante, sur n'importe quelle page, sauf pendant une partie. Leur code ne se charge que s'il y en a. */
export function TomatesAuPassage({ tomates, figurine }: { tomates: TomateDTO[]; figurine: string }) {
  const chemin = usePathname();
  return chemin.startsWith("/jouer") ? null : <TomatesRecues tomates={tomates} figurine={figurine} />;
}
