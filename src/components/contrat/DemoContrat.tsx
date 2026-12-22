"use client";

/* eslint-disable @next/next/no-img-element -- portraits des figurines déjà à la bonne taille */
import { CadreDemo } from "@/components/jeux/accueil";
import { portraitNet } from "@/lib/figurines";

const TEMPS = ["Une cible, une mission", "Fais-le en douce", "Contrat rempli"];

/**
 * La démo de l'accueil du contrat (9 s, en boucle) : le parrain glisse une enveloppe, le contrat sort (la cible cerclée
 * de rouge, la mission), la cible dit la phrase sans se douter de rien, et le tampon tombe.
 */
export function DemoContrat({ habit = "" }: { habit?: "" | "-noel" }) {
  return (
    <CadreDemo largeur={340} hauteur={480} duree={9000} className="ct-d">
      <img className="ct-d-parrain" {...portraitNet("parrain", 256, habit)} alt="" width={256} height={256} fetchPriority="high" />
      <div className="ct-d-an ct-d-env">
        <span>M</span>
      </div>
      <div className="ct-d-an ct-d-papier">
        <div className="ct-d-photo">
          <img {...portraitNet("gobelin", 128)} alt="" width={128} height={128} />
          <span className="ct-d-an ct-d-bulle">Au revoir !</span>
        </div>
        <p className="ct-d-delai">
          <b>7</b> jours
        </p>
        <p className="ct-d-mission">
          Fais-lui dire <mark>« au revoir »</mark> en arrivant.
        </p>
        <span className="ct-d-an ct-d-tampon">Rempli</span>
        <span className="ct-d-sceau">M</span>
      </div>
      <div className="ct-d-temps">
        {TEMPS.map((t, i) => (
          <div key={t} className={`ct-d-an ct-d-k${i + 1}`}>
            <span>{i + 1}</span>
            {t}
          </div>
        ))}
      </div>
    </CadreDemo>
  );
}
