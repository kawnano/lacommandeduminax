"use client";

/* eslint-disable @next/next/no-img-element -- portraits des joueurs */
import { useEffect, useId, useRef, useState } from "react";
import { portraitNet } from "@/lib/figurines";
import { DESCENDRE, GAINS, NB_ETAGES, etageSur, gainA, nombreEtage, type Joker, type JoueurEtageVue, type VueEtage } from "@/lib/etage";
import { Nom, Sigle, Tete, teinte } from "@/components/jeux/marque";
import { actionAppuyee } from "@/components/jeux/touches";
import { Icone } from "@/components/ui/Icone";
import { jouerEffet } from "@/components/son/effets";
import { BoutonAideEtage, Cadran, Coin, LETTRES, LIGNES, Piece, choisir, useMaintenant, type Agir, type Decalage } from "./commun";
import { useSonQuand, useTicFinal } from "./sons";

const nom = (j: JoueurEtageVue | undefined, moi: string) => (!j ? "" : j.id === moi ? "Toi" : j.nom);

/** La cabine en marche : le puits des étages, l'interphone, la question, les quatre choix, Descendre, les joueurs, les jokers. */
export function PartieEtage({ vue, agir, decalage }: { vue: VueEtage; agir: Agir; decalage: Decalage }) {
  const q = vue.question;
  const enQuestion = vue.phase === "question";
  const maintenant = useMaintenant(enQuestion, decalage);
  const [envoi, setEnvoi] = useState<number | null | undefined>(undefined);
  const [feuille, setFeuille] = useState<"etages" | Joker | null>(null);

  const ouverte = !!q && enQuestion && maintenant >= q.debutLe;
  const portesFermees = (!!q && enQuestion && maintenant < q.debutLe) || vue.phase === "chute";
  const restant = q ? Math.max(0, q.finLe - maintenant) : 0;
  const duree = q ? q.finLe - q.debutLe : 1;
  const secondes = ouverte ? Math.ceil(restant / 1000) : null;
  const monVote = envoi !== undefined ? envoi : (q?.monVote ?? null);
  const peutVoter = ouverte && restant > 0;

  useTicFinal(peutVoter ? secondes : null);
  useSonQuand(ouverte ? `${q?.etage}-${q?.debutLe}` : null, "cloche", ouverte);

  // Une nouvelle question, ou la réponse du serveur : le vote en cours d'envoi s'efface.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- remis à zéro quand le serveur parle
    setEnvoi(undefined);
  }, [q?.debutLe, q?.monVote]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- une feuille de joker se ferme quand la question change ou se ferme
    if (!ouverte) setFeuille((f) => (f === "etages" ? f : null));
  }, [ouverte]);

  const voter = (i: number) => {
    if (!peutVoter) return;
    const choix = monVote === i ? null : i;
    jouerEffet("pose");
    setEnvoi(choix);
    void agir({ type: "voter", choix }).then((r) => {
      if (!r.ok) setEnvoi(undefined);
    });
  };

  useEffect(() => {
    const touche = (e: KeyboardEvent) => {
      const i = actionAppuyee("quiz", e);
      if (i !== null) voter(Number(i));
    };
    addEventListener("keydown", touche);
    return () => removeEventListener("keydown", touche);
  });

  if (!q) return null;
  const capitaine = vue.joueurs.find((j) => j.id === vue.capitaine);
  const suisCapitaine = vue.capitaine === vue.moi;
  const capitaineLa = !!capitaine?.enLigne;
  const moiHote = !!vue.joueurs.find((j) => j.id === vue.moi)?.hote;
  const decideJokers = suisCapitaine || (!capitaineLa && moiHote);
  const revele = vue.phase === "revele" || (vue.phase === "chute" && q.juste !== null);
  const fige = !!q.votes;
  const juste = revele && q.groupe === q.juste;
  // La cabine reste à l'étage tant que les portes ne se sont pas refermées ; elle tombe pendant la chute.
  const position = vue.phase === "chute" ? etageSur(vue.etage, vue.surs) : juste ? vue.etage - 1 : vue.etage;
  const tousOntVote = ouverte && vue.joueurs.filter((j) => j.enLigne).every((j) => j.aVote);
  const cle = `${vue.code}-${q.etage}-${q.debutLe}`;

  // L'interphone.
  let ligne = "";
  if (vue.phase === "chute") ligne = q.groupe === null ? LIGNES.personne : choisir(LIGNES.faux, cle);
  else if (vue.phase === "revele") {
    const unanime = !!q.votes && Object.values(q.votes).every((v) => v === q.juste) && Object.keys(q.votes).length > 0;
    const voixJustes = Object.values(q.votes ?? {}).filter((v) => v === q.juste).length;
    ligne = !juste
      ? choisir(LIGNES.faux, cle)
      : vue.etage >= NB_ETAGES
        ? LIGNES.sommet
        : vue.surs.includes(vue.etage)
          ? choisir(LIGNES.securite, cle)
          : unanime
            ? choisir(LIGNES.unanime, cle)
            : voixJustes <= 2 && Object.keys(q.votes ?? {}).length > 2
              ? choisir(LIGNES.serre, cle)
              : choisir(LIGNES.juste, cle);
  } else if (vue.phase === "verrou") {
    ligne =
      q.groupe === null
        ? LIGNES.personne
        : q.groupe === DESCENDRE
          ? LIGNES.descendre
          : q.egalite
            ? `Égalité. ${suisCapitaine ? "Ton vote tranche." : `Le vote de ${nom(capitaine, vue.moi)} tranche.`}`
            : choisir(LIGNES.verrou, cle);
  } else if (ouverte) {
    const a = vue.annonce;
    const lAnnonce = !a
      ? null
      : a.joker === "confiance"
        ? a.cible === vue.moi
          ? "Confiance : ton vote compte double."
          : `Confiance : le vote de ${nom(vue.joueurs.find((j) => j.id === a.cible), vue.moi)} compte double.`
        : a.joker === "palier"
          ? `Étage ${a.etage} : nouvel étage de sécurité.`
          : LIGNES.service;
    const lQuestion = `Pour l'étage ${q.etage}. ${suisCapitaine ? "Tu es capitaine." : capitaine ? `Capitaine : ${capitaine.nom}.` : ""}`;
    ligne = tousOntVote
      ? LIGNES.tous
      : lAnnonce && !(secondes !== null && secondes <= 5)
        ? lAnnonce
        : secondes !== null && secondes <= 5
          ? choisir(LIGNES.presse, cle)
          : vue.posees === 1
            ? `${lQuestion} ${LIGNES.premier}`
            : lQuestion;
  }

  const etatChoix = vue.phase === "revele" ? "revele" : fige ? "verrou" : ouverte ? "ouvert" : "ferme";
  const tetesDe = (v: number) => (q.votes ? vue.joueurs.filter((j) => q.votes?.[j.id] === v) : []);
  const confiance = vue.joueurs.find((j) => j.id === vue.confiance);

  return (
    <div className="de-ecran de-partie" data-phase={vue.phase} data-secoue={vue.phase === "chute" ? "" : undefined}>
      <div className="de-haut">
        <span>
          <BoutonAideEtage />
        </span>
        <Cadran etage={position} surs={vue.surs} chute={vue.phase === "chute"} />
        <Coin agir={agir} enPartie />
      </div>

      <button type="button" className="de-puits" onClick={() => setFeuille("etages")} aria-label="Voir les étages et les gains">
        <ol aria-hidden="true">
          {Array.from({ length: NB_ETAGES + 1 }, (_, e) => (
            <li
              key={e}
              data-rdc={e === 0 ? "" : undefined}
              data-ok={e > 0 && e <= position ? "" : undefined}
              data-sur={vue.surs.includes(e) || e === NB_ETAGES ? "" : undefined}
              data-ici={e === position ? "" : undefined}
              data-mise={e === q.etage && vue.phase !== "chute" ? "" : undefined}
            >
              <span className="de-n">{e || ""}</span>
              <span className="de-g">{e ? nombreEtage(GAINS[e - 1]) : "Départ"}</span>
            </li>
          ))}
        </ol>
        <span className="de-cabine" data-chute={vue.phase === "chute" ? "" : undefined} style={{ "--e": position } as React.CSSProperties} aria-hidden="true">
          {position || ""}
        </span>
      </button>

      <div className="de-zone">
        <section className="de-carte de-question" aria-live="polite">
          <div className="de-entete">
            <span className="de-grille" key={ligne} aria-hidden="true" />
            <p className="de-interphone" key={`l-${ligne}`}>
              {ligne}
            </p>
            <span className="de-mise">
              <Piece />
              <span>{nombreEtage(GAINS[q.etage - 1])}</span>
            </span>
          </div>
          <p className="de-enonce">{q.texte}</p>
          {confiance && (
            <div className="de-badges">
              <span>
                <svg className="ic" viewBox="0 0 24 24" aria-hidden="true">
                  <circle cx="9" cy="8" r="3.5" />
                  <path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6" />
                </svg>
                Vote double : {nom(confiance, vue.moi)}
              </span>
            </div>
          )}
          <div className="de-temps" data-presse={peutVoter && (secondes ?? 9) <= 5 ? "" : undefined} data-fige={!ouverte ? "" : undefined}>
            <span className="de-rail">
              <i style={{ transform: `scaleX(${ouverte ? restant / duree : portesFermees && enQuestion ? 1 : 0})` }} />
            </span>
            <span role="timer" aria-label={`${secondes ?? 0} secondes`}>
              {secondes ?? (portesFermees && enQuestion ? Math.round(duree / 1000) : 0)}
            </span>
          </div>
        </section>

        <div className="de-choix" role="group" aria-label="Réponses" data-etat={etatChoix} data-son="aucun">
          {q.choix.map((c, i) => {
            const qui = tetesDe(i);
            return (
              <button
                key={i}
                type="button"
                aria-pressed={monVote === i}
                aria-label={c ? `${LETTRES[i]} : ${c}` : LETTRES[i]}
                data-pris={monVote === i ? "" : undefined}
                data-groupe={fige && q.groupe === i ? "" : undefined}
                data-juste={revele && q.juste === i ? "" : undefined}
                data-faux={revele && q.groupe === i && q.juste !== i ? "" : undefined}
                disabled={!peutVoter}
                onClick={() => voter(i)}
              >
                <span className="de-lettre" aria-hidden="true">
                  {LETTRES[i]}
                </span>
                <span className="de-txt">{c}</span>
                <span className="de-pions">
                  {qui.map((j) => (
                    <Tete key={j.id} joueurs={vue.joueurs} id={j.id} moi={vue.moi} />
                  ))}
                </span>
                <span className="de-tag" aria-hidden="true">
                  Groupe
                </span>
              </button>
            );
          })}
        </div>

        <div className="de-sous">
          {vue.etage > 0 && (
            <button
              type="button"
              className="de-descendre"
              aria-pressed={monVote === DESCENDRE}
              data-pris={monVote === DESCENDRE ? "" : undefined}
              data-groupe={fige && q.groupe === DESCENDRE ? "" : undefined}
              disabled={!peutVoter}
              onClick={() => voter(DESCENDRE)}
            >
              <svg className="ic" viewBox="0 0 24 24" aria-hidden="true">
                <path d="M12 4v14M6 12l6 6 6-6" />
              </svg>
              Descendre avec <b>{nombreEtage(gainA(juste ? vue.etage - 1 : vue.etage))}</b>
              <span className="de-pions">
                {tetesDe(DESCENDRE).map((j) => (
                  <Tete key={j.id} joueurs={vue.joueurs} id={j.id} moi={vue.moi} />
                ))}
              </span>
            </button>
          )}
        </div>

        <div className="de-portes" data-ferme={portesFermees ? "" : undefined} aria-hidden="true">
          <span className="de-battant" data-cote="g" />
          <span className="de-battant" data-cote="d" />
          <b>
            {vue.phase !== "chute" && (
              <span>
                {q.etage}
                <small>{q.service ? "Autre question" : nombreEtage(GAINS[q.etage - 1])}</small>
              </span>
            )}
          </b>
        </div>
      </div>

      <div className="de-bas">
        <ul className="de-joueurs" aria-label="Les joueurs" data-serre={vue.joueurs.length > 5 ? "" : undefined} style={{ "--n": Math.max(5, vue.joueurs.length) } as React.CSSProperties}>
          {vue.joueurs.map((j) => (
            <li
              key={j.id}
              data-moi={j.id === vue.moi ? "" : undefined}
              data-capitaine={j.id === vue.capitaine ? "" : undefined}
              data-vote={j.aVote ? "" : undefined}
              data-double={j.id === vue.confiance ? "" : undefined}
              data-hors={j.enLigne ? undefined : ""}
              aria-label={`${nom(j, vue.moi)}${j.id === vue.capitaine ? ", capitaine" : ""}${j.aVote ? ", a voté" : ""}${j.id === vue.confiance ? ", vote double" : ""}`}
            >
              <span className="de-t">
                <img className="mq-portrait" {...portraitNet(j.figurine, 128)} alt="" width={128} height={128} style={teinte(j.couleur)} />
                <span className="de-a-vote">
                  <svg className="ic" viewBox="0 0 24 24">
                    <path d="M5 12l5 5 9-10" />
                  </svg>
                </span>
                <span className="de-cle">
                  <svg className="ic" viewBox="0 0 24 24">
                    <circle cx="8" cy="12" r="4" />
                    <path d="M12 12h9M18 12v3" />
                  </svg>
                </span>
                <span className="de-x2">x2</span>
              </span>
              <Sigle joueurs={vue.joueurs} id={j.id} moi={vue.moi} />
              <Nom className="de-nom" couleur={j.couleur}>
                {nom(j, vue.moi)}
              </Nom>
            </li>
          ))}
        </ul>
        {vue.reglages.jokers && (
          <div className="de-jokers">
            {(["confiance", "palier", "service"] as const).map((k) => {
              const dispo = vue.jokers[k] && ouverte && !(k === "palier" && (vue.etage === 0 || vue.surs.includes(vue.etage)));
              return (
                <button key={k} type="button" data-joker={k} data-utilise={!vue.jokers[k] && !(k === "confiance" && confiance) ? "" : undefined} data-actif={k === "confiance" && confiance ? "" : undefined} disabled={!dispo} onClick={() => setFeuille(k)}>
                  <IconeJoker joker={k} />
                  {NOM_JOKER[k]}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {feuille === "etages" && <FeuilleEtages etage={position} surs={vue.surs} enJeu={q.etage} fermer={() => setFeuille(null)} />}
      {feuille && feuille !== "etages" && (
        <FeuilleJoker
          joker={feuille}
          vue={vue}
          decide={decideJokers}
          capitaine={nom(capitaine, vue.moi)}
          fermer={() => setFeuille(null)}
          utiliser={(cible) => {
            setFeuille(null);
            void agir({ type: "joker", joker: feuille, ...(cible ? { cible } : {}) });
          }}
        />
      )}
    </div>
  );
}

const NOM_JOKER: Record<Joker, string> = { confiance: "Confiance", palier: "Palier", service: "Service" };
const TEXTE_JOKER: Record<Joker, string> = {
  confiance: "Pour cette question, le vote du joueur choisi compte double.",
  palier: "L'étage atteint devient un étage de sécurité : en cas d'erreur, la cabine s'arrête ici.",
  service: "L'ascenseur de service : une autre question, au même étage.",
};

function IconeJoker({ joker }: { joker: Joker }) {
  return (
    <svg className="ic" viewBox="0 0 24 24" aria-hidden="true">
      {joker === "confiance" && (
        <>
          <circle cx="9" cy="8" r="3.5" />
          <path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6M15 9l2.5 2.5L22 7" />
        </>
      )}
      {joker === "palier" && <path d="M4 15h16M12 4v8M8 8l4 4 4-4M6 19h12" />}
      {joker === "service" && <path d="M20 12a8 8 0 0 1-14 5.3M4 12a8 8 0 0 1 14-5.3M18 3v4h-4M6 21v-4h4" />}
    </svg>
  );
}

/** Une feuille qui monte du bas (au téléphone) : ouverte dès qu'elle s'affiche, fermée au toucher à côté. */
function Feuille({ titre, fermer, children }: { titre: React.ReactNode; fermer: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      className="feuille de-feuille"
      aria-labelledby={id}
      onClose={fermer}
      onClick={(e) => {
        const d = e.currentTarget;
        if (e.target !== d) return;
        const r = d.getBoundingClientRect();
        if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) d.close();
      }}
    >
      <header>
        <h2 id={id} className="de-feuille-titre">
          {titre}
        </h2>
        <button type="button" className="rond" aria-label="Fermer" onClick={() => ref.current?.close()}>
          <Icone nom="croix" />
        </button>
      </header>
      {children}
    </dialog>
  );
}

function FeuilleEtages({ etage, surs, enJeu, fermer }: { etage: number; surs: readonly number[]; enJeu: number; fermer: () => void }) {
  return (
    <Feuille titre="Les étages" fermer={fermer}>
      <ol className="de-liste-etages">
        {GAINS.map((g, i) => {
          const k = i + 1;
          const sur = surs.includes(k);
          return (
            <li key={k} data-sur={sur ? "" : undefined} data-ok={k <= etage ? "" : undefined} data-ici={k === enJeu ? "" : undefined}>
              <span className="de-n">{k}</span>
              <span className="de-s">{sur ? "Étage de sécurité" : k === enJeu ? "En jeu" : ""}</span>
              <span className="de-g">{nombreEtage(g)}</span>
            </li>
          );
        })}
      </ol>
    </Feuille>
  );
}

function FeuilleJoker({
  joker,
  vue,
  decide,
  capitaine,
  fermer,
  utiliser,
}: {
  joker: Joker;
  vue: VueEtage;
  decide: boolean;
  capitaine: string;
  fermer: () => void;
  utiliser: (cible?: string) => void;
}) {
  const [cible, setCible] = useState<string | null>(null);
  const texte = joker === "palier" ? TEXTE_JOKER.palier.replace("ici", `à l'étage ${vue.etage}`) : TEXTE_JOKER[joker];
  return (
    <Feuille
      titre={
        <span className="de-joker-vis">
          <span>
            <IconeJoker joker={joker} />
          </span>
          {NOM_JOKER[joker]}
        </span>
      }
      fermer={fermer}
    >
      <p className="de-joker-texte">{texte}</p>
      {decide && joker === "confiance" && (
        <div className="de-j-choix" role="radiogroup" aria-label="Le joueur de confiance">
          {vue.joueurs.map((j) => (
            <button key={j.id} type="button" role="radio" aria-checked={cible === j.id} onClick={() => setCible(j.id)}>
              <img className="mq-portrait" {...portraitNet(j.figurine, 128)} alt="" width={128} height={128} style={teinte(j.couleur)} />
              <Nom couleur={j.couleur}>{nom(j, vue.moi)}</Nom>
            </button>
          ))}
        </div>
      )}
      {decide ? (
        <div className="de-actions">
          <button type="button" className="bouton second" onClick={fermer}>
            Annuler
          </button>
          <button type="button" className="bouton" disabled={joker === "confiance" && !cible} onClick={() => utiliser(cible ?? undefined)}>
            Utiliser
          </button>
        </div>
      ) : (
        <p className="bl-statut">Le capitaine décide : {capitaine}</p>
      )}
    </Feuille>
  );
}
