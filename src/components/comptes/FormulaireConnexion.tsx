"use client";

import { useRef, useState, useTransition, type FormEvent } from "react";
import { seConnecter } from "@/server/actions/comptes";
import { rechargerVers } from "@/components/rechargerVers";
import { LienEntree } from "./LienEntree";
import { suiteDeLAdresse } from "./suite";
import { Champ } from "@/components/ui/Champ";
import { MessageErreur } from "@/components/ui/Erreur";
import { Icone } from "@/components/ui/Icone";
import { connexionPasskey, useNomDeLaCle } from "./passkey";

export function FormulaireConnexion() {
  const [erreur, setErreur] = useState<string | null>(null);
  const [avecMdp, setAvecMdp] = useState(false);
  const [enCours, demarrer] = useTransition();
  const cle = useNomDeLaCle();

  function avecPasskey() {
    setErreur(null);
    demarrer(async () => {
      const r = await connexionPasskey();
      // Rechargement complet : aucun état d'un autre compte ne reste à l'écran.
      if (r.ok) rechargerVers(suiteDeLAdresse());
      else setErreur(r.message);
    });
  }

  const champMdp = useRef<HTMLInputElement>(null);

  // Envoi sans `action` : après une erreur, le pseudo et le mot de passe restent dans les champs.
  function avecMotDePasse(evenement: FormEvent<HTMLFormElement>) {
    evenement.preventDefault();
    const formulaire = new FormData(evenement.currentTarget);
    setErreur(null);
    demarrer(async () => {
      const r = await seConnecter({
        identifiant: String(formulaire.get("identifiant") ?? ""),
        motDePasse: String(formulaire.get("motDePasse") ?? ""),
      });
      if (r.ok) rechargerVers(suiteDeLAdresse());
      else {
        setErreur(r.message);
        champMdp.current?.focus();
        champMdp.current?.select();
      }
    });
  }

  return (
    <>
      <div className="pile-serree">
        <button type="button" className={avecMdp ? "bouton second large" : "bouton large"} onClick={avecPasskey} disabled={enCours} aria-busy={enCours}>
          <Icone nom="cle" />
          {cle ? `Entrer avec ${cle}` : "Entrer sans mot de passe"}
        </button>
        <p className="petit doux text-center">Ou depuis ton téléphone, avec un QR code</p>
      </div>

      {!avecMdp ? (
        <button type="button" className="bouton texte self-center" onClick={() => setAvecMdp(true)}>
          Avec un mot de passe
        </button>
      ) : (
        <form onSubmit={avecMotDePasse} className="pile">
          <Champ id="identifiant" name="identifiant" etiquette="Pseudo" autoComplete="username" autoCapitalize="none" required />
          <Champ id="motDePasse" name="motDePasse" ref={champMdp} etiquette="Mot de passe" type="password" autoComplete="current-password" required />
          {/* Sous le champ : plus bas, le message sortait de l'écran au téléphone. */}
          <MessageErreur texte={erreur} />
          <button type="submit" className="bouton large" disabled={enCours} aria-busy={enCours}>
            Se connecter
          </button>
          <p className="petit doux">Oublié ? Demande un lien à l&apos;admin.</p>
        </form>
      )}

      {!avecMdp && <MessageErreur texte={erreur} />}

      <div className="bas">
        <LienEntree vers="/inscription" className="bouton second large">
          Créer mon compte
        </LienEntree>
      </div>
    </>
  );
}
