import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { EntreeTierlist } from "@/components/tierlist/Entree";
import { personnes } from "@/components/tierlist/Planche";
import { accueilTierlist } from "@/server/tierlist/lecture";
import { partage } from "@/server/apercu/liens";

export const metadata: Metadata = { title: "Tierlist", description: "Classe tout, de S à D.", ...partage("Tierlist", "Classe tout, de S à D.", "tierlist") };

/** L'accueil de la Tierlist : la démo et le titre tout de suite, les actions quand les tierlists sont lues. */
export default function PageTierlist() {
  return (
    <EntreeTierlist
      actions={
        <Suspense fallback={<span className="bouton large tl-accueil-attente" aria-hidden="true" />}>
          <Actions />
        </Suspense>
      }
    />
  );
}

/** « Classer » la tierlist des membres quand il y en a une, sinon « Créer une tierlist » ; le reste en petit. */
async function Actions() {
  const { surLesMembres: duJour, connecte } = await accueilTierlist();
  const toutes = (
    <>
      <Link href="/tierlist/toutes" className="bouton texte petit">
        Toutes les tierlists
      </Link>
      {connecte && (
        <Link href="/tierlist/statistiques" className="bouton texte petit">
          Statistiques
        </Link>
      )}
    </>
  );
  if (!duJour)
    return (
      <>
        <Link href="/tierlist/creer" className="bouton large">
          Créer une tierlist
        </Link>
        <div className="tl-accueil-liens">{toutes}</div>
      </>
    );
  return (
    <>
      <Link href={`/tierlist/${duJour.id}`} className="bouton large">
        Classer
      </Link>
      <p className="tl-accueil-quoi">
        {duJour.titre} · {personnes(duJour.nbClassements)}
      </p>
      <div className="tl-accueil-liens">
        <Link href="/tierlist/creer" className="bouton texte petit">
          Créer une tierlist
        </Link>
        {toutes}
      </div>
    </>
  );
}
