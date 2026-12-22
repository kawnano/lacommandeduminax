"use client";

import { useState, useSyncExternalStore, useTransition } from "react";
import { utiliserReinitialisation } from "@/server/actions/comptes";
import { rechargerVers } from "@/components/rechargerVers";
import { Champ } from "@/components/ui/Champ";
import { LienEntree } from "./LienEntree";
import { MessageErreur } from "@/components/ui/Erreur";

const rien = () => () => {};
let jetonLu: string | null = null;

/** Lit le jeton après « # » une seule fois, puis l'efface de l'adresse (il ne reste pas dans l'historique). */
function lireJeton(): string {
  if (jetonLu === null) {
    jetonLu = window.location.hash.slice(1);
    if (jetonLu) window.history.replaceState(null, "", window.location.pathname);
  }
  return jetonLu;
}

export function FormulaireReinitialisation() {
  const jeton = useSyncExternalStore(rien, lireJeton, () => "");
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, demarrer] = useTransition();

  function envoyer(formulaire: FormData) {
    setErreur(null);
    const motDePasse = String(formulaire.get("motDePasse") ?? "");
    if (motDePasse !== String(formulaire.get("confirmation") ?? "")) {
      setErreur("Les deux mots de passe sont différents.");
      return;
    }
    demarrer(async () => {
      const r = await utiliserReinitialisation({ jeton, motDePasse });
      if (r.ok) rechargerVers("/profil");
      else setErreur(r.message);
    });
  }

  if (!jeton) {
    return (
      <div className="vide">
        <p className="doux">Ce lien est incomplet. Demande un nouveau lien à l&apos;admin.</p>
        <LienEntree vers="/connexion" className="bouton">
          Retour à la connexion
        </LienEntree>
      </div>
    );
  }

  return (
    <form action={envoyer} className="pile">
      <Champ
        id="motDePasse"
        name="motDePasse"
        type="password"
        etiquette="Nouveau mot de passe"
        autoComplete="new-password"
        minLength={8}
        required
        aide="8 caractères au moins."
      />
      <Champ id="confirmation" name="confirmation" type="password" etiquette="Encore une fois" autoComplete="new-password" minLength={8} required />
      <button type="submit" className="bouton large" disabled={enCours} aria-busy={enCours}>
        Changer et me connecter
      </button>
      <MessageErreur texte={erreur} />
    </form>
  );
}
