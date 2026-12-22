"use client";

/* eslint-disable @next/next/no-img-element -- portraits des joueurs */
import { useEffect, useState } from "react";
import { Nom, Tete, teinte } from "@/components/jeux/marque";
import { portraitFigurine } from "@/lib/figurines";
import type { JoueurNainVue, VueNain } from "@/lib/nain";
import { actionAppuyee } from "@/components/jeux/touches";
import { jouerEffet } from "@/components/son/effets";
import { Coin, nombre, useMaintenant, type Agir, type Decalage } from "./commun";
import { ligne } from "./lignes";
import { Nain, type Humeur } from "./Nain";
import { useTicFinal } from "./sons";

const LETTRES = ["A", "B", "C", "D"];

/** Une question du duel : le chrono, les quatre choix, le nain qui commente, puis la bonne réponse et les points. */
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
    jouerEffet("pose");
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
      humeur = plusVite ? "tourne" : "parle";
    } else if (r?.juste) {
      texte = ligne("toiSeul", cle, adv);
      humeur = "tourne";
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
        <ol className="nn-progres" aria-label={`Question ${q.numero} sur ${q.total}`}>
          {Array.from({ length: q.total }, (_, i) => (
            <li key={i} data-etat={i < index || (i === index && revele) ? (moi.resultats[i]?.juste ? "juste" : "faux") : i === index ? "en-cours" : undefined} />
          ))}
        </ol>
        <Coin agir={agir} />
      </div>

      <div className="nn-joueurs">
        <Joueur joueur={moi} moi index={index} revele={revele} enQuestion={vue.phase === "question"} />
        {autre && <Joueur joueur={autre} index={index} revele={revele} enQuestion={vue.phase === "question"} />}
      </div>

      <Nain texte={texte} humeur={humeur} cle={cleLigne} />

      <div className="nn-question" data-double={q.double ? "" : undefined}>
        <Chrono fraction={ouverte ? restant / duree : avant ? 1 : 0} secondes={secondes ?? (avant ? Math.round(duree / 1000) : 0)} urgent={peutRepondre && (secondes ?? 9) <= 3} />
        <p className="nn-numero">
          Question {q.numero}
          {q.double && <span className="nn-double">Compte double</span>}
        </p>
        <h2 className="nn-texte">{decompte !== null ? "" : q.texte}</h2>
        {decompte !== null && (
          <span className="nn-decompte" key={decompte} aria-live="assertive">
            {decompte}
          </span>
        )}
      </div>

      <div className="nn-choix" role="group" aria-label="Réponses" data-son="aucun">
        {q.choix.map((c, i) => {
          const etat = revele ? (i === q.juste ? "juste" : i === monChoix ? "faux" : "eteint") : i === monChoix ? "choisi" : monChoix !== null || !ouverte ? "eteint" : undefined;
          const qui = revele && q.choixDe ? vue.joueurs.filter((j) => q.choixDe?.[j.id] === i) : [];
          return (
            <button key={i} type="button" className="nn-reponse" data-etat={etat} aria-pressed={i === monChoix} disabled={!peutRepondre && !revele} aria-disabled={revele || undefined} onClick={() => repondre(i)}>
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
    </div>
  );
}

function Joueur({ joueur, moi, index, revele, enQuestion }: { joueur: JoueurNainVue; moi?: boolean; index: number; revele: boolean; enQuestion: boolean }) {
  const r = joueur.resultats[index];
  return (
    <div className="nn-joueur" data-moi={moi ? "" : undefined} data-hors={joueur.enLigne ? undefined : ""}>
      <span className="nn-joueur-tete">
        <img className="mq-portrait" src={portraitFigurine(joueur.figurine, 128)} alt="" width={128} height={128} style={teinte(joueur.couleur)} />
        {enQuestion && joueur.repondu && (
          <span className="nn-repondu" role="img" aria-label="A répondu">
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <path d="M3.5 8.5l3 3 6-7" />
            </svg>
          </span>
        )}
      </span>
      <Nom className="nn-joueur-nom" couleur={joueur.couleur}>
        {moi ? "Toi" : joueur.nom}
      </Nom>
      <b className="nn-joueur-score" aria-label={`${nombre(joueur.score)} points`}>
        {nombre(joueur.score)}
      </b>
      {revele && r && (
        <span className="nn-gain" data-juste={r.juste ? "" : undefined} key={index}>
          {r.juste ? `+${nombre(r.points)}` : "0"}
        </span>
      )}
    </div>
  );
}

function Chrono({ fraction, secondes, urgent }: { fraction: number; secondes: number; urgent: boolean }) {
  const c = 2 * Math.PI * 20;
  return (
    <span className="nn-chrono" data-urgent={urgent ? "" : undefined} role="timer" aria-label={`${secondes} secondes`}>
      <svg viewBox="0 0 48 48" aria-hidden="true">
        <circle cx="24" cy="24" r="20" className="nn-chrono-fond" />
        <circle cx="24" cy="24" r="20" className="nn-chrono-reste" strokeDasharray={c} strokeDashoffset={c * (1 - Math.max(0, Math.min(1, fraction)))} />
      </svg>
      <span aria-hidden="true">{secondes}</span>
    </span>
  );
}
