"use client";

/* eslint-disable @next/next/no-img-element -- portraits des figurines et image fixe du nain */
import { useEffect, useMemo, useRef, useState } from "react";
import { CadreDemo } from "@/components/jeux/accueil";
import { useMouvementsReduits } from "@/components/ui/useMouvementsReduits";
import { portraitNet } from "@/lib/figurines";
import type { VueNain } from "@/lib/nain";
import { imageSite } from "@/lib/images";
import { useMaintenant } from "./commun";
import { duree, ouvrir, repliqueDemo, suivant, vueDemo, type Instant } from "./demo";
import { Galerie } from "./Galerie";
import { useMine } from "./mine/useMine";
import { Dalles, Meche, Progres } from "./PartieNain";

/** La démo de l'accueil du nain : un duel se joue tout seul dans la vraie mine, derrière tout l'écran. Sans 3D, une question à plat. */
export function DemoNain() {
  const [panne, setPanne] = useState(false);
  const calme = useMouvementsReduits();
  if (panne) return <DemoAPlat />;
  return <DuelDemo key={String(calme)} calme={calme} surPanne={() => setPanne(true)} />;
}

function DuelDemo({ calme, surPanne }: { calme: boolean; surPanne: () => void }) {
  const hote = useRef<HTMLDivElement>(null);
  const fond = useRef<HTMLDivElement>(null);
  const place = useRef<HTMLDivElement>(null);
  const decalage = useRef(0);
  const [instant, setInstant] = useState<Instant | null>(null);
  const vue = useMemo(() => instant && vueDemo(instant), [instant]);
  const prete = useMine(hote, vue, decalage, { fond, figee: calme, surPanne });

  useEffect(() => {
    const p = place.current;
    const f = fond.current;
    if (!p || !f) return;
    const regard = new ResizeObserver(() => {
      // Dans le salon, au téléphone, la démo n'est pas affichée : rien à télécharger ni à dessiner.
      if (p.clientWidth < 40) return;
      // Le Nain est au milieu de la mine : elle s'étend jusqu'à ce que son milieu soit celui de la démo, et l'écran coupe le reste.
      const r = p.getBoundingClientRect();
      const gauche = r.left - f.getBoundingClientRect().left;
      f.style.width = `max(100%, ${Math.round(gauche * 2 + r.width)}px)`;
      f.toggleAttribute("data-mur", gauche > 200);
      setInstant((i) => i ?? ouvrir(0, Date.now()));
    });
    regard.observe(p);
    return () => regard.disconnect();
  }, []);

  // Le duel commence quand la mine est prête. Mouvements réduits : la première réponse vient de tomber, et rien ne bouge.
  useEffect(() => {
    if (!prete) return;
    let minuteur = 0;
    const jouer = (i: Instant) => {
      setInstant(i);
      if (!calme) minuteur = window.setTimeout(() => jouer(suivant(i, Date.now())), duree(i));
    };
    minuteur = window.setTimeout(() => jouer(calme ? { ...ouvrir(0, Date.now()), moment: "revele" } : ouvrir(0, Date.now())));
    return () => clearTimeout(minuteur);
  }, [prete, calme]);

  return (
    <div ref={hote} className="nn-demo" aria-hidden="true" inert data-noir={instant?.moment === "noir" ? "" : undefined}>
      <div ref={fond} className="nn-decor" />
      <div ref={place} className="nn-place">
        {instant && vue && <EcranDemo instant={instant} vue={vue} decalage={decalage} />}
      </div>
    </div>
  );
}

/** L'écran du duel, sans rien à toucher : ni son, ni clavier. */
function EcranDemo({ instant, vue, decalage }: { instant: Instant; vue: VueNain; decalage: React.RefObject<number> }) {
  const enCours = vue.phase === "question";
  const maintenant = useMaintenant(enCours, decalage);
  const q = vue.question!;
  const avant = enCours && maintenant < q.debutLe;
  const reste = Math.max(0, q.finLe - Math.max(maintenant, q.debutLe));
  const { texte, humeur } = repliqueDemo(instant);
  return (
    <div className="nn-joue" data-phase={!enCours ? "revele" : avant ? "avant" : "question"}>
      <Galerie vue={vue} texte={texte} humeur={humeur} cle={`${q.numero}-${texte}`} revele={enCours ? undefined : instant.manche} scores />
      <Progres vue={vue} />
      <p className="nn-texte" key={avant ? "avant" : q.numero}>
        {avant ? "" : q.texte}
      </p>
      <Meche fraction={enCours ? reste / (q.finLe - q.debutLe) : 0} secondes={Math.ceil(reste / 1000)} urgent={false} muette={!enCours || avant} />
      <Dalles vue={vue} monChoix={q.monChoix} avant={avant} ouverte={enCours && !avant} peutRepondre={enCours && !avant && q.monChoix === null} />
    </div>
  );
}

/*
 * Sans carte graphique : une question en trois temps (10 s), la question et ses quatre choix, le premier tape vite, l'autre hésite,
 * la bonne réponse apparaît avec le choix de chacun et les points de la vitesse. Le nain anime.
 */
const CHOIX = [
  { t: "Vénus" },
  { t: "Mercure", juste: true, qui: "gobelin" },
  { t: "Mars", faux: true, qui: "parrain" },
  { t: "Jupiter" },
];

function DemoAPlat() {
  return (
    <CadreDemo largeur={354} hauteur={450} duree={10000} className="nn-d">
      <div className="nn-d-galerie">
        <i className="nn-d-lanterne" />
        <i className="nn-d-lanterne" />
        <span className="nn-d-tete" data-moi="">
          <img {...portraitNet("gobelin", 256)} alt="" />
          <span className="nn-d-an nn-d-gain">+870</span>
        </span>
        <img src={imageSite("/jeux/nain/nain.webp")} alt="" className="nn-d-an nn-d-nain" />
        <span className="nn-d-tete" data-adv="">
          <img {...portraitNet("parrain", 256)} alt="" />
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
            {c.qui && <img className="nn-d-an nn-d-qui" {...portraitNet(c.qui, 128)} alt="" />}
          </li>
        ))}
      </ul>
    </CadreDemo>
  );
}
