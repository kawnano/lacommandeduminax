"use client";
/* eslint-disable @next/next/no-img-element -- figurines et affiches déjà à la bonne taille, servies par notre serveur */

import Link from "next/link";
import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from "react";
import { LienEntree } from "@/components/comptes/LienEntree";
import { BoutonAide, Gestes } from "@/components/jeux/aide";
import { FicheJeu } from "@/components/jeux/fiche";
import { FICHES } from "@/components/jeux/fiches";
import { actionAppuyee, ecrireTouche, useTouches } from "@/components/jeux/touches";
import { BoutonReglages } from "@/components/site/Reglages";
import { Icone } from "@/components/ui/Icone";
import { FIGURINE_BASE, lirePerso, portraitFigurine } from "@/lib/figurines";
import { mesure, REGLES, THEMES, type CarteDTO, type ClassementPlus, type IdSujet, type LignePlus, type TourDemo, type TourDTO } from "@/lib/plus-ou-moins";
import { teteFigurine } from "@/lib/tierlist";
import { Barre } from "./Barre";
import { dessiner } from "./dessins";
import { creerMeneur, MONTEE_MS, type Choix, type Fin, type Meneur } from "./meneur";
import { Trait } from "./Trait";

const tete = (f: string | null) => (!f ? portraitFigurine(FIGURINE_BASE, 128) : lirePerso(f) ? portraitFigurine(f, 128) : teteFigurine(f));

/** Le classement à montrer : celui du serveur, avec la barre de cet appareil à sa place pour qui joue sans compte. */
function rangs(c: ClassementPlus, monRecord: number): LignePlus[] {
  if (c.moi) return c.lignes.some((l) => l.toi) ? c.lignes : [...c.lignes, c.moi];
  if (c.connecte || !monRecord) return c.lignes;
  const devant = c.lignes.filter((l) => l.kilos > monRecord).length;
  return [...c.lignes.slice(0, devant), { rang: devant + 1, nom: "Toi", figurine: null, kilos: monRecord, toi: true }, ...c.lignes.slice(devant).map((l) => ({ ...l, rang: l.kilos === monRecord ? devant + 1 : l.rang + 1 }))];
}

export function PlusOuMoins({ classementInitial, demo }: { classementInitial: ClassementPlus; demo: TourDemo[] }) {
  const [meneur] = useState<Meneur>(() => creerMeneur(demo, (classementInitial.lignes.find((l) => l.toi) ?? classementInitial.moi)?.kilos ?? 0));
  const vue = useSyncExternalStore(meneur.abonner, meneur.vue, meneur.vue);
  const { phase, tour, fin } = vue;
  const classement = fin?.classement ?? classementInitial;
  useEffect(() => meneur.demarrer(), [meneur]);

  const auClavier = useEffectEvent((e: KeyboardEvent) => {
    if (vue.phase !== "jeu" || e.repeat) return;
    const action = actionAppuyee("plus", e);
    if (action !== "gauche" && action !== "droite") return;
    e.preventDefault();
    void meneur.repondre(action === "droite" ? "plus" : "moins");
  });
  useEffect(() => {
    const f = (e: KeyboardEvent) => auClavier(e);
    addEventListener("keydown", f);
    return () => removeEventListener("keydown", f);
  }, []);

  /** Ce que la carte sait de la réponse : à droite, c'est « plus » que la carte de gauche ; à gauche, « moins ». */
  const reponse = (c: Choix) => {
    const gagne = vue.verdict && tour && (vue.verdict.valeur > tour.valeur ? "plus" : "moins") === c;
    return {
      choix: c,
      pris: vue.choix === c,
      verdict: vue.juge && vue.verdict ? (gagne ? true : vue.choix === c ? false : undefined) : undefined,
      toucher: phase === "jeu" ? () => void meneur.repondre(c) : undefined,
      ouvert: vue.ouvert,
    };
  };

  return (
    <div className="pm-app" data-phase={phase} data-secoue={vue.pose === "lache" || undefined}>
      <header className="pm-haut">
        {phase === "accueil" ? (
          <Link href="/jeux" className="rond pm-rond" aria-label="Retour aux jeux">
            <Icone nom="gauche" />
          </Link>
        ) : (
          <button type="button" className="rond pm-rond" aria-label="Quitter la partie" onClick={meneur.quitter}>
            <Icone nom="gauche" />
          </button>
        )}
        {phase === "jeu" && (
          <p className="pm-kilos" role="status">
            <b key={vue.kilos}>{vue.kilos}</b> kg
          </p>
        )}
        <div className="pm-droite">
          {phase === "accueil" && (
            <BoutonAide className="rond pm-rond" classeFeuille="pm-feuille">
              {(fermer) => (
                <>
                  <FicheJeu fiche={FICHES.plus} />
                  <Commandes />
                  <button
                    type="button"
                    className="bouton"
                    onClick={() => {
                      fermer();
                      void meneur.lancer("tout");
                    }}
                  >
                    Soulever
                  </button>
                  <Sources />
                </>
              )}
            </BoutonAide>
          )}
          <BoutonReglages className="rond pm-rond" clavier="plus" />
        </div>
      </header>

      {phase === "accueil" && (
        <div className="pm-titre">
          <h1>
            <span>Plus</span>
            <i>ou</i>
            <span>moins</span>
          </h1>
          <p>Une bonne réponse, des disques en plus.</p>
        </div>
      )}

      <div className="pm-scene">
        <Decor />
        <Barre pose={vue.pose} presse={vue.presse} disques={vue.disques} kilos={vue.kilos} />
        {vue.bulle && (
          <p className="pm-bulle" key={`${vue.paire}-${vue.bulle}`}>
            {vue.bulle}
          </p>
        )}
        {phase === "jeu" && vue.pose !== "lache" && <ABattre lignes={classement.lignes} kilos={vue.kilos} />}
        {phase === "jeu" && vue.juge && vue.verdict?.juste && tour && (
          <p className="pm-gain" aria-hidden="true">
            +{tour.poids} kg
          </p>
        )}
      </div>

      {phase !== "fin" && tour && (
        <>
          {phase === "jeu" && (
            <p className="pm-question" key={tour.mesure} role="status" style={{ "--l": mesure(tour.mesure).question.length } as React.CSSProperties}>
              {mesure(tour.mesure).question}
            </p>
          )}
          <div className="pm-cartes" aria-hidden={phase === "accueil" || undefined}>
            <CarteAffichee key={`a-${vue.paire}`} carte={tour.a} entree={vue.glisse ? "g" : null} {...reponse("moins")}>
              <Valeur tour={tour} v={tour.valeur} />
            </CarteAffichee>
            <CarteAffichee key={`b-${vue.paire}`} carte={tour.b} entree="d" poids={tour.poids} {...reponse("plus")}>
              {vue.verdict ? <Compteur tour={tour} vers={vue.verdict.valeur} /> : "?"}
            </CarteAffichee>
            {phase === "jeu" && <Chrono meneur={meneur} presse={vue.presse} />}
            {phase === "accueil" && <p className="pm-legende">{mesure(tour.mesure).question}</p>}
          </div>
        </>
      )}

      {phase === "jeu" && tour && (
        <p className="pm-consigne" role={vue.message ? "alert" : undefined} data-message={vue.message ? "" : undefined}>
          {vue.message ?? "Touche la bonne carte"}
        </p>
      )}

      {phase === "accueil" && (
        <div className="pm-depart">
          <button type="button" className="bouton pm-classique" aria-label="Soulever, tous les thèmes" aria-busy={(vue.attente && vue.sujet === "tout") || undefined} onClick={() => void meneur.lancer("tout")}>
            <Trait nom="tout" />
            <span>
              Soulever
              <small>Tous les thèmes mélangés</small>
            </span>
          </button>
          <Themes lance={vue.attente ? vue.sujet : null} lancer={(s) => void meneur.lancer(s)} />
          {vue.message && (
            <p className="pm-message" role="alert">
              {vue.message}
            </p>
          )}
        </div>
      )}

      {phase === "fin" && fin && (
        <Resultat fin={fin} lignes={rangs(classement, vue.record)} connecte={classement.connecte} attente={vue.attente} message={vue.message} rejouer={() => void meneur.lancer()} changer={meneur.quitter} />
      )}
    </div>
  );
}

/* ---------- Les cartes ---------- */

/** Au-delà, un nom s'écrit plus petit, sur trois lignes : « Call of Duty » sans sa suite ne dit pas lequel. */
const NOM_LONG = 22;
/** Un mot trop long pour la carte rétrécit au lieu de se couper (« Carcharodontosaure »). */
const MOT_LONG = 13;
const plusLongMot = (nom: string) => Math.max(...nom.split(/[ -]/).map((m) => m.length));

/** Une bête ou une voiture se montre de la tête à la queue : photo entière, posée sur elle-même en flou. */
const ENTIERE = /^(animaux|dinosaures|chiens|voitures)-/;

type Reponse = { choix: Choix; pris: boolean; /** Une fois jugée : la bonne carte, ou celle touchée à tort. */ verdict?: boolean; toucher?: () => void; ouvert: boolean };

function CarteAffichee({ carte, entree, poids, choix, pris, verdict, toucher, ouvert, children }: { carte: CarteDTO; entree: "g" | "d" | null; poids?: number; children: React.ReactNode } & Reponse) {
  const [cassee, setCassee] = useState(false);
  const [arrivee, setArrivee] = useState(false);
  return (
    <article className="pm-carte" data-entree={entree ?? undefined} data-juste={verdict} data-pris={pris || undefined}>
      {carte.image && !cassee ? (
        <div className="pm-art" data-entiere={ENTIERE.test(carte.id) || undefined}>
          {/* Le dessin tient la place le temps que la photo arrive. */}
          {carte.dessin && !arrivee && <div className="pm-art" data-attente dangerouslySetInnerHTML={{ __html: dessiner(carte.dessin) }} />}
          {ENTIERE.test(carte.id) && arrivee && <img className="pm-flou" src={carte.image} alt="" draggable={false} />}
          <img src={carte.image} alt="" draggable={false} ref={(i) => void (i?.complete && i.naturalWidth && setArrivee(true))} onLoad={() => setArrivee(true)} onError={() => setCassee(true)} />
        </div>
      ) : carte.dessin ? (
        <div className="pm-art" dangerouslySetInnerHTML={{ __html: dessiner(carte.dessin) }} />
      ) : (
        <div className="pm-art" data-vide>
          <b aria-hidden="true">{carte.nom.slice(0, 1)}</b>
        </div>
      )}
      {poids && (
        <span className="pm-poids" data-kg={poids}>
          +{poids} kg
        </span>
      )}
      <div className="pm-bas">
        <p className="pm-nom" data-long={carte.nom.length > NOM_LONG || plusLongMot(carte.nom) >= MOT_LONG || undefined} style={{ "--mot": plusLongMot(carte.nom) } as React.CSSProperties}>
          {carte.nom}
        </p>
        {carte.sous && <p className="pm-sous">{carte.sous}</p>}
        <p className="pm-val">{children}</p>
      </div>
      {/* Toute la carte se touche. */}
      {toucher && <button type="button" className="pm-toucher" data-choix={choix} aria-label={carte.nom} aria-pressed={pris} aria-disabled={!ouvert || undefined} data-son="aucun" onClick={toucher} />}
    </article>
  );
}

function Valeur({ tour, v }: { tour: TourDTO; v: number }) {
  const [n, unite] = mesure(tour.mesure).ecrire(v);
  return (
    <>
      {n}
      {unite && <small> {unite}</small>}
    </>
  );
}

/** Le chiffre part de la première carte et monte ou descend jusqu'au bon : on voit la réponse arriver. */
function Compteur({ tour, vers }: { tour: TourDTO; vers: number }) {
  const [v, setV] = useState(tour.valeur);
  useEffect(() => {
    const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const debut = performance.now();
    let image = requestAnimationFrame(function monter(m) {
      const p = calme ? 1 : Math.min(1, Math.max(0, (m - debut) / MONTEE_MS));
      setV(p < 1 ? tour.valeur + (vers - tour.valeur) * (1 - Math.pow(1 - p, 3)) : vers);
      if (p < 1) image = requestAnimationFrame(monter);
    });
    return () => cancelAnimationFrame(image);
  }, [tour, vers]);
  return <Valeur tour={tour} v={v} />;
}

function Chrono({ meneur, presse }: { meneur: Meneur; presse: boolean }) {
  const cercle = useRef<SVGCircleElement>(null);
  const chiffre = useRef<HTMLElement>(null);
  useEffect(() => {
    meneur.surTemps((reste) => {
      if (cercle.current) cercle.current.style.strokeDashoffset = String(100 - (reste / REGLES.temps) * 100);
      if (chiffre.current) chiffre.current.textContent = String(Math.ceil(reste));
    });
    return () => meneur.surTemps(null);
  }, [meneur]);
  return (
    <div className="pm-chrono" role="timer" aria-label="Temps restant" data-presse={presse || undefined}>
      <svg viewBox="0 0 52 52" aria-hidden="true">
        <circle className="pm-piste" cx="26" cy="26" r="22" />
        <circle ref={cercle} className="pm-reste" cx="26" cy="26" r="22" pathLength={100} />
      </svg>
      <b ref={chiffre} />
    </div>
  );
}

function Commandes() {
  const t = useTouches("plus");
  return (
    <Gestes
      clavierSeulement
      commandes={[
        { action: "Carte de gauche", doigt: "toucher", touches: t.gauche.map(ecrireTouche) },
        { action: "Carte de droite", doigt: "toucher", touches: t.droite.map(ecrireTouche) },
      ]}
    />
  );
}

/** D'où viennent les chiffres et les images ; la phrase de TMDB et l'auteur des icônes sont imposés par leurs conditions. */
function Sources() {
  return (
    <p className="pm-sources">
      Films, acteurs, séries et animés : TMDB. Musique : Deezer. Jaquettes : Steam. Aliments : USDA. Le reste : Wikipédia et Wikidata. Photos : <Link href="/jeux/plus-ou-moins/photos">Wikimedia Commons</Link>. Icônes :{" "}
      <a href="https://game-icons.net">game-icons.net</a>, <a href="https://creativecommons.org/licenses/by/3.0/deed.fr">CC BY 3.0</a>. <span lang="en">This product uses the TMDB API but is not endorsed or certified by TMDB.</span>
    </p>
  );
}

/* ---------- Accueil et fin ---------- */

/** Un seul thème : on le touche, la partie part. */
function Themes({ lance, lancer }: { lance: IdSujet | null; lancer: (s: IdSujet) => void }) {
  return (
    <section className="pm-themes" aria-labelledby="pm-themes">
      <h2 id="pm-themes">Ou un seul thème</h2>
      <ul>
        {THEMES.map((t) => (
          <li key={t.id}>
            <button type="button" data-theme-jeu={t.id} aria-busy={lance === t.id || undefined} onClick={() => lancer(t.id)}>
              <Trait nom={t.id} />
              <span>
                {t.nom}
                <small>{t.dedans}</small>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** Le prochain à dépasser au classement. */
function ABattre({ lignes, kilos }: { lignes: LignePlus[]; kilos: number }) {
  const cible = lignes.findLast((l) => !l.toi && l.kilos > kilos);
  if (!cible) return null;
  return (
    <p className="pm-abattre" key={cible.nom}>
      <img src={tete(cible.figurine)} alt={cible.nom} />
      <span>
        <small>À battre</small>
        <b>{cible.kilos} kg</b>
      </span>
    </p>
  );
}

function Resultat({ fin, lignes, connecte, attente, message, rejouer, changer }: { fin: Fin; lignes: LignePlus[]; connecte: boolean; attente: boolean; message: string | null; rejouer: () => void; changer: () => void }) {
  const { tour, valeur } = fin;
  const dire = (nom: string, v: number) => (
    <b>
      {nom}, {mesure(tour.mesure).ecrire(v).join(" ").trim()}
    </b>
  );
  // Ma ligne et ses voisines.
  const moi = lignes.findIndex((l) => l.toi);
  const debut = Math.max(0, Math.min(moi - 1, lignes.length - 3));
  const premier = useRef<HTMLButtonElement>(null);
  useEffect(() => premier.current?.focus({ preventScroll: true }), []);
  return (
    <section className="pm-fin" aria-label="Résultat">
      <div className="pm-bilan">
        <p className="pm-tampon" data-record={fin.record || undefined}>
          {fin.record ? "Record" : "Lâché"}
        </p>
        <p className="pm-total">
          <b>{fin.kilos}</b> kg
          {fin.kilos === REGLES.barreVide && <small>la barre vide</small>}
        </p>
      </div>
      <p className="pm-faute">
        {fin.tard && "Temps écoulé : "}
        {dire(tour.b.nom, valeur)}
        <br />
        contre {dire(tour.a.nom, tour.valeur)}
      </p>
      {lignes.length > 0 && (
        <ol className="pm-rangs">
          {lignes.slice(debut, debut + 3).map((l) => (
            <li key={`${l.rang}-${l.nom}-${l.toi}`} data-toi={l.toi || undefined}>
              <span className="pm-rang">{l.rang}</span>
              <img src={tete(l.figurine)} alt="" />
              <span className="pm-qui">{l.nom}</span>
              <span className="pm-kg">{l.kilos} kg</span>
            </li>
          ))}
        </ol>
      )}
      {!connecte && (
        <p className="pm-compte">
          <LienEntree vers="/connexion">Connecte-toi</LienEntree> pour entrer au classement
        </p>
      )}
      {message && (
        <p className="pm-message" role="alert">
          {message}
        </p>
      )}
      <div className="pm-deux">
        <button type="button" className="bouton second" onClick={changer}>
          Autre thème
        </button>
        <button ref={premier} type="button" className="bouton" aria-busy={attente || undefined} onClick={rejouer}>
          Rejouer
        </button>
      </div>
    </section>
  );
}

/* ---------- La salle : un râtelier d'haltères de chaque côté, un rond clair derrière lui ---------- */
const HALTERES = [-120, -90, -60, -30, 0, 30, 60].flatMap((x, i) => [
  { x, y: 137, r: 9 - (i % 2) },
  { x, y: 172, r: 11 },
]);
function Decor() {
  return (
    <svg className="pm-decor" viewBox="0 0 400 200" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
      <circle className="pm-lumiere" cx="200" cy="118" r="92" />
      {[undefined, "translate(400 0) scale(-1 1)"].map((cote) => (
        <g key={cote ?? "gauche"} transform={cote}>
          <path d="M-200 146H84V151H-200ZM-200 182H84V187H-200ZM78 128H84V200H78Z" />
          {HALTERES.map(({ x, y, r }) => (
            <g key={`${x}-${y}`}>
              <rect x={x - r} y={y - r * 0.8} width={r * 0.7} height={r * 1.6} rx="3" />
              <rect x={x + r * 0.3} y={y - r * 0.8} width={r * 0.7} height={r * 1.6} rx="3" />
              <rect x={x - r * 0.4} y={y - 2} width={r * 0.8} height="4" />
            </g>
          ))}
        </g>
      ))}
    </svg>
  );
}
