import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Chargement } from "@/components/ui/Chargement";
import { Erreur } from "@/components/ui/Erreur";
import { NomEdition } from "@/components/accueil/NomEdition";
import { Icone } from "@/components/ui/Icone";
import { historique } from "@/server/lecture/edition";

export const metadata: Metadata = { title: "Les éditions" };

export default function PageHistorique() {
  return (
    <>
      <h1 className="titre-page">Les éditions</h1>
      <Suspense fallback={<Chargement />}>
        <Liste />
      </Suspense>
    </>
  );
}

async function Liste() {
  const r = await historique();
  if (!r.ok) return <Erreur pleine erreur={r.erreur} message={r.message} />;
  if (r.donnees.length === 0) return <p className="vide doux">Aucune édition terminée pour l&apos;instant.</p>;
  // Chaque édition est une affiche jaune comme celle de 2026 (titre d'enseigne, numéro en traits, année sur l'étiquette) : on la touche pour voir ses gagnants.
  // Pas de préchargement : il ajoutait environ 3 Ko par édition à la page (et le palmarès a son propre écran de chargement).
  return (
    <ul className="affiches-passees">
      {r.donnees.map((e) => (
        <li key={e.id}>
          <Link href={`/historique/${e.id}`} prefetch={false} className="affiche-passee">
            <NomEdition nom={e.nom} annee={e.annee} numero={e.numero} Balise="b" />
            <span className="affiche-passee-voir">
              Voir les gagnants
              <Icone nom="droite" />
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
