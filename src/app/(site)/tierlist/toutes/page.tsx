/* eslint-disable @next/next/no-img-element -- portraits et pochettes déjà à la bonne taille */
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { FIGURINES_BANDE, type Famille } from "@/lib/tierlist";
import { Planche, personnes } from "@/components/tierlist/Planche";
import { portrait } from "@/components/tierlist/portrait";
import { Chargement } from "@/components/ui/Chargement";
import { Erreur } from "@/components/ui/Erreur";
import { Icone } from "@/components/ui/Icone";
import { listeTierlists } from "@/server/tierlist/lecture";
import { partage } from "@/server/apercu/liens";

export const metadata: Metadata = { title: "Toutes les tierlists", description: "Classe tout, de S à D.", ...partage("Tierlist", "Classe tout, de S à D.", "tierlist") };

const ORDRE: (Famille | "Les tiennes")[] = ["Les tiennes", "Les membres", "Musique", "Animes", "Jeux", "Films", "Livres", "En vrac"];

/** Toutes les tierlists, rangées par sujet (depuis l'accueil de la Tierlist, « Toutes les tierlists »). */
export default function PageTierlists() {
  return (
    <>
      <div className="tl-large flex items-center gap-2">
        <Link href="/tierlist" className="rond -ml-2" aria-label="Accueil de la Tierlist">
          <Icone nom="gauche" />
        </Link>
        <h1 className="titre-page">Toutes les tierlists</h1>
      </div>
      <Suspense fallback={<Chargement lignes={6} />}>
        <Liste />
      </Suspense>
    </>
  );
}

async function Liste() {
  const r = await listeTierlists();
  if (!r.ok) return <Erreur erreur={r.erreur} message={r.message} />;
  const { tierlists } = r.donnees;
  const duJour = tierlists.find((t) => t.famille === "Les membres");
  const autres = tierlists.filter((t) => t !== duJour);
  const rayons = ORDRE.map((f) => ({ f, liste: autres.filter((t) => (f === "Les tiennes" ? t.deMoi : !t.deMoi && t.famille === f)) })).filter((x) => x.liste.length);
  return (
    <div className="pile tl-large">
      {duJour ? (
        <section className="tl-du-jour" aria-labelledby="tl-jour">
          <h2 id="tl-jour">{duJour.titre}</h2>
          <div className="tl-foule" aria-hidden="true">
            {FIGURINES_BANDE.map((f) => (
              <img key={f} className="tl-tete" {...portrait(f)} sizes="38px" alt="" width={38} height={38} />
            ))}
          </div>
          <p className="doux petit">{personnes(duJour.nbClassements)}</p>
          <Link href={`/tierlist/${duJour.id}`} className="bouton large">
            Classer
          </Link>
        </section>
      ) : (
        <section className="tl-du-jour">
          <h2>Classe tes amis, tes sons, tes animes, ta food</h2>
          <p className="doux">De S à D, puis partage l&apos;image.</p>
          <Link href="/tierlist/creer" className="bouton large">
            Créer une tierlist
          </Link>
        </section>
      )}
      {rayons.map(({ f, liste }) => (
        <section key={f} className="tl-rayon" aria-labelledby={`tl-${f}`}>
          <h2 id={`tl-${f}`} className="section">
            {f}
          </h2>
          <div className="tl-planches">
            {liste.map((t) => (
              <Planche key={t.id} t={t} />
            ))}
          </div>
        </section>
      ))}
      {duJour && (
        <Link href="/tierlist/creer" className="bouton second large">
          <Icone nom="plus" /> Créer une tierlist
        </Link>
      )}
    </div>
  );
}
