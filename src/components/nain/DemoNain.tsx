"use client";

/* eslint-disable @next/next/no-img-element -- portraits des figurines et image fixe du nain */
import { CadreDemo } from "@/components/jeux/accueil";
import { portraitFigurine } from "@/lib/figurines";

/*
 * Une question en trois temps (10 s) : la question et ses quatre choix, le premier tape vite, l'autre hésite,
 * la bonne réponse apparaît avec le choix de chacun et les points de la vitesse. Le nain anime.
 */
const CHOIX = [
  { t: "Vénus" },
  { t: "Mercure", juste: true, qui: "gobelin" },
  { t: "Mars", faux: true, qui: "parrain" },
  { t: "Jupiter" },
];

/** La démo de l'accueil du nain : un duel d'une question dans la mine, qui tourne tout seul. */
export function DemoNain() {
  return (
    <CadreDemo largeur={354} hauteur={450} duree={10000} className="nn-d">
      <div className="nn-d-galerie">
        <i className="nn-d-lanterne" />
        <i className="nn-d-lanterne" />
        <span className="nn-d-tete" data-moi="">
          <img src={portraitFigurine("gobelin", 128)} alt="" />
          <span className="nn-d-an nn-d-gain">+870</span>
        </span>
        <img src="/jeux/nain/nain.webp" alt="" className="nn-d-an nn-d-nain" />
        <span className="nn-d-tete" data-adv="">
          <img src={portraitFigurine("parrain", 128)} alt="" />
        </span>
        <p className="nn-d-bulle">
          <span className="nn-d-an nn-d-dit-1">Première question.</span>
          <span className="nn-d-an nn-d-dit-2">Mercure. Évidemment.</span>
        </p>
      </div>
      <p className="nn-d-question">Quelle planète est la plus proche du Soleil ?</p>
      <div className="nn-d-meche">
        <i className="nn-d-an" />
      </div>
      <ul className="nn-d-choix">
        {CHOIX.map((c) => (
          <li key={c.t} className={`nn-d-an ${c.juste ? "nn-d-juste" : c.faux ? "nn-d-faux" : "nn-d-eteint"}`}>
            {c.t}
            {c.qui && <img className="nn-d-an nn-d-qui" src={portraitFigurine(c.qui, 128)} alt="" />}
          </li>
        ))}
      </ul>
    </CadreDemo>
  );
}
