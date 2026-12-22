"use client";

import { useEffect, useState } from "react";
import { FIGURINES_BANDE, FIGURINES_PERSONNE, LONGUEUR_NOM, SOURCES_CREATION, type CarteDTO, type CarteEntree, type SourceCreation } from "@/lib/tierlist";
import { Icone } from "@/components/ui/Icone";
import { sansArticle } from "@/lib/bande";
import { idRapide, RAPIDE_DEPART, type Rapide } from "@/lib/figurine-rapide";
import { FIGURINE_BASE } from "@/lib/figurines";
import { FigurineRapide, Tete } from "./FigurineRapide";
import { useNomFigurine } from "./noms";
import { Visuel } from "./Visuel";
import "@/styles/tierlist-choix.css";

export type Apercu = Pick<CarteDTO, "genre" | "titre" | "figurine" | "image" | "teinte">;
export type Choisie = { cle: string; entree: CarteEntree; apercu: Apercu };
type Resultat = { cle: string; titre: string; sousTitre: string | null; image: string | null };

/** Une figurine de la bande, prête à poser. `nom` : son surnom affiché (`useNomFigurine`). */
export function choisieMembre(f: string, nom: string): Choisie {
  return { cle: `bande:${f}`, entree: { genre: "bande", figurine: f }, apercu: { genre: "bande", titre: nom, figurine: f, image: null, teinte: 0 } };
}

const clePersonne = (f: string, nom: string) => `personne:${f}:${nom.toLowerCase()}`;

/** La clé d'une carte déjà publiée, pour la reconnaître dans le choix (les œuvres n'en ont pas côté navigateur). */
export function cleDeCarte(c: Pick<CarteDTO, "genre" | "figurine" | "titre" | "id">): string {
  return c.genre === "bande" ? `bande:${c.figurine}` : c.genre === "personne" ? clePersonne(c.figurine ?? "", c.titre) : c.genre === "mot" ? `mot:${c.titre.toLowerCase()}` : `carte:${c.id}`;
}

/** Ajouter des cartes : les membres, les catalogues déjà branchés, ou des mots. Sert à créer et à modifier. */
export function Choix({
  estChoisie,
  basculer,
  pleine,
  nbChoisies,
  sourceDepart = "bande",
  seulementMembres = false,
}: {
  estChoisie: (cle: string) => boolean;
  basculer: (c: Choisie) => void;
  pleine: boolean;
  nbChoisies: number;
  sourceDepart?: SourceCreation;
  /** Modèle Jungle : seulement les membres, sans les autres rubriques. */
  seulementMembres?: boolean;
}) {
  const nomDe = useNomFigurine();
  const [source, setSource] = useState<SourceCreation>(sourceDepart);
  const [q, setQ] = useState("");
  const [mot, setMot] = useState("");
  const [resultats, setResultats] = useState<Resultat[]>([]);
  const [cherche, setCherche] = useState(false);

  // Recherche dans le catalogue, par notre serveur, un court instant après la frappe.
  useEffect(() => {
    if (source === "bande" || source === "personne" || source === "mot" || q.trim().length < 2) return;
    const arret = new AbortController();
    const minuterie = setTimeout(async () => {
      setCherche(true);
      try {
        const r = await fetch(`/api/tierlist/recherche?type=${source}&q=${encodeURIComponent(q.trim())}`, { signal: arret.signal });
        const d = (await r.json()) as { resultats?: Resultat[] };
        setResultats(d.resultats ?? []);
      } catch {
        /* recherche annulée ou catalogue injoignable : on garde la liste */
      } finally {
        setCherche(false);
      }
    }, 350);
    return () => {
      clearTimeout(minuterie);
      arret.abort();
    };
  }, [q, source]);

  function ajouterMot() {
    const t = mot.replace(/\s+/g, " ").trim().slice(0, 40);
    if (!t) return;
    const cle = `mot:${t.toLowerCase()}`;
    if (!estChoisie(cle)) basculer({ cle, entree: { genre: "mot", titre: t }, apercu: { genre: "mot", titre: t, figurine: null, image: null, teinte: nbChoisies % 6 } });
    setMot("");
  }

  return (
    <div className={seulementMembres ? "pile-serree tl-seulement-membres" : "pile-serree"}>
      {!seulementMembres && <div className="choix" aria-label="Ajouter">
        {SOURCES_CREATION.map((s) => (
          <button key={s.id} type="button" className="pastille" aria-pressed={source === s.id} onClick={() => (setSource(s.id), setResultats([]), setQ(""))}>
            {s.nom}
          </button>
        ))}
      </div>}

      {source === "bande" && (
        <div className="tl-resultats tl-membres">
          {FIGURINES_BANDE.map((f) => {
            const c = choisieMembre(f, nomDe(f));
            const on = estChoisie(c.cle);
            return (
              <button key={f} type="button" className="oeuvre" aria-pressed={on} aria-disabled={!on && pleine} onClick={() => basculer(c)}>
                <Visuel carte={c.apercu} affiche="(min-width: 60rem) 7rem, 5rem" tot className="pochette" />
                <span className="coche">{on ? <Icone nom="coche" /> : <Icone nom="plus" />}</span>
                <b>{sansArticle(c.apercu.titre)}</b>
              </button>
            );
          })}
        </div>
      )}

      {(source === "personne" || seulementMembres) && (
        <>
          {seulementMembres && <h3 className="font-semibold">Quelqu&apos;un d&apos;autre</h3>}
          <Personne estChoisie={estChoisie} basculer={basculer} pleine={pleine} />
        </>
      )}

      {source === "mot" && (
        <form
          className="saisie"
          onSubmit={(e) => {
            e.preventDefault();
            ajouterMot();
          }}
        >
          <input aria-label="Un mot à classer" placeholder="Tacos, Grec, Burger…" maxLength={40} value={mot} onChange={(e) => setMot(e.target.value)} enterKeyHint="done" />
          <button type="submit" className="rond" aria-label="Ajouter">
            <Icone nom="plus" />
          </button>
        </form>
      )}

      {source !== "bande" && source !== "personne" && source !== "mot" && (
        <>
          <div className="saisie">
            <Icone nom="recherche" />
            <input aria-label="Chercher" placeholder="Chercher" value={q} onChange={(e) => setQ(e.target.value)} type="search" enterKeyHint="search" />
          </div>
          {cherche && <p className="doux petit">Recherche…</p>}
          {!cherche && q.trim().length >= 2 && resultats.length === 0 && <p className="doux petit">Rien trouvé.</p>}
          <div className="tl-resultats">
            {resultats.map((r) => {
              const on = estChoisie(r.cle);
              const apercu: Apercu = { genre: "oeuvre", titre: r.titre, figurine: null, image: r.image, teinte: 0 };
              return (
                <button key={r.cle} type="button" className="oeuvre" aria-pressed={on} aria-disabled={!on && pleine} onClick={() => basculer({ cle: r.cle, entree: { genre: "oeuvre", cle: r.cle }, apercu })}>
                  <Visuel carte={apercu} grand className="pochette" />
                  <span className="coche">{on ? <Icone nom="coche" /> : <Icone nom="plus" />}</span>
                  <b>{r.titre}</b>
                  {r.sousTitre && <span className="auteur petit">{r.sousTitre}</span>}
                </button>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}

/** Quelqu'un qui n'est pas membre : une figurine du site, ou une faite pour lui en quelques touches ; on écrit son nom, et sa carte s'ajoute. */
function Personne({ estChoisie, basculer, pleine }: { estChoisie: (cle: string) => boolean; basculer: (c: Choisie) => void; pleine: boolean }) {
  const nomDe = useNomFigurine();
  const [toute, setToute] = useState(FIGURINES_PERSONNE[0]);
  /** Celle qu'on crée ; elle reste là quand on en essaie une autre. */
  const [faite, setFaite] = useState<Rapide>(RAPIDE_DEPART);
  const [cree, setCree] = useState(false);
  const [nom, setNom] = useState("");
  const figurine = cree ? idRapide(faite) : toute;
  const propre = nom.replace(/\s+/g, " ").trim().slice(0, LONGUEUR_NOM);
  const cle = clePersonne(figurine, propre);
  const deja = !!propre && estChoisie(cle);

  function ajouter() {
    if (!propre || deja || pleine) return;
    basculer({ cle, entree: { genre: "personne", figurine, titre: propre }, apercu: { genre: "personne", titre: propre, figurine, image: null, teinte: 0 } });
    setNom("");
  }

  return (
    <form
      className="tl-quelquun"
      onSubmit={(e) => {
        e.preventDefault();
        ajouter();
      }}
    >
      <div className="tl-figurines" role="radiogroup" aria-label="Sa figurine">
        <button type="button" role="radio" aria-checked={cree} aria-label="Créer sa figurine" className="tl-creer" onClick={() => setCree(true)}>
          <Icone nom="plus" />
        </button>
        {FIGURINES_PERSONNE.map((f) => (
          <button key={f} type="button" role="radio" aria-checked={!cree && f === toute} aria-label={f === FIGURINE_BASE ? "Neutre" : nomDe(f)} onClick={() => (setToute(f), setCree(false))}>
            <Tete figurine={f} />
          </button>
        ))}
      </div>
      {cree && <FigurineRapide r={faite} changer={setFaite} />}
      <div className="saisie">
        <input aria-label="Son nom" placeholder="Son nom" maxLength={LONGUEUR_NOM} value={nom} onChange={(e) => setNom(e.target.value)} enterKeyHint="done" autoComplete="off" />
        <button type="submit" className="rond" aria-label="Ajouter" disabled={!propre || deja || pleine}>
          <Icone nom="plus" />
        </button>
      </div>
      {deja && <p className="doux petit">Déjà dans les cartes.</p>}
    </form>
  );
}
