"use client";

import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as EvenementPointeur,
} from "react";
import type { Scene, Tete } from "@/components/site/tetes3d";
import corps from "@/components/accueil/corps.json";
import { habitDeSaison } from "@/components/site/periode";
import Link from "next/link";
import type { Apparence } from "@/lib/atelier";
import { A_CHOISIR, FIGURINE_BASE, figurineDeLaBande, lirePerso, portraitFigurine } from "@/lib/figurines";
import { FigurinePerso } from "@/components/atelier/FigurinePerso";
import { surnomDe } from "@/lib/bande";
import { Icone } from "@/components/ui/Icone";

/** Toutes les figurines qu'on peut prendre : la base d'abord, puis les membres et les spéciales. Plusieurs comptes peuvent avoir la même. */
const TOUTES = A_CHOISIR;

/** Cadrage d'une figurine entière, debout, dans une toile en portrait (3 de large pour 4 de haut) : celui de l'accueil. */
const CADRE = { hauteur: 0.02, zoom: 4.85 };
const REPOS = 0.18; // rad : de trois quarts, à peine
const BALANCE = 0.08; // rad : elle respire
const PERIODE = 9400; // ms pour un aller-retour
const PAR_PIXEL = 0.013; // rad de rotation par pixel glissé

/**
 * Le haut du profil (maquette validée par le PO le 18/12, docs/design/profil/) : la figurine entière en 3D, posée sur le comptoir.
 * Elle tourne au doigt et saute quand on la touche. « Changer de figurine » se fait ici même : flèches, glisser ou une tête de la rangée,
 * puis « Prendre ». Le nom du compte en grand, le pseudo de connexion dessous.
 */
export function Vitrine({
  figurine,
  perso,
  nom,
  identifiant,
  tampon,
  noms,
  enCours,
  onPrendre,
  onModifierNom,
}: {
  figurine: string;
  /** La figurine faite dans l'atelier par ce compte, s'il en a fait une (portée ou non). */
  perso: { id: string; apparence: Apparence } | null;
  nom: string;
  identifiant: string;
  tampon: boolean;
  /** Rôle → surnom affiché. */
  noms: Record<string, string>;
  enCours: boolean;
  onPrendre: (figurine: string) => void;
  onModifierNom: () => void;
}) {
  const [enChoix, setEnChoix] = useState(false);
  const [vue, setVue] = useState(figurine);
  const [saut, setSaut] = useState(0);
  const rangee = useRef<HTMLUListElement>(null);
  const montree = enChoix ? vue : figurine;
  // La sienne d'abord (l'atelier, 18/12), puis la base et la bande.
  const toutes = perso ? [perso.id, ...TOUTES] : TOUTES;
  const surnom = (f: string) =>
    lirePerso(f) ? nom : f === FIGURINE_BASE ? "Figurine neutre" : (noms[f] ?? surnomDe(f));
  const persoMontree = perso && montree === perso.id ? perso : null;

  function voir(f: string) {
    setVue(f);
  }
  function avancer(pas: number) {
    const i = toutes.indexOf(vue);
    voir(toutes[(i + pas + toutes.length) % toutes.length]);
  }
  function ouvrirChoix() {
    setVue(figurine);
    setEnChoix(true);
  }
  function fermerChoix() {
    setEnChoix(false);
  }
  function prendre() {
    setEnChoix(false);
    if (vue === figurine) return;
    onPrendre(vue);
    setSaut((n) => n + 1);
  }

  // La tête choisie reste au milieu de la rangée.
  useEffect(() => {
    if (!enChoix) return;
    const b = rangee.current?.querySelector<HTMLElement>("[aria-pressed=true]");
    const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
    b?.scrollIntoView({
      block: "nearest",
      inline: "center",
      behavior: calme ? "auto" : "smooth",
    });
  }, [enChoix, vue]);

  return (
    <section
      className={`pf-vitrine${enChoix ? " en-choix" : ""}`}
      aria-label="Ma figurine"
    >
      <div className="pf-plateau" aria-hidden="true" />
      {persoMontree ? (
        <FigurinePerso id={persoMontree.id} apparence={persoMontree.apparence} saut={saut} />
      ) : (
        <Figurine3d
          id={figurineDeLaBande(montree)}
          saut={saut}
          precharger={enChoix}
          onGlisser={enChoix ? avancer : undefined}
        />
      )}
      <Link href="/profil/figurine" className="pf-atelier">
        <span className="pf-modele" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element -- portrait local de l’atelier */}
          <img src={portraitFigurine(perso?.id ?? FIGURINE_BASE, 128)} width={40} height={40} alt="" />
          <Icone nom="pinceau" />
        </span>
        {perso ? "Modifier ma figurine" : "Créer ma figurine"}
        <Icone nom="droite" />
      </Link>
      {enChoix && (
        <>
          <button
            type="button"
            className="pf-fleche g"
            aria-label="Figurine précédente"
            onClick={() => avancer(-1)}
          >
            <Icone nom="gauche" />
          </button>
          <button
            type="button"
            className="pf-fleche d"
            aria-label="Figurine suivante"
            onClick={() => avancer(1)}
          >
            <Icone nom="droite" />
          </button>
        </>
      )}
      <span className="pf-plaque">{surnom(montree)}</span>
      {tampon && (
        <span
          className="pf-tampon"
          role="img"
          aria-label="Tamponné : tu t'es fait avoir par un contrat"
        >
          Eu
        </span>
      )}

      {enChoix ? (
        <>
          <ul ref={rangee} className="pf-tetes" aria-label="Les figurines">
            {toutes.map((f) => (
              <li key={f}>
                <button
                  type="button"
                  aria-pressed={vue === f}
                  aria-label={surnom(f)}
                  onClick={() => voir(f)}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- petits portraits fixes servis par notre serveur */}
                  <img
                    src={portraitFigurine(f, 128)}
                    alt=""
                    width={64}
                    height={64}
                    draggable={false}
                  />
                </button>
              </li>
            ))}
          </ul>
          <p className="pf-compteur" aria-live="polite">
            {toutes.indexOf(vue) + 1} sur {toutes.length}
          </p>
          <div className="pf-actions">
            <button
              type="button"
              className="bouton second"
              onClick={fermerChoix}
            >
              Annuler
            </button>
            <button
              type="button"
              className="bouton"
              onClick={prendre}
              disabled={enCours}
            >
              <Icone nom="coche" />
              {vue === figurine ? "Garder" : "Prendre"}
            </button>
          </div>
        </>
      ) : (
        <>
          <div className="pf-identite">
            <h1 className="pf-nom">
              <span className="cache">Mon profil : </span>
              {nom}
            </h1>
            <p className="pf-pseudo">@{identifiant}</p>
          </div>
          <div className="pf-actions">
            <button
              type="button"
              className="bouton second"
              onClick={ouvrirChoix}
              disabled={enCours}
              aria-busy={enCours}
            >
              <Icone nom="figurine" />
              Changer de figurine
            </button>
            <button
              type="button"
              className="rond pf-crayon"
              aria-label="Modifier mon nom"
              onClick={onModifierNom}
            >
              <Icone nom="crayon" />
            </button>
          </div>
        </>
      )}
    </section>
  );
}

const adresseCorps = (id: string, habit: string) =>
  `/bande/corps/${id}${habit}.corps?v=${corps.version}`;

type Scene3d = {
  toile: HTMLCanvasElement;
  scene: Scene;
  /** Modèles prêts, par figurine. */
  modeles: Map<string, Tete>;
  /** Téléchargements en cours ou finis : une figurine n'est demandée qu'une fois, même par le préchargement. */
  chargements: Map<string, Promise<Tete>>;
};

function obtenir(s: Scene3d, id: string): Promise<Tete> {
  let p = s.chargements.get(id);
  if (!p) {
    const habit = habitDeSaison();
    // À Noël, la figurine avec son bonnet ; sans version de saison, celle de tous les jours.
    p = s.scene
      .charger(adresseCorps(id, habit))
      .catch((e: unknown) =>
        habit ? s.scene.charger(adresseCorps(id, "")) : Promise.reject(e),
      )
      .then((m) => {
        s.modeles.set(id, m);
        return m;
      });
    p.catch(() => s.chargements.delete(id));
    s.chargements.set(id, p);
  }
  return p;
}

/** Les voisines d'abord, dans l'ordre où on risque de les demander. */
function ordreDePrechargement(id: string) {
  const i = Math.max(0, TOUTES.indexOf(id));
  const ordre: string[] = [];
  for (let k = 1; ordre.length < TOUTES.length - 1; k++) {
    for (const j of [i + k, i - k]) {
      const f = TOUTES[(j + TOUTES.length * k) % TOUTES.length];
      if (f !== id && !ordre.includes(f)) ordre.push(f);
    }
  }
  return ordre;
}

/**
 * Le modèle 3D d'une figurine entière, dessiné en direct par le moteur du logo (src/components/site/tetes3d.ts).
 * Glisser : elle tourne (ou passe à la suivante quand `onGlisser` est donné). Toucher : elle saute en faisant un tour.
 * Sans 3D sur l'appareil : le portrait. Mouvements réduits : immobile, sauf au doigt.
 */
function Figurine3d({
  id,
  saut,
  precharger,
  onGlisser,
}: {
  id: string;
  saut: number;
  /** Le choix est ouvert : on télécharge les autres figurines en avance, pour que chacune arrive sans attendre. */
  precharger: boolean;
  onGlisser?: (pas: number) => void;
}) {
  const boite = useRef<HTMLDivElement>(null);
  const toile = useRef<HTMLCanvasElement>(null);
  // Une seule scène pour la vie de la toile (comme l'accueil) : la fermer rendrait la toile inutilisable au retour sur la page.
  const scene3d = useRef<Scene3d | null>(null);
  const modele = useRef<Tete | null>(null);
  const numero = useRef(0); // change avec le modèle montré : il faut le redessiner
  const etat = useRef({
    angle: REPOS,
    vitesse: 0,
    tenu: false,
    geste: 0,
    tour: null as null | { de: number; a: number; t0: number; duree: number },
  });
  const depart = useRef<{
    x: number;
    y: number;
    angle: number;
    t: number;
    dernier: number;
  } | null>(null);
  const premiere = useRef(true);
  const [sans3d, setSans3d] = useState(false);
  const [prete, setPrete] = useState(false);
  const [toileNeuve, setToileNeuve] = useState(0);
  const anim = useRef<HTMLDivElement>(null);
  const essais = useRef(0);

  function tourner(de: number, a: number, duree: number) {
    etat.current.tour = { de, a, t0: performance.now(), duree };
  }
  /** Rejoue une animation de la figurine (classe posée à la main : React ne touche pas à cette boîte). */
  function rejouer(classe: "saute" | "arrive") {
    const a = anim.current;
    if (!a) return;
    a.classList.remove("saute", "arrive");
    void a.offsetWidth;
    a.classList.add(classe);
  }
  function sauter() {
    rejouer("saute");
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
      tourner(etat.current.angle, etat.current.angle + Math.PI * 2, 700);
    etat.current.geste = performance.now();
  }

  // Un saut demandé de l'extérieur (une nouvelle figurine prise).
  useEffect(() => {
    if (saut) sauter();
  }, [saut]); // eslint-disable-line react-hooks/exhaustive-deps -- seulement quand on le demande

  // La scène et le modèle de la figurine montrée.
  useEffect(() => {
    const c = toile.current;
    if (!c || sans3d) return;
    const arret = new AbortController();
    let scene: Scene | null =
      scene3d.current?.toile === c ? scene3d.current.scene : null;
    let relance = 0;
    function rate() {
      if (arret.signal.aborted) return;
      scene3d.current = null;
      modele.current = null; // il appartenait à la toile perdue
      if (essais.current++ < 2)
        relance = window.setTimeout(() => setToileNeuve((n) => n + 1), 400);
      else setSans3d(true);
    }
    function perdue(e: Event) {
      e.preventDefault();
      rate();
    }
    c.addEventListener("webglcontextlost", perdue);
    void import("@/components/site/tetes3d").then(async ({ creerScene }) => {
      if (arret.signal.aborted) return;
      if (scene?.perdue()) return rate();
      if (!scene) {
        scene = creerScene(c, CADRE);
        if (!scene)
          return typeof WebGL2RenderingContext === "undefined"
            ? setSans3d(true)
            : rate();
        scene3d.current = {
          toile: c,
          scene,
          modeles: new Map(),
          chargements: new Map(),
        };
      }
      const s = scene3d.current!;
      // Une autre figurine montrée : l'ancienne s'efface tout de suite, la nouvelle tombe sur le comptoir une fois téléchargée.
      // Sans ça, l'ancienne retombait d'abord, puis la nouvelle la remplaçait d'un coup (premier passage sur chaque figurine).
      let m = s.modeles.get(id);
      if (!m) {
        if (modele.current) anim.current?.classList.add("attend");
        try {
          m = await obtenir(s, id);
        } catch {
          return rate();
        }
        if (arret.signal.aborted) return;
      }
      const autre = modele.current !== null && modele.current !== m;
      modele.current = m;
      numero.current++;
      anim.current?.classList.remove("attend");
      if (autre) {
        rejouer("arrive");
        etat.current.angle = REPOS;
        etat.current.vitesse = 0;
        etat.current.tour = null;
      }
      essais.current = 0;
      setPrete(true);
      // La première fois, elle arrive en faisant un tour sur elle-même : on comprend qu'elle tourne.
      if (premiere.current) {
        premiere.current = false;
        if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
          tourner(REPOS - Math.PI * 2, REPOS, 1400);
      }
    }, rate);
    return () => {
      arret.abort();
      clearTimeout(relance);
      c.removeEventListener("webglcontextlost", perdue);
    };
  }, [id, sans3d, toileNeuve]);

  // Le choix ouvert : les autres figurines se téléchargent une à une, les voisines d'abord.
  useEffect(() => {
    if (!precharger || !prete || sans3d) return;
    let fini = false;
    void (async () => {
      for (const f of ordreDePrechargement(id)) {
        const s = scene3d.current;
        if (fini || !s) return;
        await obtenir(s, f).catch(() => undefined);
      }
    })();
    return () => {
      fini = true;
    };
  }, [precharger, prete, sans3d, toileNeuve, id]); // une autre figurine montrée : on repart de ses voisines

  // Le dessin : en continu tant que la vitrine est à l'écran ; en mouvements réduits, seulement quand quelque chose change.
  useEffect(() => {
    const c = toile.current;
    if (!c || sans3d) return;
    const calme = matchMedia("(prefers-reduced-motion: reduce)");
    let boucle = 0;
    let visible = true;
    let debut = 0;
    let dernier = "";
    const adoucir = (x: number) => 1 - (1 - x) ** 3;
    function image(t: number) {
      boucle = requestAnimationFrame(image);
      const scene = scene3d.current?.toile === c ? scene3d.current.scene : null;
      const m = modele.current;
      if (!scene || !m || !visible) return;
      const r = c!.getBoundingClientRect();
      if (r.width < 40) return;
      const largeur = Math.round(r.width * Math.min(devicePixelRatio || 1, 2));
      const hauteur = Math.round((largeur * 4) / 3);
      const e = etat.current;
      debut ||= t;
      if (e.tour) {
        const x = Math.min(1, (t - e.tour.t0) / e.tour.duree);
        e.angle = e.tour.de + (e.tour.a - e.tour.de) * adoucir(x);
        if (x >= 1) e.tour = null;
      } else if (!e.tenu) {
        if (Math.abs(e.vitesse) > 0.0005) {
          e.angle += e.vitesse;
          e.vitesse *= 0.94;
        } else if (t - e.geste > 2200) {
          // Elle revient doucement de trois quarts, et respire.
          const cible = calme.matches
            ? REPOS
            : REPOS + BALANCE * Math.sin(((t - debut) / PERIODE) * 2 * Math.PI);
          let ecart = cible - e.angle;
          ecart -= Math.round(ecart / (2 * Math.PI)) * 2 * Math.PI;
          e.angle += ecart * 0.04;
        }
      }
      const cle = `${largeur}:${e.angle.toFixed(4)}:${numero.current}`;
      if (cle === dernier) return;
      dernier = cle;
      scene.effacer(largeur, hauteur);
      scene.dessiner(m, -e.angle, 1);
    }
    boucle = requestAnimationFrame(image);
    const vue = new IntersectionObserver(([v]) => (visible = v.isIntersecting));
    vue.observe(c);
    return () => {
      cancelAnimationFrame(boucle);
      vue.disconnect();
    };
  }, [sans3d, toileNeuve]);

  function appuyer(e: EvenementPointeur<HTMLDivElement>) {
    depart.current = {
      x: e.clientX,
      y: e.clientY,
      angle: etat.current.angle,
      t: performance.now(),
      dernier: e.clientX,
    };
    etat.current.tenu = true;
    etat.current.vitesse = 0;
    etat.current.tour = null;
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function bouger(e: EvenementPointeur<HTMLDivElement>) {
    const d = depart.current;
    if (!d || onGlisser) return;
    etat.current.angle = d.angle + (e.clientX - d.x) * PAR_PIXEL;
    etat.current.vitesse = (e.clientX - d.dernier) * PAR_PIXEL;
    d.dernier = e.clientX;
  }
  function lacher(e: EvenementPointeur<HTMLDivElement>) {
    const d = depart.current;
    if (!d) return;
    depart.current = null;
    etat.current.tenu = false;
    etat.current.geste = performance.now();
    const dx = e.clientX - d.x;
    if (Math.hypot(dx, e.clientY - d.y) < 8 && performance.now() - d.t < 450)
      sauter();
    else if (onGlisser && Math.abs(dx) > 40) onGlisser(dx < 0 ? 1 : -1);
  }
  function touche(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      if (onGlisser) onGlisser(e.key === "ArrowLeft" ? -1 : 1);
      else {
        etat.current.vitesse = e.key === "ArrowLeft" ? -0.12 : 0.12;
        etat.current.geste = performance.now();
      }
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      sauter();
    }
  }

  return (
    <div
      ref={boite}
      className={`pf-figurine${prete || sans3d ? " prete" : ""}`}
      role="img"
      tabIndex={0}
      aria-label={
        onGlisser
          ? "La figurine montrée. Glisse pour voir la suivante."
          : "Ta figurine. Glisse pour la faire tourner, touche-la pour la faire sauter."
      }
      onPointerDown={appuyer}
      onPointerMove={bouger}
      onPointerUp={lacher}
      onPointerCancel={() => {
        depart.current = null;
        etat.current.tenu = false;
      }}
      onKeyDown={touche}
    >
      <div
        ref={anim}
        className="pf-anim"
        onAnimationEnd={(e) => {
          if (e.target === e.currentTarget.querySelector(".pf-corps"))
            e.currentTarget.classList.remove("saute", "arrive");
        }}
      >
        <span className="pf-ombre" />
        <div className="pf-corps">
          {sans3d ? (
            // eslint-disable-next-line @next/next/no-img-element -- le portrait, quand l'appareil n'a pas la 3D
            <img
              src={portraitFigurine(id, 512)}
              alt=""
              width={512}
              height={512}
              draggable={false}
            />
          ) : (
            <canvas key={toileNeuve} ref={toile} aria-hidden="true" />
          )}
        </div>
      </div>
    </div>
  );
}
