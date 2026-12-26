"use client";

/* eslint-disable @next/next/no-img-element -- petits objets et portraits fixes, servis par notre serveur */
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { imageSite } from "@/lib/images";
import { LONGUEUR_MOT } from "@/lib/recos";
import type { EchangeDTO, PersonneDTO, ReactionTierlist } from "@/lib/tierlist";
import { REPARTIES } from "@/components/recos/reparties";
import { lancerTomate, milieu, nettoyer, poserObjet } from "@/components/recos/tomate";
import { MessageErreur } from "@/components/ui/Erreur";
import { Icone } from "@/components/ui/Icone";
import { Tete } from "./Comparer";
import type { Echanges } from "./useEchanges";
import "@/styles/tierlist-reagir.css";

const GESTES: [ReactionTierlist, string, string][] = [
  ["aime", "J'aime", "jaime"],
  ["nul", "Nul", "nul"],
];
const Objet = ({ nom }: { nom: string }) => <img src={imageSite(`/recos/${nom}.webp`)} alt="" className="tl-objet" width={40} height={40} decoding="async" draggable={false} />;
const Tetes = ({ gens }: { gens: PersonneDTO[] }) => (
  <span className="tl-gens">
    {gens.slice(0, 3).map((p) => (
      <Tete key={p.id} personne={p} />
    ))}
  </span>
);

/** Ce que la figurine d'un ami répond, un instant, à la réaction qu'il vient de recevoir. */
export function useRepartie() {
  const [dit, setDit] = useState<{ n: number; a: string; texte: string | null; figurine: string | null; valeur: ReactionTierlist } | null>(null);
  useEffect(() => {
    if (!dit?.texte) return;
    const fin = setTimeout(() => setDit((d) => d && { ...d, texte: null }), 2800);
    return () => clearTimeout(fin);
  }, [dit?.n, dit?.texte]);
  const repondre = (a: PersonneDTO, valeur: ReactionTierlist) => setDit((d) => ({ n: (d?.n ?? 0) + 1, a: a.id, texte: REPARTIES[valeur][a.figurine ?? ""] ?? null, figurine: a.figurine, valeur }));
  return [dit, repondre] as const;
}

type Proprietes = { ami: PersonneDTO; moi: PersonneDTO; echanges: Echanges; repondre: (a: PersonneDTO, v: ReactionTierlist) => void; parler: () => void };

/** Sous le nom de l'ami : le cœur, la tomate qui s'écrase sur son ardoise, et la bulle pour lui dire un mot. Le même toucher retire. */
export function Reagir({ ami, moi, echanges, repondre, parler }: Proprietes) {
  const [vif, setVif] = useState<ReactionTierlist | null>(null);
  const { reactions, mots } = echanges.de(ami.id);
  const mienne = reactions.find((r) => r.de.id === moi.id)?.valeur ?? null;

  // En passant à un autre ami, rien ne reste collé sur l'ardoise.
  useEffect(() => () => void document.querySelectorAll<HTMLElement>(".tl-ardoise").forEach(nettoyer), []);

  function toucher(v: ReactionTierlist, bouton: HTMLElement) {
    const met = mienne !== v;
    echanges.reagir(ami.id, met ? v : null);
    setVif(met ? v : null);
    const ardoise = document.querySelector<HTMLElement>(".tl-ardoise");
    if (ardoise) nettoyer(ardoise);
    if (!met) return;
    repondre(ami, v);
    if (!ardoise) return;
    if (v === "nul") void lancerTomate(milieu(bouton), ardoise);
    else poserObjet("jaime", ardoise);
  }

  return (
    <div className="tl-reagir" role="group" aria-label="Réagir">
      {GESTES.map(([v, texte, objet]) => {
        const gens = reactions.filter((r) => r.valeur === v).map((r) => r.de);
        return (
          <button key={v} type="button" className={`tl-geste${vif === v ? " vif" : ""}`} data-son={v === "nul" && mienne !== "nul" ? "aucun" : "pose"} aria-pressed={mienne === v} aria-label={`${texte}${gens.length ? `, ${gens.length}` : ""}`} onClick={(e) => toucher(v, e.currentTarget)}>
            <Objet nom={objet} />
            <Tetes gens={gens} />
          </button>
        );
      })}
      <button type="button" className="tl-geste" aria-haspopup="dialog" aria-label={`Un mot${mots.length ? `, ${mots.length}` : ""}`} onClick={parler}>
        <Objet nom="bulle" />
        {mots.length > 0 && <b className="tl-nb-mots">{mots.length}</b>}
      </button>
    </div>
  );
}

/** Sur sa propre tierlist : ce qu'on en a dit, en un bouton. Rien tant que personne n'a réagi. */
export function Recues({ echange, ouvrir }: { echange: EchangeDTO; ouvrir: () => void }) {
  const { reactions, mots } = echange;
  if (!reactions.length && !mots.length) return null;
  const nb = (v: ReactionTierlist) => reactions.filter((r) => r.valeur === v).length;
  const dit = [
    ["jaime", nb("aime"), "J'aime"],
    ["nul", nb("nul"), "Nul"],
    ["bulle", mots.length, "Mots"],
  ] as const;
  return (
    <button type="button" className="tl-recues" aria-haspopup="dialog" aria-label={`Réactions : ${dit.filter(([, n]) => n).map(([, n, nom]) => `${nom}, ${n}`).join(" ; ")}`} onClick={ouvrir}>
      {dit.map(
        ([objet, n]) =>
          n > 0 && (
            <span key={objet}>
              <Objet nom={objet} />
              {n}
            </span>
          ),
      )}
    </button>
  );
}

const PRETS = ["Bien vu", "N'importe quoi", "Je conteste"];

/** Qui a réagi, les mots, et de quoi écrire le sien. Le champ est en haut : le clavier du téléphone ne le couvre pas. */
export function Dire({ de, moi, admin, echanges, fermer }: { de: PersonneDTO; moi: PersonneDTO; admin: boolean; echanges: Echanges; fermer: () => void }) {
  const [texte, setTexte] = useState("");
  const feuille = useRef<HTMLDialogElement>(null);
  useLayoutEffect(() => {
    const f = feuille.current;
    f?.showModal();
    return () => f?.close();
  }, []);
  const { reactions, mots } = echanges.de(de.id);
  const aMoi = de.id === moi.id;

  return (
    <dialog ref={feuille} className="tl-feuille tl-dire" aria-labelledby="tl-dire-titre" onClose={() => !feuille.current?.open && fermer()} onClick={(e) => e.target === e.currentTarget && fermer()}>
      <div className="tl-feuille-dedans pile">
        <div className="tl-feuille-haut">
          <h2 id="tl-dire-titre" className="section">
            {aMoi ? "Ta tierlist" : de.nom}
          </h2>
          <button type="button" className="rond" aria-label="Fermer" onClick={fermer}>
            <Icone nom="croix" />
          </button>
        </div>
        <form
          className="tl-ecrire"
          onSubmit={(e) => {
            e.preventDefault();
            const t = texte.trim();
            if (!t) return;
            void echanges.ecrire(de.id, t);
            setTexte("");
          }}
        >
          <div className="saisie">
            <input value={texte} onChange={(e) => setTexte(e.target.value)} aria-label="Ton mot" placeholder="Écrire un mot" maxLength={LONGUEUR_MOT} autoComplete="off" enterKeyHint="send" />
            <button className="rond" aria-label="Envoyer" disabled={!texte.trim()}>
              <svg className="ic" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 19V5M6 11l6-6 6 6" />
              </svg>
            </button>
          </div>
          {!aMoi && (
            <div className="tl-prets">
              {PRETS.map((t) => {
                const deja = mots.find((m) => m.de.id === moi.id && m.texte === t);
                return (
                  <button key={t} type="button" className="bouton texte petit" aria-pressed={Boolean(deja)} disabled={deja?.id.startsWith("attente")} onClick={() => (deja ? echanges.effacer(de.id, deja.id) : void echanges.ecrire(de.id, t))}>
                    {t}
                  </button>
                );
              })}
            </div>
          )}
        </form>
        {echanges.erreur && <MessageErreur texte={echanges.erreur} />}
        {mots.length > 0 && (
          <ul className="tl-mots" aria-label="Les mots">
            {mots.toReversed().map((m) => (
              <li key={m.id}>
                <Tete personne={m.de} />
                <p>
                  <b>{m.de.id === moi.id ? "Toi" : m.de.nom}</b> {m.texte}
                </p>
                {(m.de.id === moi.id || admin) && !m.id.startsWith("attente") && (
                  <button type="button" className="rond" aria-label={`Effacer « ${m.texte} »`} onClick={() => echanges.effacer(de.id, m.id)}>
                    <Icone nom="croix" />
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
        {reactions.length > 0 && (
          <ul className="tl-mots" aria-label="Les réactions">
            {reactions.map((r) => (
              <li key={r.de.id}>
                <Tete personne={r.de} />
                <p>
                  <b>{r.de.id === moi.id ? "Toi" : r.de.nom}</b>
                </p>
                <span role="img" aria-label={r.valeur === "aime" ? "J'aime" : "Nul"}>
                  <Objet nom={r.valeur === "aime" ? "jaime" : "nul"} />
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </dialog>
  );
}
