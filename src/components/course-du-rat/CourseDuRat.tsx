"use client";
/* eslint-disable @next/next/no-img-element -- têtes et figurines déjà à la bonne taille */

import Link from "next/link";
import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from "react";
import { LienEntree } from "@/components/comptes/LienEntree";
import { FicheJeu } from "@/components/jeux/fiche";
import { FICHES } from "@/components/jeux/fiches";
import { FeuilleAide, Gestes, Indice, LegendeDemo, type Commande, type Doigt } from "@/components/jeux/aide";
import { ecrireTouche, useTouches, type TableTouches } from "@/components/jeux/touches";
import { toileRendue } from "@/components/jeux/toile-rendue";
import { BoutonReglages } from "@/components/site/Reglages";
import { attenuer } from "@/components/son/moteur";
import { Icone } from "@/components/ui/Icone";
import { enEuros, type ClassementCourse } from "@/lib/course-du-rat";
import { FIGURINE_BASE, lirePerso, portraitFigurine } from "@/lib/figurines";
import { teteFigurine } from "@/lib/tierlist";
import { enregistrerCourse, noterCourseSansCompte } from "@/server/course-du-rat/actions";
import { demarrerMoteur, type Ecran, type FinDeCourse, type GesteCourse, type Moteur } from "./moteur";
import { imageSite } from "@/lib/images";

const IMAGES = { rat: imageSite("/jeux/course-du-rat/rat.webp"), controleur: imageSite("/jeux/course-du-rat/controleur.webp"), teteControleur: imageSite("/jeux/course-du-rat/controleur-tete.webp") };
const MEMOIRE = "course-du-rat";

type Rang = { rang: number; nom: string; tete: string | null; magot: number; toi: boolean };
type Memo = { record: number; vuTuto: boolean };
type Fin = FinDeCourse & { record: boolean; envoi: "sans-compte" | "en-cours" | "garde" | "refuse" };

function lireMemo(): Memo {
  try {
    const m = JSON.parse(localStorage.getItem(MEMOIRE) ?? "{}") as Partial<Memo>;
    return { record: typeof m.record === "number" ? m.record : 0, vuTuto: m.vuTuto === true };
  } catch {
    return { record: 0, vuTuto: false };
  }
}
/* Le record et le tutoriel vu, gardés sur l'appareil ; lus une fois, puis suivis ici. */
const MEMO_VIDE: Memo = { record: 0, vuTuto: false };
let memoLu: Memo | null = null;
const abonnes = new Set<() => void>();
const memoActuel = () => (memoLu ??= lireMemo());
function changerMemo(suite: Partial<Memo>) {
  memoLu = { ...memoActuel(), ...suite };
  try {
    localStorage.setItem(MEMOIRE, JSON.stringify(memoLu));
  } catch {
    /* navigation privée : tant pis */
  }
  abonnes.forEach((f) => f());
}
const suivreMemo = (rappel: () => void) => {
  abonnes.add(rappel);
  return () => {
    abonnes.delete(rappel);
  };
};

/** Le classement à afficher : celui du serveur, avec mon score glissé à sa place s'il fait mieux. */
function rangs(c: ClassementCourse, monScore: number): Rang[] {
  // Sans figurine de la bande : la figurine de base, comme partout ailleurs sur le site ; une figurine de l'atelier : son portrait.
  const tete = (f: string | null) => (!f ? portraitFigurine(FIGURINE_BASE, 128) : lirePerso(f) ? portraitFigurine(f, 128) : teteFigurine(f));
  let l: Omit<Rang, "rang">[] = c.lignes.map((x) => ({ nom: x.nom, tete: tete(x.figurine), magot: x.magot, toi: x.toi }));
  const moi = c.lignes.find((x) => x.toi) ?? c.moi;
  if (monScore > 0 && monScore > (moi?.magot ?? 0)) {
    l = l.filter((x) => !x.toi);
    l.push({ nom: moi?.nom ?? "Toi", tete: moi ? tete(moi.figurine) : teteFigurine("coureur"), magot: monScore, toi: true });
    l.sort((a, b) => b.magot - a.magot);
  } else if (moi && !l.some((x) => x.toi)) {
    return [...l.map((x, i) => ({ ...x, rang: i + 1 })), { nom: moi.nom, tete: tete(moi.figurine), magot: moi.magot, toi: true, rang: moi.rang }];
  }
  const avecRang: Rang[] = [];
  l.forEach((x, i) => {
    const avant = avecRang[i - 1];
    avecRang.push({ ...x, rang: avant && avant.magot === x.magot ? avant.rang : i + 1 });
  });
  return avecRang;
}
const rangEcrit = (n: number) => (n === 1 ? "1er" : `${n}e`);

/* Les trois gestes : le dessin du doigt, les touches (choisies dans les réglages), les mots de la démo et de l'indice. */
const GESTES: Record<GesteCourse, { doigt: Doigt; touches: string[]; demo: string; indice: string }> = {
  saut: { doigt: "haut", touches: ["haut"], demo: "Saute les factures", indice: "Saute" },
  glisse: { doigt: "bas", touches: ["bas"], demo: "Glisse sous le péage", indice: "Glisse" },
  cote: { doigt: "cote", touches: ["gauche", "droite"], demo: "Évite le fourgon", indice: "Change de couloir" },
};

export function CourseDuRat({ classementInitial }: { classementInitial: ClassementCourse }) {
  const scene = useRef<HTMLDivElement>(null);
  const moteur = useRef<Moteur | null>(null);
  /** Une page retrouvée a besoin d'une toile 3D neuve (../jeux/toile-rendue.ts). */
  const [neuve, setNeuve] = useState(0);
  const [ecran, setEcran] = useState<Ecran>("menu");
  // En pause ou à la fin, la musique se fait toute petite.
  useEffect(() => {
    attenuer("course", ecran === "pause" || ecran === "fin");
    return () => attenuer("course", false);
  }, [ecran]);
  const [classement, setClassement] = useState(classementInitial);
  const memo = useSyncExternalStore(suivreMemo, memoActuel, () => MEMO_VIDE);
  const [fin, setFin] = useState<Fin | null>(null);
  const [demo, setDemo] = useState<GesteCourse | null>(null);
  const [indice, setIndice] = useState<GesteCourse | null>(null);
  const [aide, setAide] = useState(false);
  const [vueClassement, setVueClassement] = useState(false);
  const touches = useTouches("course");
  const connecte = classement.connecte;

  // Sans compte, le record vit sur l'appareil ; avec un compte, c'est le classement qui le garde.
  const monRecord = connecte ? (classement.lignes.find((l) => l.toi) ?? classement.moi)?.magot ?? 0 : memo.record;
  const liste = rangs(classement, connecte ? 0 : memo.record);

  // La course finie : le record sur l'appareil, ou le score envoyé au classement.
  const quandFin = useEffectEvent((f: FinDeCourse) => {
    const record = f.magot > monRecord;
    setFin({ ...f, record: record && monRecord > 0, envoi: connecte ? "en-cours" : "sans-compte" });
    setEcran("fin");
    if (!connecte) {
      if (record) changerMemo({ record: f.magot });
      void noterCourseSansCompte({ magot: f.magot, billets: f.billets, duree: f.duree }).catch(() => {});
      return;
    }
    void enregistrerCourse({ magot: f.magot, billets: f.billets, duree: f.duree }).then(
      (r) => {
        if (r.ok) setClassement(r.donnees.classement);
        setFin((x) => (x ? { ...x, envoi: r.ok ? "garde" : "refuse" } : x));
      },
      () => setFin((x) => (x ? { ...x, envoi: "refuse" } : x)),
    );
  });

  // Le moteur démarre une fois, avec la scène ; il prévient des changements d'écran et de la fin.
  useEffect(() => {
    if (toileRendue(scene.current!.querySelector("canvas")!)) return setNeuve((n) => n + 1);
    const m = demarrerMoteur({
      scene: scene.current!,
      images: IMAGES,
      dejaVuTuto: memoActuel().vuTuto,
      surTutoVu: () => changerMemo({ vuTuto: true }),
      surIndice: setIndice,
      surDemo: setDemo,
      surEcran: setEcran,
      surFin: (f) => quandFin(f),
    });
    moteur.current = m;
    return () => {
      m.arreter();
      // Next garde la page quittée, cachée : au retour, on repart de l'accueil du jeu, pas d'une course arrêtée.
      setEcran("menu");
      setDemo(null);
      setIndice(null);
      setAide(false);
    };
  }, [neuve]);

  // Les autres scores, pour « Prochain » pendant la course.
  useEffect(() => {
    moteur.current?.adversaires(rangs(classement, 0).filter((r) => !r.toi).map((r) => ({ nom: r.nom, tete: r.tete, magot: r.magot })));
  }, [classement, neuve]);

  // Les petits dessins d'obstacles de « Comment jouer » se dessinent à l'ouverture.
  useEffect(() => {
    if (aide) requestAnimationFrame(() => moteur.current?.legendes());
  }, [aide]);

  // Au clavier, le focus va sur l'action principale de chaque écran (au doigt, pas de cadre inutile).
  const premier = useRef<HTMLButtonElement>(null);
  const auClavier = useRef(false);
  useEffect(() => {
    const touche = () => (auClavier.current = true);
    const doigt = () => (auClavier.current = false);
    addEventListener("keydown", touche, true);
    addEventListener("pointerdown", doigt, true);
    return () => {
      removeEventListener("keydown", touche, true);
      removeEventListener("pointerdown", doigt, true);
    };
  }, []);
  useEffect(() => {
    if (ecran !== "jeu" && auClavier.current) premier.current?.focus({ preventScroll: true });
  }, [ecran]);

  // Le classement complet, derrière « À battre » : les dix premiers, et moi en dernier si je suis plus loin.
  let vue = liste.slice(0, 10);
  const iMoi = liste.findIndex((r) => r.toi);
  if (iMoi >= 10) vue = [...vue.slice(0, 9), liste[iMoi]];
  // À l'accueil, une seule ligne : celui qui est juste devant moi (ou le premier), sinon mon record.
  const aBattre = iMoi > 0 ? liste[iMoi - 1] : iMoi === -1 ? liste.find((r) => !r.toi && r.magot > monRecord) : undefined;

  // La fin : ma ligne et ses voisines, à la place de mon record (celui de l'appareil sans compte), pas de la seule course finie.
  const listeFin = fin ? rangs(classement, connecte ? fin.magot : Math.max(fin.magot, memo.record)) : [];
  const iFin = listeFin.findIndex((r) => r.toi);
  const debut = Math.max(0, Math.min(iFin - 1, listeFin.length - 3));
  const moiFin = listeFin[iFin];

  return (
    <div ref={scene} className="cr-scene" data-ecran={ecran}>
      <canvas key={neuve} data-rue3d className="cr-toile" aria-hidden="true" />
      <canvas data-jeu className="cr-toile" aria-label="Le rat qui court dans la rue, le contrôleur des impôts à ses trousses" />

      {ecran === "menu" && (
        <section className="cr-couche cr-menu" aria-label="Accueil du jeu">
          <div className="cr-coin">
            <Link href="/jeux" className="rond cr-rond" aria-label="Retour aux jeux">
              <Icone nom="gauche" />
            </Link>
            <div className="cr-coin-d">
              <button type="button" className="rond cr-rond j-bouton-aide" aria-label="Comment jouer" aria-haspopup="dialog" data-son="toucher" onClick={() => setAide(true)}>
                <span aria-hidden="true">?</span>
              </button>
              <BoutonReglages className="rond cr-rond" clavier="course" />
            </div>
          </div>
          <div className="cr-accueil">
            <h1 className="cr-titre">
              La course
              <br />
              du rat
            </h1>
            <p className="cr-phrase">Fuis le fisc.</p>
            <button ref={premier} className="bouton cr-courir" type="button" onClick={() => moteur.current?.lancer()}>
              Courir
            </button>
            <button type="button" className="cr-abattre" aria-haspopup="dialog" onClick={() => setVueClassement(true)}>
              {aBattre ? (
                <>
                  {aBattre.tete ? <img alt="" src={aBattre.tete} /> : <i className="cr-initiale">{aBattre.nom.slice(0, 1).toUpperCase()}</i>}
                  <span>
                    À battre : <b>{aBattre.nom}</b> · {enEuros(aBattre.magot)}
                  </span>
                </>
              ) : (
                <span>
                  {monRecord ? (
                    <>
                      Ton record : <b>{enEuros(monRecord)}</b>
                    </>
                  ) : (
                    "Meilleurs magots"
                  )}
                </span>
              )}
            </button>
          </div>
          <div className="cr-demo">{demo && <LegendeDemo key={demo} doigt={GESTES[demo].doigt} texte={GESTES[demo].demo} />}</div>
        </section>
      )}

      {/* Le haut de l'écran de jeu : toujours là, le moteur l'écrit à chaque image. */}
      <section className="cr-couche cr-hud" aria-label="Partie en cours">
        <div className="cr-hud-g">
          <div className="cr-pts" data-r="pts" role="status" aria-live="off">
            0 €
          </div>
          <div className="cr-cible" data-r="cible" hidden>
            <img alt="" data-r="cible-tete" />
            <i data-initiale="" hidden />
            <span>
              Prochain : <b data-r="cible-nom" /> <span data-r="cible-magot" />
            </span>
          </div>
          <div className="cr-bonus" data-r="bonus" data-sorte="cote">
            <span>Cote x2</span>
            <i />
          </div>
          <div className="cr-bonus" data-r="aimant" data-sorte="aimant">
            <span>Aimant</span>
            <i />
          </div>
          <div className="cr-bonus" data-r="potdevin" data-sorte="potdevin">
            <span>Pot-de-vin</span>
          </div>
        </div>
        <div className="cr-hud-d">
          <div className="cr-billets" aria-label="Billets">
            <svg viewBox="0 0 22 16" aria-hidden="true">
              <rect x="1" y="2" width="20" height="12" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
              <circle cx="11" cy="8" r="3" fill="none" stroke="currentColor" strokeWidth="1.4" />
            </svg>
            <span data-r="billets">0</span>
          </div>
          <div className="cr-boutons">
            <button className="cr-pause" type="button" aria-label="Pause" data-son="toucher" onClick={() => moteur.current?.pause()}>
              <Icone nom="pause" />
            </button>
            {/* Les réglages, sous la pause : les ouvrir met la course en pause. */}
            <BoutonReglages className="cr-pause" clavier="course" avantOuvrir={() => moteur.current?.pause()} />
          </div>
        </div>
        <div className="cr-bulle" data-r="bulle">
          <img alt="" data-r="bulle-tete" />
          <i data-initiale="" hidden />
          <span data-r="bulle-texte" />
        </div>
        <div className="cr-decompte" data-r="decompte" aria-live="assertive" />
        {ecran === "jeu" && indice && (
          <Indice key={indice} className="cr-indice" doigt={GESTES[indice].doigt === "cote" ? "gauche" : GESTES[indice].doigt} touche={GESTES[indice].touches.map((a) => ecrireTouche(touches[a][0])).join(" ")} texte={GESTES[indice].indice} />
        )}
      </section>

      {ecran === "pause" && (
        <section className="cr-couche cr-voile" aria-label="Pause">
          <div className="cr-fenetre cr-carte" role="dialog" aria-modal="true" aria-labelledby="cr-t-pause">
            <h2 id="cr-t-pause">Pause</h2>
            <div className="cr-actions">
              <button ref={premier} className="bouton" type="button" onClick={() => moteur.current?.reprendre()}>
                Reprendre
              </button>
              <div className="cr-duo">
                <button className="bouton second" type="button" onClick={() => moteur.current?.menu()}>
                  Quitter
                </button>
                <BoutonReglages className="rond cr-reglages" clavier="course" />
              </div>
              <button className="bouton texte" type="button" aria-haspopup="dialog" onClick={() => setAide(true)}>
                Comment jouer
              </button>
            </div>
          </div>
        </section>
      )}

      {ecran === "fin" && fin && (
        <section className="cr-couche cr-voile cr-fin" aria-label="Fin de la course">
          <div className="cr-fenetre cr-carte" role="dialog" aria-modal="true" aria-labelledby="cr-t-fin">
            <img className="cr-ctrl-fin" src={imageSite("/jeux/course-du-rat/controleur-attrape.webp")} alt="Le contrôleur, tampon levé" />
            {fin.record && <div className="cr-tampon">Record</div>}
            <h2 id="cr-t-fin">{fin.titre}</h2>
            <p className="cr-score">{enEuros(fin.magot)}</p>
            <p className="cr-detail">
              {fin.billets} billet{fin.billets > 1 ? "s" : ""} · {fin.duree} s{moiFin && moiFin.magot <= fin.magot ? ` · ${rangEcrit(moiFin.rang)}` : ""}
              {moiFin && moiFin.magot > fin.magot && (
                <>
                  <br />
                  Ton record : <b>{enEuros(moiFin.magot)}</b> · {rangEcrit(moiFin.rang)}
                </>
              )}
            </p>
            {listeFin.length > 0 && (
              <div className="cr-panneau">
                <ol className="cr-rangs">
                  {listeFin.slice(debut, debut + 3).map((r) => (
                    <LigneRang key={`${r.rang}-${r.nom}-${r.toi}`} r={r} />
                  ))}
                </ol>
              </div>
            )}
            {fin.envoi === "sans-compte" && (
              <p className="cr-compte">
                <LienEntree vers="/connexion">Connecte-toi</LienEntree> pour que les autres voient tes prochains magots
              </p>
            )}
            {fin.envoi === "refuse" && (
              <p className="cr-compte" role="alert">
                Ce score n&apos;a pas été gardé.
              </p>
            )}
            <div className="cr-actions">
              <button ref={premier} className="bouton" type="button" onClick={() => moteur.current?.lancer()}>
                Rejouer
              </button>
              <button className="bouton second" type="button" onClick={() => moteur.current?.menu()}>
                Quitter
              </button>
            </div>
          </div>
        </section>
      )}
      <FeuilleAide ouverte={aide} surFermer={() => setAide(false)} className="cr-feuille">
        <FicheJeu fiche={FICHES.course} />
        <Gestes clavierSeulement commandes={commandes(touches)} />
        <Legende items={BONUS} />
        {ecran === "menu" && (
          <button
            className="bouton"
            type="button"
            onClick={() => {
              setAide(false);
              moteur.current?.lancer();
            }}
          >
            Courir
          </button>
        )}
      </FeuilleAide>

      <FeuilleAide ouverte={vueClassement} surFermer={() => setVueClassement(false)} titre="Meilleurs magots" className="cr-feuille">
        {vue.length ? (
          <ol className="cr-rangs">
            {vue.map((r) => (
              <LigneRang key={`${r.rang}-${r.nom}-${r.toi}`} r={r} />
            ))}
          </ol>
        ) : (
          <p>Personne n&apos;a encore couru.</p>
        )}
        {!connecte && (
          <p className="cr-compte">
            Sans compte, ton score reste sur cet appareil. <LienEntree vers="/connexion">Se connecter</LienEntree>
          </p>
        )}
      </FeuilleAide>
    </div>
  );
}

function LigneRang({ r }: { r: Rang }) {
  return (
    <li className={r.toi ? "toi" : undefined}>
      <span className="n">{r.rang}</span>
      {r.tete ? <img alt="" src={r.tete} /> : <i className="cr-initiale">{r.nom.slice(0, 1).toUpperCase()}</i>}
      <span className="nom">{r.nom}</span>
      <span className="pts">{enEuros(r.magot)}</span>
    </li>
  );
}

type ItemLegende = { d: string; b: string; t: string };
/* 256 x 224 affichés en 64 x 56 : nets sur tous les écrans. */
const dessin = (d: string) => <canvas width={256} height={224} data-legende={d} aria-hidden="true" />;
/* Chaque geste avec l'obstacle qu'il évite ; la pause n'existe qu'au clavier (au doigt, il y a le bouton). */
const commandes = (t: TableTouches): Commande[] => [
  { action: "Sauter", doigt: "haut", touches: t.haut.map(ecrireTouche), detail: "les factures", visuel: dessin("factures") },
  { action: "Glisser", doigt: "bas", touches: [ecrireTouche(t.bas[0])], detail: "sous le péage", visuel: dessin("peage") },
  { action: "Changer de couloir", doigt: "cote", touches: [ecrireTouche(t.gauche[0]), ecrireTouche(t.droite[0])], detail: "guichet, fourgon", visuel: dessin("guichet") },
  { action: "Pause", touches: [ecrireTouche(t.pause[0])] },
];
const BONUS: ItemLegende[] = [
  { d: "billet", b: "+10 €", t: "billet" },
  { d: "carte", b: "x2", t: "cote en hausse" },
  { d: "aimant", b: "Aimant", t: "attire les billets" },
  { d: "potdevin", b: "Pot-de-vin", t: "achète un obstacle" },
  { d: "controleur", b: "2 faux pas", t: "il t'attrape" },
];
function Legende({ items }: { items: ItemLegende[] }) {
  return (
    <ul className="cr-legende">
      {items.map((i) => (
        <li key={i.d}>
          {i.d === "controleur" ? <img src={imageSite("/jeux/course-du-rat/controleur-attrape.webp")} alt="" /> : dessin(i.d)}
          <b>{i.b}</b>
          {i.t}
        </li>
      ))}
    </ul>
  );
}
