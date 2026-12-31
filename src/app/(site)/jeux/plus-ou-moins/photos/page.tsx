import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Chargement } from "@/components/ui/Chargement";
import { Icone } from "@/components/ui/Icone";
import { creditsPhotos, pageLicence, pagePhoto } from "@/server/plus-ou-moins/photos";

export const metadata: Metadata = { title: "Photos de Plus ou moins" };

/** Qui a pris chaque photo de Plus ou moins : leurs licences libres demandent de le dire. */
export default function PagePhotos({ searchParams }: { searchParams: Promise<{ de?: string }> }) {
  return (
    <article className="tes-donnees">
      <div className="classements-tete">
        <Link href="/jeux/plus-ou-moins" className="rond" aria-label="Retour au jeu">
          <Icone nom="gauche" />
        </Link>
        <h1 className="titre-page">Photos de Plus ou moins</h1>
      </div>
      <p>
        Des photos libres de <a href="https://commons.wikimedia.org">Wikimedia Commons</a>, réduites et recadrées. Merci à celles et ceux qui les ont prises.
      </p>
      <Suspense fallback={<Chargement lignes={4} />}>
        <Credits searchParams={searchParams} />
      </Suspense>
    </article>
  );
}

async function Credits({ searchParams }: { searchParams: Promise<{ de?: string }> }) {
  const { de } = await searchParams;
  const listes = creditsPhotos();
  const choisie = listes.find((l) => l.id === de) ?? listes[0];
  if (!choisie) return null;
  return (
    <>
      <nav className="credits-listes" aria-label="Sortes de photos">
        {listes.map((l) => (
          <Link key={l.id} href={`/jeux/plus-ou-moins/photos?de=${l.id}`} prefetch={false} scroll={false} aria-current={l === choisie ? "page" : undefined}>
            {l.nom} <small>{l.photos.length.toLocaleString("fr-FR")}</small>
          </Link>
        ))}
      </nav>
      <ul>
        {choisie.photos.map((p) => {
          const licence = pageLicence(p.licence);
          return (
            <li key={p.id}>
              <a href={pagePhoto(p.fichier)}>{p.nom}</a> : {p.auteur}, {licence ? <a href={licence}>{p.licence}</a> : p.licence}
            </li>
          );
        })}
      </ul>
    </>
  );
}
