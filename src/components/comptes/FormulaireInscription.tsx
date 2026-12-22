"use client";

import { useEffect, useRef, useState, useTransition, type FormEvent, type KeyboardEvent } from "react";
import { choisirFigurine, pseudoLibre, sInscrire } from "@/server/actions/comptes";
import { FIGURINE_BASE } from "@/lib/figurines";
import { SceneFigurine } from "./SceneFigurine";
import { rechargerVers } from "@/components/rechargerVers";
import { LienEntree } from "./LienEntree";
import { suiteDeLAdresse } from "./suite";
import { Champ } from "@/components/ui/Champ";
import { MessageErreur } from "@/components/ui/Erreur";
import { Icone } from "@/components/ui/Icone";
import { inscriptionPasskey, nomAppareil, useNomDeLaCle, usePasskeysDisponibles } from "./passkey";

/** Le temps de voir « Bienvenue » et le tampon « Servi » avant d'entrer (le bouton « Entrer » n'attend pas). */
const PAUSE_BIENVENUE = 1200;

/** Face ID fermé sans aller au bout : on le dit avec le nom de l'appareil. */
function annulee(cle: string | null): string {
  if (!cle) return "Passkey annulée.";
  if (cle === "mon empreinte") return "Empreinte annulée. Réessaie quand tu veux.";
  return `${cle} annulé. Réessaie quand tu veux.`;
}

/**
 * Créer un compte en un seul écran (maquette validée par le PO le 18/12, docs/design/inscription/) :
 * la figurine en entier sur le comptoir, le pseudo qui s'écrit sur son ticket, un seul bouton rouge
 * qui dit ce que l'appareil va demander (Face ID, Touch ID…), le mot de passe en secours.
 */
export function FormulaireInscription() {
  // Lus dans la page au moment d'envoyer : un pseudo tapé (ou rempli par le téléphone) avant
  // que React ne soit prêt serait effacé s'il était gardé dans un état.
  const champPseudo = useRef<HTMLInputElement>(null);
  const champPiege = useRef<HTMLInputElement>(null);
  const pseudo = () => champPseudo.current?.value.trim() ?? "";
  const piege = () => champPiege.current?.value ?? "";
  const [surLeTicket, setSurLeTicket] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const [erreurPseudo, setErreurPseudo] = useState<string | null>(null);
  const [secoue, setSecoue] = useState(0);
  const [avecMdp, setAvecMdp] = useState(false);
  const [figurine, setFigurine] = useState(FIGURINE_BASE);
  const [bienvenue, setBienvenue] = useState<string | null>(null);
  const [enCours, demarrer] = useTransition();
  // Sans passkey possible sur cet appareil, le mot de passe s'affiche d'emblée.
  const avecPasskeys = usePasskeysDisponibles();
  const cle = useNomDeLaCle();
  const montrerMdp = avecMdp || !avecPasskeys;

  // Un pseudo tapé avant que la page ne soit prête passe sur le ticket.
  useEffect(() => {
    const p = champPseudo.current?.value.trim();
    if (p) setSurLeTicket(p);
  }, []);

  // « Ce pseudo est déjà pris » pendant qu'on l'écrit, sans secouer ni prendre la main : une question par pause de la saisie.
  const attente = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(attente.current), []);
  function verifierSiLibre() {
    clearTimeout(attente.current);
    const p = pseudo();
    if (p.length < 2) return;
    attente.current = setTimeout(async () => {
      const libre = await pseudoLibre(p).catch(() => true);
      if (!libre && pseudo() === p) setErreurPseudo("Ce pseudo est déjà pris.");
    }, 450);
  }

  function signalerPseudo(message: string) {
    setErreurPseudo(message);
    setSecoue((n) => n + 1);
    champPseudo.current?.focus();
    champPseudo.current?.select();
  }

  function verifierPseudo(): boolean {
    const p = pseudo();
    if (p.length < 2 || p.length > 30) {
      signalerPseudo("2 caractères au moins.");
      return false;
    }
    setErreurPseudo(null);
    return true;
  }

  /** Le compte est créé et connecté : on enregistre sa figurine, on dit bienvenue, puis on entre. Si la figurine échoue, il la changera dans son profil. */
  async function entrer() {
    await choisirFigurine(figurine);
    setBienvenue(pseudo());
    const suite = suiteDeLAdresse();
    setTimeout(() => rechargerVers(suite), PAUSE_BIENVENUE);
  }

  function avecPasskey() {
    setErreur(null);
    if (!verifierPseudo()) return;
    demarrer(async () => {
      const r = await inscriptionPasskey(pseudo(), piege(), nomAppareil());
      if (r.ok) await entrer();
      else if (r.erreur === "IDENTIFIANT_PRIS") signalerPseudo(r.message);
      else {
        setErreur(r.message === "Passkey annulée." ? annulee(cle) : r.message);
        if (r.champs?.pseudo) setErreurPseudo(r.champs.pseudo);
      }
    });
  }

  // Envoi sans `action` : après une erreur, le mot de passe reste dans son champ.
  function avecMotDePasse(evenement: FormEvent<HTMLFormElement>) {
    evenement.preventDefault();
    const motDePasse = String(new FormData(evenement.currentTarget).get("motDePasse") ?? "");
    setErreur(null);
    if (!verifierPseudo()) return;
    demarrer(async () => {
      const r = await sInscrire({ pseudo: pseudo(), motDePasse, piege: piege() });
      if (r.ok) await entrer();
      else if (r.erreur === "IDENTIFIANT_PRIS") signalerPseudo(r.message);
      else setErreur(r.champs?.motDePasse && r.erreur === "INVALIDE" ? "Mot de passe : 8 caractères au moins." : r.message);
    });
  }

  /** Entrée dans le champ du pseudo : avec une passkey, c'est le bouton rouge ; sinon on passe au mot de passe. */
  function toucheDuPseudo(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key !== "Enter" || e.nativeEvent.isComposing) return;
    e.preventDefault();
    if (!montrerMdp) avecPasskey();
    else document.getElementById("motDePasse")?.focus();
  }

  return (
    <div className="inscription">
      <LienEntree vers="/connexion" className="bouton second petit ins-compte">
        Se connecter
      </LienEntree>

      <div className="ins-gauche">
        <SceneFigurine
          choisie={figurine}
          onChoisir={setFigurine}
          pseudo={bienvenue ?? surLeTicket}
          secoue={secoue}
          servi={bienvenue !== null}
          desactive={enCours || bienvenue !== null}
        />
      </div>

      <div className="ins-droite">
        <h1 className="titre ins-titre">{bienvenue ? `Bienvenue, ${bienvenue}` : "Prends ta place"}</h1>

        {bienvenue ? (
          <button type="button" className="bouton large" onClick={() => rechargerVers(suiteDeLAdresse())}>
            Entrer
            <Icone nom="droite" />
          </button>
        ) : (
          <>
            <Champ
              id="pseudo"
              etiquette="Ton pseudo"
              ref={champPseudo}
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint={montrerMdp ? "next" : "go"}
              maxLength={30}
              required
              placeholder="Celui que verront les autres"
              erreur={erreurPseudo}
              onInput={(e) => {
                setSurLeTicket(e.currentTarget.value.trim());
                if (erreurPseudo) setErreurPseudo(null);
                verifierSiLibre();
              }}
              onKeyDown={toucheDuPseudo}
            />

            {/* Champ invisible contre les robots : un humain ne le voit pas et le laisse vide. */}
            <input ref={champPiege} type="text" tabIndex={-1} autoComplete="off" aria-hidden="true" className="cache" name="site" />

            {!montrerMdp ? (
              <div className="ins-actions">
                <button type="button" className="bouton large" onClick={avecPasskey} disabled={enCours} aria-busy={enCours}>
                  <Icone nom="cle" />
                  {cle ? `Créer avec ${cle}` : "Créer avec une passkey"}
                </button>
                <button type="button" className="bouton second large" onClick={() => setAvecMdp(true)} disabled={enCours}>
                  Mot de passe à la place
                </button>
              </div>
            ) : (
              <form onSubmit={avecMotDePasse} className="ins-actions">
                <Champ
                  id="motDePasse"
                  name="motDePasse"
                  etiquette="Mot de passe"
                  type="password"
                  autoComplete="new-password"
                  minLength={8}
                  required
                  placeholder="8 caractères au moins"
                />
                <button type="submit" className="bouton large" disabled={enCours} aria-busy={enCours}>
                  Créer mon compte
                </button>
                {avecPasskeys && (
                  <button type="button" className="bouton second large" onClick={() => setAvecMdp(false)} disabled={enCours}>
                    {cle ? `Revenir à ${cle}` : "Revenir à la passkey"}
                  </button>
                )}
              </form>
            )}

            <MessageErreur texte={erreur} />
          </>
        )}
      </div>
    </div>
  );
}
