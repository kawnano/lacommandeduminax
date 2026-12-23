"use client";

import { useEffect, useState, type CSSProperties } from "react";
import { Tete } from "@/components/jeux/marque";
import type { VueNain } from "@/lib/nain";
import { actionAppuyee } from "@/components/jeux/touches";
import { Coin, useMaintenant, type Agir, type Decalage } from "./commun";
import { Galerie } from "./Galerie";
import { ligne } from "./lignes";
import type { Humeur } from "./Nain";
import { sonnerNain, useTicFinal } from "./sons";

const LETTRES = ["A", "B", "C", "D"];
/** Au-delà de tant de lettres, la question ou la réponse s'écrit plus petit : la place ne bouge jamais. */
const LONGUE = 85;
const CHOIX_LONG = 26;

/** Une question du duel : la mèche qui brûle, les quatre dalles, le Nain qui commente, puis la bonne réponse et les points. */
export function PartieNain({ vue, agir, decalage }: { vue: VueNain; agir: Agir; decalage: Decalage }) {
  const q = vue.question;
  const maintenant = useMaintenant(vue.phase === "question", decalage);
  const moi = vue.joueurs.find((j) => j.id === vue.moi);
  const autre = vue.joueurs.find((j) => j.id !== vue.moi);
  const [envoi, setEnvoi] = useState<number | null>(null);

  const ouverte = !!q && vue.phase === "question" && maintenant >= q.debutLe;
  const avant = !!q && vue.phase === "question" && maintenant < q.debutLe;
  const restant = q ? Math.max(0, q.finLe - maintenant) : 0;
  const duree = q ? q.finLe - q.debutLe : 1;
  const secondes = ouverte ? Math.ceil(restant / 1000) : null;
  const decompte = avant && q && q.numero === 1 ? Math.ceil((q.debutLe - maintenant) / 1000) : null;
  const monChoix = q?.monChoix ?? envoi;
  const peutRepondre = ouverte && monChoix === null && restant > 0;

  useTicFinal(peutRepondre ? secondes : null);
  useTicFinal(decompte, 3, "compte");

  // Une nouvelle question efface le choix en cours d'envoi.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- remis à zéro à chaque question
    setEnvoi(null);
  }, [q?.numero]);

  const repondre = (i: number) => {
    if (!peutRepondre) return;
    sonnerNain("reponse");
    setEnvoi(i);
    void agir({ type: "repondre", choix: i }).then((r) => {
      if (!r.ok) setEnvoi(null);
    });
  };

  useEffect(() => {
    const touche = (e: KeyboardEvent) => {
      const i = actionAppuyee("quiz", e);
      if (i !== null) repondre(Number(i));
    };
    addEventListener("keydown", touche);
    return () => removeEventListener("keydown", touche);
  });

  if (!q || !moi) return null;
  const index = q.numero - 1;
  const revele = vue.phase === "revele";
  const adv = autre?.nom ?? "";
  const cle = `${vue.code}-${q.numero}`;

  // Ce que dit le nain, et comment il bouge.
  let texte: string;
  let humeur: Humeur = "parle";
  let cleLigne = `${cle}-${vue.phase}`;
  if (revele) {
    const r = moi.resultats[index];
    const a = autre?.resultats[index];
    if (r?.juste && a?.juste) {
      const plusVite = (r.ms ?? 0) <= (a.ms ?? 0);
      texte = ligne(plusVite ? "deuxToiVite" : "deuxAdvVite", cle, adv);
      humeur = plusVite ? "content" : "parle";
    } else if (r?.juste) {
      texte = ligne("toiSeul", cle, adv);
      humeur = "content";
    } else if (a?.juste) {
      texte = ligne(r?.choix === null ? "trop" : "advSeul", cle, adv);
      humeur = "boude";
    } else {
      texte = ligne("aucun", cle, adv);
      humeur = "boude";
    }
  } else if (avant) {
    texte = q.numero === 1 ? ligne("pret", cle) : q.double ? ligne("double", cle) : ligne("question", cle, adv, index);
  } else if (monChoix !== null) {
    texte = ligne("attend", cle, adv);
    cleLigne += "-moi";
  } else if (restant <= 0) {
    texte = ligne("trop", cle);
    cleLigne += "-trop";
    humeur = "boude";
  } else if (autre?.repondu) {
    texte = ligne("advPremier", cle, adv);
    cleLigne += "-adv";
  } else texte = q.double ? ligne("double", cle) : ligne("question", cle, adv, index);

  return (
    <div className="bl-ecran nn-partie" data-phase={revele ? "revele" : avant ? "avant" : "question"}>
      <div className="bl-haut">
        <Progres vue={vue} />
        <Coin agir={agir} enPartie />
      </div>

      <Galerie vue={vue} texte={texte} humeur={humeur} cle={cleLigne} revele={revele ? index : undefined} scores />

      <div className="nn-question" data-long={q.texte.length > LONGUE ? "" : undefined}>
        {q.double && <span className="nn-double">Compte double</span>}
        {decompte !== null ? (
          <span className="nn-decompte" key={decompte} aria-live="assertive">
            {decompte}
          </span>
        ) : (
          <h2 className="nn-texte" key={avant ? "avant" : q.numero}>
            {avant ? "" : q.texte}
          </h2>
        )}
      </div>

      <Meche fraction={ouverte ? restant / duree : avant ? 1 : 0} secondes={secondes ?? (avant ? Math.round(duree / 1000) : 0)} urgent={peutRepondre && (secondes ?? 9) <= 3} muette={revele || avant} />

      <Dalles vue={vue} monChoix={monChoix} avant={avant} ouverte={ouverte} peutRepondre={peutRepondre} repondre={repondre} />
    </div>
  );
}

/** Les cinq questions en losanges : celles qu'on a eues, celle où l'on est. */
export function Progres({ vue }: { vue: VueNain }) {
  const q = vue.question;
  const moi = vue.joueurs.find((j) => j.id === vue.moi);
  if (!q || !moi) return null;
  const index = q.numero - 1;
  return (
    <ol className="nn-progres" aria-label={`Question ${q.numero} sur ${q.total}`}>
      {Array.from({ length: q.total }, (_, i) => (
        <li key={i} data-resultat={i < index || (i === index && vue.phase === "revele") ? (moi.resultats[i]?.juste ? "juste" : "faux") : i === index ? "en-cours" : undefined} />
      ))}
    </ol>
  );
}

type ProprietesDalles = { vue: VueNain; monChoix: number | null; avant: boolean; ouverte: boolean; peutRepondre: boolean; repondre?: (i: number) => void };
/** Les quatre réponses ; à la révélation, la tête de chacun sur ce qu'il a choisi. */
export function Dalles({ vue, monChoix, avant, ouverte, peutRepondre, repondre }: ProprietesDalles) {
  const q = vue.question;
  if (!q) return null;
  const revele = vue.phase === "revele";
  return (
    <div className="nn-choix" role="group" aria-label="Réponses" data-son="aucun">
      {q.choix.map((c, i) => {
        const etat = revele ? (i === q.juste ? "juste" : i === monChoix ? "faux" : "eteint") : i === monChoix ? "choisi" : monChoix !== null || !ouverte ? "eteint" : undefined;
        const qui = revele && q.choixDe ? vue.joueurs.filter((j) => q.choixDe?.[j.id] === i) : [];
        return (
          <button key={i} type="button" className="nn-reponse" data-etat={etat} data-long={c.length > CHOIX_LONG ? "" : undefined} aria-pressed={i === monChoix} disabled={!peutRepondre && !revele} aria-disabled={revele || undefined} onClick={() => repondre?.(i)}>
            <span className="nn-lettre" aria-hidden="true">
              {LETTRES[i]}
            </span>
            <span className="nn-libelle">{avant ? "" : c}</span>
            {qui.length > 0 && (
              <span className="nn-qui">
                {qui.map((j) => (
                  <Tete key={j.id} joueurs={vue.joueurs} id={j.id} moi={vue.moi} />
                ))}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** Le temps qui reste : une mèche qui se consume, et les secondes au bout. En volume, la mine dessine la corde et la flamme. */
export function Meche({ fraction, secondes, urgent, muette }: { fraction: number; secondes: number; urgent: boolean; muette: boolean }) {
  return (
    <div className="nn-temps" data-urgent={urgent ? "" : undefined} role="timer" aria-label={`${secondes} secondes`}>
      <span className="nn-meche" style={{ "--reste": Math.max(0, Math.min(1, fraction)) } as CSSProperties}>
        <i />
      </span>
      <b aria-hidden="true">{muette ? "" : secondes}</b>
    </div>
  );
}
