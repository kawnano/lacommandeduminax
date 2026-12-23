"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BoutonAide } from "@/components/jeux/aide";
import { Coupure } from "@/components/jeux/connexion";
import { BoutonReglages } from "@/components/site/Reglages";
import { Icone } from "@/components/ui/Icone";
import { LONGUEUR_CODE, lireCode } from "@/lib/balance";
import { estDuBal, type IdBal } from "@/lib/bal-masque/regles";
import { TAILLES } from "@/lib/bal-masque/salon";
import { SURNOMS } from "@/lib/bande";
import { changerChoix, useChoix } from "./choix";
import { Chargement, CommentJouer, Grille, MOTS_INTRUS, NOMS_THEMES, Segments, useScene } from "./commun";
import { Fin, Partie } from "./Partie";
import { ouvrirBal, useSalonBal } from "./useSalonBal";

/**
 * Le bal masqué (docs/design/bal-masque/) : un mot chacun, l'intrus n'a pas le même. Seul contre l'ordinateur ici, dans une partie
 * que le serveur garde pour nous (il est seul à connaître les mots) ; avec des amis, par un salon (SalonBal). Rien ne défile.
 */
type Ecran = "accueil" | "choix" | "distance";

export function BalMasque({ figurineCompte }: { figurineCompte: string | null }) {
  const router = useRouter();
  const choix = useChoix();
  const moi: IdBal = choix.moi ?? (estDuBal(figurineCompte) ? figurineCompte : "chat");
  const [ecran, setEcran] = useState<Ecran>("accueil");
  /** La partie contre l'ordinateur en cours. */
  const [partie, setPartie] = useState<string | null>(null);
  const [saisie, setSaisie] = useState("");
  const [erreur, setErreur] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const { recu, ferme, coupe, agir } = useSalonBal(partie);
  const scene = useScene();
  const { racine, moteur, etat } = scene;
  const p = recu?.vue.partie ?? null;
  const fini = recu?.vue.phase === "fin";
  const montre = partie ? "partie" : ecran;

  // Derrière chaque écran, sa scène.
  useEffect(() => {
    const m = moteur.current;
    if (etat !== "pret" || !m) return;
    if (montre === "partie") {
      if (recu) m.suivre(recu.vue);
    } else if (montre === "choix") m.vitrine(moi);
    else m.accueil();
  }, [etat, montre, moi, recu, moteur]);

  // On quitte la page (Next la garde, cachée) : au retour, on repart de l'accueil du jeu.
  useEffect(
    () => () => {
      setEcran("accueil");
      setPartie(null);
      setEnvoi(false);
    },
    [],
  );

  const aller = (e: Ecran) => {
    setErreur(null);
    setEcran(e);
  };
  function quitter(vers: Ecran) {
    void agir({ type: "quitter" });
    setPartie(null);
    aller(vers);
  }
  /** Ouvre un salon : pour nous seul, ou pour des amis. */
  async function ouvrir(seul: boolean) {
    setEnvoi(true);
    setErreur(null);
    if (seul) changerChoix({ moi });
    const r = await ouvrirBal(seul ? { seul: { perso: moi, theme: choix.theme, taille: choix.taille, sans: choix.sans } } : {});
    if (r.ok && !seul) return router.push(`/jeux/bal-masque/${r.donnees.code}`);
    setEnvoi(false);
    if (r.ok) setPartie(r.donnees.code);
    else setErreur(r.message);
  }

  const alerte = erreur && (
    <p className="bm-erreur" role="alert">
      {erreur}
    </p>
  );
  return (
    <div className="bm-jeu" ref={racine} data-ecran={partie ? (fini ? "fin" : "partie") : ecran}>
      {scene.decor}

      {partie && recu && p && !fini && <Partie recu={recu} agir={agir} scene={scene} quitter={() => quitter("accueil")} />}

      {partie && ferme && (
        <section className="bm-ecran bm-centre" aria-label="Partie arrêtée">
          <div className="bm-carton-menu">
            <h2>La partie s&apos;est arrêtée</h2>
            <button
              type="button"
              className="bm-bouton bm-rouge"
              onClick={() => {
                setPartie(null);
                aller("choix");
              }}
            >
              Recommencer
            </button>
          </div>
        </section>
      )}

      {(!partie || fini) && (
        <div className="bm-coin">
          {montre === "accueil" ? (
            <Link href="/jeux" className="bm-rond" aria-label="Retour aux jeux">
              <Icone nom="gauche" />
            </Link>
          ) : (
            <button type="button" className="bm-rond" aria-label="Retour" onClick={() => (partie ? quitter("accueil") : aller("accueil"))}>
              <Icone nom="gauche" />
            </button>
          )}
          <span>
            <BoutonAide className="bm-rond" classeFeuille="bm-feuille">
              <CommentJouer />
            </BoutonAide>
            <BoutonReglages className="bm-rond" />
          </span>
        </div>
      )}

      {montre === "accueil" && (
        <section className="bm-ecran bm-accueil" aria-label="Le bal masqué">
          <header>
            <h1>
              <span>Le bal</span> <span>masqué</span>
            </h1>
            <p>Un carton chacun. L&apos;intrus n&apos;a pas le même.</p>
          </header>
          <div className="bm-legende" data-cache={!scene.legende || undefined} aria-hidden="true">
            {scene.legende ?? "\u00a0"}
          </div>
          <div className="bm-bas" data-bas="">
            <button type="button" className="bm-bouton bm-rouge" onClick={() => aller("choix")}>
              Entrer au bal
            </button>
            <button type="button" className="bm-bouton" onClick={() => aller("distance")}>
              Avec des amis
            </button>
          </div>
        </section>
      )}

      {montre === "choix" && (
        <section className="bm-ecran bm-panneau" aria-label="Ta figurine">
          <h2 className="bm-petit">Ta figurine</h2>
          <div className="bm-bas bm-choisir" data-bas="">
            <b className="bm-nom">{SURNOMS[moi]}</b>
            <Grille choisie={moi} choisir={(id) => changerChoix({ moi: id })} />
            <Segments titre="Thème" grille valeurs={NOMS_THEMES} choisi={choix.theme} choisir={(theme) => changerChoix({ theme })} />
            <Segments titre="Joueurs" valeurs={TAILLES.map((n) => [n, String(n)] as const)} choisi={choix.taille} choisir={(taille) => changerChoix({ taille })} />
            <Segments titre="Le carton de l'intrus" large valeurs={MOTS_INTRUS} choisi={choix.sans} choisir={(sans) => changerChoix({ sans })} />
            {alerte}
            <button type="button" className="bm-bouton bm-rouge" disabled={envoi} aria-busy={envoi} onClick={() => ouvrir(true)}>
              Lancer la partie
            </button>
          </div>
        </section>
      )}

      {montre === "distance" && (
        <section className="bm-ecran bm-panneau" aria-label="Avec des amis">
          <div>
            <h2 className="bm-petit">Avec des amis</h2>
            <p>Chacun sur son écran, jusqu&apos;à 9.</p>
          </div>
          <div className="bm-bas" data-bas="">
            <button type="button" className="bm-bouton bm-rouge" onClick={() => ouvrir(false)} disabled={envoi} aria-busy={envoi}>
              Créer un salon
            </button>
            <form
              className="bm-rejoindre"
              onSubmit={(e) => {
                e.preventDefault();
                const c = lireCode(saisie);
                if (c) router.push(`/jouer/${c}`);
                else setErreur("Ce code n'existe pas.");
              }}
            >
              <label>
                <span className="cache">Code du salon</span>
                <input className="bm-saisie" value={saisie} onChange={(e) => setSaisie(e.target.value.toUpperCase())} maxLength={LONGUEUR_CODE} placeholder="Code" autoComplete="off" autoCapitalize="characters" spellCheck={false} />
              </label>
              <button type="submit" className="bm-bouton" disabled={saisie.trim().length < LONGUEUR_CODE}>
                Rejoindre
              </button>
            </form>
            {alerte}
          </div>
        </section>
      )}

      {partie && fini && p && (
        <Fin p={p}>
          <div className="bm-duo">
            <button type="button" className="bm-bouton bm-rouge" onClick={() => void agir({ type: "lancer" })}>
              Rejouer
            </button>
            <button type="button" className="bm-bouton" onClick={() => quitter("choix")}>
              Changer
            </button>
          </div>
        </Fin>
      )}
      <Coupure oui={coupe && !ferme} />
      <Chargement etat={etat} />
    </div>
  );
}
