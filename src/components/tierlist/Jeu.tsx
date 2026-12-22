"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import { coder, comparer, listeNoms, type ClassementDTO, type PageTierlistDTO, type Places } from "@/lib/tierlist";
import { classerTierlist, retirerTierlist } from "@/server/tierlist/actions";
import { LienEntree } from "@/components/comptes/LienEntree";
import { BoutonReglages } from "@/components/site/Reglages";
import { dejaVu, marquerVu } from "@/components/jeux/aide";
import { jouerEffet } from "@/components/son/effets";
import { Icone } from "@/components/ui/Icone";
import { MessageErreur } from "@/components/ui/Erreur";
import { Ardoise } from "./Ardoise";
import { lireCle } from "./cle";
import { Modifier } from "./Modifier";
import { Partage } from "./Partage";
import { hoteDe, Presentateur, type Pose } from "./Presentateur";
import { Visuel } from "./Visuel";
import { portrait } from "./portrait";
import "@/styles/tierlist-jeu.css";

type Etape = "depart" | "classer" | "fini" | "bande";
/** Un geste à annuler : la carte, et la ligne d'où elle venait (null : elle était dans la pile). */
type Geste = { id: string; de: number | null };
type Memoire = { places: Places; aveugle: boolean };

const cleLocale = (id: string) => `tierlist:${id}`;
function lireLocal(id: string): Memoire | null {
  try {
    const brut = localStorage.getItem(cleLocale(id));
    return brut ? (JSON.parse(brut) as Memoire) : null;
  } catch {
    return null;
  }
}
function ecrireLocal(id: string, m: Memoire) {
  try {
    localStorage.setItem(cleLocale(id), JSON.stringify(m));
  } catch {
    /* navigation privée : tant pis, l'image reste possible */
  }
}

/** Une carte posée sur l'ardoise. */
const vignette = (id: string) => document.querySelector<HTMLElement>(`.tl-rang [data-carte="${id}"]`);

/** La carte vole de là où elle était jusqu'à sa nouvelle place, une fois celle-ci affichée (coupé en mouvements réduits). */
function voler(cible: () => HTMLElement | null, depart?: DOMRect) {
  if (!depart || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  requestAnimationFrame(() => {
    const arrivee = cible();
    const r = arrivee?.getBoundingClientRect();
    if (!arrivee || !r?.width) return;
    arrivee.animate(
      [
        { transform: `translate(${depart.left - r.left}px, ${depart.top - r.top}px) scale(${depart.width / r.width})`, transformOrigin: "top left" },
        { transform: "none", transformOrigin: "top left" },
      ],
      { duration: 420, easing: "cubic-bezier(.2,.8,.3,1)" },
    );
  });
}

/** Le jeu d'une tierlist : avant de jouer, une carte à la fois, ta tierlist, la comparaison. */
export function Jeu({ page }: { page: PageTierlistDTO }) {
  const [cartes, setCartes] = useState(page.tierlist.cartes);
  const t = useMemo(() => ({ ...page.tierlist, cartes }), [page.tierlist, cartes]);
  const router = useRouter();
  const parametres = useSearchParams();
  const [etape, setEtape] = useState<Etape>(() => (page.monClassement ? "fini" : parametres.get("jouer") ? "classer" : "depart"));
  const [aveugle, setAveugle] = useState(page.monClassement?.aveugle ?? false);
  const [places, setPlaces] = useState<Places>(page.monClassement?.places ?? {});
  const [file, setFile] = useState<string[]>(() => t.cartes.map((c) => c.id));
  const [histo, setHisto] = useState<Geste[]>([]);
  // La carte posée qu'on a reprise pour la changer de ligne.
  const [choisie, setChoisie] = useState<string | null>(null);
  const [vue, setVue] = useState<string>("bande");
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, demarrer] = useTransition();
  const [modif, setModif] = useState(false);
  const [cle, setCle] = useState<string | null>(null);
  const visuelCarte = useRef<HTMLSpanElement>(null);
  // La dernière carte posée : la figurine la commente.
  const [pose, setPose] = useState<Pose | null>(null);
  const avant = useRef<Places | null>(null);
  // À la première tierlist sur cet appareil : rappeler qu'une carte posée se change.
  const [rappel, setRappel] = useState(false);

  // Créée sans compte sur cet appareil : sa clé permet d'en changer les cartes.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- relu une fois après l'affichage (localStorage n'existe pas sur le serveur)
    if (page.sansAuteur) setCle(lireCle(t.id));
  }, [page.sansAuteur, t.id]);
  const peutModifier = page.peutModifier || cle !== null;

  // Sans compte, le classement reste sur l'appareil.
  useEffect(() => {
    if (page.moi) return;
    const m = lireLocal(t.id);
    if (m && Object.keys(m.places).length) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- relu une fois après l'affichage (localStorage n'existe pas sur le serveur)
      setPlaces(m.places);
      setAveugle(m.aveugle);
      setEtape((e) => (e === "depart" ? "fini" : e));
    }
  }, [page.moi, t.id]);

  function garder(p: Places, av: boolean) {
    if (!page.moi) {
      ecrireLocal(t.id, { places: p, aveugle: av });
      return;
    }
    demarrer(async () => {
      const r = await classerTierlist(t.id, p, av);
      setErreur(r.ok ? null : r.message);
    });
  }

  function commencer() {
    avant.current = Object.keys(places).length && !file.length ? places : avant.current;
    const ordre = t.cartes.map((c) => c.id);
    if (aveugle) ordre.sort(() => Math.random() - 0.5);
    setFile(ordre);
    setPlaces({});
    setHisto([]);
    setChoisie(null);
    setEtape("classer");
    scrollTo({ top: 0 });
  }

  function poser(n: number) {
    const id = file[0];
    if (!id) return;
    const depart = visuelCarte.current?.getBoundingClientRect();
    setPose({ n: (pose?.n ?? 0) + 1, ligne: t.lignes[n] ?? "", rang: n, nbLignes: t.lignes.length });
    const p = { ...places, [id]: n };
    const reste = file.slice(1);
    setPlaces(p);
    setHisto([...histo, { id, de: null }]);
    setFile(reste);
    if (!aveugle) rappeler();
    jouerEffet(reste.length ? "pose" : "valider");
    if (!reste.length) {
      garder(p, aveugle);
      setEtape("fini");
      scrollTo({ top: 0 });
      return;
    }
    voler(() => vignette(id), depart);
  }

  /** Le rappel reste le temps de quelques cartes, une seule fois par appareil. */
  function rappeler() {
    if (!histo.length) setRappel(!dejaVu("tierlist:changer"));
    else if (histo.length >= 3) setRappel(false);
    marquerVu("tierlist:changer");
  }

  /** Reprendre une carte posée : elle revient en grand à la place de la carte en cours, qui attend son tour. */
  function prendre(id: string) {
    if (choisie === id) return reposer();
    const depart = vignette(id)?.getBoundingClientRect();
    setChoisie(id);
    setRappel(false);
    jouerEffet("carte");
    voler(() => visuelCarte.current, depart);
  }

  /** Finalement non : la carte reprise retourne à sa ligne. */
  function reposer() {
    const id = choisie;
    if (!id) return;
    const depart = visuelCarte.current?.getBoundingClientRect();
    setChoisie(null);
    voler(() => vignette(id), depart);
  }

  /** Changer de ligne une carte déjà posée, reprise en main ou glissée. */
  function changer(id: string, n: number, depart?: DOMRect) {
    const de = places[id];
    setChoisie(null);
    setRappel(false);
    voler(() => vignette(id), depart);
    if (de === undefined || de === n) return;
    const p = { ...places, [id]: n };
    setPlaces(p);
    jouerEffet("pose");
    if (etape === "fini") return garder(p, aveugle);
    setHisto([...histo, { id, de }]);
    setPose({ n: (pose?.n ?? 0) + 1, ligne: t.lignes[n] ?? "", rang: n, nbLignes: t.lignes.length });
  }

  /** Quitter en cours de route : on retrouve sa tierlist d'avant s'il y en avait une. */
  function quitter() {
    setChoisie(null);
    if (avant.current) {
      setPlaces(avant.current);
      setFile([]);
      setEtape("fini");
    } else {
      setPlaces({});
      setEtape("depart");
    }
  }

  function passer() {
    const [id, ...reste] = file;
    if (!id) return;
    setHisto([...histo, { id, de: null }]);
    setFile(reste);
    if (!reste.length) {
      garder(places, aveugle);
      setEtape("fini");
    }
  }

  /** Les cartes ont changé : on oublie celles enlevées, les nouvelles passent en jeu. */
  function quandModifiee(nouvelles: typeof cartes) {
    const ids = new Set(nouvelles.map((c) => c.id));
    const anciennes = new Set(cartes.map((c) => c.id));
    const ajoutees = nouvelles.filter((c) => !anciennes.has(c.id)).map((c) => c.id);
    const p = Object.fromEntries(Object.entries(places).filter(([k]) => ids.has(k)));
    setCartes(nouvelles);
    setPlaces(p);
    setHisto((h) => h.filter((g) => ids.has(g.id)));
    setModif(false);
    setChoisie(null);
    if (etape === "classer") {
      const reste = [...file.filter((id) => ids.has(id)), ...ajoutees];
      setFile(reste);
      if (!reste.length) {
        garder(p, aveugle);
        setEtape("fini");
      }
    } else if (ajoutees.length) {
      setFile(ajoutees);
      setEtape("classer");
    } else if (etape === "fini") {
      garder(p, aveugle);
    }
  }

  function annuler() {
    if (choisie) return reposer();
    const geste = histo.at(-1);
    if (!geste) return;
    const { id, de } = geste;
    const p = { ...places };
    if (de === null) {
      delete p[id];
      setFile([id, ...file]);
    } else {
      const depart = vignette(id)?.getBoundingClientRect();
      p[id] = de;
      voler(() => vignette(id), depart);
    }
    setPlaces(p);
    setHisto(histo.slice(0, -1));
  }

  const comparaison = useMemo(() => {
    const mien: ClassementDTO | null = page.moi ? { personne: page.moi, places, aveugle } : null;
    return comparer(t, mien, page.autres);
  }, [t, page.moi, places, aveugle, page.autres]);
  const code = coder(t.cartes, places);

  if (etape === "depart") {
    return (
      <div className="pile">
        <div className="pile-serree">
          <Link href="/tierlist/toutes" className="rond -ml-2" aria-label="Toutes les tierlists">
            <Icone nom="gauche" />
          </Link>
          <p className="doux petit">
            {t.auteur ? `Par ${t.auteur.nom}` : "Sans compte"} · {t.cartes.length} cartes
          </p>
          <h1 className="titre">{t.titre}</h1>
        </div>
        <div className="tl-apercu">
          {t.cartes.map((c) => (
            <Visuel key={c.id} carte={c} />
          ))}
        </div>
        <div className="tl-modes" role="radiogroup" aria-label="Façon de jouer">
          <button type="button" className="tl-mode" role="radio" aria-checked={!aveugle} onClick={() => setAveugle(false)}>
            <span>
              <b>Classique</b>
              <small>Tu vois tout, tu changes d&apos;avis quand tu veux</small>
            </span>
            <i />
          </button>
          <button type="button" className="tl-mode" role="radio" aria-checked={aveugle} onClick={() => setAveugle(true)}>
            <span>
              <b>À l&apos;aveugle</b>
              <small>Une carte à la fois, pas de retour</small>
            </span>
            <i />
          </button>
        </div>
        {t.nbClassements > 0 && <p className="doux petit">{t.nbClassements === 1 ? "1 personne l'a faite" : `${t.nbClassements} personnes l'ont faite`}</p>}
        <button type="button" className="bouton large" onClick={commencer}>
          Commencer
        </button>
      </div>
    );
  }

  if (etape === "classer") {
    const carte = t.cartes.find((c) => c.id === (choisie ?? file[0]));
    if (!carte) return null;
    const fait = t.cartes.length - file.length;
    return (
      <div className="tl-plein">
        <div className="tl-jeu">
          <div className="tl-haut-jeu">
            <button type="button" className="rond" aria-label="Quitter" onClick={quitter}>
              <Icone nom="croix" />
            </button>
            <div className="avance">
              <progress value={fait} max={t.cartes.length} aria-label="Avancement" />
              <span>
                {fait} / {t.cartes.length}
              </span>
            </div>
            <div className="tl-actions-jeu">
              <BoutonReglages className="rond" />
              {peutModifier && (
                <button type="button" className="rond" aria-label="Modifier les cartes" onClick={() => setModif(true)}>
                  <Icone nom="crayon" />
                </button>
              )}
              <button type="button" className="rond" aria-label="Annuler la dernière" onClick={annuler} disabled={(!histo.length && !choisie) || aveugle} style={{ opacity: (!histo.length && !choisie) || aveugle ? 0.3 : 1 }}>
                <svg className="ic" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3" />
                </svg>
              </button>
            </div>
          </div>
          <p className="tl-titre-jeu doux petit text-center">{t.titre}</p>
          {/* La carte reste la chose principale ; la petite figurine à côté n'est qu'un bonus qui commente. */}
          <div className="tl-scene">
            <div className={`tl-carte${choisie ? "" : " tl-entree"}`} key={carte.id} aria-live="polite">
              <span ref={visuelCarte} className={`tl-visuel${carte.genre === "bande" ? " est-tete" : ""}`}>
                <Visuel carte={carte} grand affiche="(min-width: 60rem) 17rem, 10rem" tot />
              </span>
              {/* Sans image, le titre est déjà écrit en gros sur la carte. */}
              <b className={carte.genre === "bande" || carte.image ? undefined : "sr-only"}>{carte.titre}</b>
              {carte.sousTitre && <span className="doux">{carte.sousTitre}</span>}
            </div>
            <Presentateur membre={hoteDe(t.id)} derniere={pose} />
          </div>
          {rappel ? (
            <p className="tl-rappel" role="status">
              Touche une carte posée pour la changer
            </p>
          ) : (
            <div className="tl-file" aria-hidden="true">
              {aveugle ? (
                <span className="tl-cadenas">
                  <Icone nom="cadenas" /> À l&apos;aveugle
                </span>
              ) : (
                // Une carte reprise en main : celle qui était en cours repasse en tête de la pile.
                file.slice(choisie ? 0 : 1, choisie ? 8 : 9).map((id) => {
                  const c = t.cartes.find((x) => x.id === id)!;
                  return <Visuel key={id} carte={c} />;
                })
              )}
            </div>
          )}
          <Ardoise
            lignes={t.lignes}
            cartes={t.cartes}
            places={places}
            surLigne={choisie ? (n) => changer(choisie, n, visuelCarte.current?.getBoundingClientRect()) : poser}
            surCarte={aveugle ? undefined : prendre}
            surDepot={aveugle ? undefined : changer}
            choisie={choisie}
          />
          <button type="button" className="tl-passer bouton texte" onClick={choisie ? reposer : passer}>
            {choisie ? `Laisser en ${t.lignes[places[choisie]]}` : carte.genre === "bande" ? "Passer" : "Je connais pas"}
          </button>
        </div>
        {modif && <Modifier id={t.id} cartes={cartes} cle={cle} fermer={() => setModif(false)} quandModifiee={quandModifiee} />}
      </div>
    );
  }

  const seul = page.autres.length === 0;

  if (etape === "fini") {
    return (
      <div className="pile tl-large tl-deux">
        <div className="pile-serree">
          <Link href="/tierlist/toutes" className="rond -ml-2" aria-label="Toutes les tierlists">
            <Icone nom="gauche" />
          </Link>
          <h1 className="titre">Ta tierlist</h1>
          <p className="doux">{t.titre}</p>
        </div>
        {choisie && (
          <p className="message" role="status">
            Touche une ligne pour la poser
          </p>
        )}
        <Ardoise
          lignes={t.lignes}
          cartes={t.cartes}
          places={places}
          surLigne={choisie ? (n) => changer(choisie, n, vignette(choisie)?.getBoundingClientRect()) : undefined}
          surCarte={aveugle ? undefined : (id) => setChoisie(choisie === id ? null : id)}
          surDepot={aveugle ? undefined : changer}
          choisie={choisie}
        />
        <p className="doux petit">{aveugle ? "Faite à l'aveugle : rien ne bouge." : "Touche une carte pour la déplacer."}</p>
        <MessageErreur texte={erreur} />
        <div className="pile-serree">
          {!page.moi ? (
            <>
              <Partage id={t.id} code={code} titre={t.titre} principal />
              <LienEntree vers="/inscription" className="bouton second large">
                Créer un compte pour comparer
              </LienEntree>
            </>
          ) : seul ? (
            <>
              <Partage id={t.id} code={code} titre={t.titre} principal />
              <p className="doux petit">Personne d&apos;autre ne l&apos;a faite. Envoie le lien pour comparer.</p>
            </>
          ) : (
            <>
              <button type="button" className="bouton large" onClick={() => (setEtape("bande"), scrollTo({ top: 0 }))} aria-busy={enCours}>
                Comparer
              </button>
              <Partage id={t.id} code={code} titre={t.titre} />
            </>
          )}
          <button type="button" className="bouton texte" onClick={commencer}>
            Refaire
          </button>
          {peutModifier && (
            <button type="button" className="bouton texte" onClick={() => setModif(true)}>
              Modifier les cartes
            </button>
          )}
          {modif && <Modifier id={t.id} cartes={cartes} cle={cle} fermer={() => setModif(false)} quandModifiee={quandModifiee} />}
          {page.peutRetirer && <Retirer id={t.id} quand={() => router.push("/tierlist/toutes")} />}
        </div>
      </div>
    );
  }

  // La bande : la moyenne, toi, chaque ami.
  const ami = page.autres.find((a) => a.personne.id === vue);
  const affichees: Places = vue === "bande" ? comparaison.moyenne : vue === page.moi?.id ? places : (ami?.places ?? {});
  const pastilles: Record<string, string> | undefined = ami
    ? Object.fromEntries(t.cartes.filter((c) => places[c.id] !== undefined && places[c.id] !== ami.places[c.id]).map((c) => [c.id, t.lignes[places[c.id]].slice(0, 1)]))
    : undefined;
  const debat = comparaison.debat;
  const carteDebat = debat && t.cartes.find((c) => c.id === debat.carteId);
  const jumeau = comparaison.proches[0];
  const oppose = comparaison.proches.length > 1 ? comparaison.proches.at(-1) : undefined;
  const pareilAmi = ami && comparaison.proches.find((p) => p.personne.id === ami.personne.id);
  const ecarts = ami
    ? t.cartes
        .filter((c) => places[c.id] !== undefined && ami.places[c.id] !== undefined && places[c.id] !== ami.places[c.id])
        .sort((a, b) => Math.abs(places[b.id] - ami.places[b.id]) - Math.abs(places[a.id] - ami.places[a.id]))
        .slice(0, 3)
    : [];
  const tete = (f: string | null, nom: string) =>
    // eslint-disable-next-line @next/next/no-img-element -- portrait déjà à la bonne taille
    f ? <img className="tl-tete" {...portrait(f)} sizes="44px" alt="" width={44} height={44} /> : <span className="tl-moy">{nom.trim().charAt(0).toUpperCase()}</span>;

  return (
    <div className="pile tl-large tl-deux">
      <div className="pile-serree">
        <button type="button" className="rond -ml-2" aria-label="Ta tierlist" onClick={() => setEtape("fini")}>
          <Icone nom="gauche" />
        </button>
        <h1 className="titre">{vue === "bande" ? "Tout le monde" : vue === page.moi?.id ? "Toi" : (ami?.personne.nom ?? "")}</h1>
        <p className="doux">{t.titre}</p>
      </div>
      <div className="tl-personnes" role="group" aria-label="Voir la tierlist de">
        <button type="button" className="tl-personne" aria-pressed={vue === "bande"} onClick={() => setVue("bande")}>
          <span className="tl-moy">{comparaison.nb}</span>
          Tous
        </button>
        {page.moi && (
          <button type="button" className="tl-personne" aria-pressed={vue === page.moi.id} onClick={() => setVue(page.moi!.id)}>
            {tete(page.moi.figurine, page.moi.nom)}
            Toi
          </button>
        )}
        {page.autres.map((a) => (
          <button key={a.personne.id} type="button" className="tl-personne" aria-pressed={vue === a.personne.id} onClick={() => setVue(a.personne.id)}>
            {tete(a.personne.figurine, a.personne.nom)}
            {a.personne.nom}
          </button>
        ))}
      </div>
      <Ardoise
        lignes={t.lignes}
        cartes={t.cartes}
        places={affichees}
        pastilles={pastilles}
        pied={vue === "bande" ? <span>Moyenne de {comparaison.nb} tierlists</span> : ami ? <span>Pastille : là où tu l&apos;as mise</span> : undefined}
      />
      {vue === "bande" && (
        <div className="tl-verdicts">
          {debat && carteDebat && (
            <div className="tl-verdict">
              <span className="tl-v">
                <Visuel carte={carteDebat} />
              </span>
              <span>
                <small>Le plus gros débat</small>
                <b>
                  {carteDebat.titre} : {t.lignes[debat.haut.ligne]} chez {listeNoms(debat.haut.qui, page.moi?.id)}, {t.lignes[debat.bas.ligne]} chez {listeNoms(debat.bas.qui, page.moi?.id)}
                </b>
              </span>
            </div>
          )}
          {jumeau && (
            <button type="button" className="tl-verdict" onClick={() => setVue(jumeau.personne.id)}>
              <span className="tl-v">{tete(jumeau.personne.figurine, jumeau.personne.nom)}</span>
              <span>
                <small>Ton jumeau</small>
                <b>
                  {jumeau.personne.nom}, {jumeau.pareil} % pareil
                </b>
              </span>
            </button>
          )}
          {oppose && (
            <button type="button" className="tl-verdict" onClick={() => setVue(oppose.personne.id)}>
              <span className="tl-v">{tete(oppose.personne.figurine, oppose.personne.nom)}</span>
              <span>
                <small>Ton opposé</small>
                <b>
                  {oppose.personne.nom}, {oppose.pareil} % pareil
                </b>
              </span>
            </button>
          )}
          {comparaison.sansComplexe.length > 0 && (
            <div className="tl-verdict">
              <span className="tl-v">{tete(comparaison.sansComplexe[0].figurine, comparaison.sansComplexe[0].nom)}</span>
              <span>
                <small>Sans complexe</small>
                <b>
                  {listeNoms(comparaison.sansComplexe, page.moi?.id)} {comparaison.sansComplexe.length > 1 ? "se sont mis" : comparaison.sansComplexe[0].id === page.moi?.id ? "t'es mis" : "s'est mis"} en {t.lignes[0]}
                </b>
              </span>
            </div>
          )}
        </div>
      )}
      {ami && (
        <section className="pile-serree">
          {pareilAmi && <h2 className="section">{pareilAmi.pareil} % pareil</h2>}
          <p className="doux petit">Vos plus gros écarts</p>
          <ul className="lignes tl-ecarts">
            {ecarts.length ? (
              ecarts.map((c) => (
                <li key={c.id}>
                  <div className="ligne">
                    <Visuel carte={c} />
                    <span>
                      <b>{c.titre}</b>
                    </span>
                    <span className="tl-notes">
                      Toi {t.lignes[places[c.id]]} · {ami.personne.nom} {t.lignes[ami.places[c.id]]}
                    </span>
                  </div>
                </li>
              ))
            ) : (
              <li>
                <p className="ligne doux">Aucun écart. Inquiétant.</p>
              </li>
            )}
          </ul>
        </section>
      )}
      <Partage id={t.id} code={code} titre={t.titre} principal />
    </div>
  );
}

function Retirer({ id, quand }: { id: string; quand: () => void }) {
  const [confirmer, setConfirmer] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, demarrer] = useTransition();
  if (!confirmer) {
    return (
      <button type="button" className="bouton texte" onClick={() => setConfirmer(true)}>
        Retirer cette tierlist
      </button>
    );
  }
  return (
    <div className="pile-serree">
      <p className="doux petit">Elle disparaît pour tout le monde.</p>
      <button
        type="button"
        className="bouton second"
        aria-busy={enCours}
        onClick={() =>
          demarrer(async () => {
            const r = await retirerTierlist(id);
            if (r.ok) quand();
            else setErreur(r.message);
          })
        }
      >
        Confirmer le retrait
      </button>
      <MessageErreur texte={erreur} />
    </div>
  );
}
