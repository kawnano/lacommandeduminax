"use client";

/* eslint-disable @next/next/no-img-element -- tête du parrain, petite image fixe */
import Link from "next/link";
import { useRef, useState } from "react";
import {
  dans,
  LONGUEUR_PREUVE,
  texteJours,
  type MonContratDTO,
} from "@/lib/contrat";
import { portraitFigurine } from "@/lib/figurines";
import {
  accepterContrat,
  demanderContrat,
  envoyerPreuve,
  rendreContrat,
} from "@/server/contrat/actions";
import { envoyerFichier } from "@/components/envoiFichier";
import { BoutonAide } from "@/components/jeux/aide";
import { MessageErreur } from "@/components/ui/Erreur";
import { Icone } from "@/components/ui/Icone";
import { Carte, type Delai, type Tampon } from "./Carte";
import { useAgir } from "./agir";
import { AideContrat } from "./Entree";

const TAMPONS: Partial<Record<MonContratDTO["etat"], Tampon>> = {
  rempli: "rempli",
  rate: "rate",
  preuve: "attente",
  vote: "vote",
};

function delai(c: MonContratDTO): Delai | undefined {
  if (c.etat === "propose")
    return { mot: "délai", valeur: texteJours(c.jours) };
  if (c.etat === "en_cours") return { mot: "reste", valeur: dans(c.echeance) };
  if (c.etat === "preuve")
    return { mot: "réponse", valeur: dans(c.reponseAvant) };
  if (c.etat === "vote") return { mot: "vote", valeur: dans(c.voteFinLe) };
  return undefined;
}

/** La preuve : une phrase, une photo ou une vidéo, toutes facultatives. Dans une feuille, sans défiler. */
function FeuillePreuve({
  contrat,
  feuille,
}: {
  contrat: MonContratDTO;
  feuille: React.RefObject<HTMLDialogElement | null>;
}) {
  const { agir, erreur, occupe } = useAgir();
  const [texte, setTexte] = useState("");
  const [fichier, setFichier] = useState<File | null>(null);
  const [envoi, setEnvoi] = useState<string | null>(null);
  function envoyer() {
    agir(
      "envoyer",
      async () => {
        let fichierId: string | null = null;
        if (fichier) {
          setEnvoi("Envoi de la photo…");
          const r = await envoyerFichier(fichier);
          setEnvoi(null);
          if (!r.ok) return r;
          fichierId = r.donnees.id;
        }
        return envoyerPreuve(contrat.id, texte, fichierId);
      },
      () => feuille.current?.close(),
    );
  }
  return (
    <dialog
      ref={feuille}
      className="feuille ct-feuille"
      aria-labelledby="ct-preuve-titre"
    >
      <header>
        <h2 id="ct-preuve-titre" className="section">
          La preuve
        </h2>
        <button
          type="button"
          className="rond"
          aria-label="Fermer"
          onClick={() => feuille.current?.close()}
        >
          <Icone nom="croix" />
        </button>
      </header>
      <div className="pile-serree">
        <label className="ct-depot">
          <input
            type="file"
            accept="image/*,video/*"
            className="cache"
            onChange={(e) => setFichier(e.target.files?.[0] ?? null)}
          />
          <Icone nom="photo" />
          <span>{fichier ? fichier.name : "Photo ou vidéo"}</span>
        </label>
        <div className="champ">
          <label htmlFor="ct-phrase">Une phrase</label>
          <div className="saisie">
            <input
              id="ct-phrase"
              value={texte}
              maxLength={LONGUEUR_PREUVE}
              onChange={(e) => setTexte(e.target.value)}
              placeholder="Samedi, 23 h, devant tout le monde"
            />
          </div>
        </div>
        <MessageErreur texte={envoi ?? erreur} />
        <button
          type="button"
          className="bouton large"
          onClick={envoyer}
          aria-busy={occupe("envoyer")}
        >
          Envoyer
        </button>
      </div>
    </dialog>
  );
}

/** Rendre un contrat qu'on ne veut pas faire : en deux touchers, une seule fois. */
function Rendre({ id }: { id: string }) {
  const { agir, erreur, occupe } = useAgir();
  const [sur, setSur] = useState(false);
  return (
    <>
      <button
        type="button"
        className="bouton texte"
        aria-busy={occupe("rendre")}
        onClick={() =>
          sur ? agir("rendre", () => rendreContrat(id)) : setSur(true)
        }
      >
        {sur ? "Oui, un autre" : "Rendre le contrat"}
      </button>
      {sur && !erreur && <p className="petit doux">Une seule fois.</p>}
      <MessageErreur texte={erreur} />
    </>
  );
}

/** Le bureau du parrain : l'affiche quand on n'a rien, sinon son contrat (lu par soi seul), et l'unique action rouge du moment. */
export function Bureau({
  contrat,
  nbMissions,
  habit = "",
}: {
  contrat: MonContratDTO | null;
  nbMissions: number;
  /** La version de saison de la tête du parrain (src/lib/figurines.ts). */
  habit?: "" | "-noel";
}) {
  const { agir, erreur, occupe } = useAgir();
  const feuille = useRef<HTMLDialogElement>(null);
  const fini = !contrat || contrat.etat === "rempli" || contrat.etat === "rate";
  const vide = fini && nbMissions === 0;
  const affiche = !contrat;

  return (
    <section
      className={`ct-bureau${affiche ? " affiche-ct" : ""}`}
      aria-labelledby="ct-titre"
    >
      <div className="ct-entete">
        <img
          className="ct-parrain"
          src={portraitFigurine("parrain", affiche ? 512 : 128, habit)}
          alt=""
          width={affiche ? 512 : 128}
          height={affiche ? 512 : 128}
        />
        <h1 id="ct-titre" className="ct-titre">
          Le contrat
        </h1>
        <BoutonAide className="rond ct-aide">
          <AideContrat nbMissions={nbMissions} />
        </BoutonAide>
      </div>
      <div className="ct-table">
        {contrat ? (
          <Carte
            cible={contrat.cible}
            mission={contrat.mission}
            tampon={TAMPONS[contrat.etat] ?? "secret"}
            delai={delai(contrat)}
          />
        ) : (
          <div
            className="ct-pile"
            data-vide={vide || undefined}
            role="img"
            aria-label={`${nbMissions} contrats dans la pile`}
          >
            <span />
            <span />
            <span>
              <b>{nbMissions}</b>
            </span>
          </div>
        )}
      </div>
      <div className="ct-actions">
        <MessageErreur texte={erreur} />
        {fini && (
          <Link href="/contrat/ecrire" className="bouton large">
            <Icone nom="crayon" /> Écrire un contrat
          </Link>
        )}
        {fini && !vide && (
          <button
            type="button"
            className="bouton large second"
            onClick={() => agir("demander", demanderContrat)}
            aria-busy={occupe("demander")}
          >
            Demander un contrat
          </button>
        )}
        {contrat?.etat === "propose" && (
          <button
            type="button"
            className="bouton large"
            onClick={() => agir("accepter", () => accepterContrat(contrat.id))}
            aria-busy={occupe("accepter")}
          >
            Accepter le contrat
          </button>
        )}
        {contrat?.etat === "en_cours" && contrat.sorte === "vraie_vie" && (
          <button
            type="button"
            className="bouton large"
            onClick={() => feuille.current?.showModal()}
          >
            Envoyer la preuve
          </button>
        )}
        {!fini && (
          <div className="ct-suite">
            <Link href="/contrat/ecrire" className="bouton texte">
              <Icone nom="crayon" /> Écrire un contrat
            </Link>
            {(contrat.etat === "propose" || contrat.etat === "en_cours") && !contrat.remplace && <Rendre key={contrat.id} id={contrat.id} />}
          </div>
        )}
      </div>
      {contrat?.etat === "en_cours" && contrat.sorte === "vraie_vie" && (
        <FeuillePreuve contrat={contrat} feuille={feuille} />
      )}
    </section>
  );
}
