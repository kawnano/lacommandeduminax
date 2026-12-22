"use client";

import "@/styles/compte.css";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useId, useState, useTransition } from "react";
import type { MoiDTO } from "@/lib/types";
import { seDeconnecter } from "@/server/actions/comptes";
import { Icone } from "@/components/ui/Icone";
import { rechargerVers } from "@/components/rechargerVers";
import { Pastille } from "./Pastille";
import { Retour, type Message } from "./Retour";
import { VisibleEnLigne } from "./VisibleEnLigne";

const FeuilleConnexion = dynamic(() => import("./FeuilleConnexion"), { ssr: false });

/** En bas des Réglages, avec un compte (jamais pendant un jeu) : ses moyens de connexion, l'administration pour qui y a droit, et la sortie. */
export function ReglagesCompte({ moi, admin }: { moi: MoiDTO; admin: boolean }) {
  const titre = useId();
  const [enCours, demarrer] = useTransition();
  const [ouverte, setOuverte] = useState(false);
  const [message, setMessage] = useState<Message>(null);

  const n = moi.passkeys.length;
  const moyens = [n === 0 ? null : n === 1 ? "1 passkey" : `${n} passkeys`, moi.aMotDePasse ? "mot de passe" : null].filter(Boolean).join(" · ");
  const recu = moi.derniereReinitialisation;

  return (
    <section className="partie-reglages" aria-labelledby={titre}>
      <h3 id={titre}>Compte</h3>
      {!moyens && (
        <p className="erreur">
          <Icone nom="alerte" />
          Ajoute une passkey ou un mot de passe pour pouvoir revenir.
        </p>
      )}
      <VisibleEnLigne visible={moi.visibleEnLigne} />
      <ul className="pf-lignes">
        <li>
          <button type="button" className="ligne" onClick={() => setOuverte(true)}>
            <Pastille nom="cle" />
            <span>
              <b>Connexion</b>
              <small>
                <span>@{moi.identifiant}</span>
                {moyens && ` · ${moyens}`}
              </small>
            </span>
            <Icone nom="droite" className="ic pf-chevron" />
          </button>
        </li>
        {admin && (
          <li>
            <Link href="/admin" className="ligne" onClick={(e) => e.currentTarget.closest("dialog")?.close()}>
              <Pastille nom="grille" />
              <b>Admin</b>
              <Icone nom="droite" className="ic pf-chevron" />
            </Link>
          </li>
        )}
        <li>
          <button
            type="button"
            className="ligne"
            disabled={enCours}
            onClick={() =>
              demarrer(async () => {
                await seDeconnecter();
                rechargerVers("/");
              })
            }
          >
            <Pastille nom="sortie" />
            <b>Se déconnecter</b>
          </button>
        </li>
      </ul>
      {recu && (
        <p className="petit doux">
          Mot de passe réinitialisé le {new Date(recu.le).toLocaleDateString("fr-FR")} avec un lien de {recu.par}.
        </p>
      )}
      <Retour message={message} />
      {ouverte && <FeuilleConnexion moi={moi} surFermeture={() => setOuverte(false)} surMotDePasse={() => setMessage({ texte: "Mot de passe enregistré.", ok: true })} />}
    </section>
  );
}
