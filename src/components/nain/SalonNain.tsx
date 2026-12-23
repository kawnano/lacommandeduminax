"use client";

/* eslint-disable @next/next/no-img-element -- portraits des membres */
import { useCallback, useEffect, useRef, useState } from "react";
import { Nom, teinte } from "@/components/jeux/marque";
import { portraitNet } from "@/lib/figurines";
import { CHOIX_TEMPS, vainqueur, type GesteNain, type JoueurNainVue, type VueNain } from "@/lib/nain";
import { FeuilleAide } from "@/components/jeux/aide";
import { Bilan, CadreSalon, CodeSalon, EcranQui, LancerOuAttendre, LigneReglages, SurAccueil, flechesChoix } from "@/components/jeux/salon";
import { SalonFerme } from "@/components/jeux/SalonFerme";
import { Icone } from "@/components/ui/Icone";
import { MessageErreur } from "@/components/ui/Erreur";
import { useAmbiance } from "@/components/son/useAmbiance";
import { Coin, envoyerNain, nombre, type Agir } from "./commun";
import { ligne } from "./lignes";
import { DemoNain } from "./DemoNain";
import { Galerie } from "./Galerie";
import { useMine } from "./mine/useMine";
import { PartieNain } from "./PartieNain";
import { useSonsNain } from "./sons";

type Compte = { nom: string; figurine: string } | null;

/**
 * Un duel du nain (docs/design/nain-5-questions/README.md). Même principe que La balance : on rejoint, puis tout arrive
 * par le flux du serveur (SSE). Plein écran, jamais de défilement ; le haut et le bas aux mêmes places sur chaque écran.
 * Du salon à la fin, on est dans la mine : une galerie par écran (mine/).
 */
export function SalonNain({ code, compte, present }: { code: string; compte: Compte; present: boolean; noms: Record<string, string> }) {
  const [rejoint, setRejoint] = useState(present);
  const [vue, setVue] = useState<VueNain | null>(null);
  const [ferme, setFerme] = useState(false);
  /** Plus une place : on le dit, au lieu d'attendre pour rien. */
  const [complet, setComplet] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const decalage = useRef(0);
  const hote = useRef<HTMLDivElement>(null);
  useSonsNain(vue);
  useAmbiance("nain");
  useMine(hote, ferme ? null : vue, decalage);

  useEffect(() => {
    if (rejoint || !compte || ferme) return;
    void envoyerNain(code, { type: "rejoindre" }).then((r) => (r.ok ? setRejoint(true) : r.erreur === "INTROUVABLE" ? setFerme(true) : r.erreur === "INTERDIT" ? setComplet(true) : setErreur(r.message)));
  }, [code, compte, rejoint, ferme]);

  useEffect(() => {
    if (!rejoint) return;
    const flux = new EventSource(`/api/nain/${code}/flux`);
    flux.onmessage = (e) => {
      const v = JSON.parse(e.data) as VueNain;
      decalage.current = v.maintenant - Date.now();
      setVue(v);
    };
    flux.onerror = () => {
      if (flux.readyState === EventSource.CLOSED) setFerme(true);
    };
    return () => flux.close();
  }, [code, rejoint]);

  const agir = useCallback(
    async (g: GesteNain) => {
      const r = await envoyerNain(code, g);
      if (!r.ok) {
        if (r.erreur === "INTROUVABLE") setFerme(true);
        else if (r.erreur !== "MAUVAISE_PHASE") setErreur(r.message);
      } else setErreur(null);
      return r;
    },
    [code],
  );

  let ecran: React.ReactNode;
  if (ferme || complet) ecran = <SalonFerme raison={!ferme ? "complet" : vue ? "fini" : "inconnu"} code={code} nouveau="/jouer/nain" texte="Nouveau duel" />;
  else if (!rejoint) ecran = compte ? <Attendre /> : <Rejoindre code={code} onRejoint={() => setRejoint(true)} onFerme={() => setFerme(true)} onComplet={() => setComplet(true)} />;
  else if (!vue) ecran = <Attendre />;
  else if (vue.phase === "attente") ecran = <Lobby vue={vue} agir={agir} />;
  else if (vue.phase === "fin") ecran = <Fin vue={vue} agir={agir} />;
  else ecran = <PartieNain vue={vue} agir={agir} decalage={decalage} />;

  return (
    <div className="bl-plein nn" ref={hote} onKeyDown={flechesChoix}>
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
      jeu="Le nain et les 5 questions"
      coin={<Coin />}
      demo={<DemoNain />}
      entrer={async (pseudo, figurine) => {
        const r = await envoyerNain(code, { type: "rejoindre", pseudo, figurine });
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

// --- Le salon avant le duel -------------------------------------------------------------------

function Lobby({ vue, agir }: { vue: VueNain; agir: Agir }) {
  const moi = vue.joueurs.find((j) => j.id === vue.moi);
  const autre = vue.joueurs.find((j) => j.id !== vue.moi);
  const hote = !!moi?.hote;
  const prets = vue.joueurs.filter((j) => j.enLigne).length >= 2;
  const [reglages, setReglages] = useState(false);
  const r = vue.reglages;
  const texte = autre ? ligne("arrive", vue.code, autre.nom) : vue.invite ? ligne("invite", vue.code, vue.invite.nom) : ligne("salon", vue.code);

  return (
    <CadreSalon
      jeu="Le nain et les 5 questions"
      etiquette="Salon"
      className="nn-salon"
      coin={<Coin agir={agir} />}
      bas={
        <LancerOuAttendre
          hote={hote}
          nomHote={vue.joueurs.find((j) => j.hote)?.nom}
          pret={prets}
          attente="En attente d'un adversaire"
          onLancer={() => agir({ type: "lancer" })}
        />
      }
    >
      <CodeSalon code={vue.code} jeu="Le nain et les 5 questions" complet={!!autre} />
      <Galerie vue={vue} texte={texte} humeur={autre ? "content" : "parle"} cle={texte} />
      <LigneReglages onOuvrir={() => setReglages(true)}>
        <span>
          {r.temps} s · Dernière {r.double ? "double" : "normale"}
        </span>
      </LigneReglages>
      <Reglages vue={vue} agir={agir} hote={hote} ouverte={reglages} fermer={() => setReglages(false)} />
    </CadreSalon>
  );
}

/** Les réglages du duel, au salon et à la fin : seul l'hôte les change, tout le monde les voit. */
function Reglages({ vue, agir, hote, ouverte, fermer }: { vue: VueNain; agir: Agir; hote: boolean; ouverte: boolean; fermer: () => void }) {
  const r = vue.reglages;
  return (
    <FeuilleAide ouverte={ouverte} surFermer={fermer} titre="Réglages" className="nn-feuille-reglages">
      <div className="nn-reglages">
        <div className="nn-reglage">
          <span id="nn-r-temps">Temps</span>
          <div className="bl-segments" role="radiogroup" aria-labelledby="nn-r-temps">
            {CHOIX_TEMPS.map((t) => (
              <button key={t} type="button" role="radio" aria-checked={r.temps === t} disabled={!hote && r.temps !== t} onClick={() => hote && void agir({ type: "regler", reglages: { temps: t } })}>
                {t} s
              </button>
            ))}
          </div>
        </div>
        <div className="nn-reglage">
          <span id="nn-r-derniere">Dernière</span>
          <div className="bl-segments" role="radiogroup" aria-labelledby="nn-r-derniere">
            {[true, false].map((d) => (
              <button key={String(d)} type="button" role="radio" aria-checked={r.double === d} disabled={!hote && r.double !== d} onClick={() => hote && void agir({ type: "regler", reglages: { double: d } })}>
                {d ? "Compte double" : "Normale"}
              </button>
            ))}
          </div>
        </div>
        <SurAccueil code={vue.code} hote={hote} className="nn-reglage" />
      </div>
      <button type="button" className="bouton second" onClick={fermer}>
        OK
      </button>
    </FeuilleAide>
  );
}

// --- La fin -----------------------------------------------------------------------------------

function stat(j: JoueurNainVue) {
  const justes = j.resultats.filter((x) => x?.juste);
  if (!justes.length) return "0 sur 5";
  const moy = justes.reduce((s, x) => s + (x.ms ?? 0), 0) / justes.length / 1000;
  return `${justes.length} sur 5 · ${moy.toLocaleString("fr-FR", { maximumFractionDigits: 1 })} s en moyenne`;
}

function Fin({ vue, agir }: { vue: VueNain; agir: Agir }) {
  const moi = vue.joueurs.find((j) => j.id === vue.moi);
  const autre = vue.joueurs.find((j) => j.id !== vue.moi);
  const hote = !!moi?.hote;
  const [reglages, setReglages] = useState(false);
  const gagnant = autre ? vainqueur(vue.joueurs) : vue.moi;
  const verdict = gagnant === null ? "Égalité" : gagnant === vue.moi ? "Gagné" : "Perdu";
  const texte = !autre
    ? ligne("abandon", vue.code, "Ton adversaire")
    : gagnant === null
      ? ligne("egal", vue.code)
      : ligne(gagnant === vue.moi ? "gagne" : "perd", vue.code, autre.nom);
  return (
    <CadreSalon
      jeu="Le nain et les 5 questions"
      etiquette="Fin de partie"
      className="nn-fin-salon"
      coin={<Coin agir={agir} />}
      bas={
        <>
          {hote && autre && (
            <button type="button" className="bouton second" onClick={() => setReglages(true)}>
              Changer les réglages
            </button>
          )}
          <LancerOuAttendre
            hote={hote}
            nomHote={vue.joueurs.find((j) => j.hote)?.nom}
            pret={!!autre?.enLigne}
            libelle="Revanche"
            attente="En attente d'un adversaire"
            onLancer={() => agir({ type: "lancer" })}
          />
        </>
      }
    >
      <Bilan tampon={verdict} ferme={verdict === "Perdu"} />
      {/* La place est libre : de quoi faire venir quelqu'un. */}
      {!autre && <CodeSalon code={vue.code} jeu="Le nain et les 5 questions" />}
      <Galerie vue={vue} texte={texte} humeur={gagnant === vue.moi ? "content" : gagnant === null ? "parle" : "boude"} cle={`fin-${vue.code}-${verdict}`} />
      <ol className="nn-podium" aria-label="Résultat">
        {[...vue.joueurs]
          .sort((a, b) => b.score - a.score)
          .map((j) => (
            <li key={j.id} data-gagne={gagnant === j.id || gagnant === null ? "" : undefined}>
              <img className="mq-portrait" {...portraitNet(j.figurine, 128)} alt="" width={128} height={128} style={teinte(j.couleur)} />
              <span>
                <Nom couleur={j.couleur}>{j.id === vue.moi ? "Toi" : j.nom}</Nom>
                <small>{stat(j)}</small>
              </span>
              <b>{nombre(j.score)}</b>
            </li>
          ))}
      </ol>
      <Reglages vue={vue} agir={agir} hote={hote} ouverte={reglages} fermer={() => setReglages(false)} />
    </CadreSalon>
  );
}
