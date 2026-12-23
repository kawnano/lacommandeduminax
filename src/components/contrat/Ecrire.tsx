"use client";

/* eslint-disable @next/next/no-img-element -- têtes de la bande, petites images fixes */
import Link from "next/link";
import { useState } from "react";
import {
  DELAIS,
  JOURS_POUR_REMPLIR,
  LONGUEUR_MISSION,
  texteJours,
  type PersonneContrat,
} from "@/lib/contrat";
import { portraitNet } from "@/lib/figurines";
import { ecrireMission } from "@/server/contrat/actions";
import { MessageErreur } from "@/components/ui/Erreur";
import { Icone } from "@/components/ui/Icone";
import { useAgir } from "./agir";
import { useSaisieRattrapee } from "@/components/ui/useSaisieRattrapee";

/** Écrire un contrat pour la pile du parrain, en secret, pour n'importe qui ou pour un membre. Un écran, sans défiler. */
export function Ecrire({ membres }: { membres: PersonneContrat[] }) {
  const { agir, erreur, occupe } = useAgir();
  const [texte, setTexte] = useState("");
  const champ = useSaisieRattrapee<HTMLTextAreaElement>(texte, setTexte);
  const [cibleId, setCibleId] = useState<string | null>(null);
  const [jours, setJours] = useState<number>(JOURS_POUR_REMPLIR);
  const [glissee, setGlissee] = useState<number | null>(null);
  const pret = texte.trim().length >= LONGUEUR_MISSION.min;

  function glisser() {
    if (!pret) return;
    agir(
      "glisser",
      () => ecrireMission({ texte, cibleId, jours }),
      ({ nbMissions }) => {
        setGlissee(nbMissions);
        setTexte("");
        setCibleId(null);
        setJours(JOURS_POUR_REMPLIR);
      },
    );
  }

  if (glissee !== null) {
    return (
      <div className="ct-glissee">
        <p
          className="ct-glissee-papier"
          role="img"
          aria-label={`${glissee} contrats dans la pile`}
        >
          <b>{glissee}</b>
        </p>
        <h1 className="section">Glissé dans la pile.</h1>
        <button
          type="button"
          className="bouton"
          onClick={() => setGlissee(null)}
        >
          En écrire un autre
        </button>
        <Link href="/contrat" className="bouton texte">
          Retour au contrat
        </Link>
      </div>
    );
  }

  return (
    <div className="ct-ecrire-page">
      <div className="tete-page">
        <Link href="/contrat" className="rond" aria-label="Retour au contrat">
          <Icone nom="gauche" />
        </Link>
        <h1 className="titre-page">Écrire un contrat</h1>
      </div>
      <div className="champ">
        <label htmlFor="ct-mission">La mission</label>
        <div className="saisie">
          <textarea
            ref={champ}
            id="ct-mission"
            value={texte}
            maxLength={LONGUEUR_MISSION.max}
            rows={3}
            onChange={(e) => setTexte(e.target.value)}
            placeholder="Fais-lui dire « … » pendant une soirée."
          />
        </div>
        <p className="petit doux">
          Rien de dangereux, de payant ni d&apos;humiliant.
        </p>
      </div>
      <fieldset className="champ">
        <legend className="ct-legende">Pour qui ?</legend>
        <div className="ct-membres">
          <button
            type="button"
            className="ct-membre ct-membre-tous"
            aria-pressed={cibleId === null}
            onClick={() => setCibleId(null)}
          >
            <span className="ct-membre-tous-rond" aria-hidden="true">
              ?
            </span>
            <span>Au hasard</span>
          </button>
          {membres.map((m) => (
            <button
              key={m.id}
              type="button"
              className="ct-membre"
              aria-pressed={cibleId === m.id}
              onClick={() => setCibleId(m.id)}
            >
              <img
                {...portraitNet(m.figurine, 128)}
                alt=""
                width={48}
                height={48}
              />
              <span>{m.nom}</span>
            </button>
          ))}
        </div>
      </fieldset>
      <fieldset className="champ">
        <legend className="ct-legende">Délai</legend>
        <div className="ct-delais" role="radiogroup" aria-label="Délai">
          {DELAIS.map((d) => (
            <button
              key={d}
              type="button"
              role="radio"
              aria-checked={jours === d}
              onClick={() => setJours(d)}
            >
              {texteJours(d)}
            </button>
          ))}
        </div>
      </fieldset>
      <MessageErreur texte={erreur} />
      <button
        type="button"
        className="bouton large ct-glisser"
        disabled={!pret}
        onClick={glisser}
        aria-busy={occupe("glisser")}
      >
        Glisser dans la pile
      </button>
    </div>
  );
}
