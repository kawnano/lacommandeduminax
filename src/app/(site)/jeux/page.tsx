import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { cartesJeux } from "@/components/jeux/cartes";
import { Rangements } from "@/components/jeux/Rangements";
import { RejoindrePartie } from "@/components/jeux/RejoindrePartie";
import { Chargement } from "@/components/ui/Chargement";
import { Icone } from "@/components/ui/Icone";
import { widgetContrat } from "@/server/contrat/lecture";
import { etiquettes } from "@/lib/progression";
import { lireMesJeux } from "@/server/jeux-ranges/lecture";
import { partiesDuMembre } from "@/server/presence/service";
import { moi } from "@/server/lecture/comptes";
import { commandeDuJour, commandeVisiteur } from "@/server/progression/lecture";
import { partage } from "@/server/apercu/liens";

export const metadata: Metadata = { title: "Jeux", description: "Seul ou à plusieurs, presque tous sans compte.", ...partage("Les jeux", "Seul ou à plusieurs, presque tous sans compte.", "jeux") };

/**
 * Tous les jeux, une affiche chacun, dans une seule grille (le PO, 19/12 : pas de séparation, la pastille de l'affiche dit seul ou à plusieurs).
 * En haut, le code d'une partie (toujours la première chose) et les classements ; dessous, les rangements, qui ne gardent que certains jeux
 * de la grille (le PO, 24/12, docs/design/jeux-ranges/). Sans compte aussi.
 */
export default function PageJeux() {
  return (
    <div className="jeux">
      <h1 className="cache">Jeux</h1>
      <div className="jeux-barre">
        <RejoindrePartie />
        <Link href="/jeux/classements" className="jeux-classements" aria-label="Classements">
          <Icone nom="trophee" />
          <span>Classements</span>
        </Link>
      </div>
      <Suspense fallback={<Chargement lignes={2} />}>
        <Grille />
      </Suspense>
    </div>
  );
}

async function Grille() {
  const m = await moi();
  const [contrat, commande, mesJeux, parties] = await Promise.all([m ? widgetContrat() : null, m ? commandeDuJour(m.compteId) : commandeVisiteur(), lireMesJeux(m?.compteId ?? null), m ? partiesDuMembre(m.compteId) : []]);
  const cartes = cartesJeux({ connecte: Boolean(m), contrat, defis: etiquettes(commande) });
  return <Rangements key={m?.compteId ?? "visiteur"} cartes={cartes} mesJeux={mesJeux} membre={m ? { parties, figurine: m.figurine } : undefined} />;
}
