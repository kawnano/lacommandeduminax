"use client";

/* eslint-disable @next/next/no-img-element -- portraits des figurines déjà à la bonne taille */
import { useEffect, useState } from "react";
import { CadreDemo } from "@/components/jeux/accueil";
import { DemoScene, type CreerDemo } from "@/components/jeux/plein-jour/DemoScene";
import { useMouvementsReduits } from "@/components/ui/useMouvementsReduits";
import { portraitNet } from "@/lib/figurines";
import { SECURITE } from "@/lib/etage";
import type { LegendeEtage } from "./cabine/demo";
import { Cadran, LETTRES } from "./commun";
import { etageDe, FIGURINES, PAS, QUESTIONS, type Temps } from "./questions";

const LEGENDES: Record<LegendeEtage, string> = { question: "Une question pour tous", vote: "Chacun vote", majorite: "La majorité répond", monte: "Ça monte" };
const TEMPS = Object.values(LEGENDES);
/** L'état des réponses, comme dans la partie. */
const etatDe = (t: Temps) => (t === 3 ? "revele" : t === 2 ? "verrou" : "ouvert");

type Moment = { n: number; temps: Temps };

/** La démo de Dernier étage : la vraie carte de question, et dessous la cabine en 3D qui vote et qui monte. Sans 3D, la même montée à plat. */
export function DemoEtage() {
  /** La question à l'écran, menée par la cabine ; null quand la démo est à plat (elle a sa propre carte). */
  const [moment, setMoment] = useState<Moment | null>({ n: 0, temps: 0 });
  const [charger] = useState(() => async (): Promise<CreerDemo<LegendeEtage>> => {
    const aPlat = () => setMoment(null);
    const { creerDemoEtage } = await import("./cabine/demo").catch((e: unknown) => {
      aPlat();
      throw e;
    });
    return (hote, o) => {
      const demo = creerDemoEtage(hote, {
        ...o,
        surMoment: (n, temps) => setMoment({ n, temps }),
        surPanne: () => {
          aPlat();
          o.surPanne();
        },
      });
      if (!demo) aPlat();
      return demo;
    };
  });
  return (
    <div className="de3" data-plat={moment ? undefined : ""}>
      {moment && (
        <div className="de3-carte" aria-hidden="true">
          <Question {...moment} />
        </div>
      )}
      <DemoScene jeu="etage" prefixe="de3" charger={charger} legendes={LEGENDES} aPlat={<DemoAPlat />} />
    </div>
  );
}

/** La question et ses quatre réponses, aux classes de la partie. `tetes` : qui a voté quoi (en 3D, les lettres levées le disent). */
function Question({ n, temps, tetes }: Moment & { tetes?: boolean }) {
  const q = QUESTIONS[n % QUESTIONS.length];
  return (
    <>
      <section className="de-carte de-question de-d-question">
        <p className="de-enonce">{q.texte}</p>
      </section>
      <div className="de-choix" data-etat={etatDe(temps)}>
        {q.choix.map((c, i) => (
          <div key={i} className="de-d-choix" data-groupe={temps >= 2 && i === q.juste ? "" : undefined} data-juste={temps >= 3 && i === q.juste ? "" : undefined}>
            <span className="de-lettre">{LETTRES[i]}</span>
            <span className="de-txt">{c}</span>
            {tetes && (
              <span className="de-pions">
                {temps > 0 && FIGURINES.map((f, j) => (q.votes[j] === i ? <img key={f} {...portraitNet(f, 128)} alt="" style={{ animationDelay: `${j * 0.25}s` }} /> : null))}
              </span>
            )}
            <span className="de-tag">{q.votes.filter((v) => v === q.juste).length}/5</span>
          </div>
        ))}
      </div>
    </>
  );
}

/** La même montée à plat, pour les appareils sans 3D : le cadran, la question, les réponses et les têtes de chacun. */
function DemoAPlat() {
  const immobile = useMouvementsReduits();
  const [{ n, temps }, setMoment] = useState<Moment>({ n: 0, temps: 0 });
  useEffect(() => {
    if (immobile) return;
    const minuteurs = PAS.slice(1).map((t, i) => setTimeout(() => setMoment(i === PAS.length - 2 ? { n: n + 1, temps: 0 } : { n, temps: (i + 1) as Temps }), t));
    return () => minuteurs.forEach(clearTimeout);
  }, [n, immobile]);
  const t = immobile ? 3 : temps;
  return (
    <CadreDemo largeur={354} hauteur={500} duree={0} className="de-d">
      <div className="de-d-haut">
        <Cadran etage={etageDe(n) + (t >= 3 ? 1 : 0)} surs={SECURITE} />
      </div>
      <Question n={n} temps={t} tetes />
      <div className="de-d-temps">
        <span key={`${n}-${t}`}>
          <b>{t + 1}</b>
          {TEMPS[t]}
        </span>
      </div>
    </CadreDemo>
  );
}
