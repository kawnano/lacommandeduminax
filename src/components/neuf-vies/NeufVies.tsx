"use client";
/* eslint-disable @next/next/no-img-element -- têtes déjà à la bonne taille */

import Link from "next/link";
import { useEffect, useEffectEvent, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { LienEntree } from "@/components/comptes/LienEntree";
import { FeuilleAide, Gestes, LegendeDemo, useClavier, type Commande, type Doigt } from "@/components/jeux/aide";
import { FicheJeu } from "@/components/jeux/fiche";
import { FICHES } from "@/components/jeux/fiches";
import { ecrireTouche, useTouches, type TableTouches } from "@/components/jeux/touches";
import { BoutonReglages } from "@/components/site/Reglages";
import { attenuer } from "@/components/son/moteur";
import { Icone } from "@/components/ui/Icone";
import { FIGURINE_BASE, lirePerso, portraitFigurine } from "@/lib/figurines";
import { enMetres, type ClassementNeufVies, type Montee } from "@/lib/neuf-vies/classement";
import { R } from "@/lib/neuf-vies/parcours";
import { teteFigurine } from "@/lib/tierlist";
import { enregistrerMontee, noterMonteeSansCompte } from "@/server/neuf-vies/actions";
import { demarrerMoteur, type Conseil, type Ecran, type Legende, type Moteur } from "./moteur";

type Rang = { rang: number; nom: string; tete: string; hauteur: number; toi: boolean };
type Fin = Montee & { avant: number; envoi: "sans-compte" | "en-cours" | "garde" | "refuse" };

/* Sans compte, le record vit sur l'appareil ; lu une fois, puis suivi ici. */
const MEMOIRE = "neuf-vies";
let recordLu: number | null = null;
const abonnes = new Set<() => void>();
function recordActuel(): number {
  if (recordLu !== null) return recordLu;
  try {
    const m = JSON.parse(localStorage.getItem(MEMOIRE) ?? "{}") as { record?: unknown };
    recordLu = typeof m.record === "number" ? m.record : 0;
  } catch {
    recordLu = 0;
  }
  return recordLu;
}
function garderRecord(record: number) {
  recordLu = record;
  try {
    localStorage.setItem(MEMOIRE, JSON.stringify({ record }));
  } catch {
    /* navigation privée : tant pis */
  }
  abonnes.forEach((f) => f());
}
const suivreRecord = (rappel: () => void) => {
  abonnes.add(rappel);
  return () => {
    abonnes.delete(rappel);
  };
};

const tete = (f: string | null) => (!f ? portraitFigurine(FIGURINE_BASE, 128) : lirePerso(f) ? portraitFigurine(f, 128) : teteFigurine(f));

/** Le classement à afficher : celui du serveur, avec mon score glissé à sa place s'il fait mieux. */
function rangs(c: ClassementNeufVies, monScore: number): Rang[] {
  const moi = c.lignes.find((x) => x.toi) ?? c.moi;
  const lignes = c.lignes.map((x) => ({ rang: x.rang, nom: x.nom, tete: tete(x.figurine), hauteur: x.hauteur, toi: x.toi }));
  if (monScore <= (moi?.hauteur ?? 0)) return moi && !lignes.some((x) => x.toi) ? [...lignes, { ...moi, tete: tete(moi.figurine) }] : lignes;
  const autres = lignes.filter((x) => !x.toi);
  const liste = [...autres, { rang: 0, nom: moi?.nom ?? "Toi", tete: moi ? tete(moi.figurine) : teteFigurine("chat"), hauteur: monScore, toi: true }].sort((a, b) => b.hauteur - a.hauteur);
  // Ex æquo : même rang.
  return liste.map((x) => ({ ...x, rang: 1 + liste.filter((y) => y.hauteur > x.hauteur).length }));
}

/** Les records qui méritent une guirlande dans la ville : pas au ras du départ, et jamais deux collées. */
function guirlandes(liste: Rang[]): (Rang & { cle: string })[] {
  const gardes: (Rang & { cle: string })[] = [];
  for (const r of liste) if (r.hauteur >= 5 && (!gardes.length || gardes.at(-1)!.hauteur - r.hauteur >= 3)) gardes.push({ ...r, cle: `${r.rang}-${r.nom}` });
  return gardes;
}

const LEGENDES: Record<Legende, { doigt: Doigt; texte: string }> = {
  saut: { doigt: "haut", texte: "Saute" },
  mur: { doigt: "cote", texte: "Agrippe-toi" },
  store: { doigt: "haut", texte: "Rebondis" },
  fumee: { doigt: "haut", texte: "Vole avec la fumée" },
  sardine: { doigt: "toucher", texte: `${R.sardines} sardines, une vie` },
  allume: { doigt: "cote", texte: "Esquive la savate" },
};

function conseil(c: Conseil, clavier: boolean, t: TableTouches): string {
  const saut = clavier ? ecrireTouche(t.saut[0]) : "saut";
  switch (c) {
    case "saut":
      return clavier ? `${ecrireTouche(t.g[0])} ${ecrireTouche(t.d[0])} pour courir, ${saut} pour sauter` : "Les flèches pour courir, le gros bouton pour sauter";
    case "elan":
      return "Ressaute dès qu'il touche\u00a0: il prend de l'élan";
    case "mur":
      return clavier ? `Accroché\u00a0! ${saut}\u00a0: il part en face tout seul` : "Accroché\u00a0! Appuie sur saut\u00a0: il part en face tout seul";
    case "fragile":
      return "Ça craque\u00a0: ne reste pas là";
    case "savate":
      return "La lumière s'allume\u00a0: une savate arrive";
    case "vies":
      return `Il te reste ${R.vies - 1} vies. ${R.sardines} sardines sans tomber\u00a0: une vie`;
  }
}
const commandes = (t: TableTouches): Commande[] => [
  { action: "Courir", doigt: "cote", touches: [ecrireTouche(t.g[0]), ecrireTouche(t.d[0])] },
  { action: "Sauter", doigt: "haut", touches: t.saut.map(ecrireTouche), detail: "garder appuyé : plus haut" },
  { action: "Pause", touches: [ecrireTouche(t.pause[0])] },
];

/** `billet` : l'heure de la page signée par le serveur, renvoyée avec chaque montée (src/server/billet.ts). */
export function NeufVies({ classementInitial, billet: billetPage }: { classementInitial: ClassementNeufVies; billet: string }) {
  const racine = useRef<HTMLDivElement>(null);
  const moteur = useRef<Moteur | null>(null);
  const [ecran, setEcran] = useState<Ecran>("accueil");
  const [classement, setClassement] = useState(classementInitial);
  // Le premier : une page relue par le serveur en pleine montée en donnerait un plus récent que son départ.
  const [billet] = useState(billetPage);
  const [fin, setFin] = useState<Fin | null>(null);
  const [legende, setLegende] = useState<Legende | null>(null);
  const [aide, setAide] = useState(false);
  const [vueClassement, setVueClassement] = useState(false);
  const [dit, setDit] = useState<Conseil | null>(null);
  const [panne, setPanne] = useState(false);
  const recordAppareil = useSyncExternalStore(suivreRecord, recordActuel, () => 0);
  const touches = useTouches("neuf");
  const clavier = useClavier();
  const { connecte } = classement;

  // En pause ou à la fin, la musique se fait toute petite.
  useEffect(() => {
    attenuer("neuf-vies", ecran === "pause" || ecran === "fin");
    return () => attenuer("neuf-vies", false);
  }, [ecran]);

  // Avec un compte, c'est le classement qui garde le record.
  const monRecord = connecte ? ((classement.lignes.find((l) => l.toi) ?? classement.moi)?.hauteur ?? 0) : recordAppareil;
  const liste = useMemo(() => rangs(classement, connecte ? 0 : recordAppareil), [classement, connecte, recordAppareil]);
  const records = useMemo(() => guirlandes(liste), [liste]);

  const quandFin = useEffectEvent((m: Montee) => {
    setFin({ ...m, avant: monRecord, envoi: connecte ? "en-cours" : "sans-compte" });
    if (!connecte) {
      if (m.hauteur > monRecord) garderRecord(m.hauteur);
      void noterMonteeSansCompte(m, billet).catch(() => {});
      return;
    }
    void enregistrerMontee(m, billet).then(
      (r) => {
        if (r.ok) setClassement(r.donnees.classement);
        setFin((x) => x && { ...x, envoi: r.ok ? "garde" : "refuse" });
      },
      () => setFin((x) => x && { ...x, envoi: "refuse" }),
    );
  });

  // Le moteur démarre une fois ; il prévient des changements d'écran et de la fin.
  useEffect(() => {
    const m = demarrerMoteur(racine.current!, { surEcran: setEcran, surFin: (f) => quandFin(f), surConseil: setDit, surLegende: setLegende, surPanne: () => setPanne(true) });
    moteur.current = m;
    return () => m.arreter();
  }, []);
  // Les records deviennent des guirlandes dans la ville à la prochaine montée.
  useEffect(() => moteur.current?.records(records), [records]);

  // Au clavier, le focus va sur l'action principale de chaque écran (au doigt, pas de cadre inutile).
  const premier = useRef<HTMLButtonElement>(null);
  const auClavier = useRef(false);
  useEffect(() => {
    const fini = new AbortController();
    addEventListener("keydown", () => (auClavier.current = true), { capture: true, signal: fini.signal });
    addEventListener("pointerdown", () => (auClavier.current = false), { capture: true, signal: fini.signal });
    return () => fini.abort();
  }, []);
  useEffect(() => {
    if (ecran !== "jeu" && auClavier.current) premier.current?.focus({ preventScroll: true });
  }, [ecran]);

  const iMoi = liste.findIndex((r) => r.toi);
  const vue = iMoi >= 10 ? [...liste.slice(0, 9), liste[iMoi]] : liste.slice(0, 10);
  // À l'accueil, une seule ligne : celui qui est juste devant moi, sinon mon record.
  const aBattre = liste.filter((r) => !r.toi && r.hauteur > monRecord).at(-1);

  // La fin : ma ligne et ses voisines, et celui qui reste à passer.
  const apres = fin ? rangs(classement, connecte ? fin.hauteur : Math.max(fin.hauteur, recordAppareil)) : [];
  const iFin = apres.findIndex((r) => r.toi);
  const debut = Math.max(0, Math.min(iFin - 1, apres.length - 3));
  // Celui qui est juste devant mon record : quelqu'un que j'ai déjà passé n'est plus à passer, même après une petite montée.
  const mien = Math.max(fin?.hauteur ?? 0, apres[iFin]?.hauteur ?? 0);
  const suivant = fin && apres.filter((r) => !r.toi && r.hauteur > mien).at(-1);

  const jouer = () => moteur.current?.jouer();
  const ouvrirAide = () => setAide(true);

  return (
    <div ref={racine} className="nv-jeu" data-ecran={ecran}>
      <div className="nv-cadre" data-r="cadre" role="img" aria-label="Le Chat grimpe sur les balcons d'une vieille ville, la nuit" />
      {panne && (
        <p className="nv-panne" role="alert">
          Ce navigateur ne sait pas afficher la 3D. Essaie avec une version plus récente.
        </p>
      )}

      {/* Le haut de l'écran de jeu : toujours là, le moteur l'écrit à chaque image. */}
      <section className="nv-hud" aria-label="Partie en cours" aria-hidden={ecran === "accueil" || undefined}>
        <div className="nv-compteur">
          <span data-r="haut">0</span> <small>m</small>
        </div>
        <div className="nv-vies" data-r="vies" role="img" aria-label={`${R.vies} vies`}>
          {Array.from({ length: R.vies }, (_, i) => (
            <TeteChat key={i} />
          ))}
        </div>
        <div className="nv-sardines" data-r="sardines" role="img" aria-label="Sardines">
          <Sardine />
          <span data-r="n-sardines">0</span>
        </div>
        <ul className="nv-reperes" data-r="reperes" aria-hidden="true">
          {records.map((r) => (
            <li key={r.cle} data-cle={r.cle} data-y={r.hauteur}>
              <img src={r.tete} alt="" width={30} height={30} />
              <span>
                {r.toi ? "Ton record" : r.nom}
                <b>{enMetres(r.hauteur)}</b>
              </span>
            </li>
          ))}
        </ul>
        <div data-r="bulles" aria-hidden="true" />
        <div className="nv-quartier" data-r="quartier" />
        {ecran === "jeu" && dit && (
          <p key={dit} className="nv-conseil" role="status">
            {conseil(dit, clavier, touches)}
          </p>
        )}
        <div className="nv-boutons">
          <button type="button" className="rond" aria-label="Pause" data-son="toucher" onClick={() => moteur.current?.pause()}>
            <Icone nom="pause" />
          </button>
          {/* Les réglages, sous la pause : les ouvrir met la montée en pause (la feuille vit ici, il faut donc rester monté). */}
          <BoutonReglages className="rond" clavier="neuf" avantOuvrir={() => moteur.current?.pause()} />
        </div>
      </section>
      <div className="nv-commandes" data-r="commandes" aria-hidden="true">
        <span className="nv-pouce nv-pouce-g" data-r="p-g">
          <svg viewBox="0 0 30 30">
            <path d="M19 6 10 15l9 9" />
          </svg>
        </span>
        <span className="nv-pouce nv-pouce-d" data-r="p-d">
          <svg viewBox="0 0 30 30">
            <path d="m11 6 9 9-9 9" />
          </svg>
        </span>
        <span className="nv-pouce nv-pouce-s" data-r="p-saut">
          <svg viewBox="0 0 30 30">
            <path d="m6 19 9-9 9 9" />
          </svg>
        </span>
      </div>

      {ecran === "accueil" && (
        <section className="nv-ecran nv-accueil" aria-label="Accueil du jeu">
          <div className="nv-coin">
            <Link href="/jeux" className="rond" aria-label="Retour aux jeux">
              <Icone nom="gauche" />
            </Link>
            <span>
              <button type="button" className="rond j-bouton-aide" aria-label="Comment jouer" aria-haspopup="dialog" data-son="toucher" onClick={ouvrirAide}>
                <span aria-hidden="true">?</span>
              </button>
              <BoutonReglages className="rond" clavier="neuf" />
            </span>
          </div>
          <header>
            <h1>Les neuf vies</h1>
            <p>Grimpe le plus haut possible. Six vies déjà perdues, il en reste trois.</p>
          </header>
          <div className="nv-demo">{legende && <LegendeDemo key={legende} {...LEGENDES[legende]} />}</div>
          <div className="nv-bas">
            <button ref={premier} type="button" className="bouton nv-principal" disabled={panne} onClick={jouer}>
              Grimper
            </button>
            <button type="button" className="nv-abattre" aria-haspopup="dialog" onClick={() => setVueClassement(true)}>
              {aBattre ? <img src={aBattre.tete} alt="" width={34} height={34} /> : <Icone nom="trophee" />}
              <span>
                {aBattre ? (
                  <>
                    À battre : <b>{aBattre.nom}</b> · {enMetres(aBattre.hauteur)}
                  </>
                ) : monRecord ? (
                  <>
                    Ton record : <b>{enMetres(monRecord)}</b>
                  </>
                ) : (
                  "Les plus hautes montées"
                )}
              </span>
            </button>
          </div>
        </section>
      )}

      {ecran === "pause" && (
        <section className="nv-ecran nv-voile" role="dialog" aria-modal="true" aria-labelledby="nv-t-pause">
          <div className="nv-pile">
            <h2 id="nv-t-pause">Pause</h2>
            <button ref={premier} type="button" className="bouton nv-principal" onClick={() => moteur.current?.reprendre()}>
              Reprendre
            </button>
            <div className="nv-duo">
              <button type="button" className="bouton second" onClick={() => moteur.current?.accueil()}>
                Quitter
              </button>
              <BoutonReglages className="rond" clavier="neuf" />
            </div>
            <button type="button" className="bouton texte" aria-haspopup="dialog" onClick={ouvrirAide}>
              Comment jouer
            </button>
          </div>
        </section>
      )}

      {ecran === "fin" && fin && (
        <section className="nv-ecran nv-voile nv-fin" role="dialog" aria-modal="true" aria-labelledby="nv-t-fin">
          <div className="nv-pile">
            <h2 id="nv-t-fin" className="nv-score">
              {fin.hauteur.toLocaleString("fr-FR")} <small>m</small>
            </h2>
            <p className="nv-record">
              {fin.hauteur <= fin.avant ? `Ton record : ${enMetres(fin.avant)}` : fin.avant ? `Nouveau record, ${enMetres(fin.hauteur - fin.avant)} de plus` : "Ton premier record"}
            </p>
            {suivant ? (
              <p>
                Encore {enMetres(suivant.hauteur - mien)} pour passer {suivant.nom}.
              </p>
            ) : (
              apres.length > 1 && <p>Personne n&apos;est plus haut que toi.</p>
            )}
            {apres.length > 1 && (
              <ol className="nv-rangs">
                {apres.slice(debut, debut + 3).map((r) => (
                  <LigneRang key={`${r.rang}-${r.nom}-${r.toi}`} r={r} />
                ))}
              </ol>
            )}
            {fin.envoi === "sans-compte" && (
              <p className="nv-compte">
                <LienEntree vers="/connexion">Connecte-toi</LienEntree> pour que les autres voient tes prochains records
              </p>
            )}
            {fin.envoi === "refuse" && (
              <p className="nv-compte" role="alert">
                Ce score n&apos;a pas été gardé.
              </p>
            )}
            <button ref={premier} type="button" className="bouton nv-principal" onClick={jouer}>
              Regrimper
            </button>
            <button type="button" className="bouton texte" onClick={() => moteur.current?.accueil()}>
              Quitter
            </button>
          </div>
        </section>
      )}

      <FeuilleAide ouverte={aide} surFermer={() => setAide(false)} className="nv-feuille">
        <FicheJeu fiche={FICHES.neuf} />
        <Gestes clavierSeulement commandes={commandes(touches)} />
        {ecran === "accueil" && !panne && (
          <button
            type="button"
            className="bouton"
            onClick={() => {
              setAide(false);
              jouer();
            }}
          >
            Grimper
          </button>
        )}
      </FeuilleAide>

      <FeuilleAide ouverte={vueClassement} surFermer={() => setVueClassement(false)} titre="Les plus hautes montées" className="nv-feuille">
        {vue.length ? (
          <ol className="nv-rangs">
            {vue.map((r) => (
              <LigneRang key={`${r.rang}-${r.nom}-${r.toi}`} r={r} />
            ))}
          </ol>
        ) : (
          <p>Personne n&apos;a encore grimpé.</p>
        )}
        {!connecte && (
          <p className="nv-compte">
            Sans compte, ton record reste sur cet appareil. <LienEntree vers="/connexion">Se connecter</LienEntree>
          </p>
        )}
      </FeuilleAide>
    </div>
  );
}

function LigneRang({ r }: { r: Rang }) {
  return (
    <li data-toi={r.toi || undefined}>
      <span>{r.rang}</span>
      <img src={r.tete} alt="" width={34} height={34} />
      <span className="nv-nom">{r.nom}</span>
      <b>{enMetres(r.hauteur)}</b>
    </li>
  );
}

const TeteChat = () => (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M4 3.2 8.6 6a11 11 0 0 1 6.8 0L20 3.2c.8 2.6 1 5 .6 7.2.6 6-3.4 10-8.6 10s-9.2-4-8.6-10C3 8.2 3.2 5.8 4 3.2Z" />
    <circle cx="8.6" cy="12" r="1.35" />
    <circle cx="15.4" cy="12" r="1.35" />
  </svg>
);
const Sardine = () => (
  <svg viewBox="0 0 27 18" aria-hidden="true">
    <path d="M4 9c3.5 5.5 10 6 14 2.5L22 15V3l-4 3.5C14 3 7.5 3.5 4 9Z" fill="#bfe6ff" />
    <circle cx="8.5" cy="8" r="1.3" fill="#151a48" />
  </svg>
);
