import type { Metadata } from "next";
import { Suspense } from "react";
import { Comptes } from "@/components/admin/Comptes";
import { ImportTierlists } from "@/components/admin/ImportTierlists";
import { Moderation } from "@/components/admin/Moderation";
import { Participation } from "@/components/admin/Participation";
import { EtapeSuivante, Phases } from "@/components/admin/Phases";
import { Chargement } from "@/components/ui/Chargement";
import { Erreur } from "@/components/ui/Erreur";
import { comptes, moi } from "@/server/lecture/comptes";
import { editionEnCours } from "@/server/lecture/edition";
import { participation, propositionsAModerer } from "@/server/lecture/organisation";

export const metadata: Metadata = { title: "Admin" };

export default function PageAdmin() {
  return (
    <>
      <h1 className="titre">Admin</h1>
      <Suspense fallback={<Chargement lignes={4} />}>
        <Contenu />
      </Suspense>
    </>
  );
}

async function Contenu() {
  const m = await moi();
  if (!m) return <Erreur pleine erreur="NON_CONNECTE" message="Connecte-toi pour continuer." />;
  if (!m.adminSite && m.role === "membre") return <Erreur pleine erreur="INTERDIT" message="Réservé à l'organisation." />;

  const [e, listeComptes] = await Promise.all([editionEnCours(), comptes()]);
  const edition = e.ok ? e.donnees : null;
  const [part, aModerer] = edition
    ? await Promise.all([participation(edition.id), m.adminSite ? propositionsAModerer(edition.id) : null])
    : [null, null];

  const resume = edition && {
    id: edition.id,
    nom: edition.nom,
    numero: edition.numero,
    annee: edition.annee,
    origine: edition.origine,
    phase: edition.phase,
    calendrier: edition.calendrier,
  };

  return (
    <>
      {m.adminSite && (resume ? <Phases edition={resume} /> : <p className="vide doux">Aucune édition.</p>)}
      {part?.ok && <Participation participation={part.donnees} />}
      {edition && aModerer?.ok && <Moderation categories={aModerer.donnees} phase={edition.phase} />}
      {m.adminSite && resume && <EtapeSuivante edition={resume} />}
      {listeComptes.ok ? (
        <Comptes comptes={listeComptes.donnees} moiId={m.compteId} adminSite={m.adminSite} />
      ) : (
        <Erreur erreur={listeComptes.erreur} message={listeComptes.message} />
      )}
      {m.adminSite && <ImportTierlists />}
    </>
  );
}
