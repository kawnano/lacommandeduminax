"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BoutonAide, FeuilleAide } from "@/components/jeux/aide";
import { partir, rester } from "@/components/jeux/plein-jour/depart";
import { BoutonReglages } from "@/components/site/Reglages";
import { attenuer } from "@/components/son/moteur";
import { Icone } from "@/components/ui/Icone";
import { LONGUEUR_CODE, lireCode } from "@/lib/balance";
import { estLutteur, FICHES, type IdLutteur, type Melee } from "@/lib/poids-lourd/regles";
import { finirCombatPoids } from "@/server/poids-lourd/actions";
import { ADVERSAIRES, changerChoix, useChoix } from "./choix";
import { Chargement, Commandes, CommentJouer, ConseilJeu, Fiche, Grille, Hud, Nombres, Ordre, Public, Tete, useClavier, useScene, useTactile } from "./commun";
import { jouerSon } from "./sons";

/**
 * Le poids lourd (docs/design/poids-lourd/) : une mêlée sur un ring de catch, le dernier debout gagne la ceinture.
 * Contre l'ordinateur ici ; à distance, à 9 au plus, par un salon (SalonPoidsLourd). Plein écran, rien ne défile.
 */
type Ecran = "accueil" | "choix" | "distance" | "combat" | "fin";
type Fin = { gagnant: IdLutteur; gagne: boolean; place: number; taille: number; sortis: number; kg: number; ordre: IdLutteur[] };

export function PoidsLourd({ figurineCompte }: { figurineCompte: string | null }) {
  const router = useRouter();
  const tactile = useTactile();
  const choix = useChoix();
  const moi: IdLutteur = choix.moi ?? (estLutteur(figurineCompte) ? figurineCompte : "gorille");
  const [ecran, setEcran] = useState<Ecran>("accueil");
  const [pause, setPause] = useState(false);
  const [aide, setAide] = useState(false);
  const [passe, setPasse] = useState(false);
  const [fin, setFin] = useState<Fin | null>(null);
  const [score, setScore] = useState({ combats: 0, ceintures: 0 });
  const [code, setCode] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const [ouverture, setOuverture] = useState(false);

  function quandFin(m: Melee) {
    const v = m.vainqueur!;
    const f = m.lutteurs[0];
    const gagne = v === f;
    jouerSon(gagne ? "gagne" : "perdu");
    setScore((s) => ({ combats: s.combats + 1, ceintures: s.ceintures + (gagne ? 1 : 0) }));
    setFin({ gagnant: v.id, gagne, place: f.place, taille: m.lutteurs.length, sortis: f.sortis, kg: f.kg, ordre: [v, ...m.ordre].map((x) => x.id) });
    setEcran("fin");
    void finirCombatPoids({ figurine: f.id, taille: m.lutteurs.length, place: f.place, sortis: f.sortis, kg: Math.round(f.kg), duree: Math.round(m.t) }).catch(() => {});
  }

  const scene = useScene(quandFin);
  const { racine, moteur, etat, tableau, legende } = scene;
  const enCombat = ecran === "combat";

  // En pause ou à la fin, la musique se fait toute petite.
  useEffect(() => {
    attenuer("poids-lourd", pause || ecran === "fin");
    return () => attenuer("poids-lourd", false);
  }, [pause, ecran]);

  // Derrière chaque écran, sa scène : un combat qui se joue seul, la figurine choisie, ou le gagnant.
  useEffect(() => {
    const m = moteur.current;
    if (etat !== "pret" || !m) return;
    if (ecran === "choix") m.vitrine(moi);
    else if (ecran === "fin") m.fete();
    else if (ecran !== "combat") m.menu();
  }, [etat, ecran, moi, moteur]);

  // On quitte la page (Next la garde, cachée) : au retour, on repart de l'accueil du jeu, pas d'un combat arrêté.
  useEffect(
    () => () => {
      setEcran("accueil");
      setPause(false);
      setOuverture(false);
    },
    [],
  );

  function mettrePause(oui: boolean) {
    setPause(oui);
    moteur.current?.pause(oui);
  }
  useClavier(enCombat, moteur, () => !aide && mettrePause(!pause));
  // On quitte l'onglet ou l'application : le combat attend.
  useEffect(() => {
    if (!enCombat) return;
    const cache = () => {
      if (!document.hidden) return;
      setPause(true);
      moteur.current?.pause(true);
    };
    document.addEventListener("visibilitychange", cache);
    return () => document.removeEventListener("visibilitychange", cache);
  }, [enCombat, moteur]);

  function lancer() {
    changerChoix({ moi });
    scene.vider();
    setPause(false);
    setPasse(false);
    setFin(null);
    setEcran("combat");
    moteur.current?.lancer(moi, choix.adversaires);
  }

  async function ouvrirSalon() {
    setOuverture(true);
    partir();
    setErreur(null);
    try {
      const r = await fetch("/api/poids-lourd", { method: "POST" });
      const j = (await r.json()) as { ok: true; donnees: { code: string } } | { ok: false; message: string };
      if (j.ok) return router.push(`/jeux/poids-lourd/${j.donnees.code}`);
      setErreur(j.message);
    } catch {
      setErreur("Pas de réseau. Réessaie.");
    }
    rester();
    setOuverture(false);
  }

  const f = FICHES[moi];
  const jouer = (
    <button type="button" className="pl-bouton pl-action" onClick={lancer}>
      Monter sur le ring
    </button>
  );

  return (
    <div className="pl-jeu" ref={racine} data-ecran={ecran} data-tactile={tactile}>
      {scene.toile}

      {enCombat && (
        <>
          <Hud moi={0} scene={scene} />
          {tactile && !tableau?.public && !passe && tableau?.moi !== "dehors" && <Commandes moteur={moteur} tableau={tableau} />}
          {!pause && <ConseilJeu conseil={tableau?.conseil ?? null} tactile={tactile} />}
          {tableau?.public && !passe && (
            <Public
              moteur={moteur}
              vignettes={scene.vignettes}
              tactile={tactile}
              passer={() => {
                setPasse(true);
                moteur.current?.passer();
              }}
            />
          )}
          <div className="pl-coin pl-coin-combat">
            <span>
              <button type="button" className="pl-rond" aria-label="Pause" onClick={() => mettrePause(true)}>
                <Icone nom="pause" />
              </button>
              {/* Les réglages, sous la pause : les ouvrir met le combat en pause. */}
              <BoutonReglages className="pl-rond" clavier="poids" avantOuvrir={() => mettrePause(true)} />
            </span>
          </div>
        </>
      )}

      {enCombat && pause && (
        <section className="pl-ecran pl-centre" aria-label="Pause">
          <div className="pl-carte">
            <h2>Pause</h2>
            <button type="button" className="pl-bouton pl-action" onClick={() => mettrePause(false)}>
              Reprendre
            </button>
            <button type="button" className="pl-bouton" aria-haspopup="dialog" onClick={() => setAide(true)}>
              Comment jouer
            </button>
            <div className="pl-duo">
              <button
                type="button"
                className="pl-bouton"
                onClick={() => {
                  mettrePause(false);
                  setEcran("accueil");
                }}
              >
                Quitter
              </button>
              <BoutonReglages className="pl-rond" clavier="poids" />
            </div>
          </div>
        </section>
      )}

      {!enCombat && (
        <div className="pl-coin">
          {ecran === "accueil" ? (
            <Link href="/jeux" className="pl-rond" aria-label="Retour aux jeux" onNavigate={partir}>
              <Icone nom="gauche" />
            </Link>
          ) : (
            <button type="button" className="pl-rond" aria-label="Retour" onClick={() => setEcran("accueil")}>
              <Icone nom="gauche" />
            </button>
          )}
          <span>
            <BoutonAide className="pl-rond" classeFeuille="pl-feuille">
              <CommentJouer />
            </BoutonAide>
            <BoutonReglages className="pl-rond" clavier="poids" />
          </span>
        </div>
      )}

      {ecran === "accueil" && (
        <section className="pl-ecran pl-accueil" aria-label="Le poids lourd">
          <header>
            <h1>
              <span>Le poids</span> <span>lourd</span>
            </h1>
            <p>Tous sur le ring. Le dernier debout gagne la ceinture.</p>
          </header>
          <div className="pl-legende" aria-hidden="true">
            {legende && <span key={legende.n}>{legende.texte}</span>}
          </div>
          <div className="pl-bas">
            <button type="button" className="pl-bouton pl-moi" onClick={() => setEcran("choix")}>
              <Tete id={moi} nom="" />
              <span>
                <b>{f.nom}</b>
                <small>{f.kg} kg</small>
              </span>
              <em>Changer</em>
            </button>
            {jouer}
            <button type="button" className="pl-bouton" onClick={() => setEcran("distance")}>
              Avec des amis
            </button>
          </div>
        </section>
      )}

      {ecran === "choix" && (
        <section className="pl-ecran pl-panneau" aria-label="Ta figurine">
          <h2>Ta figurine</h2>
          <div className="pl-bas">
            <Fiche id={moi} />
            <Grille choisie={moi} choisir={(id) => changerChoix({ moi: id })} />
            <Nombres titre="Adversaires" valeurs={ADVERSAIRES} choisi={choix.adversaires} choisir={(n) => changerChoix({ adversaires: n })} />
            {jouer}
          </div>
        </section>
      )}

      {ecran === "distance" && (
        <section className="pl-ecran pl-panneau pl-distance" aria-label="Avec des amis">
          <div>
            <h2>Avec des amis</h2>
            <p>Chacun sur son écran, jusqu&apos;à 9.</p>
          </div>
          <div className="pl-bas">
            <button type="button" className="pl-bouton pl-action" onClick={ouvrirSalon} disabled={ouverture} aria-busy={ouverture}>
              Créer un salon
            </button>
            <form
              className="pl-rejoindre"
              onSubmit={(e) => {
                e.preventDefault();
                const c = lireCode(code);
                if (c) router.push(`/jouer/${c}`);
                else setErreur("Ce code n'existe pas.");
              }}
            >
              <label>
                <span className="cache">Code du salon</span>
                <input className="pl-saisie" value={code} onChange={(e) => setCode(e.target.value.toUpperCase())} maxLength={LONGUEUR_CODE} placeholder="Code" autoComplete="off" autoCapitalize="characters" spellCheck={false} />
              </label>
              <button type="submit" className="pl-bouton" disabled={code.trim().length < LONGUEUR_CODE}>
                Rejoindre
              </button>
            </form>
            {erreur && (
              <p className="pl-erreur" role="alert">
                {erreur}
              </p>
            )}
          </div>
        </section>
      )}

      {ecran === "fin" && fin && (
        <section className="pl-ecran pl-panneau pl-fin" aria-label="Fin du combat">
          <h2>{fin.gagne ? "Tu gagnes" : `${FICHES[fin.gagnant].nom} gagne`}</h2>
          <div className="pl-bas">
            <Ordre lignes={fin.ordre.map((id) => ({ id, toi: id === moi }))} />
            <dl className="pl-chiffres">
              <div>
                <dd>{fin.place === 1 ? "1er" : `${fin.place}e`}</dd>
                <dt>sur {fin.taille}</dt>
              </div>
              <div>
                <dd>{fin.sortis}</dd>
                <dt>{fin.sortis > 1 ? "sortis par toi" : "sorti par toi"}</dt>
              </div>
              <div>
                <dd>{fin.kg}</dd>
                <dt>kilos à la fin</dt>
              </div>
            </dl>
            {score.combats > 1 && (
              <p className="pl-ceintures">
                {score.ceintures} ceinture{score.ceintures > 1 ? "s" : ""} en {score.combats} combats
              </p>
            )}
            <div className="pl-duo">
              <button type="button" className="pl-bouton pl-action" onClick={lancer}>
                Revanche
              </button>
              <button type="button" className="pl-bouton" onClick={() => setEcran("choix")}>
                Changer
              </button>
            </div>
          </div>
        </section>
      )}

      <FeuilleAide ouverte={aide} surFermer={() => setAide(false)} className="pl-feuille">
        <CommentJouer />
      </FeuilleAide>
      <Chargement etat={etat} />
    </div>
  );
}
