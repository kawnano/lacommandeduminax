"use client";

import { useEffect, useRef, useState, type RefObject } from "react";
import { LONGUEUR_MOT, type GenreReco, type Reaction, type RecoDTO } from "@/lib/recos";
import { Icone } from "@/components/ui/Icone";
import { useRecos } from "./contexte";
import { Objet, Tete } from "./morceaux";
import { lancerTomate, milieu, nettoyer, poserObjet } from "./tomate";

const GESTES: [Reaction, string, string][] = [
  ["aime", "J'aime", "jaime"],
  ["nul", "Nul", "nul"],
  ["note", "Je note", "signet"],
];

/** Ce que répond la figurine de celui qui a conseillé, un instant. */
const REPARTIES: Record<"aime" | "nul", Record<string, string>> = {
  aime: { nain: "Je te l'avais dit.", ours: "Je le savais !", gorille: "Voilà.", parrain: "Tu as du goût, petit.", chat: "Enfin quelqu'un.", durag: "De rien.", coureur: "Bonne recrue.", randonneur: "Ravi.", gobelin: "Le roi a toujours raison." },
  nul: { nain: "Tu n'es plus invité.", ours: "Tu me fais de la peine.", gorille: "Refais une série.", parrain: "On en reparlera.", chat: "Tu n'as rien compris.", durag: "Pas remboursé.", coureur: "Je te vends.", randonneur: "Dommage.", gobelin: "Au cachot." },
};

/** La répartie du moment, et de quoi la déclencher. */
export function useRepartie(de: string) {
  const { personne } = useRecos();
  const [texte, setTexte] = useState<string | null>(null);
  useEffect(() => {
    if (!texte) return;
    const t = setTimeout(() => setTexte(null), 2800);
    return () => clearTimeout(t);
  }, [texte]);
  const repondre = (v: Reaction | null) => setTexte(v === "aime" || v === "nul" ? (REPARTIES[v][personne(de)?.figurine ?? ""] ?? null) : null);
  return [texte, repondre] as const;
}

/** Trois objets à prendre sous l'affiche. Un toucher réagit, le même toucher l'enlève. `cible` : l'affiche où ça tombe. */
export function Reactions({ r, cible, repondre }: { r: RecoDTO; cible: RefObject<HTMLElement | null>; repondre: (v: Reaction | null) => void }) {
  const { moi, reagir } = useRecos();
  const [vif, setVif] = useState<Reaction | null>(null);
  const mienne = r.reactions.find((x) => x.de === moi)?.valeur ?? null;
  const fige = r.de === moi;

  function toucher(v: Reaction, bouton: HTMLElement) {
    const met = mienne !== v;
    reagir(r.id, met ? v : null);
    setVif(met ? v : null);
    repondre(met ? v : null);
    const affiche = cible.current;
    if (!affiche) return;
    nettoyer(affiche);
    if (!met) return;
    if (v === "nul") void lancerTomate(milieu(bouton), affiche);
    else poserObjet(v === "aime" ? "jaime" : "signet", affiche);
  }

  return (
    <div className="reac" role="group" aria-label={fige ? "Réactions" : "Réagir"}>
      {GESTES.map(([v, texte, objet]) => {
        const gens = r.reactions.filter((x) => x.valeur === v).sort((a, b) => Number(b.de === moi) - Number(a.de === moi));
        if (fige && !gens.length) return null;
        const dedans = (
          <>
            <Objet nom={objet} className="jouet3d" />
            <span className="r-gens">
              {gens.slice(0, 3).map((g) => (
                <Tete key={g.de} de={g.de} className={g.de === moi && vif === v ? "r-arrive" : ""} />
              ))}
            </span>
            <span className="r-nom">{texte}</span>
          </>
        );
        const nom = `${texte}${gens.length ? `, ${gens.length}` : ""}`;
        return fige ? (
          <div key={v} className="jeton" data-geste={v} role="img" aria-label={nom}>
            {dedans}
          </div>
        ) : (
          <button key={v} type="button" className={`jeton${vif === v ? " vif" : ""}`} data-geste={v} data-son={v === "nul" && mienne !== "nul" ? "aucun" : "pose"} aria-pressed={mienne === v} aria-label={nom} onClick={(e) => toucher(v, e.currentTarget)}>
            {dedans}
          </button>
        );
      })}
    </div>
  );
}

/** Des mots tout prêts, envoyés d'un toucher ; le même toucher les retire. */
const PRETS: Record<GenreReco, string[]> = {
  film: ["Je lance ça ce soir", "Vu deux fois", "Surcoté"],
  serie: ["Je lance ça ce soir", "Déjà finie", "Surcotée"],
  anime: ["Je commence ce soir", "Déjà fini", "Trop long"],
  musique: ["En boucle", "Pas mon truc", "La 3 !"],
  playlist: ["En boucle", "Je te la vole", "Il manque PNL"],
  livre: ["Tu me le prêtes ?", "Déjà lu", "J'ai abandonné"],
  jeu: ["On y joue à deux ?", "J'y passe mes nuits", "J'ai lâché"],
  resto: ["On y va quand ?", "J'y suis allé", "Trop cher"],
  bonplan: ["J'en profite", "Il me le faut", "Encore valable ?"],
};

/** Les mots des autres : les derniers d'abord, le reste d'un toucher. */
export function Mots({ r, derniers }: { r: RecoDTO; derniers: number }) {
  const { moi, admin, nom, personne, effacer } = useRecos();
  const [tout, setTout] = useState(false);
  const [arrives] = useState(() => new Set(r.mots.map((m) => m.id)));
  const mots = r.mots.filter((m) => personne(m.de));
  const vus = tout ? mots : mots.slice(-derniers);
  const reste = mots.length - vus.length;
  return (
    <ul className="mots">
      {reste > 0 && (
        <li className="suite">
          <button type="button" onClick={() => setTout(true)}>
            Voir {reste === 1 ? "le mot précédent" : `les ${reste} mots précédents`}
          </button>
        </li>
      )}
      {vus.map((m) => (
        <li key={m.id} className={arrives.has(m.id) ? undefined : "r-arrive"}>
          <Tete de={m.de} />
          <p>
            <b>{nom(m.de)}</b> {m.texte}
          </p>
          {(m.de === moi || admin) && (
            <button type="button" className="effacer" aria-label={`Effacer « ${m.texte} »`} onClick={() => effacer(r.id, m.id)}>
              <Icone nom="croix" />
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}

/** Écrire un mot : une ligne en pointillés, et les mots tout prêts quand on y entre. */
export function Dire({ r, champ }: { r: RecoDTO; champ?: RefObject<HTMLInputElement | null> }) {
  const { moi, ecrire, effacer } = useRecos();
  const [texte, setTexte] = useState("");
  const [ouvert, setOuvert] = useState(false);
  const formulaire = useRef<HTMLFormElement>(null);
  const garderClavier = (e: React.MouseEvent) => e.preventDefault();
  return (
    <form
      ref={formulaire}
      className={`ecrire${ouvert ? " ouvert" : ""}`}
      onFocus={() => setOuvert(true)}
      onBlur={(e) => !formulaire.current?.contains(e.relatedTarget) && setOuvert(false)}
      onSubmit={(e) => {
        e.preventDefault();
        if (!texte.trim()) return;
        ecrire(r.id, texte.trim());
        setTexte("");
      }}
    >
      <div className="saisie">
        <Tete de={moi} />
        <input ref={champ} value={texte} onChange={(e) => setTexte(e.target.value)} aria-label={`Écrire un mot sur ${r.titre}`} placeholder="Écrire un mot" maxLength={LONGUEUR_MOT} autoComplete="off" enterKeyHint="send" />
        <button className="rond" aria-label="Envoyer" onMouseDown={garderClavier}>
          <Fleche />
        </button>
      </div>
      {r.de !== moi && (
        <div className="pretes">
          {PRETS[r.genre].map((t) => {
            const deja = r.mots.find((m) => m.de === moi && m.texte === t);
            return (
              <button key={t} type="button" className="pret" aria-pressed={Boolean(deja)} onMouseDown={garderClavier} onClick={() => (deja ? effacer(r.id, deja.id) : ecrire(r.id, t))}>
                {t}
              </button>
            );
          })}
        </div>
      )}
    </form>
  );
}

export const Fleche = () => (
  <svg className="ic" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 19V5M6 11l6-6 6 6" />
  </svg>
);
