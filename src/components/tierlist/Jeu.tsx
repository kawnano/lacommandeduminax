"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useEffectEvent, useMemo, useRef, useState, useTransition } from "react";
import { adresseTierlist, AMI_INCONNU, aUneTete, coder, comparer, type ClassementDTO, type PageTierlistDTO, type PersonneDTO, type Places } from "@/lib/tierlist";
import { classerTierlist } from "@/server/tierlist/actions";
import { LienEntree } from "@/components/comptes/LienEntree";
import { BoutonReglages } from "@/components/site/Reglages";
import { dejaVu, marquerVu } from "@/components/jeux/aide";
import { jouerEffet } from "@/components/son/effets";
import { Icone } from "@/components/ui/Icone";
import { MessageErreur } from "@/components/ui/Erreur";
import { Ardoise } from "./Ardoise";
import { lireCle } from "./cle";
import { Comparer, Tete } from "./Comparer";
import { fleches } from "./fleches";
import { useGlisser } from "./glisser";
import { ecrireBrouillon, ecrireLocal, effacerBrouillon, effacerLocal, lireBrouillon, lireLocal, placesValides, type Brouillon, type Geste, type Memoire } from "./memoire";
import { Modifier } from "./Modifier";
import { Partage } from "./Partage";
import { mot, Presentateur, type Parole } from "./Presentateur";
import { Dire, Reagir, Recues, useRepartie } from "./Reagir";
import { useSalle } from "./salle/useSalle";
import { useEchanges } from "./useEchanges";
import { Visuel } from "./Visuel";
import { Voir } from "./Voir";
import "@/styles/tierlist-jeu.css";

type Etape = "voir" | "depart" | "classer" | "fini" | "bande";
/** Une carte posée sur l'ardoise. */
const vignette = (id: string) => document.querySelector<HTMLElement>(`.tl-rang [data-carte="${id}"]`);

/** À plat, la carte vole de là où elle était jusqu'à sa nouvelle place, une fois celle-ci affichée (coupé en mouvements réduits). */
function voler(cible: () => HTMLElement | null, depart?: DOMRect) {
  if (!depart || document.querySelector(".tl-plein[data-troisd]") || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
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

/** Le jeu d'une tierlist : celle d'un ami s'il l'a faite, avant de jouer, une carte à la fois, ta tierlist, la comparaison. */
export function Jeu({ page }: { page: PageTierlistDTO }) {
  const [cartes, setCartes] = useState(page.tierlist.cartes);
  const t = useMemo(() => ({ ...page.tierlist, cartes }), [page.tierlist, cartes]);
  const router = useRouter();
  const parametres = useSearchParams();
  const [etape, setEtape] = useState<Etape>(() => (page.dAbord ? "voir" : page.monClassement ? "fini" : parametres.get("jouer") ? "classer" : "depart"));
  const [aveugle, setAveugle] = useState(page.monClassement?.aveugle ?? false);
  const [places, setPlaces] = useState<Places>(page.monClassement?.places ?? {});
  const [file, setFile] = useState<string[]>(() => t.cartes.map((c) => c.id));
  const [histo, setHisto] = useState<Geste[]>([]);
  // La carte posée qu'on a reprise pour la changer de ligne.
  const [choisie, setChoisie] = useState<string | null>(null);
  const [vue, setVue] = useState<string>("bande");
  /** L'ami dont on regarde la tierlist, avant de faire la sienne. */
  const [vu, setVu] = useState(page.dAbord?.personne.id ?? "");
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, demarrer] = useTransition();
  const [modif, setModif] = useState(false);
  const [cle, setCle] = useState<string | null>(null);
  const echanges = useEchanges(page);
  /** La personne dont on lit les mots. */
  const [mots, setMots] = useState<PersonneDTO | null>(null);
  const [repartie, repondre] = useRepartie();
  const visuelCarte = useRef<HTMLSpanElement>(null);
  // Ce que dit le Contrôleur.
  const [parole, setParole] = useState<Parole | null>(null);
  const dire = (moment: Parameters<typeof mot>[0]) => setParole((p) => ({ n: (p?.n ?? 0) + 1, texte: mot(moment) }));
  /** Combien de fois la tierlist a été finie : l'ardoise fête chacune. */
  const [finies, setFinies] = useState(0);
  const salle = useRef<HTMLDivElement>(null);
  /** La dernière tierlist finie : quitter en cours de route y revient. */
  const [faite, setFaite] = useState<Memoire | null>(page.monClassement);
  /** Un classement commencé puis quitté, à reprendre. */
  const [brouillon, setBrouillon] = useState<Brouillon | null>(null);
  const [recommence, setRecommence] = useState(false);
  /** Finie sur cet appareil mais pas dans le compte (faite avant l'inscription, ou l'envoi a échoué). */
  const [aEnregistrer, setAEnregistrer] = useState(false);
  const relue = useRef(false);
  // À la première tierlist sur cet appareil : rappeler qu'une carte posée se change.
  const [rappel, setRappel] = useState(false);

  // Créée sans compte sur cet appareil : sa clé permet d'en changer les cartes.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- relu une fois après l'affichage (localStorage n'existe pas sur le serveur)
    if (page.sansAuteur) setCle(lireCle(t.id));
  }, [page.sansAuteur, t.id]);
  const peutModifier = page.peutModifier || cle !== null;

  // Ce que l'appareil a gardé : la tierlist finie sans compte (proposée au compte qui n'en a pas), et le classement commencé.
  const relire = useEffectEvent(() => {
    const fini = page.monClassement ? null : lireLocal(t);
    const commence = lireBrouillon(t, page.moi?.id ?? null);
    setBrouillon(commence);
    if (fini) {
      setPlaces(fini.places);
      setAveugle(fini.aveugle);
      setFaite(fini);
      setAEnregistrer(page.moi !== null);
      // La tierlist d'un ami passe avant, sauf si la sienne attend d'être enregistrée ou si le lien est le sien.
      if (page.moi || !page.dAbord || coder(t.cartes, page.dAbord.places) === coder(t.cartes, fini.places)) setEtape("fini");
    }
    // Rechargée en plein jeu : on continue.
    if (commence && etape === "classer") reprendre(commence);
  });
  useEffect(() => {
    if (relue.current) return;
    relue.current = true;
    relire();
  }, []);

  // Chaque carte posée ou passée est gardée sur l'appareil.
  useEffect(() => {
    if (etape === "classer" && histo.length && file.length) ecrireBrouillon(t.id, { places, aveugle, file, histo, moi: page.moi?.id ?? null });
  }, [etape, places, aveugle, file, histo, page.moi, t.id]);

  function garder(p: Places, av: boolean) {
    setFaite({ places: p, aveugle: av });
    // Sans compte, le classement reste sur l'appareil ; avec un compte, il n'y reste que le temps d'être enregistré.
    ecrireLocal(t.id, { places: p, aveugle: av });
    if (!page.moi) return;
    demarrer(async () => {
      const r = await classerTierlist(t.id, p, av);
      if (r.ok) effacerLocal(t.id);
      setAEnregistrer(!r.ok);
      setErreur(r.ok ? null : r.message);
    });
  }

  function reprendre(b: Brouillon) {
    setPlaces(b.places);
    setAveugle(b.aveugle);
    setFile(b.file);
    setHisto(b.histo);
    setChoisie(null);
    setBrouillon(null);
    setEtape("classer");
  }

  function commencer() {
    const ordre = t.cartes.map((c) => c.id);
    if (aveugle) ordre.sort(() => Math.random() - 0.5);
    setFile(ordre);
    setPlaces({});
    setHisto([]);
    setChoisie(null);
    setRecommence(false);
    setEtape("classer");
    dire(aveugle ? "aveugle" : "debut");
  }

  function finir(p: Places) {
    garder(p, aveugle);
    effacerBrouillon(t.id);
    setBrouillon(null);
    setEtape("fini");
    setFinies((n) => n + 1);
    dire("fin");
  }

  function poser(n: number) {
    const id = file[0];
    if (!id) return;
    const depart = visuelCarte.current?.getBoundingClientRect();
    dire({ ligne: t.lignes[n] ?? "", rang: n, nb: t.lignes.length });
    const p = { ...places, [id]: n };
    const reste = file.slice(1);
    setPlaces(p);
    setHisto([...histo, { id, de: null }]);
    setFile(reste);
    if (!aveugle) rappeler();
    // En volume, la carte sonne quand elle touche l'ardoise.
    if (!troisD) jouerEffet(reste.length ? "pose" : "valider");
    if (!reste.length) return finir(p);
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
    // Sans ligne de départ : une carte laissée de côté, posée une fois la tierlist finie.
    if (de === n || (de === undefined && etape !== "fini")) return;
    const p = { ...places, [id]: n };
    setPlaces(p);
    if (!troisD) jouerEffet("pose");
    dire({ ligne: t.lignes[n] ?? "", rang: n, nb: t.lignes.length });
    if (etape === "fini") return garder(p, aveugle);
    setHisto([...histo, { id, de }]);
  }

  /** Quitter en cours de route : on retrouve sa tierlist d'avant s'il y en avait une, et ce qui est commencé se reprend. */
  function quitter() {
    setChoisie(null);
    setBrouillon(lireBrouillon(t, page.moi?.id ?? null));
    if (faite) {
      setPlaces(placesValides(t, faite.places));
      setAveugle(faite.aveugle);
      setEtape("fini");
    } else {
      setPlaces({});
      setEtape("depart");
    }
  }

  /** Passée une fois, la carte revient à la fin ; passée encore (ou seule qui reste), elle est laissée de côté. */
  function passer() {
    const [id, ...reste] = file;
    if (!id) return;
    setHisto([...histo, { id, de: null, passe: true }]);
    if (!laisse) reste.push(id);
    setFile(reste);
    if (!reste.length) finir(places);
    else dire("passe");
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
    if (etape === "voir") return;
    if (etape === "classer") {
      const reste = [...file.filter((id) => ids.has(id)), ...ajoutees];
      setFile(reste);
      if (!reste.length) finir(p);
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
      setFile([id, ...file.filter((x) => x !== id)]);
    } else {
      const depart = vignette(id)?.getBoundingClientRect();
      p[id] = de;
      voler(() => vignette(id), depart);
    }
    setPlaces(p);
    setHisto(histo.slice(0, -1));
    if (histo.length === 1) effacerBrouillon(t.id);
    jouerEffet("carte");
    dire("efface");
  }

  // Au clavier : le numéro d'une ligne, ou sa lettre.
  const auClavier = useEffectEvent((e: KeyboardEvent) => {
    if (modif || mots || e.ctrlKey || e.metaKey || e.altKey || (etape !== "classer" && !choisie) || (e.target as Element).closest?.("input, textarea, dialog")) return;
    const parNumero = Number(e.key) - 1;
    const n = t.lignes[parNumero] !== undefined ? parNumero : t.lignes.findIndex((l) => l.toLowerCase() === e.key.toLowerCase());
    if (n < 0) return;
    if (choisie) changer(choisie, n);
    else poser(n);
  });
  useEffect(() => {
    const f = (e: KeyboardEvent) => auClavier(e);
    addEventListener("keydown", f);
    return () => removeEventListener("keydown", f);
  }, []);

  const comparaison = useMemo(() => {
    const mien: ClassementDTO | null = page.moi ? { personne: page.moi, places, aveugle } : null;
    return comparer(t, mien, page.autres);
  }, [t, page.moi, places, aveugle, page.autres]);
  const code = coder(t.cartes, places);
  // L'adresse de la page est celle du lien à envoyer : copiée depuis le navigateur, elle s'ouvre aussi sur ce classement.
  const lien = adresseTierlist(t.id, aEnregistrer ? null : (page.moi?.id ?? null), code);
  useEffect(() => {
    if (etape === "fini") history.replaceState(null, "", lien);
  }, [etape, lien]);

  // Voir : l'ami du lien, et tous ceux qu'un compte peut lire.
  const dAbord = page.dAbord;
  const amis = useMemo(() => (dAbord && !page.autres.some((a) => a.personne.id === dAbord.personne.id) ? [dAbord, ...page.autres] : page.autres), [dAbord, page.autres]);
  const amiVu = etape === "voir" ? (amis.find((a) => a.personne.id === vu) ?? amis[0]) : undefined;

  // Comparer : la moyenne, toi, ou un ami.
  const ami = page.autres.find((a) => a.personne.id === vue);
  const affichees: Places = amiVu ? amiVu.places : etape !== "bande" || vue === page.moi?.id ? places : ami ? ami.places : comparaison.moyenne;
  const pastilles = useMemo(
    () => (etape === "bande" && ami ? Object.fromEntries(t.cartes.filter((c) => places[c.id] !== undefined && places[c.id] !== ami.places[c.id]).map((c) => [c.id, places[c.id]])) : undefined),
    [etape, ami, t.cartes, places],
  );
  const enMain = etape === "classer" ? (choisie ?? file[0] ?? null) : null;
  const troisD = useSalle(salle, { etape, lignes: t.lignes, cartes: t.cartes, places: affichees, enMain, pastilles, amis, vue: etape === "voir" ? vu : vue, reaction: repartie, finies, parole });
  const glisserMain = useGlisser(enMain && !aveugle ? (id, n, depart) => (id === choisie ? changer(id, n, depart) : poser(n)) : undefined);

  const carte = t.cartes.find((c) => c.id === enMain);
  const fait = t.cartes.length - file.length;
  const seul = page.autres.length === 0;
  /** La carte en main a déjà été passée, ou il ne reste qu'elle : la passer la laisse de côté. */
  const laisse = file.length === 1 || histo.some((g) => g.passe && g.id === file[0]);
  /** Une fois finie : les cartes sans ligne attendent sur le cadre, à poser. */
  const aPoser = etape === "fini" ? t.cartes.filter((c) => places[c.id] === undefined) : [];
  const texteReprendre = brouillon && `Reprendre, ${t.cartes.length - brouillon.file.length} sur ${t.cartes.length}`;
  const annulable = (histo.length > 0 || !!choisie) && !aveugle;

  return (
    <div className="tl-plein" data-etape={etape} ref={salle}>
      <div className="tl-jeu">
        <div className="tl-haut-jeu">
          {etape === "classer" ? (
            <button type="button" className="rond" aria-label="Quitter" onClick={quitter}>
              <Icone nom="croix" />
            </button>
          ) : etape === "bande" ? (
            <button type="button" className="rond" aria-label="Ta tierlist" onClick={() => setEtape("fini")}>
              <Icone nom="gauche" />
            </button>
          ) : etape === "depart" && dAbord ? (
            <button type="button" className="rond" aria-label={`Revoir ${dAbord.personne.nom}`} onClick={() => setEtape("voir")}>
              <Icone nom="gauche" />
            </button>
          ) : (
            <Link href="/tierlist/toutes" className="rond" aria-label="Toutes les tierlists">
              <Icone nom="gauche" />
            </Link>
          )}
          {etape === "classer" ? (
            <div className="avance">
              <progress value={fait} max={t.cartes.length} aria-label="Avancement" />
              <span>
                {fait} / {t.cartes.length}
              </span>
            </div>
          ) : (
            <span />
          )}
          <div className="tl-actions-jeu">
            <BoutonReglages className="rond" />
            {peutModifier && (
              <button type="button" className="rond" aria-label="Modifier les cartes" onClick={() => setModif(true)}>
                <Icone nom="crayon" />
              </button>
            )}
            {etape === "classer" && (
              <button type="button" className="rond" aria-label="Annuler la dernière" onClick={annuler} disabled={!annulable} style={{ opacity: annulable ? 1 : 0.3 }}>
                <svg className="ic" viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M9 14 4 9l5-5M4 9h10a6 6 0 0 1 0 12h-3" />
                </svg>
              </button>
            )}
          </div>
        </div>

        {amiVu && (
          <Voir
            nom={amiVu.personne.nom}
            titre={t.titre}
            repartie={repartie?.a === amiVu.personne.id ? repartie.texte : null}
            reagir={
              page.moi &&
              amiVu.personne.id !== AMI_INCONNU.id && (
                <>
                  <Reagir key={amiVu.personne.id} ami={amiVu.personne} moi={page.moi} echanges={echanges} repondre={repondre} parler={() => setMots(amiVu.personne)} />
                  {!mots && echanges.erreur && <MessageErreur texte={echanges.erreur} />}
                </>
              )
            }
          >
            {faite ? (
              <>
                {page.monClassement && page.autres.length > 0 && (
                  <button
                    type="button"
                    className="bouton"
                    onClick={() => {
                      setVue(page.autres.includes(amiVu) ? vu : "bande");
                      setEtape("bande");
                    }}
                  >
                    Comparer
                  </button>
                )}
                <button type="button" className={page.monClassement ? "bouton second" : "bouton"} onClick={() => setEtape("fini")}>
                  Ta tierlist
                </button>
              </>
            ) : brouillon ? (
              <>
                <button type="button" className="bouton" onClick={() => reprendre(brouillon)}>
                  {texteReprendre}
                </button>
                <button
                  type="button"
                  className="bouton second"
                  onClick={() => {
                    setRecommence(true);
                    setEtape("depart");
                  }}
                >
                  Recommencer
                </button>
              </>
            ) : (
              <button type="button" className="bouton" onClick={() => setEtape("depart")}>
                Faire la mienne
              </button>
            )}
          </Voir>
        )}
        {etape === "depart" && (
          <div className="tl-cote">
            <h1 className="tl-titre">{t.titre}</h1>
            <p className="doux petit">
              {t.auteur ? `Par ${t.auteur.nom}` : "Sans compte"} · {t.cartes.length} cartes
              {t.nbClassements > 0 && ` · ${t.nbClassements === 1 ? "1 personne l'a faite" : `${t.nbClassements} personnes l'ont faite`}`}
            </p>
          </div>
        )}
        {etape === "classer" && carte && (
          <div className="tl-cote">
            <div className="tl-carte" aria-live="polite">
              <span
                key={carte.id}
                ref={visuelCarte}
                data-main={carte.id}
                className={`tl-visuel${aUneTete(carte) ? " est-tete" : ""}${choisie ? "" : " tl-entree"}`}
                onPointerDown={(e) => glisserMain(e, carte.id)}
                onDragStart={(e) => e.preventDefault()}
              >
                <Visuel carte={carte} grand affiche="(min-width: 60rem) 17rem, 10rem" tot />
              </span>
              {/* Sans image, le titre est déjà écrit en gros sur la carte. */}
              <b className={aUneTete(carte) || carte.image ? undefined : "sr-only"}>{carte.titre}</b>
              {carte.sousTitre && <span className="doux">{carte.sousTitre}</span>}
            </div>
            <button type="button" className="tl-passer bouton second" onClick={choisie ? reposer : passer}>
              {choisie ? `Laisser en ${t.lignes[places[choisie]]}` : laisse ? "Laisser de côté" : aUneTete(carte) ? "Passer" : "Je connais pas"}
            </button>
          </div>
        )}
        {etape === "fini" && (
          <div className="tl-cote">
            <div className="tl-entete-fini">
              <h1 className="tl-titre">Ta tierlist</h1>
              <p className="doux petit">{t.titre}</p>
            </div>
            <MessageErreur texte={erreur} />
            {page.moi && <Recues echange={echanges.de(page.moi.id)} ouvrir={() => setMots(page.moi)} />}
            <div className="tl-actions">
              {aEnregistrer ? (
                <>
                  <button type="button" className="bouton tl-seul" onClick={() => garder(places, aveugle)} aria-busy={enCours}>
                    Enregistrer ma tierlist
                  </button>
                  <Partage id={t.id} code={code} titre={t.titre} lien={lien} />
                </>
              ) : !page.moi || seul ? (
                <Partage id={t.id} code={code} titre={t.titre} lien={lien} principal discord={page.discord} />
              ) : (
                <>
                  <button type="button" className={page.discord ? "bouton second tl-seul" : "bouton tl-seul"} onClick={() => setEtape("bande")} aria-busy={enCours}>
                    Comparer
                  </button>
                  <Partage id={t.id} code={code} titre={t.titre} lien={lien} discord={page.discord} />
                </>
              )}
              <button type="button" className="bouton second" onClick={commencer}>
                Refaire
              </button>
              {brouillon && (
                <button type="button" className="bouton second" onClick={() => reprendre(brouillon)}>
                  {texteReprendre}
                </button>
              )}
              {!page.moi && (
                <LienEntree vers="/inscription" className="bouton second tl-seul">
                  Créer un compte pour comparer
                </LienEntree>
              )}
            </div>
            {page.moi && seul && !aEnregistrer && <p className="doux petit">Personne d&apos;autre ne l&apos;a faite. Envoie le lien pour comparer.</p>}
          </div>
        )}
        {etape === "bande" && <Comparer page={page} t={t} comparaison={comparaison} places={places} vue={vue} voir={setVue} />}

        <span className="tl-pupitre" aria-hidden="true" />

        {/* Le haut du cadre : les cartes à venir, ou les amis ; le Contrôleur au bout. */}
        <div className="tl-perchoir">
          {etape === "bande" || etape === "voir" ? (
            <div className="tl-personnes" role="group" aria-label="Voir la tierlist de">
              {(etape === "voir" ? amis : page.autres).map((a) => (
                <button key={a.personne.id} type="button" className="tl-personne" data-personne={a.personne.id} aria-pressed={(etape === "voir" ? vu : vue) === a.personne.id} onClick={() => (etape === "voir" ? setVu : setVue)(a.personne.id)}>
                  <Tete personne={a.personne} />
                  <span>{a.personne.nom}</span>
                </button>
              ))}
            </div>
          ) : (
            <>
              <div className="tl-file" aria-hidden={aPoser.length ? undefined : true}>
                {etape === "fini" ? (
                  aPoser.map((c) => (
                    <button key={c.id} type="button" data-attend={c.id} aria-label={`${c.titre}, à poser`} aria-pressed={choisie === c.id} onClick={() => setChoisie(choisie === c.id ? null : c.id)}>
                      <Visuel carte={c} />
                    </button>
                  ))
                ) : aveugle && etape === "classer" ? (
                  <span className="tl-cadenas">
                    <Icone nom="cadenas" /> À l&apos;aveugle
                  </span>
                ) : (
                  // Une carte reprise en main : celle qui était en cours repasse en tête de la pile.
                  (etape === "depart" ? t.cartes.map((c) => c.id) : file.slice(choisie ? 0 : 1)).slice(0, 12).map((id) => {
                    const c = t.cartes.find((x) => x.id === id)!;
                    return (
                      <span key={id} data-attend={id}>
                        <Visuel carte={c} />
                      </span>
                    );
                  })
                )}
              </div>
              <Presentateur parole={parole} />
            </>
          )}
        </div>

        {etape === "depart" && brouillon && !recommence ? (
          <section className="tl-ardoise tl-menu" aria-label="Classement commencé">
            <button type="button" className="bouton large" onClick={() => reprendre(brouillon)}>
              {texteReprendre}
            </button>
            <button type="button" className="bouton second large" onClick={() => setRecommence(true)}>
              Recommencer
            </button>
          </section>
        ) : etape === "depart" ? (
          <section className="tl-ardoise tl-menu" aria-label="Façon de jouer">
            <div className="tl-modes" role="radiogroup" aria-label="Façon de jouer" onKeyDown={fleches}>
              <button type="button" className="tl-mode" role="radio" aria-checked={!aveugle} tabIndex={aveugle ? -1 : 0} onClick={() => setAveugle(false)}>
                <b>Classique</b>
                <small>Tu vois tout, tu changes d&apos;avis quand tu veux</small>
              </button>
              <button type="button" className="tl-mode" role="radio" aria-checked={aveugle} tabIndex={aveugle ? 0 : -1} onClick={() => setAveugle(true)}>
                <b>À l&apos;aveugle</b>
                <small>Une carte à la fois, pas de retour</small>
              </button>
            </div>
            <button type="button" className="bouton large" onClick={commencer}>
              Commencer
            </button>
          </section>
        ) : (
          <Ardoise
            lignes={t.lignes}
            cartes={t.cartes}
            places={affichees}
            pastilles={pastilles}
            surLigne={etape === "classer" ? (choisie ? (n) => changer(choisie, n, visuelCarte.current?.getBoundingClientRect()) : poser) : etape === "fini" && choisie ? (n) => changer(choisie, n, (vignette(choisie) ?? document.querySelector(`.tl-file [data-attend="${choisie}"]`))?.getBoundingClientRect()) : undefined}
            surCarte={aveugle || etape === "bande" || etape === "voir" ? undefined : etape === "classer" ? prendre : (id) => setChoisie(choisie === id ? null : id)}
            surDepot={aveugle || etape === "bande" || etape === "voir" ? undefined : changer}
            choisie={choisie}
          />
        )}
        {(rappel && etape === "classer") || (choisie && etape === "fini") ? (
          <p className="tl-rappel" role="status">
            {etape === "fini" ? "Touche une ligne pour la poser" : "Touche une carte posée pour la changer"}
          </p>
        ) : null}
      </div>
      {mots && page.moi && <Dire de={mots} moi={page.moi} admin={page.admin} echanges={echanges} fermer={() => setMots(null)} />}
      {modif && <Modifier id={t.id} cartes={cartes} cle={cle} peutRetirer={page.peutRetirer} fermer={() => setModif(false)} quandModifiee={quandModifiee} quandRetiree={() => router.push("/tierlist/toutes")} />}
    </div>
  );
}
