"use client";

import {
  useEffect,
  useRef,
  useState,
  type PointerEvent as EvenementPointeur,
} from "react";
import type { Scene, Tete } from "@/components/site/tetes3d";
import corps from "@/components/accueil/corps.json";
import { toileRendue } from "@/components/jeux/toile-rendue";
import { habitDeSaison } from "@/components/site/periode";
import { rythme3d } from "@/components/site/rythme3d";
import type { Jeu, NomExpression } from "@/lib/expressions";
import { A_CHOISIR, portraitFigurine } from "@/lib/figurines";

/** Toutes les figurines qu'on peut prendre : la base d'abord, puis les membres et les spéciales. Plusieurs comptes peuvent avoir la même. */
const TOUTES = A_CHOISIR;

/** Cadrage d'une figurine entière, debout, dans une toile en portrait (3 de large pour 4 de haut) : celui de l'accueil. */
const CADRE = { hauteur: 0.02, zoom: 4.85 };
/** À Noël, un dixième de toile en plus, tout en haut : sans lui, le bonnet est coupé net. Les pieds et la taille ne changent pas (profil.css). */
const BONNET = 1.1;
const CADRE_BONNET = { hauteur: CADRE.hauteur + (7.5 / CADRE.zoom) * (BONNET - 1), zoom: CADRE.zoom / BONNET };
const REPOS = 0.18; // rad : de trois quarts, à peine
const BALANCE = 0.08; // rad : elle respire
const PERIODE = 9400; // ms pour un aller-retour
const PAR_PIXEL = 0.013; // rad de rotation par pixel glissé
const LARGEUR_MAX = 1400; // px : de quoi rester net sur un grand écran Retina ; au-delà, l'image coûte plus cher sans se voir

/** La tête qu'elle fait quand on la touche : une autre à chaque fois, dans cet ordre. */
const REACTIONS: NomExpression[] = ["rire", "clin", "emerveille", "langue", "surpris", "fier", "fourire", "bisou"];
const TIENT = 2400; // ms : puis son visage revient au repos
const ENNUI = 25000; // ms sans qu'on la touche : elle bâille
const TOURNIS = 0.24; // rad par image : lancée plus vite, elle a la tête qui tourne

const adresseVisage = (id: string, habit: string) =>
  `/bande/visages/${id}${habit}.corps?v=${corps.version}`;

type Vivante = typeof import("@/components/figurines/vivante");

type Scene3d = {
  toile: HTMLCanvasElement;
  scene: Scene;
  /** Modèles prêts, par figurine. */
  modeles: Map<string, Tete>;
  /** Téléchargements en cours ou finis : une figurine n'est demandée qu'une fois, même par le préchargement. */
  chargements: Map<string, Promise<Tete>>;
  vivante: Vivante;
};

function obtenir(s: Scene3d, id: string): Promise<Tete> {
  let p = s.chargements.get(id);
  if (!p) {
    const habit = habitDeSaison();
    // À Noël, la figurine avec son bonnet ; sans version de saison, celle de tous les jours.
    p = s.scene
      .charger(adresseVisage(id, habit), undefined, s.vivante.VISAGES[id])
      .catch((e: unknown) =>
        habit
          ? s.scene.charger(adresseVisage(id, ""), undefined, s.vivante.VISAGES[id])
          : Promise.reject(e),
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
 * Glisser : elle tourne. Toucher : elle saute en faisant un tour, et change de tête.
 * Son visage vit : elle cligne des yeux, suit le pointeur du regard, bâille quand on l'oublie, a le tournis si on la lance trop fort.
 * Sans 3D sur l'appareil : le portrait. Mouvements réduits : immobile, sauf au doigt.
 */
export function Figurine3d({
  id,
  saut,
  precharger,
}: {
  id: string;
  saut: number;
  /** Le choix est ouvert : on télécharge les autres figurines en avance, pour que chacune arrive sans attendre. */
  precharger: boolean;
}) {
  const boite = useRef<HTMLDivElement>(null);
  const toile = useRef<HTMLCanvasElement>(null);
  // Une seule scène pour la vie de la toile, rendue quand on quitte la page : au retour, il en faut une neuve (../jeux/toile-rendue.ts).
  const scene3d = useRef<Scene3d | null>(null);
  const modele = useRef<Tete | null>(null);
  const visage = useRef<{ jeu: Jeu; id: string } | null>(null);
  const reaction = useRef(0);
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
  /** Une tête, le temps de la voir. */
  function reagir(nom: NomExpression, duree = TIENT) {
    visage.current?.jeu.jouer(nom, performance.now(), { duree });
  }
  function sauter() {
    reagir(REACTIONS[reaction.current++ % REACTIONS.length]);
    rejouer("saute");
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches)
      tourner(etat.current.angle, etat.current.angle + Math.PI * 2, 700);
    etat.current.geste = performance.now();
  }

  // Un saut demandé de l'extérieur (une nouvelle figurine prise).
  useEffect(() => {
    if (saut) sauter();
  }, [saut]); // eslint-disable-line react-hooks/exhaustive-deps -- seulement quand on le demande

  // On quitte la page (Next la garde, cachée) : la scène et toutes les figurines téléchargées sont rendues.
  useEffect(
    () => () => {
      scene3d.current?.scene.fermer();
      scene3d.current = null;
      modele.current = null;
      setPrete(false);
    },
    [],
  );

  // La scène et le modèle de la figurine montrée.
  useEffect(() => {
    const c = toile.current;
    if (!c || sans3d) return;
    if (toileRendue(c)) return setToileNeuve((n) => n + 1);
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
    void import("@/components/figurines/vivante").then(async (vivante) => {
      if (arret.signal.aborted) return;
      if (scene?.perdue()) return rate();
      if (!scene) {
        const bonnet = habitDeSaison() === "-noel";
        c.toggleAttribute("data-bonnet", bonnet);
        scene = vivante.creerScene(c, bonnet ? CADRE_BONNET : CADRE);
        if (!scene)
          return typeof WebGL2RenderingContext === "undefined"
            ? setSans3d(true)
            : rate();
        scene3d.current = {
          toile: c,
          scene,
          modeles: new Map(),
          chargements: new Map(),
          vivante,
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
      if (visage.current?.id !== id) {
        const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
        visage.current = { id, jeu: vivante.creerJeu({ graine: id.length, calme }) };
        reagir("content");
      }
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
    let baille = 0;
    let tournis = 0;
    /** Ses yeux suivent le pointeur. */
    function regarder(e: PointerEvent) {
      const b = c!.getBoundingClientRect();
      visage.current?.jeu.regarder((e.clientX - b.left - b.width / 2) / 320, (b.top + b.height * 0.35 - e.clientY) / 320);
    }
    if (!calme.matches) window.addEventListener("pointermove", regarder, { passive: true });
    const adoucir = (x: number) => 1 - (1 - x) ** 3;
    const rythme = rythme3d();
    function image(t: number) {
      boucle = requestAnimationFrame(image);
      rythme.image(t);
      let respire = false;
      const scene = scene3d.current?.toile === c ? scene3d.current.scene : null;
      const m = modele.current;
      if (!scene || !m || !visible) return;
      const r = c!.getBoundingClientRect();
      if (r.width < 40) return;
      const largeur = Math.min(LARGEUR_MAX, Math.round(r.width * Math.min(devicePixelRatio || 1, 2)));
      const hauteur = Math.round(((largeur * 4) / 3) * (c!.hasAttribute("data-bonnet") ? BONNET : 1));
      const e = etat.current;
      debut ||= t;
      if (e.tour) {
        const x = Math.min(1, (t - e.tour.t0) / e.tour.duree);
        e.angle = e.tour.de + (e.tour.a - e.tour.de) * adoucir(x);
        if (x >= 1) e.tour = null;
      } else if (!e.tenu) {
        if (Math.abs(e.vitesse) > TOURNIS && t > tournis) {
          tournis = t + 2600;
          reagir("ko", 2600);
        }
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
          respire = true;
        }
      }
      const v = visage.current;
      if (v && !calme.matches && t - Math.max(e.geste, baille, debut) > ENNUI) {
        baille = t;
        reagir("baille", 2200);
      }
      // En mouvements réduits, son visage ne change que d'un coup : deux coups d'œil par seconde suffisent.
      const cle = `${largeur}:${e.angle.toFixed(4)}:${calme.matches ? Math.floor(t / 500) : ""}:${numero.current}`;
      if (cle === dernier) return;
      // Sur un appareil qui peine, la respiration attend son tour (rythme3d.ts) ; un nouveau modèle ou une autre taille, non.
      if (respire && dernier.startsWith(`${largeur}:`) && dernier.endsWith(`:${numero.current}`) && !rythme.respirer(t)) return;
      dernier = cle;
      scene.effacer(largeur, hauteur);
      const traits = v && scene3d.current!.vivante.VISAGES[v.id] ? v.jeu.traits(scene3d.current!.vivante.VISAGES[v.id], t) : undefined;
      scene.dessiner(m, -e.angle + (v?.jeu.secousse(t).tourne ?? 0), 1, traits);
      rythme.dessine(t);
    }
    boucle = requestAnimationFrame(image);
    const vue = new IntersectionObserver(([v]) => (visible = v.isIntersecting));
    vue.observe(c);
    return () => {
      cancelAnimationFrame(boucle);
      window.removeEventListener("pointermove", regarder);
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
    if (!d) return;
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
  }
  function touche(e: React.KeyboardEvent<HTMLDivElement>) {
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      etat.current.vitesse = e.key === "ArrowLeft" ? -0.12 : 0.12;
      etat.current.geste = performance.now();
    } else if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      sauter();
    }
  }

  return (
    <div
      ref={boite}
      className={`pf-figurine${prete || sans3d ? " prete" : ""}`}
      data-figurine={id}
      role="img"
      tabIndex={0}
      aria-label="Ta figurine. Glisse pour la faire tourner, touche-la pour la faire sauter."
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
