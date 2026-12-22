import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { CarteJeu } from "@/components/jeux/CarteJeu";
import { PartiesGrille } from "@/components/jeux/PartiesGrille";
import { cartesJeux } from "@/components/jeux/cartes";
import { RejoindrePartie } from "@/components/jeux/RejoindrePartie";
import { Chargement } from "@/components/ui/Chargement";
import { Icone } from "@/components/ui/Icone";
import { widgetContrat } from "@/server/contrat/lecture";
import { etiquettes } from "@/lib/progression";
import { partiesDuMembre } from "@/server/presence/service";
import { moi } from "@/server/lecture/comptes";
import { commandeDuJour, commandeVisiteur } from "@/server/progression/lecture";

export const metadata: Metadata = { title: "Jeux" };

/**
 * Tous les jeux, une affiche chacun, dans une seule grille (le PO, 19/12 : pas de séparation, la pastille de l'affiche dit seul ou à plusieurs).
 * En haut, le code d'une partie (toujours la première chose) et les classements. Sans compte aussi.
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
  const [contrat, commande] = m ? await Promise.all([widgetContrat(), commandeDuJour(m.compteId)]) : [null, await commandeVisiteur()];
  const cartes = cartesJeux({ connecte: Boolean(m), contrat, defis: etiquettes(commande) });
  return (
    <ul className="grille-jeux">
      {m && <PartiesGrille parties={await partiesDuMembre(m.compteId)} moi={m.figurine} />}
      {cartes.map((c, i) => (
        <li key={c.id}>
          <CarteJeu carte={c} taille="grande" tot={i < 4} vedette={i === 0} membre={Boolean(m)} />
        </li>
      ))}
    </ul>
  );
}
