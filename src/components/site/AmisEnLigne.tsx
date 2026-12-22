"use client";

import "@/styles/en-ligne.css";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useId, useRef, useState } from "react";
import { ilYa, joueA, type MembreVu } from "@/lib/en-ligne";
import type { Presence } from "@/lib/presence";
import type { Resultat } from "@/lib/types";
import { VisibleEnLigne } from "@/components/comptes/VisibleEnLigne";
import { Inviter } from "@/components/partage/Inviter";
import { Avatar } from "@/components/ui/Avatar";
import { MessageErreur } from "@/components/ui/Erreur";
import { Icone } from "@/components/ui/Icone";
import { fermerACote, ouvrirDepuis } from "./feuille";
import { Jouet } from "./Jouet";
import { usePresence } from "./presence";

const parNom = new Intl.Collator("fr");
const RIEN: Pick<Presence, "enLigne" | "parties"> = { enLigne: [], parties: [] };

/**
 * Qui est en ligne (validé par le PO le 22/12, docs/design/en-ligne/README.md) : un seul bouton, à la place d'Inviter pour un membre.
 * Il porte la tête d'un ami connecté, avec un point vert, ou leur nombre s'ils sont plusieurs. Il ouvre la liste : qui est là
 * (rejoindre sa partie ou le défier), quand les autres sont passés, et Inviter en bas.
 */
export function AmisEnLigne({ adresse, qr, visible }: { adresse: string; qr: string; visible: boolean }) {
  const router = useRouter();
  const presence = usePresence();
  const { enLigne, parties } = (visible && presence) || RIEN;
  const feuille = useRef<HTMLDialogElement>(null);
  const bouton = useRef<HTMLButtonElement>(null);
  const titre = useId();
  const [ouverte, setOuverte] = useState(false);
  const [vus, setVus] = useState<{ membres: MembreVu[]; a: Date } | null>(null);
  const [envoi, setEnvoi] = useState<string | null>(null);
  const [erreur, setErreur] = useState<string | null>(null);

  // Ceux dont on peut rejoindre la partie d'abord, puis par nom : la liste ne bouge pas à chaque lecture.
  const gens = enLigne
    .map((m) => {
      const partie = parties.find((p) => p.joueurs.some((j) => j.id === m.id));
      return { ...m, jeu: partie?.jeu ?? m.jeu, partie: partie?.peutRejoindre ? partie.code : null };
    })
    .sort((a, b) => Number(!a.partie) - Number(!b.partie) || parNom.compare(a.nom, b.nom));
  const partis = visible ? (vus?.membres.filter((v) => !gens.some((g) => g.id === v.id)) ?? []) : [];

  const ouvrir = () => {
    if (!feuille.current || !bouton.current) return;
    ouvrirDepuis(feuille.current, bouton.current);
    setOuverte(true);
    setErreur(null);
    fetch("/api/en-ligne", { cache: "no-store" })
      .then((r) => r.json() as Promise<MembreVu[]>)
      .then((membres) => setVus({ membres, a: new Date() }))
      .catch(() => {
        /* réseau coupé : la liste garde ce qu'elle savait */
      });
  };

  const defier = async (id: string) => {
    setEnvoi(id);
    setErreur(null);
    try {
      const r = (await (
        await fetch("/api/nain", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ defier: id }) })
      ).json()) as Resultat<{ code: string }>;
      if (r.ok) {
        feuille.current?.close();
        router.push(`/jouer/${r.donnees.code}`);
      } else setErreur(r.message);
    } catch {
      setErreur("Réseau coupé. Réessaie.");
    }
    setEnvoi(null);
  };

  const n = gens.length;
  return (
    <>
      <button
        ref={bouton}
        type="button"
        className="rond bouton-inviter bouton-en-ligne"
        aria-label={n === 0 ? "Qui est en ligne" : `${n} ${n === 1 ? "personne" : "personnes"} en ligne`}
        aria-haspopup="dialog"
        aria-expanded={ouverte}
        data-son="aucun"
        onClick={ouvrir}
      >
        {n === 0 ? <Jouet nom="inviter" /> : <Avatar membre={gens[0]} grande />}
        {/* La clé fait sauter la pastille à chaque arrivée. */}
        {n > 0 && (
          <span key={n} className="point-en-ligne" data-nombre={n > 1 || undefined} aria-hidden="true">
            {n > 1 ? n : null}
          </span>
        )}
      </button>
      <dialog ref={feuille} className="feuille feuille-reglages feuille-en-ligne" aria-labelledby={titre} onClose={() => setOuverte(false)} onClick={fermerACote}>
        <header>
          <h2 id={titre} className="section">
            En ligne
          </h2>
          <button type="button" className="rond" aria-label="Fermer" data-son="aucun" onClick={() => feuille.current?.close()}>
            <Icone nom="croix" />
          </button>
        </header>
        {!visible ? (
          <VisibleEnLigne visible={false} />
        ) : n === 0 ? (
          <p className="doux">Personne pour l&apos;instant.</p>
        ) : (
          <ul className="gens">
            {gens.map((g) => {
              const fait = joueA(g.jeu);
              return (
                <li key={g.id}>
                  <span className="gens-tete">
                    <Avatar membre={g} grande />
                    <span className="point-en-ligne" aria-hidden="true" />
                  </span>
                  <span className="gens-nom">
                    <b>{g.nom}</b>
                    {fait ? <small>{fait}</small> : <small>Libre pour un duel de quiz</small>}
                  </span>
                  {g.partie ? (
                    <Link href={`/jouer/${g.partie}`} className="bouton sombre" aria-label={`Rejoindre ${g.nom}`} onClick={() => feuille.current?.close()}>
                      Rejoindre
                    </Link>
                  ) : g.jeu ? null : (
                    <button type="button" className="bouton second" aria-label={`Défier ${g.nom}`} disabled={envoi !== null} aria-busy={envoi === g.id} onClick={() => void defier(g.id)}>
                      Défier
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        <MessageErreur texte={erreur} />
        {vus && partis.length > 0 && (
          <section className="partis" aria-labelledby={`${titre}-vus`}>
            <h3 id={`${titre}-vus`}>Dernière connexion</h3>
            <ul className="gens">
              {partis.map((v) => (
                <li key={v.id}>
                  <Avatar membre={v} />
                  <span className="gens-nom">{v.nom}</span>
                  <small>{ilYa(new Date(v.vuLe), vus.a)}</small>
                </li>
              ))}
            </ul>
          </section>
        )}
        <Inviter adresse={adresse} qr={qr} className="bouton second large">
          <Jouet nom="inviter" />
          Inviter des amis
        </Inviter>
      </dialog>
    </>
  );
}
