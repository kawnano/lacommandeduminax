"use client";

/* eslint-disable @next/next/no-img-element -- portraits des figurines déjà à la bonne taille */
import { CadreDemo } from "@/components/jeux/accueil";
import { DessinGeste } from "@/components/jeux/aide";
import { DemoScene } from "@/components/jeux/plein-jour/DemoScene";
import { SURNOMS } from "@/lib/bande";
import { portraitNet } from "@/lib/figurines";
import type { LegendeTierlist } from "./demo";

const LEGENDES: Record<LegendeTierlist, string> = {
  toucher: "Touche sa ligne",
  changer: "Change d'avis quand tu veux",
  partager: "Partage l'image",
};

const charger = () => import("./demo").then((m) => m.creerDemoTierlist);

/** La démo de la Tierlist : le vrai tableau en volume se remplit tout seul. Sans 3D, la même tierlist à plat. */
export function DemoTierlist() {
  return <DemoScene jeu="tierlist" prefixe="tl3" charger={charger} legendes={LEGENDES} aPlat={<DemoAPlat />} platTot />;
}

const LETTRES = ["S", "A", "B", "C", "D"];
/** Les cartes, dans l'ordre où elles arrivent, et la ligne où chacune finit. */
const CARTES = [
  { f: "gobelin", ligne: 0 },
  { f: "parrain", ligne: 2 },
  { f: "ours", ligne: 1 },
  { f: "nain", ligne: 4 },
];

/**
 * À plat (8 s, en boucle) : une carte à la fois arrive en haut, un doigt touche une ligne
 * de l'ardoise, la carte y tombe ; à la fin, l'image se partage.
 */
function DemoAPlat() {
  return (
    <CadreDemo largeur={340} hauteur={500} duree={8000} className="tl-d">
      <div className="tl-d-ardoise">
        {LETTRES.map((l, i) => (
          <div key={l} className={`tl-d-an tl-d-rang tl-d-rang-${i}`} data-n={i}>
            <b>{l}</b>
          </div>
        ))}
      </div>
      {CARTES.map((c, i) => (
        <div key={c.f}>
          <span className={`tl-d-an tl-d-nom tl-d-nom-${i}`}>{SURNOMS[c.f]}</span>
          {/* Les deux versions, choisies par la feuille de style selon la période posée avant l'affichage (data-periode) :
              changée après coup par HabitsDeSaison, l'image chargée en retard devenait le « plus grand élément » de la page. */}
          {(["", "-noel"] as const).map((habit) => (
            <img
              key={habit}
              className={`tl-d-an tl-d-carte tl-d-carte-${i} ${habit ? "tl-d-noel" : "tl-d-hors-saison"}`}
              {...portraitNet(c.f, 128, habit)}
              alt=""
              width={128}
              height={128}
              loading="lazy"
              data-sans-habit=""
              style={{ top: 156 + c.ligne * 58 }}
            />
          ))}
        </div>
      ))}
      <span className="tl-d-an tl-d-doigt" />
      <div className="tl-d-legendes">
        <span className="tl-d-an tl-d-l1">
          <DessinGeste doigt="toucher" /> Touche sa ligne
        </span>
        <span className="tl-d-an tl-d-l2">
          <DessinGeste doigt="glisser" /> Partage l&apos;image
        </span>
      </div>
    </CadreDemo>
  );
}
