"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, useTransition } from "react";
import {
  type Apparence,
  type Couleur,
  COULEURS,
  canonique,
  couleurAffichee,
  type Forme,
  FORMES,
  NOMS_FORMES,
  reglages,
} from "@/lib/atelier";
import { enregistrerFigurine } from "@/server/actions/comptes";
import { toileRendue } from "@/components/jeux/toile-rendue";
import { Icone } from "@/components/ui/Icone";
import { CADRAGES, type Cadrage, creerMoteur, type Moteur, type NomCadrage } from "./moteur";

/**
 * L'atelier (maquette validée par le PO le 18/12, docs/design/atelier/) : on crée ou modifie sa figurine pas à pas.
 * La figurine est dessinée en direct dans la vitrine, change dès qu'on touche une option, et la vitrine s'approche
 * de la partie qu'on change. Chaque forme est une tuile qui montre la figurine avec cette option ; chaque couleur est un pot.
 * Enregistrer (à la dernière étape) dessine aussi le portrait, que le serveur vérifie et garde.
 */

type Rangee =
  | { titre: string; forme: Forme; vue: "tuileTete" | "tuileBuste" | "tuileCorps"; si?: (a: Apparence) => boolean }
  | { titre: string; couleur: Couleur; grands?: boolean; si?: (a: Apparence) => boolean };

const R = {
  taille: { titre: "Taille", forme: "taille", vue: "tuileCorps" },
  carrure: { titre: "Carrure", forme: "carrure", vue: "tuileCorps" },
  corps: { titre: "Corps", forme: "corps", vue: "tuileCorps" },
  peau: { titre: "Peau", couleur: "peau", grands: true },
  coupe: { titre: "Coupe", forme: "cheveux", vue: "tuileTete" },
  couleurCheveux: { titre: "Couleur", couleur: "couleurCheveux", si: (a) => a.cheveux !== "aucun" },
  barbe: { titre: "Barbe", forme: "barbe", vue: "tuileTete" },
  couleurBarbe: { titre: "Couleur de la barbe", couleur: "couleurBarbe", si: (a) => a.barbe !== "aucune" },
  lunettes: { titre: "Lunettes", forme: "lunettes", vue: "tuileTete" },
  sourcils: { titre: "Sourcils", forme: "sourcils", vue: "tuileTete" },
  cils: { titre: "Cils", forme: "cils", vue: "tuileTete" },
  levres: { titre: "Lèvres", forme: "levres", vue: "tuileTete" },
  coiffe: { titre: "Sur la tête", forme: "coiffe", vue: "tuileTete" },
  couleurCoiffe: { titre: "Sa couleur", couleur: "couleurCoiffe", si: (a) => a.coiffe !== "rien" },
  cou: { titre: "Au cou", forme: "cou", vue: "tuileBuste" },
  couleurCou: { titre: "Couleur de l'écharpe", couleur: "couleurCou", si: (a) => a.cou === "echarpe" },
  oreilles: { titre: "Aux oreilles", forme: "oreilles", vue: "tuileTete" },
  haut: { titre: "Haut", forme: "haut", vue: "tuileBuste" },
  couleurHaut: { titre: "Couleur du haut", couleur: "couleurHaut" },
  bas: { titre: "Bas", forme: "bas", vue: "tuileCorps", si: (a) => a.haut !== "robe" },
  couleurBas: { titre: "Couleur du bas", couleur: "couleurBas", si: (a) => a.haut !== "robe" },
  baskets: { titre: "Baskets", couleur: "couleurBaskets" },
} satisfies Record<string, Rangee>;

/** Les étapes, dans l'ordre voulu par le PO (la silhouette d'abord, 18/12). */
const ETAPES: { nom: string; cadrage: NomCadrage; rangees: Rangee[] }[] = [
  { nom: "Silhouette", cadrage: "entiere", rangees: [R.taille, R.carrure, R.corps] },
  { nom: "Peau", cadrage: "buste", rangees: [R.peau] },
  { nom: "Cheveux", cadrage: "tete", rangees: [R.coupe, R.couleurCheveux] },
  { nom: "Visage", cadrage: "tete", rangees: [R.sourcils, R.cils, R.levres, R.barbe, R.couleurBarbe, R.lunettes] },
  { nom: "Sur la tête", cadrage: "tete", rangees: [R.coiffe, R.couleurCoiffe] },
  { nom: "Bijoux", cadrage: "buste", rangees: [R.oreilles, R.cou, R.couleurCou] },
  { nom: "Haut", cadrage: "buste", rangees: [R.haut, R.couleurHaut] },
  { nom: "Bas", cadrage: "jambes", rangees: [R.bas, R.couleurBas, R.baskets] },
];

const ANGLE_TUILE = -0.5;
const PAR_PIXEL = 0.012;
const calme = () => typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
const tirer = <T,>(t: readonly T[]) => t[Math.floor(Math.random() * t.length)];

export function Atelier({ depart, portee, nom }: { depart: Apparence; /** Le compte porte déjà cette figurine. */ portee: boolean; nom: string }) {
  const router = useRouter();
  const [apparence, setApparence] = useState(depart);
  const [historique, setHistorique] = useState<Apparence[]>([]);
  const [etape, setEtape] = useState(0);
  const [sans3d, setSans3d] = useState(false);
  /** Une page retrouvée, ou une carte graphique reprise par le téléphone, a besoin d'une toile neuve. */
  const [neuve, setNeuve] = useState(0);
  const essais = useRef(0);
  const [erreur, setErreur] = useState<string | null>(null);
  const [enCours, demarrer] = useTransition();
  const e = ETAPES[etape];
  const fin = etape === ETAPES.length - 1;
  const aEnregistrer = !portee || canonique(apparence) !== canonique(depart);

  const scene = useRef<HTMLDivElement>(null);
  const toile = useRef<HTMLCanvasElement>(null);
  const panneau = useRef<HTMLDivElement>(null);
  const moteur = useRef<Moteur | null>(null);
  // L'état du dessin, hors de React : il change à chaque image.
  // a-faire : à dessiner ; flou : dessinée en petit pendant un mouvement ; lisser : reste la seconde passe ; fini.
  const vue = useRef({ angle: -0.35, vitesse: 0, tenu: false, etat: "a-faire" as "a-faire" | "flou" | "lisser" | "fini", cadrage: { ...CADRAGES.entiere } as Cadrage, vise: CADRAGES.entiere as Cadrage });
  const reglagesActuels = useRef(reglages(depart));

  function changer(suite: Apparence) {
    setHistorique((h) => [...h, apparence]);
    setApparence(suite);
  }
  function choisir(r: Rangee, valeur: string) {
    const cle = "forme" in r ? r.forme : r.couleur;
    if (apparence[cle] === valeur) return;
    changer({ ...apparence, [cle]: valeur });
    if ("forme" in r && !calme()) {
      const s = scene.current;
      s?.classList.remove("saute");
      void s?.offsetWidth;
      s?.classList.add("saute");
    }
  }
  function auHasard() {
    const couleur = (k: Couleur) => tirer(COULEURS[k]).id;
    // Une fois sur deux, une figurine plutôt féminine : courbes, maquillage, coiffures longues ou attachées.
    const f = Math.random() < 0.5;
    changer({
      taille: tirer(["petit", "moyen", "moyen", "grand"] as const),
      carrure: tirer(["mince", "normale", "normale", "costaud"] as const),
      corps: f ? "courbes" : "droit",
      cheveux: f ? tirer(["longs", "chignon", "queue", "couettes", "carre", "frange", "boucles"] as const) : tirer(["aucun", "ras", "courts", "courts", "boucles", "longs"] as const),
      barbe: f ? "aucune" : tirer(["aucune", "aucune", "moustache", "courte", "longue"] as const),
      lunettes: tirer(["aucune", "aucune", "rondes", "carrees", "soleil"] as const),
      sourcils: f ? "fins" : tirer(["epais", "epais", "fins"] as const),
      cils: f ? "avec" : "sans",
      levres: f ? tirer(["naturelles", "rose", "rouge", "prune"] as const) : "naturelles",
      coiffe: tirer(f ? (["rien", "rien", "noeud", "bandeau", "bonnet"] as const) : (["rien", "rien", "casquette", "bonnet", "bandeau"] as const)),
      cou: tirer(["rien", "rien", "chaine", "echarpe"] as const),
      oreilles: f ? tirer(["rien", "anneaux", "perles"] as const) : "rien",
      haut: f ? tirer(FORMES.haut) : tirer(["tshirt", "capuche"] as const),
      bas: f ? tirer(FORMES.bas) : tirer(["pantalon", "pantalon", "short"] as const),
      peau: couleur("peau"),
      couleurCheveux: tirer(COULEURS.couleurCheveux.slice(0, 7)).id,
      couleurBarbe: tirer(COULEURS.couleurBarbe.slice(0, 7)).id,
      couleurCoiffe: couleur("couleurCoiffe"),
      couleurCou: couleur("couleurCou"),
      couleurHaut: couleur("couleurHaut"),
      couleurBas: couleur("couleurBas"),
      couleurBaskets: couleur("couleurBaskets"),
    });
  }
  function defaire() {
    const precedente = historique.at(-1);
    if (!precedente) return;
    setHistorique((h) => h.slice(0, -1));
    setApparence(precedente);
  }
  function aller(n: number) {
    setEtape(n);
    requestAnimationFrame(() => panneau.current?.scrollIntoView({ block: "nearest", behavior: calme() ? "auto" : "smooth" }));
  }
  function enregistrer() {
    setErreur(null);
    demarrer(async () => {
      const png = await moteur.current?.portrait(reglages(apparence));
      if (!png) {
        setErreur("Le portrait n'a pas pu être dessiné.");
        return;
      }
      const f = new FormData();
      f.set("apparence", JSON.stringify(apparence));
      f.set("portrait", png, "portrait.png");
      const r = await enregistrerFigurine(f);
      if (r.ok) router.push("/profil");
      else setErreur(r.message);
    });
  }

  // Le moteur, une fois pour la vie de la toile.
  useEffect(() => {
    const c = toile.current;
    if (!c) return;
    if (toileRendue(c)) return setNeuve((n) => n + 1);
    const m = creerMoteur(c);
    if (!m) {
      setSans3d(true);
      return;
    }
    moteur.current = m;
    const v = vue.current;
    v.etat = "a-faire";
    const debut = performance.now();
    let relance = 0;
    let image = 0;
    const net = Math.min(devicePixelRatio || 1, 2);
    function approcher() {
      let ecart = 0;
      const k = 0.16;
      const l = (a: number, b: number) => {
        ecart = Math.max(ecart, Math.abs(a - b));
        return a + (b - a) * k;
      };
      const c = v.cadrage;
      const z = l(c.Z, v.vise.Z);
      const t = c.T.map((x, i) => l(x, v.vise.T[i]));
      const o = c.O.map((x, i) => l(x, v.vise.O[i]));
      v.cadrage = ecart < 0.002 ? { ...v.vise } : { Z: z, T: t, O: o };
      return ecart >= 0.002;
    }
    function boucle() {
      image = requestAnimationFrame(boucle);
      const compile = m!.etat();
      if (compile === "echec") {
        cancelAnimationFrame(image);
        setSans3d(true);
        return;
      }
      if (compile !== "pret") return;
      let bouge = approcher();
      if (!v.tenu && Math.abs(v.vitesse) > 0.0005) {
        v.angle += v.vitesse;
        v.vitesse *= 0.92;
        bouge = true;
      }
      if (bouge) v.etat = "a-faire";
      const vite = v.tenu || bouge;
      if (v.etat === "flou" && !vite) v.etat = "a-faire";
      if (v.etat === "fini" || v.etat === "flou") return;
      const boite = scene.current?.getBoundingClientRect();
      if (!boite || !c) return;
      const echelle = vite ? Math.max(1, net * 0.6) : net;
      const w = Math.round(boite.width * echelle);
      const h = Math.round(boite.height * echelle);
      if (c.width !== w || c.height !== h) {
        c.width = w;
        c.height = h;
      }
      const seconde = v.etat === "lisser";
      m!.dessiner(reglagesActuels.current, v.cadrage, v.angle, seconde ? 1 : 0);
      v.etat = vite ? "flou" : seconde ? "fini" : "lisser";
    }
    image = requestAnimationFrame(boucle);
    const redessiner = () => {
      v.etat = "a-faire";
    };
    const ro = new ResizeObserver(redessiner);
    if (scene.current) ro.observe(scene.current);
    const perdu = (ev: Event) => {
      ev.preventDefault();
      cancelAnimationFrame(image);
      // Le téléphone a repris la carte graphique (application quittée un moment) : on refait la toile, la figurine en cours reste là.
      if (performance.now() - debut > 10_000) essais.current = 0;
      if (essais.current++ < 2) relance = window.setTimeout(() => setNeuve((n) => n + 1), 400);
      else setSans3d(true);
    };
    c.addEventListener("webglcontextlost", perdu);
    return () => {
      cancelAnimationFrame(image);
      clearTimeout(relance);
      ro.disconnect();
      c.removeEventListener("webglcontextlost", perdu);
      moteur.current = null;
      m.liberer();
    };
  }, [neuve]);

  // Chaque changement : la figurine et le cadrage de l'étape.
  useEffect(() => {
    reglagesActuels.current = reglages(apparence);
    const v = vue.current;
    v.vise = CADRAGES[e.cadrage];
    if (calme()) v.cadrage = { ...v.vise };
    v.etat = "a-faire";
  }, [apparence, e.cadrage]);

  // Les tuiles de l'étape, dessinées une à une après l'affichage.
  useEffect(() => {
    let image = 0;
    const tuiles = [...(panneau.current?.querySelectorAll<HTMLCanvasElement>("canvas[data-forme]") ?? [])];
    let k = 0;
    const suite = () => {
      const m = moteur.current;
      if (m && m.etat() === "attente") {
        image = requestAnimationFrame(suite);
        return;
      }
      const t = tuiles[k++];
      if (!m || !t || m.etat() !== "pret") return;
      const forme = t.dataset.forme as Forme;
      const vueTuile = t.dataset.vue as "tuileTete" | "tuileBuste" | "tuileCorps";
      const corps = vueTuile === "tuileCorps";
      m.vignette(reglages({ ...apparence, [forme]: t.dataset.valeur }), CADRAGES[vueTuile], corps ? -0.35 : ANGLE_TUILE, t, 144, corps ? 192 : 144);
      image = requestAnimationFrame(suite);
    };
    image = requestAnimationFrame(suite);
    return () => cancelAnimationFrame(image);
  }, [apparence, etape, sans3d, neuve]);

  // Tourner au doigt, avec un peu d'élan au lâcher.
  const doigt = useRef({ x: 0, t: 0 });
  function poser(ev: React.PointerEvent<HTMLDivElement>) {
    const v = vue.current;
    v.tenu = true;
    v.vitesse = 0;
    doigt.current = { x: ev.clientX, t: ev.timeStamp };
    ev.currentTarget.setPointerCapture(ev.pointerId);
  }
  function glisser(ev: React.PointerEvent<HTMLDivElement>) {
    const v = vue.current;
    if (!v.tenu) return;
    const dx = ev.clientX - doigt.current.x;
    const dt = Math.max(8, ev.timeStamp - doigt.current.t);
    v.angle += dx * PAR_PIXEL;
    v.vitesse = (dx * PAR_PIXEL * 16) / dt;
    doigt.current = { x: ev.clientX, t: ev.timeStamp };
    v.etat = "a-faire";
  }
  function lacher() {
    const v = vue.current;
    v.tenu = false;
    if (calme()) v.vitesse = 0;
    v.etat = "a-faire";
  }

  const rangees = useMemo(() => e.rangees.filter((r) => !r.si || r.si(apparence)), [e, apparence]);

  if (sans3d)
    return (
      <div className="at-sans3d">
        <p>Cet appareil ne sait pas dessiner ta figurine en 3D.</p>
        <Link href="/profil" className="bouton second">
          Revenir au profil
        </Link>
      </div>
    );

  return (
    <div className="at-atelier">
      <section className="at-vitrine" aria-label="Ma figurine en 3D">
        <div className="at-plateau" aria-hidden="true" />
        <div
          ref={scene}
          className="at-scene"
          role="group"
          tabIndex={0}
          aria-label="Glisser pour tourner la figurine"
          onPointerDown={poser}
          onPointerMove={glisser}
          onPointerUp={lacher}
          onPointerCancel={lacher}
          onKeyDown={(ev) => {
            if (ev.key !== "ArrowLeft" && ev.key !== "ArrowRight") return;
            vue.current.angle += ev.key === "ArrowLeft" ? -0.3 : 0.3;
            vue.current.etat = "a-faire";
            ev.preventDefault();
          }}
        >
          <canvas key={neuve} ref={toile} />
        </div>
        <span className="at-plaque">{nom}</span>
        <div className="at-outils">
          <button type="button" className="rond" aria-label="Au hasard" onClick={auHasard}>
            <Icone nom="de" />
          </button>
          <button type="button" className="rond" aria-label="Défaire" onClick={defaire} disabled={!historique.length}>
            <Icone nom="defaire" />
          </button>
        </div>
      </section>

      <section ref={panneau} className="at-panneau" aria-labelledby="at-etape">
        <div className="at-etape">
          <h2 id="at-etape">{e.nom}</h2>
          <span>
            {etape + 1} sur {ETAPES.length}
          </span>
        </div>
        <div className="at-points">
          {ETAPES.map((x, i) => (
            <button key={x.nom} type="button" aria-label={x.nom} title={x.nom} aria-current={i === etape ? "step" : undefined} onClick={() => aller(i)} />
          ))}
        </div>
        {rangees.map((r) => (
          <div key={r.titre} className="at-rangee" role="group" aria-label={r.titre}>
            {r.titre !== e.nom && <h3>{r.titre}</h3>}
            {"forme" in r ? (
              <div className={r.vue === "tuileCorps" ? "at-segments" : "at-choix"}>
                {FORMES[r.forme].map((valeur, i) => (
                  <button key={valeur} type="button" className={`at-tuile${r.vue === "tuileCorps" ? " corps" : ""}`} aria-pressed={apparence[r.forme] === valeur} onClick={() => choisir(r, valeur)}>
                    <canvas data-forme={r.forme} data-valeur={valeur} data-vue={r.vue} />
                    <span>{NOMS_FORMES[r.forme][i]}</span>
                  </button>
                ))}
              </div>
            ) : (
              <div className={`at-pots${r.grands ? " grands" : ""}`}>
                {COULEURS[r.couleur].map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    className="at-pot"
                    style={{ "--c": couleurAffichee(p.c) } as React.CSSProperties}
                    aria-label={p.nom}
                    title={p.nom}
                    aria-pressed={apparence[r.couleur] === p.id}
                    onClick={() => choisir(r, p.id)}
                  />
                ))}
              </div>
            )}
          </div>
        ))}
        {erreur && (
          <p role="alert" className="erreur">
            <Icone nom="alerte" />
            {erreur}
          </p>
        )}
        <div className="at-actions">
          <button type="button" className="bouton second" onClick={() => aller(etape - 1)} disabled={etape === 0}>
            <Icone nom="gauche" />
            Retour
          </button>
          {fin ? (
            <button type="button" className="bouton" onClick={enregistrer} disabled={!aEnregistrer || enCours} aria-busy={enCours}>
              <Icone nom="coche" />
              Enregistrer
            </button>
          ) : (
            <button type="button" className="bouton" onClick={() => aller(etape + 1)}>
              Suivant
              <Icone nom="droite" />
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
