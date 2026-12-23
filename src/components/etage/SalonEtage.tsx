"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CHOIX_RYTHME, MAX_JOUEURS_ETAGE, NOM_RYTHME, nombreEtage, type GesteEtage, type VueEtage } from "@/lib/etage";
import { Icone } from "@/components/ui/Icone";
import { MessageErreur } from "@/components/ui/Erreur";
import { FeuilleAide } from "@/components/jeux/aide";
import { Nom, Tete } from "@/components/jeux/marque";
import { Bilan, CadreSalon, CodeSalon, EcranQui, LancerOuAttendre, LigneReglages, Places, Rejouer, SurAccueil, flechesChoix } from "@/components/jeux/salon";
import { SalonFerme } from "@/components/jeux/SalonFerme";
import { useAmbiance } from "@/components/son/useAmbiance";
import { Coin, Piece, envoyerEtage, type Agir } from "./commun";
import { DemoEtage } from "./DemoEtage";
import { PartieEtage } from "./PartieEtage";
import { useSonsEtage } from "./sons";

type Compte = { nom: string; figurine: string } | null;

/**
 * Une cabine de Dernier étage (docs/design/quiz-paliers/README.md). Même principe que La balance : on rejoint, puis tout
 * arrive par le flux du serveur (SSE). Plein écran, jamais de défilement ; le haut et le bas aux mêmes places partout.
 */
export function SalonEtage({ code, compte, present }: { code: string; compte: Compte; present: boolean; noms: Record<string, string> }) {
  const [rejoint, setRejoint] = useState(present);
  const [vue, setVue] = useState<VueEtage | null>(null);
  const [ferme, setFerme] = useState(false);
  /** Plus une place : on le dit, au lieu d'attendre pour rien. */
  const [complet, setComplet] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const decalage = useRef(0);
  useSonsEtage(vue);
  useAmbiance("etage");

  useEffect(() => {
    if (rejoint || !compte || ferme) return;
    void envoyerEtage(code, { type: "rejoindre" }).then((r) => (r.ok ? setRejoint(true) : r.erreur === "INTROUVABLE" ? setFerme(true) : r.erreur === "INTERDIT" ? setComplet(true) : setErreur(r.message)));
  }, [code, compte, rejoint, ferme]);

  useEffect(() => {
    if (!rejoint) return;
    const flux = new EventSource(`/api/etage/${code}/flux`);
    flux.onmessage = (e) => {
      const v = JSON.parse(e.data) as VueEtage;
      decalage.current = v.maintenant - Date.now();
      setVue(v);
    };
    flux.onerror = () => {
      if (flux.readyState === EventSource.CLOSED) setFerme(true);
    };
    return () => flux.close();
  }, [code, rejoint]);

  const agir = useCallback(
    async (g: GesteEtage) => {
      const r = await envoyerEtage(code, g);
      if (!r.ok) {
        if (r.erreur === "INTROUVABLE") setFerme(true);
        else if (r.erreur !== "MAUVAISE_PHASE") setErreur(r.message);
      } else setErreur(null);
      return r;
    },
    [code],
  );

  let ecran: React.ReactNode;
  if (ferme || complet) ecran = <SalonFerme raison={!ferme ? "complet" : vue ? "fini" : "inconnu"} code={code} nouveau="/jouer/etage" texte="Ouvrir une cabine" classeTitre="de-titre" />;
  else if (!rejoint) ecran = compte ? <Attendre /> : <Rejoindre code={code} onRejoint={() => setRejoint(true)} onFerme={() => setFerme(true)} onComplet={() => setComplet(true)} />;
  else if (!vue) ecran = <Attendre />;
  else if (vue.phase === "attente") ecran = <Lobby vue={vue} agir={agir} />;
  else if (vue.phase === "fin") ecran = <Fin vue={vue} agir={agir} />;
  else ecran = <PartieEtage vue={vue} agir={agir} decalage={decalage} />;

  return (
    <div className="bl-plein de" onKeyDown={flechesChoix}>
      {ecran}
      {erreur && (
        <div className="bl-erreur" role="alert">
          <MessageErreur texte={erreur} />
          <button type="button" className="rond" onClick={() => setErreur(null)} aria-label="Fermer">
            <Icone nom="croix" />
          </button>
        </div>
      )}
    </div>
  );
}

function Attendre() {
  return (
    <div className="bl-centre" aria-busy="true">
      <span className="bl-points-attente" />
    </div>
  );
}

// --- Qui es-tu ? (sans compte) ---------------------------------------------------------------

function Rejoindre({ code, onRejoint, onFerme, onComplet }: { code: string; onRejoint: () => void; onFerme: () => void; onComplet: () => void }) {
  return (
    <EcranQui
      jeu="Dernier étage"
      coin={<Coin />}
      demo={<DemoEtage />}
      entrer={async (pseudo, figurine) => {
        const r = await envoyerEtage(code, { type: "rejoindre", pseudo, figurine });
        if (r.ok) {
          onRejoint();
          return { ok: true };
        }
        if (r.erreur === "INTROUVABLE") onFerme();
        if (r.erreur === "INTERDIT") onComplet();
        return { ok: false, message: r.message };
      }}
    />
  );
}

// --- Le salon avant le départ -----------------------------------------------------------------

function Lobby({ vue, agir }: { vue: VueEtage; agir: Agir }) {
  const hote = !!vue.joueurs.find((j) => j.id === vue.moi)?.hote;
  const [reglages, setReglages] = useState(false);
  const r = vue.reglages;
  return (
    <CadreSalon
      jeu="Dernier étage"
      etiquette="Salon"
      className="de"
      coin={<Coin agir={agir} />}
      demo={<DemoEtage />}
      bas={<LancerOuAttendre hote={hote} nomHote={vue.joueurs.find((j) => j.hote)?.nom} pret={vue.joueurs.some((j) => j.enLigne)} libelle="Monter" onLancer={() => agir({ type: "lancer" })} />}
    >
      <CodeSalon code={vue.code} jeu="Dernier étage" />
      <Places joueurs={vue.joueurs} max={MAX_JOUEURS_ETAGE} moi={vue.moi} />
      <LigneReglages onOuvrir={() => setReglages(true)}>
        Temps {NOM_RYTHME[r.rythme].toLowerCase()} · {r.jokers ? "avec" : "sans"} jokers
      </LigneReglages>
      <Reglages vue={vue} agir={agir} hote={hote} ouverte={reglages} fermer={() => setReglages(false)} />
    </CadreSalon>
  );
}

/** Les réglages de la cabine, au salon et à la fin : seul l'hôte les change, tout le monde les voit. */
function Reglages({ vue, agir, hote, ouverte, fermer }: { vue: VueEtage; agir: Agir; hote: boolean; ouverte: boolean; fermer: () => void }) {
  const r = vue.reglages;
  return (
    <FeuilleAide ouverte={ouverte} surFermer={fermer} titre="Réglages" className="de">
      <div className="de-reglages">
        <div className="de-reglage">
          <span id="de-r-rythme">Temps</span>
          <div className="bl-segments" role="radiogroup" aria-labelledby="de-r-rythme">
            {CHOIX_RYTHME.map((t) => (
              <button key={t} type="button" role="radio" aria-checked={r.rythme === t} disabled={!hote && r.rythme !== t} onClick={() => hote && void agir({ type: "regler", reglages: { rythme: t } })}>
                {NOM_RYTHME[t]}
              </button>
            ))}
          </div>
        </div>
        <div className="de-reglage">
          <span id="de-r-jokers">Jokers</span>
          <div className="bl-segments" role="radiogroup" aria-labelledby="de-r-jokers">
            {[true, false].map((d) => (
              <button key={String(d)} type="button" role="radio" aria-checked={r.jokers === d} disabled={!hote && r.jokers !== d} onClick={() => hote && void agir({ type: "regler", reglages: { jokers: d } })}>
                {d ? "Avec" : "Sans"}
              </button>
            ))}
          </div>
        </div>
        <SurAccueil code={vue.code} hote={hote} className="de-reglage" />
      </div>
      <button type="button" className="bouton second" onClick={fermer}>
        OK
      </button>
    </FeuilleAide>
  );
}

// --- La fin -----------------------------------------------------------------------------------

function Fin({ vue, agir }: { vue: VueEtage; agir: Agir }) {
  const f = vue.fin;
  const hote = !!vue.joueurs.find((j) => j.id === vue.moi)?.hote;
  const [reglages, setReglages] = useState(false);
  if (!f) return null;
  const sur =
    f.comment === "sommet"
      ? `Les ${f.atteint} étages, sans tomber`
      : f.comment === "descendu"
        ? `Sortis à l'étage ${f.atteint}`
        : f.arrivee
          ? `Tombés à l'étage ${f.arrivee}, depuis le ${f.atteint + 1}e`
          : `Tombés au rez-de-chaussée, depuis le ${f.atteint ? `${f.atteint + 1}e` : "1er"}`;
  const tampon = f.comment === "sommet" ? "Sommet" : f.comment === "descendu" ? "Descendus" : "Chute";
  const meilleur = Math.max(0, ...vue.joueurs.map((j) => j.justes));
  const total = Math.max(1, f.posees);
  return (
    <CadreSalon
      jeu="Dernier étage"
      etiquette="Fin de partie"
      className="de de-fin"
      coin={<Coin agir={agir} />}
      bas={<Rejouer hote={hote} nomHote={vue.joueurs.find((j) => j.hote)?.nom} onRejouer={() => void agir({ type: "lancer" })} onSalon={() => setReglages(true)} />}
    >
      <Bilan
        tampon={tampon}
        ferme={f.comment === "chute"}
        chiffre={
          <span className="de-gain-fin" aria-label={`${nombreEtage(f.gain)} pièces`}>
            <Piece />
            <span aria-hidden="true">{nombreEtage(f.gain)}</span>
          </span>
        }
        legende={sur}
        stats={[
          { valeur: f.posees, nom: f.posees > 1 ? "questions" : "question" },
          { valeur: f.unanimes, nom: "à l'unanimité" },
        ]}
      />
      <ul className="de-carte de-fin-joueurs" aria-label="Bonnes réponses" data-serre={vue.joueurs.length > 5 ? "" : undefined} style={{ "--n": vue.joueurs.length } as React.CSSProperties}>
        <li className="de-legende" aria-hidden="true">
          Bonnes réponses
        </li>
        {vue.joueurs.map((j) => (
          <li key={j.id} data-top={j.justes === meilleur && meilleur > 0 ? "" : undefined}>
            <Tete joueurs={vue.joueurs} id={j.id} moi={vue.moi} />
            <b>{j.justes}</b>
            <span className="de-barre" aria-hidden="true">
              <i style={{ width: `${(j.justes / total) * 100}%` }} />
            </span>
            <Nom className="de-nom" couleur={j.couleur}>
              {j.id === vue.moi ? "Toi" : j.nom}
            </Nom>
          </li>
        ))}
      </ul>
      <Reglages vue={vue} agir={agir} hote={hote} ouverte={reglages} fermer={() => setReglages(false)} />
    </CadreSalon>
  );
}
