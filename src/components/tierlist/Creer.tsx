"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { FIGURINES_BANDE, JEUX_DE_LIGNES, LONGUEUR_TITRE, MAX_CARTES, MIN_CARTES, aUneTete } from "@/lib/tierlist";
import { creerTierlist } from "@/server/tierlist/actions";
import { Icone } from "@/components/ui/Icone";
import { MessageErreur } from "@/components/ui/Erreur";
import { useSaisieRattrapee } from "@/components/ui/useSaisieRattrapee";
import { Choix, choisieMembre, type Choisie } from "./Choix";
import { fleches } from "./fleches";
import { useNomFigurine } from "./noms";
import { garderCle } from "./cle";
import { NomSousTete, Visuel } from "./Visuel";
import { portrait } from "./portrait";
import "@/styles/tierlist-creer.css";

type Modele = "jungle" | "vierge";

/**
 * Créer une tierlist (refait le 17/12 après le retour du PO) : un modèle, l'ardoise qui se remplit en direct, puis on ajoute.
 * Le modèle « Jungle » pose les 9 membres d'office ; on en retire et on en remet. Avec ou sans compte.
 */
export function Creer() {
  const router = useRouter();
  const nomDe = useNomFigurine();
  const jungle = () => FIGURINES_BANDE.map((f) => choisieMembre(f, nomDe(f)));
  const [modele, setModele] = useState<Modele>("jungle");
  const [titre, setTitre] = useState("");
  const [lignes, setLignes] = useState(0);
  const [choisies, setChoisies] = useState<Choisie[]>(jungle);
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, demarrer] = useTransition();
  const refTitre = useSaisieRattrapee<HTMLInputElement>(titre, setTitre);

  const pleine = choisies.length >= MAX_CARTES;
  const estChoisie = (cle: string) => choisies.some((c) => c.cle === cle);
  function basculer(c: Choisie) {
    setChoisies((l) => (l.some((x) => x.cle === c.cle) ? l.filter((x) => x.cle !== c.cle) : l.length >= MAX_CARTES ? l : [...l, c]));
  }
  function choisirModele(m: Modele) {
    setModele(m);
    setChoisies(m === "jungle" ? jungle() : []);
  }

  const manque = MIN_CARTES - choisies.length;
  const texteBouton = manque > 0 ? `Encore ${manque} carte${manque > 1 ? "s" : ""}` : !titre.trim() ? "Ajoute un titre" : `Publier ${choisies.length} cartes`;

  function publier() {
    setErreur(null);
    demarrer(async () => {
      const r = await creerTierlist({ titre, lignes, cartes: choisies.map((c) => c.entree) });
      if (!r.ok) return setErreur(r.message);
      if (r.donnees.cle) garderCle(r.donnees.id, r.donnees.cle);
      router.push(`/tierlist/${r.donnees.id}?jouer=1`);
    });
  }

  return (
    <div className="tl-creation tl-large">
      <div className="tl-creation-gauche pile">
        <div className="tl-entete">
          <Link href="/tierlist/toutes" className="rond -ml-2" aria-label="Toutes les tierlists">
            <Icone nom="gauche" />
          </Link>
          <h1 className="titre-page">Nouvelle tierlist</h1>
        </div>
        <div className="tl-modeles" role="radiogroup" aria-label="Modèle" onKeyDown={fleches}>
          <button type="button" role="radio" className="tl-modele" aria-checked={modele === "jungle"} tabIndex={modele === "jungle" ? 0 : -1} onClick={() => choisirModele("jungle")}>
            <span className="tl-mini" aria-hidden="true">
              {FIGURINES_BANDE.map((f) => (
                // eslint-disable-next-line @next/next/no-img-element -- portrait déjà à la bonne taille
                <img key={f} className="tl-tete" {...portrait(f)} sizes="30px" alt="" width={30} height={30} fetchPriority="low" />
              ))}
            </span>
            <b>Jungle</b>
            <small>9 membres</small>
          </button>
          <button type="button" role="radio" className="tl-modele" aria-checked={modele === "vierge"} tabIndex={modele === "vierge" ? 0 : -1} onClick={() => choisirModele("vierge")}>
            <span className="tl-mini vide" aria-hidden="true">
              <Icone nom="plus" />
            </span>
            <b>Vierge</b>
            <small>À remplir</small>
          </button>
        </div>
      </div>

      <div className="tl-creation-droite pile-serree">
        <section className="tl-ardoise tl-brouillon" aria-label="Ta tierlist">
          <input
            ref={refTitre}
            className="tl-titre-craie"
            aria-label="Titre"
            maxLength={LONGUEUR_TITRE}
            placeholder="Le titre, ici"
            value={titre}
            onChange={(e) => setTitre(e.target.value)}
            autoComplete="off"
          />
          <div className="tl-craie-choix" role="radiogroup" aria-label="Les lignes" onKeyDown={fleches}>
            {JEUX_DE_LIGNES.map((j, i) => (
              <button key={i} type="button" role="radio" aria-checked={lignes === i} tabIndex={lignes === i ? 0 : -1} onClick={() => setLignes(i)}>
                {j.every((l) => l.length === 1) ? j.join(" ") : `${j[0]} à ${j.at(-1)}`}
              </button>
            ))}
          </div>
          {choisies.length ? (
            <ul className="tl-pile" aria-label={`${choisies.length} carte${choisies.length > 1 ? "s" : ""}`}>
              {choisies.map((c) => (
                <li key={c.cle}>
                  <button type="button" className={`tl-vignette${aUneTete(c.apercu) ? " est-tete" : ""}`} aria-label={`Retirer ${c.apercu.titre}`} onClick={() => basculer(c)}>
                    <Visuel carte={c.apercu} />
                    <NomSousTete carte={c.apercu} />
                    <i className="tl-pastille">
                      <Icone nom="croix" className="ic h-3 w-3" />
                    </i>
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="tl-vide">Ajoute au moins {MIN_CARTES} cartes</p>
          )}
          <div className="tl-pied">
            <span>
              {choisies.length} carte{choisies.length > 1 ? "s" : ""}
            </span>
          </div>
        </section>
        <MessageErreur texte={erreur} />
        <button type="button" className="bouton large" disabled={manque > 0 || !titre.trim()} onClick={publier} aria-busy={enCours}>
          {texteBouton}
        </button>
      </div>

      <section className="tl-creation-ajout pile-serree" aria-labelledby="tl-ajouter">
        <h2 id="tl-ajouter" className="font-semibold">
          {modele === "jungle" ? "Les membres" : "Ajouter"}
        </h2>
        <Choix key={modele} sourceDepart={modele === "jungle" ? "bande" : "album"} seulementMembres={modele === "jungle"} estChoisie={estChoisie} basculer={basculer} pleine={pleine} nbChoisies={choisies.length} />
      </section>
    </div>
  );
}
