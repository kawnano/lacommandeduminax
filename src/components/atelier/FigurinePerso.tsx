"use client";

import { useEffect, useRef, useState, type PointerEvent as EvenementPointeur } from "react";
import { toileRendue } from "@/components/jeux/toile-rendue";
import { rythme3d } from "@/components/site/rythme3d";
import { type Apparence, reglages } from "@/lib/atelier";
import { creerJeu, type Jeu, type NomExpression, TAILLE_TRAITS } from "@/lib/expressions";
import { portraitFigurine } from "@/lib/figurines";
import { type Cadrage, creerMoteur } from "./moteur";
import { caler, visageDe } from "./visage";

/** Cadrage de la vitrine du profil (toile 3 de large pour 4 de haut) : la figurine entière, à la taille des figurines de la bande. */
export const CADRAGE_VITRINE: Cadrage = { T: [0, 1.12, 0], O: [0, 0.55, 7.5], Z: 2.45 };
const REPOS = -0.35;
const PAR_PIXEL = 0.013;
/** Les mêmes réactions que les autres figurines du profil (Figurine3d.tsx) : une tête à chaque fois qu'on la touche. */
const REACTIONS: NomExpression[] = ["rire", "clin", "emerveille", "langue", "surpris", "fier", "fourire", "bisou"];
const TIENT = 2400; // ms
const ENNUI = 25000; // ms sans qu'on la touche : elle bâille
const TOURNIS = 0.24; // rad par image : lancée plus vite, elle a la tête qui tourne

/** Le visage a-t-il bougé assez pour se voir ? Le temps (53) ne compte que s'il coule des larmes ou si la bouche tremble. */
function aChange(a: Float32Array, b: Float32Array) {
  for (let i = 0; i < a.length; i++) {
    if (i === 53) {
      if (a[50] + a[51] + a[54] > 0.01 && Math.abs(a[i] - b[i]) > 0.03) return true;
    } else if (Math.abs(a[i] - b[i]) > 0.0004) return true;
  }
  return false;
}

/**
 * Une figurine faite dans l'atelier, dans la vitrine du profil : dessinée en direct par le moteur de l'atelier
 * (src/components/atelier/moteur.ts). Elle tourne au doigt et saute quand on la touche. Son visage vit comme celui des autres
 * (visage.ts) ; tant qu'elle ne tourne pas, seul le visage est redessiné. Sans 3D : son portrait.
 */
export function FigurinePerso({ id, apparence, saut }: { id: string; apparence: Apparence; saut: number }) {
  const toile = useRef<HTMLCanvasElement>(null);
  const boite = useRef<HTMLDivElement>(null);
  const anim = useRef<HTMLDivElement>(null);
  const [sans3d, setSans3d] = useState(false);
  /** Une page retrouvée, ou une carte graphique reprise par le téléphone, a besoin d'une toile neuve. */
  const [neuve, setNeuve] = useState(0);
  const essais = useRef(0);
  const [prete, setPrete] = useState(false);
  const vue = useRef({ angle: REPOS, vitesse: 0, tenu: false, etat: "a-faire" as "a-faire" | "flou" | "lisser" | "fini" });
  const reglagesActuels = useRef(reglages(apparence));
  const jeu = useRef<Jeu | null>(null);
  const reaction = useRef(0);
  const geste = useRef(0);
  const depart = useRef<{ x: number; y: number; t: number; dernier: number } | null>(null);

  /** Une tête, le temps de la voir. */
  function reagir(nom: NomExpression, duree = TIENT) {
    jeu.current?.jouer(nom, performance.now(), { duree });
  }
  function sauter() {
    geste.current = performance.now();
    reagir(REACTIONS[reaction.current++ % REACTIONS.length]);
    const a = anim.current;
    if (!a) return;
    a.classList.remove("saute");
    void a.offsetWidth;
    a.classList.add("saute");
  }
  useEffect(() => {
    if (saut) sauter();
  }, [saut]); // eslint-disable-line react-hooks/exhaustive-deps -- seulement quand on le demande

  useEffect(() => {
    reglagesActuels.current = reglages(apparence);
    vue.current.etat = "a-faire";
  }, [apparence]);

  useEffect(() => {
    const c = toile.current;
    if (!c) return;
    if (toileRendue(c)) return setNeuve((n) => n + 1);
    const m = creerMoteur(c, { vivant: true });
    if (!m) {
      setSans3d(true);
      return;
    }
    const v = vue.current;
    v.etat = "a-faire";
    const ouverte = performance.now();
    let relance = 0;
    const net = Math.min(devicePixelRatio || 1, 2);
    const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const visage = creerJeu({ graine: 4, calme });
    jeu.current = visage;
    const rythme = rythme3d();
    const montre = new Float32Array(TAILLE_TRAITS);
    let image = 0;
    let visible = true;
    let debut = 0;
    let baille = 0;
    let tournis = 0;
    /** Le visage a bougé et n'est pas encore lissé. */
    let vif = false;
    /** Ses yeux suivent le pointeur. */
    function regarder(e: PointerEvent) {
      const b = c!.getBoundingClientRect();
      visage.regarder((e.clientX - b.left - b.width / 2) / 320, (b.top + b.height * 0.35 - e.clientY) / 320);
    }
    if (!calme) window.addEventListener("pointermove", regarder, { passive: true });

    function boucle(t: number) {
      image = requestAnimationFrame(boucle);
      rythme.image(t);
      const compile = m!.etat();
      if (compile === "echec") {
        cancelAnimationFrame(image);
        setSans3d(true);
        return;
      }
      if (compile !== "pret" || !visible || !c) return;
      if (!debut) {
        debut = t;
        visage.jouer("content", t, { duree: TIENT });
      }
      let bouge = false;
      if (!v.tenu && Math.abs(v.vitesse) > 0.0005) {
        if (Math.abs(v.vitesse) > TOURNIS && t > tournis) {
          tournis = t + 2600;
          visage.jouer("ko", t, { duree: 2600 });
        }
        v.angle += v.vitesse;
        v.vitesse *= 0.92;
        bouge = true;
        v.etat = "a-faire";
      }
      if (!calme && t - Math.max(geste.current, baille, debut) > ENNUI) {
        baille = t;
        visage.jouer("baille", t, { duree: 2200 });
      }
      const vite = v.tenu || bouge;
      if (v.etat === "flou" && !vite) v.etat = "a-faire";

      // De dos, son visage ne se voit pas : inutile de le redessiner.
      const lui = visageDe(reglagesActuels.current);
      const traits = caler(visage.traits(lui, t), lui.moustache);
      const change = Math.cos(v.angle) > -0.2 && aChange(traits, montre);
      const tremble = visage.secousse(t).tourne;
      c.style.transform = tremble ? `translateX(${(tremble * 90).toFixed(1)}px)` : "";
      const pose = v.etat === "fini" || v.etat === "flou";
      if (pose && !change && !vif) return;
      // Sur un appareil qui peine, le visage attend son tour (rythme3d.ts) ; un geste, non.
      if (pose && !rythme.respirer(t)) return;
      const b = boite.current?.getBoundingClientRect();
      if (!b) return;
      if (change || !pose) {
        montre.set(traits);
        m!.visage(traits);
      }
      if (pose && v.etat === "fini") {
        // Un premier jet pendant que ça bouge, l'image lissée dès que ça se pose.
        m!.dessinerVisage(reglagesActuels.current, CADRAGE_VITRINE, v.angle, !change);
        vif = change;
        rythme.dessine(t);
        return;
      }
      const e = vite ? Math.max(1, net * 0.6) : net;
      const w = Math.round(b.width * e);
      const h = Math.round(b.height * e);
      if (c.width !== w || c.height !== h) {
        c.width = w;
        c.height = h;
      }
      if (v.etat === "lisser") {
        // Le lissage se pose sur la première image : le visage a pu bouger entre les deux.
        m!.dessiner(reglagesActuels.current, CADRAGE_VITRINE, v.angle, 1);
        if (change) m!.dessinerVisage(reglagesActuels.current, CADRAGE_VITRINE, v.angle, true);
        v.etat = "fini";
      } else {
        m!.dessiner(reglagesActuels.current, CADRAGE_VITRINE, v.angle, 0);
        v.etat = vite ? "flou" : "lisser";
      }
      vif = false;
      rythme.dessine(t);
      setPrete(true);
    }
    image = requestAnimationFrame(boucle);
    const ecran = new IntersectionObserver(([x]) => (visible = x.isIntersecting));
    ecran.observe(c);
    const ro = new ResizeObserver(() => (v.etat = "a-faire"));
    if (boite.current) ro.observe(boite.current);
    const perdu = (ev: Event) => {
      ev.preventDefault();
      cancelAnimationFrame(image);
      // Le téléphone a repris la carte graphique (application quittée un moment) : on refait la toile, deux fois de suite au plus.
      if (performance.now() - ouverte > 10_000) essais.current = 0;
      if (essais.current++ < 2) relance = window.setTimeout(() => setNeuve((n) => n + 1), 400);
      else setSans3d(true);
    };
    c.addEventListener("webglcontextlost", perdu);
    return () => {
      cancelAnimationFrame(image);
      clearTimeout(relance);
      ro.disconnect();
      ecran.disconnect();
      window.removeEventListener("pointermove", regarder);
      jeu.current = null;
      c.removeEventListener("webglcontextlost", perdu);
      m.liberer();
    };
  }, [neuve]);

  function appuyer(e: EvenementPointeur<HTMLDivElement>) {
    depart.current = { x: e.clientX, y: e.clientY, t: performance.now(), dernier: e.clientX };
    vue.current.tenu = true;
    geste.current = performance.now();
    vue.current.vitesse = 0;
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function bouger(e: EvenementPointeur<HTMLDivElement>) {
    const d = depart.current;
    if (!d) return;
    const dx = e.clientX - d.dernier;
    vue.current.angle += dx * PAR_PIXEL;
    vue.current.vitesse = dx * PAR_PIXEL;
    vue.current.etat = "a-faire";
    d.dernier = e.clientX;
  }
  function lacher(e: EvenementPointeur<HTMLDivElement>) {
    const d = depart.current;
    depart.current = null;
    vue.current.tenu = false;
    vue.current.etat = "a-faire";
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) vue.current.vitesse = 0;
    if (d && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 8 && performance.now() - d.t < 450) sauter();
  }

  return (
    <div
      ref={boite}
      className={`pf-figurine${prete || sans3d ? " prete" : ""}`}
      role="img"
      tabIndex={0}
      aria-label="Ta figurine. Glisse pour la faire tourner, touche-la pour la faire sauter."
      onPointerDown={appuyer}
      onPointerMove={bouger}
      onPointerUp={lacher}
      onPointerCancel={() => {
        depart.current = null;
        vue.current.tenu = false;
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          vue.current.vitesse = e.key === "ArrowLeft" ? -0.12 : 0.12;
        } else if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          sauter();
        }
      }}
    >
      <div ref={anim} className="pf-anim" onAnimationEnd={(e) => e.currentTarget.classList.remove("saute")}>
        <div className="pf-corps">
          {sans3d ? (
            // eslint-disable-next-line @next/next/no-img-element -- le portrait, quand l'appareil n'a pas la 3D
            <img src={portraitFigurine(id, 512)} alt="" width={512} height={512} draggable={false} />
          ) : (
            <canvas key={neuve} ref={toile} aria-hidden="true" />
          )}
        </div>
      </div>
    </div>
  );
}
