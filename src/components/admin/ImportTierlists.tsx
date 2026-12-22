"use client";

import { useState, useTransition } from "react";
import { importerTierlists } from "@/server/tierlist/actions";
import { MessageErreur } from "@/components/ui/Erreur";
import { Icone } from "@/components/ui/Icone";

/** Administrateur : faire entrer d'anciennes tierlists depuis un fichier privé. Renvoyer le même fichier ne crée pas de doublon. */
export function ImportTierlists() {
  const [erreur, setErreur] = useState<string | null>(null);
  const [fait, setFait] = useState<string | null>(null);
  const [enCours, demarrer] = useTransition();

  function envoyer(fichier: File | undefined) {
    if (!fichier) return;
    setErreur(null);
    setFait(null);
    demarrer(async () => {
      const r = await importerTierlists(await fichier.text());
      if (!r.ok) return setErreur(r.message);
      const { creees, misesAJour } = r.donnees;
      setFait([creees && `${creees} ajoutée${creees > 1 ? "s" : ""}`, misesAJour && `${misesAJour} mise${misesAJour > 1 ? "s" : ""} à jour`].filter(Boolean).join(", "));
    });
  }

  return (
    <section className="pile-serree" aria-labelledby="titre-import">
      <h2 id="titre-import" className="section">
        Anciennes tierlists
      </h2>
      <label className="bouton second" aria-busy={enCours}>
        <input
          type="file"
          accept="application/json,.json"
          className="cache"
          disabled={enCours}
          onChange={(e) => {
            envoyer(e.target.files?.[0]);
            e.target.value = "";
          }}
        />
        <Icone nom="plus" />
        <span role="status">{enCours ? "Import en cours" : (fait ?? "Importer un fichier")}</span>
      </label>
      <MessageErreur texte={erreur} />
    </section>
  );
}
