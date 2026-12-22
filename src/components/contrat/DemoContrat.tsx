"use client";

/* eslint-disable @next/next/no-img-element -- portraits des figurines déjà à la bonne taille */
import { CadreDemo } from "@/components/jeux/accueil";
import { DemoScene, type CreerDemo } from "@/components/jeux/plein-jour/DemoScene";
import { portraitNet } from "@/lib/figurines";
import type { LegendeContrat } from "./scene/demo";

const LEGENDES: Record<LegendeContrat, string> = {
  cible: "Une cible, une mission",
  douce: "Fais-le en douce",
  rempli: "Contrat rempli",
};

const charger = (habit: "" | "-noel") => (): Promise<CreerDemo<LegendeContrat>> => import("./scene/demo").then((m) => (hote, o) => m.creerDemoContrat(hote, { ...o, habit }));
/** Une par tenue : la même fonction à chaque rendu. */
const CHARGER = { "": charger(""), "-noel": charger("-noel") };

/**
 * La démo de l'accueil du contrat (9 s, en boucle) : le parrain pousse le contrat vers nous (la cible cerclée de rouge, la mission),
 * la cible dit la phrase sans se douter de rien, et le tampon tombe. Sans 3D, la même histoire à plat.
 */
export function DemoContrat({ habit = "" }: { habit?: "" | "-noel" }) {
  return <DemoScene jeu="contrat" prefixe="ctd" charger={CHARGER[habit]} legendes={LEGENDES} aPlat={<DemoAPlat habit={habit} />} platTot />;
}

function DemoAPlat({ habit }: { habit: "" | "-noel" }) {
  return (
    <CadreDemo largeur={340} hauteur={480} duree={9000} className="ct-d">
      {/* Demandé dès le début de la page, même caché : le plus grand élément quand il n'y a pas de 3D, il arrivait sinon après tout le reste. */}
      <img className="ct-d-parrain" {...portraitNet("parrain", 256, habit)} alt="" width={256} height={256} fetchPriority="high" />
      <div className="ct-d-an ct-d-env">
        <span>M</span>
      </div>
      <div className="ct-d-an ct-d-papier">
        <div className="ct-d-photo">
          <img {...portraitNet("gobelin", 128, habit)} alt="" width={128} height={128} loading="lazy" />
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
        {Object.values(LEGENDES).map((t, i) => (
          <div key={t} className={`ct-d-an ct-d-k${i + 1}`}>
            <span>{i + 1}</span>
            {t}
          </div>
        ))}
      </div>
    </CadreDemo>
  );
}
