"use client";

/* eslint-disable @next/next/no-img-element -- portraits des joueurs */
import type { ReactNode } from "react";
import { Nom, teinte } from "@/components/jeux/marque";
import { portraitFigurine } from "@/lib/figurines";
import type { InviteVue, JoueurNainVue, VueNain } from "@/lib/nain";
import { nombre } from "./commun";
import { Nain, type Humeur } from "./Nain";

type Proprietes = {
  vue: VueNain;
  texte: string;
  humeur?: Humeur;
  cle: string;
  /** La question qu'on vient de révéler : ses points s'affichent, puis le total. */
  revele?: number;
  scores?: boolean;
};

/** La galerie : toi à gauche, le Nain au milieu, l'adversaire à droite ; leurs noms (et leurs points) sont écrits sur la roche. */
export function Galerie({ vue, texte, humeur, cle, revele, scores }: Proprietes) {
  const moi = vue.joueurs.find((j) => j.id === vue.moi);
  const autre = vue.joueurs.find((j) => j.id !== vue.moi);
  return (
    <div className="nn-galerie-bloc">
      <div className="nn-galerie">
        <Nain texte={texte} humeur={humeur} cle={cle} />
      </div>
      <ul className="nn-mineurs" aria-label="Joueurs">
        {moi && <Place qui="toi" joueur={moi} nom="Toi" repondu={vue.phase === "question"} revele={revele} scores={scores} />}
        {autre ? <Place qui="adv" joueur={autre} nom={autre.nom} repondu={vue.phase === "question"} revele={revele} scores={scores} /> : <PlaceLibre invite={vue.invite} />}
      </ul>
    </div>
  );
}

function Place({ qui, joueur: j, nom, repondu, revele, scores }: { qui: "toi" | "adv"; joueur: JoueurNainVue; nom: string; repondu: boolean; revele?: number; scores?: boolean }) {
  const r = revele === undefined ? undefined : j.resultats[revele];
  return (
    <li className="nn-mineur" data-qui={qui} data-hors={j.enLigne ? undefined : ""}>
      <Tete>
        <img className="mq-portrait" src={portraitFigurine(j.figurine, 128)} alt="" width={128} height={128} style={teinte(j.couleur)} />
      </Tete>
      <span className="nn-plaque">
        <Nom className="nn-mineur-nom" couleur={j.couleur}>
          {nom}
        </Nom>
        {scores && (
          <span className="nn-points">
            <b className="nn-mineur-score" aria-label={`${nombre(j.score)} points`} data-monte={r ? "" : undefined}>
              {nombre(j.score)}
            </b>
            {r && (
              <span className="nn-gain" data-juste={r.juste ? "" : undefined} key={revele}>
                {r.juste ? `+${nombre(r.points)}` : "0"}
              </span>
            )}
          </span>
        )}
        {repondu && j.repondu && (
          <span className="nn-repondu" role="img" aria-label="A répondu">
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M3.5 8.5l3 3 6-7" />
            </svg>
          </span>
        )}
      </span>
    </li>
  );
}

/** La place de l'adversaire avant qu'il arrive : celle de l'invité, grisée, ou une place libre. */
function PlaceLibre({ invite }: { invite: InviteVue | null }) {
  return (
    <li className="nn-mineur" data-qui="adv" data-libre="">
      <Tete>{invite ? <img src={portraitFigurine(invite.figurine, 128)} alt="" width={128} height={128} /> : <span className="nn-vide" aria-hidden="true" />}</Tete>
      <span className="nn-plaque">
        <span className="nn-mineur-nom">{invite ? invite.nom : "Place libre"}</span>
      </span>
    </li>
  );
}

const Tete = ({ children }: { children: ReactNode }) => <span className="nn-tete">{children}</span>;
