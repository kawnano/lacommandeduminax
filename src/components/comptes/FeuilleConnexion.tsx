"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useTransition, type RefObject, type ReactNode } from "react";
import type { MoiDTO } from "@/lib/types";
import { changerMotDePasse, supprimerPasskey } from "@/server/actions/comptes";
import { Champ } from "@/components/ui/Champ";
import { Icone } from "@/components/ui/Icone";
import { ajoutPasskey, nomAppareil, usePasskeyDeCetAppareil, usePasskeysDisponibles } from "./passkey";
import { Pastille } from "./Pastille";
import { Retour, type Message } from "./Retour";

/** Mes moyens de revenir : les passkeys, l'appareil à ajouter, le mot de passe. Chargée seulement quand on l'ouvre (ReglagesCompte.tsx). */
export default function FeuilleConnexion({ moi, surFermeture, surMotDePasse }: { moi: MoiDTO; surFermeture: () => void; surMotDePasse: () => void }) {
  const router = useRouter();
  const [enCours, demarrer] = useTransition();
  const avecPasskeys = usePasskeysDisponibles();
  const passkeyIci = usePasskeyDeCetAppareil();
  const dejaIci = passkeyIci !== null && moi.passkeys.some((p) => p.id === passkeyIci);
  const [msgPasskey, setMsgPasskey] = useState<Message>(null);
  const [msgMdp, setMsgMdp] = useState<Message>(null);
  const feuilleConnexion = useRef<HTMLDialogElement>(null);
  const feuilleMdp = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const f = feuilleConnexion.current;
    if (f && !f.open) f.showModal();
  }, []);

  function ajouterPasskey() {
    demarrer(async () => {
      const r = await ajoutPasskey(nomAppareil());
      if (r.ok) {
        setMsgPasskey({ texte: "Passkey ajoutée.", ok: true });
        router.refresh();
      } else setMsgPasskey({ texte: r.message, ok: false });
    });
  }

  function retirerPasskey(id: string) {
    demarrer(async () => {
      const r = await supprimerPasskey(id);
      setMsgPasskey(r.ok ? { texte: "Passkey retirée.", ok: true } : { texte: r.message, ok: false });
    });
  }

  function enregistrerMotDePasse(f: FormData) {
    demarrer(async () => {
      const actuel = moi.aMotDePasse ? String(f.get("actuel") ?? "") : undefined;
      const r = await changerMotDePasse({ actuel, nouveau: String(f.get("nouveau") ?? "") });
      setMsgMdp(r.ok ? null : { texte: r.message, ok: false });
      if (r.ok) {
        surMotDePasse();
        feuilleMdp.current?.close();
        feuilleConnexion.current?.close();
      }
    });
  }

  return (
    <>
      <Feuille refFeuille={feuilleConnexion} titre="Connexion" surFermeture={surFermeture}>
        <div className="pile">
          <ul className="pf-lignes">
            {moi.passkeys.map((p) => (
              <li key={p.id} className="ligne">
                <Pastille nom="cle" />
                <span>
                  <b>{p.id === passkeyIci ? `${p.nom} · cet appareil` : p.nom}</b>
                  <small>Ajoutée le {dateCourte(p.creeLe)}</small>
                </span>
                <button
                  type="button"
                  className="rond"
                  onClick={() => retirerPasskey(p.id)}
                  disabled={enCours || (moi.passkeys.length === 1 && !moi.aMotDePasse)}
                  aria-label={`Retirer la passkey ${p.nom}`}
                >
                  <Icone nom="poubelle" />
                </button>
              </li>
            ))}
            {avecPasskeys && !dejaIci && (
              <li>
                <button type="button" className="ligne" onClick={ajouterPasskey} disabled={enCours}>
                  <Pastille nom="plus" />
                  <span>
                    <b>Ajouter cet appareil</b>
                    <small>Face ID, Touch ID, Windows Hello</small>
                  </span>
                </button>
              </li>
            )}
            <li>
              <button type="button" className="ligne" onClick={() => feuilleMdp.current?.showModal()}>
                <Pastille nom="cadenas" />
                <span>
                  <b>Mot de passe</b>
                  <small>{moi.aMotDePasse ? "Défini" : "Aucun"}</small>
                </span>
                <Icone nom="droite" className="ic pf-chevron" />
              </button>
            </li>
          </ul>
          <Retour message={msgPasskey} />
        </div>
      </Feuille>

      <Feuille refFeuille={feuilleMdp} titre={moi.aMotDePasse ? "Changer le mot de passe" : "Mot de passe de secours"}>
        <form action={enregistrerMotDePasse} className="pile">
          {moi.aMotDePasse && (
            <Champ id="actuel" name="actuel" type="password" etiquette="Mot de passe actuel" autoComplete="current-password" required />
          )}
          <Champ
            id="nouveau"
            name="nouveau"
            type="password"
            etiquette={moi.aMotDePasse ? "Nouveau mot de passe" : "Mot de passe"}
            autoComplete="new-password"
            minLength={8}
            required
            aide="8 caractères au moins."
          />
          <button type="submit" className="bouton large" disabled={enCours} aria-busy={enCours}>
            Enregistrer
          </button>
          <Retour message={msgMdp} />
        </form>
      </Feuille>
    </>
  );
}

function dateCourte(iso: string): string {
  return new Date(iso).toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" });
}

/** La feuille du comptoir : monte du bas au téléphone, au centre sur ordinateur. */
function Feuille({ refFeuille, titre, surFermeture, children }: { refFeuille: RefObject<HTMLDialogElement | null>; titre: string; surFermeture?: () => void; children: ReactNode }) {
  return (
    <dialog ref={refFeuille} className="feuille" aria-label={titre} onClose={surFermeture}>
      <header>
        <h2 className="section">{titre}</h2>
        <button type="button" className="rond" aria-label="Fermer" onClick={() => refFeuille.current?.close()}>
          <Icone nom="croix" />
        </button>
      </header>
      {children}
    </dialog>
  );
}
