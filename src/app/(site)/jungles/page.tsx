import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import type { EditionResumeDTO } from "@/lib/types";
import { Affiche } from "@/components/accueil/Affiche";
import { NomEdition } from "@/components/accueil/NomEdition";
import { imageSoir, srcSetSoir } from "@/components/jungles/decors";
import { Nommes } from "@/components/jungles/Nommes";
import { Questionnaire } from "@/components/jungles/Questionnaire";
import { Chargement } from "@/components/ui/Chargement";
import { Erreur } from "@/components/ui/Erreur";
import { Icone } from "@/components/ui/Icone";
import { moi } from "@/server/lecture/comptes";
import { editionEnCours, historique, vitrine } from "@/server/lecture/edition";

const APERCU = { title: "The Jungles 2026", description: "Les awards de l'année, entre nous. Propose, vote, puis la cérémonie." };
export const metadata: Metadata = {
  title: "The Jungles",
  description: APERCU.description,
  openGraph: { type: "website", locale: "fr_FR", siteName: "La Commande du Minax", ...APERCU },
  twitter: { card: "summary_large_image", ...APERCU },
};

/**
 * The Jungles (le PO, 18/12, docs/design/navigation/README.md) : une carte par édition, l'édition en cours en grand,
 * les éditions finies à côté avec leurs gagnants et leur récap. Avec `?q=` : les questions de l'édition en cours
 * (`?q=suite` reprend où on en était), ou les nommés (`?q=nommes`).
 */
export default function PageJungles({ searchParams }: PageProps<"/jungles">) {
  return (
    <Suspense fallback={<Chargement lignes={4} />}>
      <Contenu searchParams={searchParams} />
    </Suspense>
  );
}

async function Contenu({ searchParams }: { searchParams: PageProps<"/jungles">["searchParams"] }) {
  const m = await moi();
  // Sans compte : l'affiche des awards, avec l'étape, la date et l'invitation à créer son compte.
  if (!m) {
    return (
      <div className="editions">
        <h1 className="cache">The Jungles</h1>
        <div className="editions-grille">
          <Affiche edition={await vitrine()} perso={null} connecte={false} />
        </div>
      </div>
    );
  }
  const r = await editionEnCours();
  if (!r.ok) return <Erreur titre="The Jungles" erreur={r.erreur} message={r.message} />;
  const edition = r.donnees;
  const q = (await searchParams).q;
  const demande = typeof q === "string" ? q : null;

  if (demande && edition && (edition.phase === "propositions" || edition.phase === "vote")) {
    return (
      <div className="awards grand-soir">
        <Questionnaire key={`${edition.id}-${edition.phase}`} edition={edition} moiId={m.compteId} depart={demande} />
      </div>
    );
  }
  if (demande === "nommes" && edition?.phase === "nominations") {
    return (
      <div className="awards grand-soir">
        <Nommes edition={edition} />
      </div>
    );
  }

  const [vue, h] = await Promise.all([vitrine(), historique()]);
  const passees = (h.ok ? h.donnees : []).filter((e) => e.id !== vue?.id).sort((a, b) => b.annee - a.annee);
  return (
    <div className="editions">
      <h1 className="cache">The Jungles</h1>
      <div className="editions-grille">
        <Affiche edition={vue} perso={edition} connecte admin={m.adminSite} etiquette />
        {passees.map((e) => (
          <CarteEdition key={e.id} edition={e} />
        ))}
      </div>
    </div>
  );
}

/** Une édition finie : le rideau est retombé, la coupe reste sous le projecteur ; ses gagnants et son récap. */
function CarteEdition({ edition }: { edition: EditionResumeDTO }) {
  return (
    <section className="carte-edition gs-finie" aria-labelledby={`edition-${edition.id}`}>
      <picture>
        <source type="image/avif" srcSet={srcSetSoir("rideau", "avif")} />
        <img className="gs-fond" src={imageSoir("rideau")} srcSet={srcSetSoir("rideau", "webp")} alt="" width={600} height={960} loading="lazy" decoding="async" draggable={false} />
      </picture>
      <span className="etiquette-edition">Terminée</span>
      <NomEdition nom={edition.nom} annee={edition.annee} numero={edition.numero} id={`edition-${edition.id}`} />
      <div className="carte-edition-actions">
        <Link href={`/historique/${edition.id}`} prefetch={false} className="bouton second">
          <Icone nom="trophee" />
          Les gagnants
        </Link>
        <Link href={`/recap/bande/${edition.id}`} prefetch={false} className="bouton second">
          <Icone nom="lecture" />
          Le récap
        </Link>
      </div>
    </section>
  );
}
