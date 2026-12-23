"use client";

/* eslint-disable @next/next/no-img-element -- portraits déjà à la bonne taille */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LienEntree } from "@/components/comptes/LienEntree";
import { BoutonReglages } from "@/components/site/Reglages";
import { attenuer } from "@/components/son/moteur";
import { Icone } from "@/components/ui/Icone";
import { LONGUEUR_CODE, lireCode } from "@/lib/balance";
import { compter, estDebloque, nouveaux, OBJECTIFS, plusProche, type Compteurs, type IdAGagner } from "@/lib/lucarne/objectifs";
import { estIdFigurine, PAR_ID, type IdFigurine, type Match } from "@/lib/lucarne/regles";
import { adversairesDe, NB_TOURS, NIVEAU_RAPIDE, niveauDuTour, ORDRE, pointsVictoire, type ClassementLucarne } from "@/lib/lucarne/tournoi";
import { finirMatchLucarne } from "@/server/lucarne/actions";
import { ecrireTouche, useTouches } from "@/components/jeux/touches";
import { BoutonAide, dejaVu, FeuilleAide, Indice, LegendeDemo, marquerVu, type Doigt } from "@/components/jeux/aide";
import { Chargement, Commandes, CommentJouer, Fiche, Grille, Hud, net, portrait, teteJoueur, useClavier, useScene, useTactile } from "./commun";
import type { GesteDemo, GesteIndice } from "./moteur";
import { changerProgres, progresActuel, useCompteurs, useProgres } from "./progres";
import { jouerSon } from "./sons";

/**
 * La lucarne (docs/design/lucarne/) : foot à grosses têtes en un contre un, avec les figurines 3D et leurs pouvoirs.
 * Solo contre l'ordinateur (tournoi de 8 matchs, match rapide), classement du meilleur tournoi, duel en direct par un salon.
 * Plein écran, rien ne défile.
 */

/** Ce que la démo de l'accueil dit au moment où ça arrive, et le geste de la première partie. */
const LEGENDES: Record<GesteDemo, { doigt: Doigt; texte: string }> = {
  but: { doigt: "droite", texte: "But !" },
  tete: { doigt: "haut", texte: "Saute, fais une tête" },
  frappe: { doigt: "toucher", texte: "Frappe" },
  pouvoir: { doigt: "toucher", texte: "Jauge pleine : pouvoir" },
};
const INDICES: Record<GesteIndice, { doigt: Doigt; touche: string; texte: string }> = {
  frappe: { doigt: "toucher", touche: "frappe", texte: "Frappe" },
  saut: { doigt: "haut", touche: "saut", texte: "Saute, fais une tête" },
  pouvoir: { doigt: "toucher", touche: "pouvoir", texte: "Pouvoir" },
};

type Ecran = "accueil" | "choix" | "tournoi" | "classement" | "duel" | "match" | "fin";
type EnCours = { mode: "tournoi" | "rapide"; adversaire: IdFigurine; niveau: number; tour: number };
type Fin = {
  titre: string;
  gagne: boolean;
  buts: number;
  encaisses: number;
  points: string;
  suite: string;
  envoi: "rien" | "refuse";
  /** Les personnages gagnés par ce match, et l'objectif le plus proche ensuite. */
  nouveaux: IdAGagner[];
  prochain: { id: IdAGagner; valeur: number; total: number } | null;
};
type Rang = { rang: number; nom: string; tete: string; points: number; toi: boolean };

/** Le classement à afficher : celui du serveur, avec mon meilleur tournoi (sans compte) glissé à sa place. */
function rangs(c: ClassementLucarne, monMeilleur: number, maFigurine: IdFigurine): Rang[] {
  let l = c.lignes.map((x) => ({ nom: x.nom, tete: teteJoueur(x.figurine), points: x.points, toi: x.toi }));
  const moi = c.lignes.find((x) => x.toi) ?? c.moi;
  if (!c.connecte && monMeilleur > 0) {
    l.push({ nom: "Toi", tete: portrait(maFigurine), points: monMeilleur, toi: true });
    l.sort((a, b) => b.points - a.points);
  } else if (moi && !l.some((x) => x.toi)) {
    return [...l.map((x, i) => ({ ...x, rang: i + 1 })), { nom: moi.nom, tete: teteJoueur(moi.figurine), points: moi.points, toi: true, rang: moi.rang }];
  }
  l = l.slice(0, 30);
  const r: Rang[] = [];
  l.forEach((x, i) => {
    const avant = r[i - 1];
    r.push({ ...x, rang: avant && avant.points === x.points ? avant.rang : i + 1 });
  });
  return r;
}

/** `billet` : l'heure de la page signée par le serveur, renvoyée avec chaque match (src/server/billet.ts). */
export function Lucarne({ classementInitial, figurineCompte, compteursCompte, billet: billetPage }: { classementInitial: ClassementLucarne; figurineCompte: string | null; compteursCompte: Compteurs | null; billet: string }) {
  const router = useRouter();
  const tactile = useTactile();
  const progres = useProgres();
  const [compteurs, setCompteurs] = useCompteurs(compteursCompte);
  const voulue: IdFigurine = progres.figurine ?? (estIdFigurine(figurineCompte) ? figurineCompte : "nain");
  // Une figurine pas (ou plus) gagnée sur ce compte ou cet appareil : on reprend celle de départ.
  const moiId: IdFigurine = estDebloque(voulue, compteurs) ? voulue : "nain";
  const [ecran, poserEcran] = useState<Ecran>("accueil");
  // L'écran demandé, à jour dès le clic. Le décor des menus le lit plutôt que l'écran du dernier rendu : un clic sur
  // « Match rapide » juste après le chargement passait avant l'effet du rendu précédent, qui relançait alors la démo par-dessus
  // le match (le tableau restait figé à 0-0, 1:00, pendant que deux figurines jouaient seules).
  const ecranVoulu = useRef<Ecran>("accueil");
  function setEcran(e: Ecran) {
    ecranVoulu.current = e;
    poserEcran(e);
  }
  const [pause, setPause] = useState(false);
  const [choix, setChoix] = useState<IdFigurine>(moiId);
  const [enCours, setEnCours] = useState<EnCours | null>(null);
  const [fin, setFin] = useState<Fin | null>(null);
  const [classement, setClassement] = useState(classementInitial);
  // Le premier : une page relue par le serveur en plein match en donnerait un plus récent que son coup d'envoi.
  const [billet] = useState(billetPage);
  const [code, setCode] = useState("");
  const [erreurDuel, setErreurDuel] = useState<string | null>(null);
  const [ouverture, setOuverture] = useState(false);
  const enMenu = useRef(false);
  const [legende, setLegende] = useState<{ g: GesteDemo; n: number } | null>(null);
  const [indice, setIndice] = useState<GesteIndice | null>(null);
  const [aide, setAide] = useState(false);
  const finIndice = useRef(0);

  // La fin du match : les points du tournoi sur l'appareil, le match noté sur le serveur (et le classement, avec un compte).
  function quandFin(m: Match) {
    const ec = enCours;
    if (!ec) return;
    const [a, b] = m.joueurs;
    const gagne = a.buts > b.buts;
    jouerSon(gagne ? "gagne" : "perdu");
    const p = progresActuel();
    let titre = gagne ? "Gagné" : "Perdu";
    let points = "";
    let suite = "Rejouer";
    let total: number | undefined;
    if (ec.mode === "tournoi") {
      if (gagne) {
        const gain = pointsVictoire(ec.tour, a.buts - b.buts);
        total = p.points + gain;
        points = `+${gain} points`;
        if (ec.tour === NB_TOURS - 1) {
          titre = "Champion du city";
          points = `${total} points`;
          suite = "Nouveau tournoi";
          changerProgres({ tour: 0, points: 0, coupes: p.coupes + 1, meilleur: Math.max(p.meilleur, total) });
        } else {
          suite = "Tour suivant";
          changerProgres({ tour: ec.tour + 1, points: total, meilleur: Math.max(p.meilleur, total) });
        }
      } else suite = "Rejouer ce tour";
    }
    // Les objectifs : comptés tout de suite ici (le serveur recompte de son côté avec un compte). Un match trop court ne compte pas.
    const coupe = ec.mode === "tournoi" && gagne && ec.tour === NB_TOURS - 1 ? 1 : 0;
    const avant = compteurs;
    const apres = m.t >= 20 ? { ...compter(avant, { gagne, encaisses: b.buts, tetes: a.tetes }), coupes: avant.coupes + coupe } : { ...avant, coupes: avant.coupes + coupe };
    const gagnes = nouveaux(avant, apres);
    setCompteurs(apres);
    if (gagnes.length) jouerSon("debloque");
    setFin({ titre, gagne, buts: a.buts, encaisses: b.buts, points, suite, envoi: "rien", nouveaux: gagnes, prochain: plusProche(apres) });
    setEcran("fin");
    void finirMatchLucarne({
      mode: ec.mode,
      figurine: a.id,
      adversaire: b.id,
      buts: a.buts,
      encaisses: b.buts,
      duree: Math.round(m.t),
      tetes: a.tetes,
      billet,
      ...(ec.mode === "tournoi" ? { tour: ec.tour, ...(total !== undefined ? { points: total } : {}) } : {}),
    }).then(
      (r) => {
        if (r.ok && r.donnees) {
          setClassement(r.donnees.classement);
          setCompteurs(r.donnees.compteurs);
        }
        if (!r.ok && total !== undefined) setFin((f) => (f ? { ...f, envoi: "refuse" } : f));
      },
      () => {
        if (total !== undefined) setFin((f) => (f ? { ...f, envoi: "refuse" } : f));
      },
    );
  }

  const { racine, moteur, etat, tableau, toiles } = useScene(tactile, quandFin, {
    surDemo: (g) => setLegende((l) => ({ g, n: (l?.n ?? 0) + 1 })),
    // La première partie : chaque geste une fois sur l'appareil, juste quand il sert.
    surIndice: (g) => {
      const cle = `lucarne:${g}`;
      if (dejaVu(cle)) return;
      marquerVu(cle);
      setIndice(g);
      clearTimeout(finIndice.current);
      finIndice.current = window.setTimeout(() => setIndice(null), 2600);
    },
  });
  useEffect(() => () => clearTimeout(finIndice.current), []);
  const enMatch = ecran === "match";
  const touches = useTouches("lucarne");

  // En pause ou à la fin, la musique se fait toute petite.
  useEffect(() => {
    attenuer("lucarne", pause || ecran === "fin");
    return () => attenuer("lucarne", false);
  }, [pause, ecran]);

  // Le décor des menus : deux figurines jouent seules derrière.
  useEffect(() => {
    if (etat !== "pret") return;
    const m = moteur.current;
    if (!m) return;
    const voulu = ecranVoulu.current;
    if (voulu === "choix") {
      enMenu.current = false;
      m.vitrine(choix, !estDebloque(choix, compteurs));
    } else if (voulu !== "match" && voulu !== "fin" && !enMenu.current) {
      enMenu.current = true;
      m.menu();
    }
  }, [etat, ecran, choix, moteur, compteurs]);

  // On quitte la page (Next la garde, cachée) : au retour, on repart de l'accueil du jeu, avec sa démo, pas d'un match arrêté.
  useEffect(
    () => () => {
      enMenu.current = false;
      setEcran("accueil");
      setPause(false);
      setAide(false);
      setIndice(null);
      setLegende(null);
    },
    [],
  );

  // Chaque écran a ses panneaux : la scène se recadre au-dessus.
  useEffect(() => {
    moteur.current?.mesurer();
  }, [ecran, moteur]);

  function basculerPause() {
    setPause((p) => {
      moteur.current?.pause(!p);
      return !p;
    });
  }
  useClavier(enMatch, moteur, basculerPause);
  // On quitte l'onglet ou l'application : le match attend.
  useEffect(() => {
    if (!enMatch) return;
    const cache = () => {
      if (!document.hidden) return;
      setPause(true);
      moteur.current?.pause(true);
    };
    document.addEventListener("visibilitychange", cache);
    return () => document.removeEventListener("visibilitychange", cache);
  }, [enMatch, moteur]);

  function lancer(e: EnCours) {
    setEnCours(e);
    setPause(false);
    setFin(null);
    enMenu.current = false;
    setEcran("match");
    moteur.current?.lancer(moiId, e.adversaire, e.niveau);
  }
  const lancerTour = () => {
    const tour = progresActuel().tour;
    lancer({ mode: "tournoi", adversaire: adversairesDe(moiId)[tour], niveau: niveauDuTour(tour), tour });
  };
  const lancerRapide = () => {
    const autres = ORDRE.filter((i) => i !== moiId);
    lancer({ mode: "rapide", adversaire: autres[Math.floor(Math.random() * autres.length)], niveau: NIVEAU_RAPIDE, tour: 0 });
  };
  const allerA = (e: Ecran) => {
    setPause(false);
    setEcran(e);
  };

  async function ouvrirDuel() {
    setOuverture(true);
    setErreurDuel(null);
    try {
      const r = await fetch("/api/lucarne", { method: "POST" });
      const j = (await r.json()) as { ok: true; donnees: { code: string } } | { ok: false; message: string };
      if (j.ok) router.push(`/jeux/lucarne/${j.donnees.code}`);
      else setErreurDuel(j.message);
    } catch {
      setErreurDuel("Pas de réseau. Réessaie.");
    }
    setOuverture(false);
  }

  const f = PAR_ID[moiId];
  const adv = adversairesDe(moiId);
  const liste = rangs(classement, classement.connecte ? 0 : progres.meilleur, moiId);
  const autre = enCours ? PAR_ID[enCours.adversaire] : null;

  return (
    <div className="lu-jeu" ref={racine} data-ecran={ecran} data-tactile={tactile}>
      {toiles}

      {enMatch && autre && (
        <>
          <Hud tableau={tableau} gauche={{ perso: moiId, nom: f.nom }} droite={{ perso: autre.id, nom: autre.nom }}>
            <div className="lu-hud-boutons">
              <button type="button" className="lu-rond" onClick={basculerPause} aria-label="Pause">
                <Icone nom="pause" />
              </button>
              {/* Les réglages, à côté de la pause : les ouvrir met le match en pause. */}
              <BoutonReglages className="lu-rond" clavier="lucarne" avantOuvrir={() => !pause && basculerPause()} />
            </div>
          </Hud>
          {tactile && <Commandes moteur={moteur} perso={moiId} jauge={tableau?.jauges[0] ?? 0} />}
          {indice && !pause && <Indice key={indice} className="lu-indice" doigt={INDICES[indice].doigt} touche={ecrireTouche(touches[INDICES[indice].touche][0])} texte={INDICES[indice].texte} />}
        </>
      )}

      {enMatch && pause && (
        <section className="lu-ecran lu-centre" aria-label="Pause">
          <div className="lu-carte lu-boite">
            <h2>Pause</h2>
            <button type="button" className="lu-bouton lu-principal" onClick={basculerPause}>
              Reprendre
            </button>
            <div className="lu-rang2">
              <button type="button" className="lu-bouton lu-discret" onClick={() => allerA("accueil")}>
                Quitter
              </button>
              <BoutonReglages className="lu-rond" clavier="lucarne" />
            </div>
            <button type="button" className="lu-bouton lu-discret" aria-haspopup="dialog" onClick={() => setAide(true)}>
              Comment jouer
            </button>
          </div>
        </section>
      )}

      {ecran === "accueil" && (
        <section className="lu-ecran lu-voile lu-accueil" aria-label="La lucarne">
          <div className="lu-coin">
            <Link href="/jeux" className="lu-rond" aria-label="Retour aux jeux">
              <Icone nom="gauche" />
            </Link>
            <span className="lu-coin-d">
              <BoutonAide className="lu-rond" classeFeuille="lu-feuille">
                {(fermer) => (
                  <CommentJouer
                    jouer={
                      <button
                        type="button"
                        className="bouton"
                        onClick={() => {
                          fermer();
                          setEcran("tournoi");
                        }}
                      >
                        Jouer le tournoi
                      </button>
                    }
                  />
                )}
              </BoutonAide>
              <BoutonReglages className="lu-rond" clavier="lucarne" />
            </span>
          </div>
          <header>
            <h1>La lucarne</h1>
            <p className="lu-accroche">Foot à grosses têtes, un contre un.</p>
            <p className="lu-tourner">
              <i aria-hidden="true" />
              Tourne ton téléphone, le terrain est plus grand.
            </p>
          </header>
          <div className="lu-demo">{legende && <LegendeDemo key={legende.n} doigt={LEGENDES[legende.g].doigt} texte={LEGENDES[legende.g].texte} />}</div>
          <div className="lu-bas">
            <div className="lu-carte lu-moi">
              <img className="lu-portrait" {...net(moiId)} alt="" />
              <div>
                <b>{f.nom}</b>
                <span>{f.pouvoir}</span>
              </div>
              <button
                type="button"
                className="lu-changer"
                onClick={() => {
                  setChoix(moiId);
                  setEcran("choix");
                }}
              >
                Changer
              </button>
            </div>
            <button type="button" className="lu-bouton lu-principal" onClick={() => setEcran("tournoi")}>
              {progres.tour > 0 ? `Tournoi : tour ${progres.tour + 1}` : "Jouer le tournoi"}
            </button>
            <div className="lu-rang">
              <button type="button" className="lu-bouton lu-discret" onClick={lancerRapide}>
                Match rapide
              </button>
              <button type="button" className="lu-bouton lu-discret" onClick={() => setEcran("duel")}>
                Duel
              </button>
              <button type="button" className="lu-bouton lu-discret" onClick={() => setEcran("classement")}>
                Classement
              </button>
            </div>
          </div>
        </section>
      )}

      {ecran === "choix" && (
        <section className="lu-ecran lu-voile lu-panneau lu-choix" aria-label="Ta figurine">
          <div className="lu-retour">
            <button type="button" className="lu-rond" aria-label="Retour" onClick={() => setEcran("accueil")}>
              <Icone nom="gauche" />
            </button>
            <h2>Ta figurine</h2>
          </div>
          <div className="lu-bas">
            <Fiche id={choix} compteurs={compteurs} />
            <Grille choisie={choix} choisir={setChoix} compteurs={compteurs} />
            <button
              type="button"
              className="lu-bouton lu-principal"
              disabled={!estDebloque(choix, compteurs)}
              onClick={() => {
                // Changer de figurine recommence le tournoi en cours.
                if (choix !== moiId || !progres.figurine) changerProgres(choix !== moiId ? { figurine: choix, tour: 0, points: 0 } : { figurine: choix });
                setEcran("accueil");
              }}
            >
              {!estDebloque(choix, compteurs) ? "Verrouillé" : choix !== moiId && progres.tour > 0 ? "Prendre (le tournoi repart)" : "C'est parti"}
            </button>
          </div>
        </section>
      )}

      {ecran === "tournoi" && (
        <section className="lu-ecran lu-voile lu-panneau" aria-label="Le tournoi du city">
          <div>
            <h2>Le tournoi du city</h2>
            <ol className="lu-echelle">
              {adv.map((id, i) => (
                <li key={id} data-etat={i < progres.tour ? "battu" : i === progres.tour ? "suivant" : undefined}>
                  <img {...net(id)} alt={PAR_ID[id].nom} />
                  <span>{i === NB_TOURS - 1 ? "Finale" : i + 1}</span>
                </li>
              ))}
            </ol>
          </div>
          <div className="lu-bas">
            <div className="lu-carte lu-adversaire">
              <img className="lu-portrait" {...net(adv[progres.tour])} alt="" />
              <div>
                <span className="lu-petit">{progres.tour === NB_TOURS - 1 ? "Finale" : `Tour ${progres.tour + 1} sur ${NB_TOURS}`}</span>
                <b>{PAR_ID[adv[progres.tour]].nom}</b>
                <span className="lu-petit">{PAR_ID[adv[progres.tour]].pouvoir}</span>
              </div>
              <div className="lu-points" aria-label={`${progres.points} points`}>
                {progres.points}
              </div>
            </div>
            <button type="button" className="lu-bouton lu-principal" onClick={lancerTour}>
              Jouer
            </button>
            <button type="button" className="lu-bouton lu-discret" onClick={() => setEcran("accueil")}>
              Retour
            </button>
          </div>
        </section>
      )}

      {ecran === "classement" && (
        <section className="lu-ecran lu-voile lu-panneau lu-classement" aria-label="Classement">
          <div>
            <h2>Classement</h2>
            <p className="lu-petit">Meilleur tournoi de chacun.</p>
          </div>
          {liste.length ? (
            <ol className="lu-liste">
              {liste.map((l) => (
                <li key={`${l.rang}-${l.nom}`} data-toi={l.toi || undefined}>
                  <em>{l.rang}</em>
                  <img src={l.tete} alt="" />
                  <span>{l.nom}</span>
                  <strong>{l.points}</strong>
                </li>
              ))}
            </ol>
          ) : (
            <p className="lu-vide">Personne encore. Gagne un tour du tournoi.</p>
          )}
          <div className="lu-bas">
            {!classement.connecte && (
              <p className="lu-petit">
                <LienEntree vers="/connexion">Connecte-toi</LienEntree> pour entrer au classement.
              </p>
            )}
            <button type="button" className="lu-bouton lu-discret" onClick={() => setEcran("accueil")}>
              Retour
            </button>
          </div>
        </section>
      )}

      {ecran === "duel" && (
        <section className="lu-ecran lu-voile lu-panneau" aria-label="Duel en direct">
          <div>
            <h2>Duel en direct</h2>
            <p className="lu-petit">Chacun sur son écran.</p>
          </div>
          <div className="lu-bas">
            <button type="button" className="lu-bouton lu-principal" onClick={ouvrirDuel} aria-busy={ouverture} disabled={ouverture}>
              Créer un duel
            </button>
            <form
              className="lu-carte lu-rejoindre"
              onSubmit={(e) => {
                e.preventDefault();
                const c = lireCode(code);
                if (c) router.push(`/jouer/${c}`);
                else setErreurDuel("Ce code n'existe pas.");
              }}
            >
              <label>
                <span className="cache">Code du duel</span>
                <input
                  className="lu-saisie"
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  maxLength={LONGUEUR_CODE}
                  placeholder="Code"
                  autoComplete="off"
                  autoCapitalize="characters"
                  spellCheck={false}
                />
              </label>
              <button type="submit" className="lu-bouton" disabled={code.trim().length < LONGUEUR_CODE}>
                Rejoindre
              </button>
            </form>
            {erreurDuel && (
              <p className="lu-erreur" role="alert">
                {erreurDuel}
              </p>
            )}
            <button type="button" className="lu-bouton lu-discret" onClick={() => setEcran("accueil")}>
              Retour
            </button>
          </div>
        </section>
      )}

      {ecran === "fin" && fin && autre && (
        <section className="lu-ecran lu-centre lu-fin" aria-label="Fin du match">
          <div className="lu-carte lu-boite">
            <h2 data-gagne={fin.gagne}>{fin.titre}</h2>
            <div className="lu-duo">
              <img className="lu-portrait" {...net(moiId)} alt={f.nom} />
              <span>
                {fin.buts} - {fin.encaisses}
              </span>
              <img className="lu-portrait" {...net(autre.id)} alt={autre.nom} />
            </div>
            {fin.points && <div className="lu-points">{fin.points}</div>}
            {fin.nouveaux.length > 0 && (
              <div className="lu-nouveau" role="status">
                <span>{fin.nouveaux.length > 1 ? "Nouveaux personnages" : "Nouveau personnage"}</span>
                <div>
                  {fin.nouveaux.map((id) => (
                    <figure key={id}>
                      <img className="lu-portrait" {...net(id)} alt="" />
                      <figcaption>{PAR_ID[id].nom}</figcaption>
                    </figure>
                  ))}
                </div>
              </div>
            )}
            {fin.nouveaux.length === 0 && fin.prochain && (
              <p className="lu-prochain">
                <i>
                  <img {...net(fin.prochain.id)} alt="" />
                </i>
                <span>
                  <b>{PAR_ID[fin.prochain.id].nom} à gagner</b>
                  <br />
                  {OBJECTIFS[fin.prochain.id].texte}
                </span>
                <em>
                  {fin.prochain.valeur}/{fin.prochain.total}
                </em>
              </p>
            )}
            {fin.envoi === "refuse" && <p className="lu-petit">Ce score n&apos;a pas été gardé.</p>}
            {/* En plein tournoi seulement : connecté, le tour suivant envoie le total au classement. */}
            {!classement.connecte && enCours?.mode === "tournoi" && progres.points > 0 && (
              <p className="lu-petit">
                <LienEntree vers="/connexion">Connecte-toi</LienEntree> pour entrer au classement.
              </p>
            )}
            <button
              type="button"
              className="lu-bouton lu-principal"
              onClick={() => (enCours?.mode === "tournoi" ? setEcran("tournoi") : enCours && lancer(enCours))}
            >
              {fin.suite}
            </button>
            <button type="button" className="lu-bouton lu-discret" onClick={() => setEcran("accueil")}>
              Menu
            </button>
          </div>
        </section>
      )}

      <FeuilleAide ouverte={aide} surFermer={() => setAide(false)} className="lu-feuille">
        <CommentJouer />
      </FeuilleAide>
      <Chargement etat={etat} />
    </div>
  );
}
