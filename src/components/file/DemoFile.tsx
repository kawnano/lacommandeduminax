"use client";

/* eslint-disable @next/next/no-img-element -- portraits des figurines déjà à la bonne taille */
import { useEffect, useRef, useState } from "react";
import { CadreDemo } from "@/components/jeux/accueil";
import { useMouvementsReduits } from "@/components/ui/useMouvementsReduits";
import { portraitFigurine } from "@/lib/figurines";
import type { LegendeFile } from "./grandhuit/demo";

const LEGENDES: Record<LegendeFile, string> = {
  repondre: "Chacun répond selon son ticket",
  ranger: "On se range, du plus petit au plus grand",
  retourner: "Les tickets se retournent",
  ejecter: "Mal placé : éjecté",
};

/** La démo de La file : une manche du grand huit se joue toute seule, derrière tout l'écran. Sans 3D, la même manche à plat. */
export function DemoFile() {
  const place = useRef<HTMLDivElement>(null);
  const fond = useRef<HTMLDivElement>(null);
  const [aPlat, setAPlat] = useState(false);
  const [legende, setLegende] = useState<LegendeFile | null>(null);
  const calme = useMouvementsReduits();

  useEffect(() => {
    const libre = place.current;
    const hote = fond.current;
    if (!libre || !hote || aPlat) return;
    let demo: { arreter: () => void } | null = null;
    let parti = false;
    let lancee = false;
    // Dans le salon, au téléphone, la démo n'est pas affichée : rien à télécharger ni à dessiner.
    const regard = new ResizeObserver(() => {
      if (lancee || libre.clientWidth < 40) return;
      lancee = true;
      import("./grandhuit/demo")
        .then(({ creerDemoFile }) => {
          if (parti) return;
          demo = creerDemoFile(hote, { libre, calme, surLegende: setLegende, surPanne: () => setAPlat(true) });
          if (!demo) setAPlat(true);
        })
        .catch(() => !parti && setAPlat(true));
    });
    regard.observe(libre);
    return () => {
      parti = true;
      regard.disconnect();
      demo?.arreter();
    };
  }, [calme, aPlat]);

  if (aPlat) return <DemoAPlat />;
  return (
    <div ref={place} className="lf-demo" aria-hidden="true">
      <div ref={fond} className="lf-parc" />
      {legende && !calme && (
        <p key={legende} className="lf-legende">
          {LEGENDES[legende]}
        </p>
      )}
    </div>
  );
}

/* Une manche en trois temps (10 s) : un ticket secret chacun, une réponse qui colle, on se range. Le Parrain s'est trompé : Nul. */
const LIGNES = [
  { f: "gobelin", rep: "Pâtes au beurre", n: 12, cl: "gob" },
  { f: "nain", rep: "Raclette", n: 83, cl: "nain", moi: true },
  { f: "parrain", rep: "Homard", n: 97, cl: "par" },
];
const TEMPS = ["Un ticket secret chacun", "Une réponse qui colle", "Rangez-vous sans le dire"];

function DemoAPlat() {
  return (
    <CadreDemo largeur={354} hauteur={500} duree={10000} className="lf-d">
      <div className="lf-d-carte">Le repas</div>
      <div className="lf-d-temps">
        {TEMPS.map((t, i) => (
          <div key={t} className={`lf-d-an lf-d-k${i + 1}`}>
            <span>{i + 1}</span>
            {t}
          </div>
        ))}
      </div>
      <p className="lf-d-bout lf-d-haut">
        <b>100</b> Repas de roi
      </p>
      <div className="lf-d-file">
        {LIGNES.map((l, i) => (
          <div key={l.f} className={`lf-d-ligne lf-d-an lf-d-rang-${l.cl}`} style={{ top: i * 96 }}>
            <img src={portraitFigurine(l.f, 128)} alt="" data-moi={l.moi ? "" : undefined} />
            <span className={`lf-d-rep lf-d-an lf-d-bulle-${i + 1}`}>{l.rep}</span>
            <span className="lf-d-tk">
              <span className={`lf-d-an lf-d-dos lf-d-dos-${l.cl}`}>?</span>
              <span className={`lf-d-an lf-d-face lf-d-face-${l.cl}`}>{l.n}</span>
            </span>
            {l.cl === "par" && <span className="lf-d-an lf-d-nul">Nul</span>}
          </div>
        ))}
      </div>
      <p className="lf-d-bout lf-d-bas">
        <b>1</b> Repas de pauvre
      </p>
    </CadreDemo>
  );
}
