import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Suspense, type ReactNode } from "react";
import type { EditionResumeDTO } from "@/lib/types";
import { Affiche } from "@/components/accueil/Affiche";
import { NomEdition } from "@/components/accueil/NomEdition";
import { Nommes } from "@/components/jungles/Nommes";
import { Questionnaire } from "@/components/jungles/Questionnaire";
import { Chargement } from "@/components/ui/Chargement";
import { Erreur } from "@/components/ui/Erreur";
import { Icone } from "@/components/ui/Icone";
import { Jouet } from "@/components/site/Jouet";
import { imageBande } from "@/lib/figurines";
import { moi } from "@/server/lecture/comptes";
import { editionEnCours, historique, vitrine } from "@/server/lecture/edition";

const APERCU = { title: "The Jungles 2026", description: "Les awards de l'année, entre nous. Propose, vote, puis la cérémonie." };
export const metadata: Metadata = {
  title: "The Jungles",
  description: APERCU.description,
  openGraph: { type: "website", locale: "fr_FR", siteName: "La Commande du Minax", ...APERCU },
  twitter: { card: "summary_large_image", ...APERCU },
};
export const viewport: Viewport = { themeColor: "#f1d68c" };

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
          <EnCours>
            <Affiche edition={await vitrine()} perso={null} connecte={false} />
          </EnCours>
        </div>
      </div>
    );
  }
  const r = await editionEnCours();
  if (!r.ok) return <Erreur erreur={r.erreur} message={r.message} />;
  const edition = r.donnees;
  const q = (await searchParams).q;
  const demande = typeof q === "string" ? q : null;

  if (demande && edition && (edition.phase === "propositions" || edition.phase === "vote")) {
    return (
      <div className="awards">
        <Questionnaire key={`${edition.id}-${edition.phase}`} edition={edition} moiId={m.compteId} depart={demande} />
      </div>
    );
  }
  if (demande === "nommes" && edition?.phase === "nominations") {
    return (
      <div className="awards">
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
        <EnCours>
          <Affiche edition={vue} perso={edition} connecte admin={m.adminSite} etiquette />
        </EnCours>
        {passees.map((e) => (
          <CarteEdition key={e.id} edition={e} />
        ))}
      </div>
    </div>
  );
}

/** L'édition en cours. Sur ordinateur la carte est haute : le roi gobelin y garde les lieux. */
function EnCours({ children }: { children: ReactNode }) {
  return (
    <div className="edition-en-cours">
      {children}
      {/* eslint-disable-next-line @next/next/no-img-element -- figurine déjà réduite, chargée seulement quand elle est affichée */}
      <img className="edition-roi" src={imageBande("/bande/entiere/gobelin.webp")} alt="" width={480} height={640} loading="lazy" decoding="async" draggable={false} />
    </div>
  );
}

/** Une édition finie : son nom d'enseigne, ses gagnants et son récap. */
function CarteEdition({ edition }: { edition: EditionResumeDTO }) {
  return (
    <section className="carte-edition" aria-labelledby={`edition-${edition.id}`}>
      <span className="etiquette-edition">Terminée</span>
      <NomEdition nom={edition.nom} annee={edition.annee} numero={edition.numero} id={`edition-${edition.id}`} />
      <Jouet nom="trophee" />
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
