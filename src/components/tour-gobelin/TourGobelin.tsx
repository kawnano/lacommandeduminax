"use client";
/* eslint-disable @next/next/no-img-element -- têtes déjà à la bonne taille */

/* La tour du Roi gobelin (docs/design/tour-gobelin/README.md) : un jeu idle solo. Un écran : l'or en haut, la mine au milieu,
   la boutique en bas. La partie tourne dans le navigateur (partie.ts) ; elle est gardée sur l'appareil, et sur le compte quand on en a un. */

import Link from "next/link";
import { useCallback, useEffect, useEffectEvent, useRef, useState, type ReactNode } from "react";
import { LienEntree } from "@/components/comptes/LienEntree";
import { FeuilleAide } from "@/components/jeux/aide";
import { FicheJeu } from "@/components/jeux/fiche";
import { FICHES } from "@/components/jeux/fiches";
import { BoutonReglages } from "@/components/site/Reglages";
import { Icone } from "@/components/ui/Icone";
import { teteFigurine, teteJoueur } from "@/lib/tierlist";
import type { ClassementTour, OuvertureTour } from "@/lib/tour-gobelin/classement";
import {
  a, aGagner, ameliorationsDispo, court, couronnesADepenser, couronnesTotales, dejaVus, DECRETS, gainAmelioration, METIERS, multCour, multMetier, nombre, net, prix,
  prochaineCouronne, troneOuvert, type Amelioration, type Etat,
} from "@/lib/tour-gobelin/regles";
import { sauverTour } from "@/server/tour-gobelin/actions";
import { creerMoteur, type Image3d, type Moteur3d } from "./moteur3d";
import { Partie, type Signal } from "./partie";
import { bustes, creerScene, type Scene } from "./scene";
import { jouerSon } from "./sons";

/** Toutes les 30 s, la partie part sur le compte (et en quittant la page). */
const ENVOI_MS = 30_000;
const GRANDS = /(million|milliard|billion|billiard|trillion|trilliard|quadrillion|quadrilliard|quintillion|quintilliard)s?$/;

const rang = (n: number) => (n === 1 ? "1er" : `${n}e`);
const pluriel = (n: number, mot: string) => `${n} ${mot}${n > 1 ? "s" : ""}`;

/* ---------- Les petits dessins ---------- */

export function Couronne() {
  return (
    <svg className="tg-couronne" viewBox="0 0 32 32" aria-hidden="true">
      <path d="M5 24 3 10l7 6 6-9 6 9 7-6-2 14z" fill="#f2b632" stroke="#7a4c08" strokeWidth="2" strokeLinejoin="round" />
      <path d="M6 27h20" stroke="#7a4c08" strokeWidth="3" strokeLinecap="round" />
      <circle cx="16" cy="18" r="2.2" fill="#c8321e" />
    </svg>
  );
}

/** Le doigt du toucher : vert pour « ×2 », or pour « +1 % ». */
function Doigt({ or = false, petit = false }: { or?: boolean; petit?: boolean }) {
  return (
    <svg viewBox={petit ? "10 8 28 34" : "0 0 48 48"} aria-hidden="true">
      {!petit && (
        <>
          <circle cx="24" cy="15" r="9" fill="none" stroke="#ffd75e" strokeWidth="2.5" opacity=".7" />
          <circle cx="24" cy="15" r="15" fill="none" stroke="#ffd75e" strokeWidth="2" opacity=".3" />
        </>
      )}
      <path
        d="M21 15v15l-4-3c-2-1.5-4.5.6-3 2.6l6 8.4h13c2 0 3.2-1.2 3.2-3.2V26c0-2.2-3.4-2.2-3.4 0v-1.2c0-2.2-3.4-2.2-3.4 0v-1c0-2.2-3.4-2.2-3.4 0V15c0-2.6-4-2.6-4 0z"
        fill={or ? "#f2b632" : "#7fc24e"}
        stroke={or ? "#7a4c08" : "#24400f"}
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const ICONES_DECRETS: Record<string, ReactNode> = {
  d1: <Doigt or />,
  d2: (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <path d="M6 9c6-5 14-5 20 0" fill="none" stroke="#c9c2b4" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M16 7v20" stroke="#8a5a2b" strokeWidth="3" strokeLinecap="round" />
    </svg>
  ),
  d3: (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <path d="M9 18l4-8 8-1 4 7-3 8-9 1z" fill="#f2b632" stroke="#7a4c08" strokeWidth="2" strokeLinejoin="round" />
      <path d="M5 6l2 2M26 5l-1 3M27 26l-2-2" stroke="#ffe38a" strokeWidth="2" strokeLinecap="round" />
    </svg>
  ),
  d4: (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <path d="M20 5a11 11 0 1 0 7 17A9 9 0 0 1 20 5z" fill="#e8d9a8" stroke="#6b5a2a" strokeWidth="2" />
    </svg>
  ),
  d5: (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <path d="M11 9h10l-2 3c6 3 8 8 6 12-2 4-16 4-18 0-2-4 0-9 6-12z" fill="#b07a3a" stroke="#4a2f17" strokeWidth="2" strokeLinejoin="round" />
      <circle cx="16" cy="20" r="3.5" fill="#f2b632" stroke="#7a4c08" strokeWidth="1.5" />
    </svg>
  ),
  d6: (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <path d="M16 4c2 6 8 8 8 15a8 8 0 0 1-16 0c0-4 2-6 4-8 0 3 1 4 3 5-1-5 0-9 1-12z" fill="#ff8a2a" stroke="#8a2a08" strokeWidth="2" strokeLinejoin="round" />
      <path d="M16 17c2 2 3 3 3 5a3 3 0 0 1-6 0c0-2 2-3 3-5z" fill="#ffe38a" />
    </svg>
  ),
  d7: (
    <svg viewBox="0 0 32 32" aria-hidden="true">
      <rect x="7" y="6" width="18" height="20" rx="2" fill="#f3e2bd" stroke="#6b4a2a" strokeWidth="2" />
      <path d="M11 12h10M11 16h10M11 20h6" stroke="#6b4a2a" strokeWidth="2" strokeLinecap="round" />
    </svg>
  ),
  d8: <Couronne />,
};

/** Une image 3D (buste d'un métier) posée dans une petite toile. */
function Buste({ im, taille }: { im: Image3d | undefined; taille: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c || !im) return;
    const x = c.getContext("2d");
    if (!x) return;
    x.clearRect(0, 0, c.width, c.height);
    const s = Math.min(c.width / im.width, c.height / im.height);
    x.drawImage(im, (c.width - im.width * s) / 2, c.height - im.height * s, im.width * s, im.height * s);
  }, [im]);
  return <canvas ref={ref} width={taille * 2} height={taille * 2} aria-hidden="true" />;
}

/* ---------- L'écran ---------- */

type Bulle = { texte: string; cle: number };
type Toast = { titre: string; sous?: string; cle: number };

export function TourGobelin({ ouverture }: { ouverture: OuvertureTour }) {
  const { compte } = ouverture;
  const cv = useRef<HTMLCanvasElement>(null);
  const zone = useRef<HTMLElement>(null);
  const partie = useRef<Partie | null>(null);
  const scene = useRef<Scene | null>(null);
  const icones = useRef<Image3d[]>([]);
  const vOr = useRef<HTMLElement>(null);
  const vNom = useRef<HTMLElement>(null);
  const vPs = useRef<HTMLElement>(null);

  const [etat, setEtat] = useState<"charge" | "pret" | "panne">("charge");
  const [, setTic] = useState(0);
  const [bulle, setBulle] = useState<Bulle | null>(null);
  const [toast, setToast] = useState<Toast | null>(null);
  const [vue, setVue] = useState<null | "aide" | "trone" | "classement">(null);
  const [classement, setClassement] = useState<ClassementTour>(ouverture.classement);
  const [flash, setFlash] = useState(0);

  const dire = (texte: string) => setBulle({ texte, cle: Date.now() });
  const annoncer = (titre: string, sous?: string) => setToast({ titre, sous, cle: Date.now() });
  /** Le Roi ne dit chaque chose qu'une fois. */
  const direUneFois = useEffectEvent((cle: string, texte: string) => {
    const e = partie.current?.e;
    if (!e || e.dits[cle]) return;
    e.dits[cle] = 1;
    dire(texte);
  });

  // La bulle du Roi et les messages s'effacent seuls.
  useEffect(() => {
    if (!bulle) return;
    const t = setTimeout(() => setBulle(null), Math.max(3500, bulle.texte.length * 70));
    return () => clearTimeout(t);
  }, [bulle]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2600);
    return () => clearTimeout(t);
  }, [toast]);

  /* ---------- Garder la partie ---------- */
  const envoye = useRef(0);
  const envoyer = async (avecClassement = false) => {
    const p = partie.current;
    if (!p || !compte) return;
    p.sauverAppareil(compte);
    if (!avecClassement && p.e.vie === envoye.current) return;
    envoye.current = p.e.vie;
    const r = await sauverTour(structuredClone(p.e), avecClassement).catch(() => null);
    if (r?.ok && r.donnees.classement) setClassement(r.donnees.classement);
  };

  /* ---------- Ce que la partie signale ---------- */
  const surSignal = useEffectEvent((s: Signal) => {
    const sc = scene.current;
    const p = partie.current;
    if (!p) return;
    switch (s.type) {
      case "achat":
        jouerSon("achat");
        sc?.achat(s.k);
        if (s.premier) dire(METIERS[s.k].dit);
        break;
      case "amelioration":
        jouerSon("grand");
        sc?.texte(s.u.pct ? "Toucher +1 %" : "×2");
        annoncer(s.u.nom, s.u.eff);
        break;
      case "decret":
        jouerSon("grand");
        annoncer(s.d.nom, s.d.eff);
        void envoyer();
        break;
      case "pepite":
        jouerSon("pepite");
        if (!p.e.pepVue) dire("Une pépite dorée ! Touche-la avant qu'elle file.");
        break;
      case "frenesie":
        jouerSon("grand");
        sc?.texte("Frénésie ×7", true);
        dire(`Frénésie ! Tout rapporte sept fois plus pendant ${Math.round(s.duree)} secondes.`);
        break;
      case "tas":
        jouerSon("grand");
        sc?.tas(s.gain);
        break;
      case "tour":
        jouerSon("tour");
        sc?.tour(s.gain);
        sc?.texte(`+${pluriel(s.gain, "couronne")}`, true);
        setFlash((n) => n + 1);
        setVue(null);
        dire(p.e.tours === 1 ? "Une tour neuve ! Chaque couronne fait travailler tes gobelins 1 % plus vite, pour toujours." : `Tour ${p.e.tours + 1}. Plus haute que l'ancienne, évidemment.`);
        p.sauverAppareil(compte);
        void envoyer(true);
        break;
      case "absence":
        annoncer(`Pendant ton absence : +${nombre(s.gain)} or`, "Tes gobelins n'ont pas arrêté.");
        break;
    }
    setTic((n) => n + 1);
  });

  /* ---------- Démarrage : la partie, le moteur 3D, la scène, la boucle ---------- */
  useEffect(() => {
    // La partie la plus avancée gagne : celle de l'appareil ou celle du compte.
    const p = Partie.depuisAppareil(compte);
    if (ouverture.etat && ouverture.etat.vie > p.e.vie) p.remplacer(ouverture.etat);
    partie.current = p;
    envoye.current = ouverture.etat?.vie ?? 0;
    const finEcoute = p.ecouter((s) => surSignal(s));

    // Sans 3D (vieil appareil), la partie tourne quand même : un bouton remplace la mine.
    const m: Moteur3d | null = creerMoteur();
    const toile = cv.current;
    let sc: Scene | null = null;
    let suivre: ResizeObserver | null = null;
    if (m && toile && zone.current) {
      const reduit = matchMedia("(prefers-reduced-motion: reduce)").matches;
      const s = creerScene(toile, m, p, { reduit, son: (n) => jouerSon(n) });
      sc = scene.current = s;
      icones.current = bustes(m);
      const r = zone.current.getBoundingClientRect();
      s.taille(r.width, r.height);
      suivre = new ResizeObserver(([e]) => s.taille(e.contentRect.width, e.contentRect.height));
      suivre.observe(zone.current);
    }

    p.absence();
    if (!p.e.total) dire(sc ? "Touche le filon. Tout ce qui brille est à moi. Enfin, à nous." : "Pioche. Tout ce qui brille est à moi. Enfin, à nous.");
    setEtat(sc ? "pret" : "panne");

    let dernier = 0;
    let quart = 0;
    let image = requestAnimationFrame(function boucle(t) {
      const dt = Math.min(0.1, (t - (dernier || t)) / 1000);
      dernier = t;
      p.avancer(dt);
      sc?.dessiner(dt);
      // Le compteur suit chaque image ; le reste de l'écran, quatre fois par seconde.
      const txt = nombre(p.e.or);
      const unite = txt.match(GRANDS);
      if (vOr.current) vOr.current.textContent = txt.replace(GRANDS, "").trim();
      if (vNom.current) vNom.current.textContent = unite ? `${unite[0]} d'or` : "";
      if (vPs.current) vPs.current.textContent = `${nombre(p.prod())} par seconde`;
      quart += dt;
      if (quart >= 0.25) {
        quart = 0;
        setTic((n) => n + 1);
      }
      image = requestAnimationFrame(boucle);
    });

    const garderAppareil = setInterval(() => p.sauverAppareil(compte), 5000);
    const garderCompte = setInterval(() => void envoyer(), ENVOI_MS);
    const cache = () => {
      if (document.hidden) {
        p.sauverAppareil(compte);
        void envoyer();
      } else p.absence();
    };
    document.addEventListener("visibilitychange", cache);
    const quitter = () => p.sauverAppareil(compte);
    addEventListener("pagehide", quitter);
    if (new URLSearchParams(location.search).has("test")) Object.assign(window, { __tour: { partie: p, scene: sc } });
    return () => {
      cancelAnimationFrame(image);
      clearInterval(garderAppareil);
      clearInterval(garderCompte);
      document.removeEventListener("visibilitychange", cache);
      removeEventListener("pagehide", quitter);
      suivre?.disconnect();
      finEcoute();
      p.sauverAppareil(compte);
      void envoyer();
      // Le contexte 3D n'est pas rendu : React peut remonter l'écran juste après (mode développement).
    };
    // La partie s'ouvre une seule fois, avec ce que la page a chargé.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* ---------- Toucher la scène ---------- */
  const toucher = (x: number, y: number) => {
    const sc = scene.current;
    if (!sc) return;
    if (sc.toucher(x, y) === "filon") {
      const b = vOr.current;
      if (b && !b.classList.contains("tg-bump")) {
        b.classList.add("tg-bump");
        setTimeout(() => b.classList.remove("tg-bump"), 220);
      }
    }
  };

  /* ---------- Recruter : un appui, ou appui long pour une rafale ---------- */
  const rafale = useRef<{ k: number; n: number; t: ReturnType<typeof setTimeout> } | null>(null);
  const finRafale = () => {
    if (rafale.current) clearTimeout(rafale.current.t);
    rafale.current = null;
  };
  useEffect(() => {
    const haut = () => {
      const r = rafale.current;
      finRafale();
      if (r && !r.n) partie.current?.acheter(r.k);
    };
    addEventListener("pointerup", haut);
    addEventListener("pointercancel", finRafale);
    return () => {
      removeEventListener("pointerup", haut);
      removeEventListener("pointercancel", finRafale);
    };
  }, []);
  const appuyer = (k: number) => {
    finRafale();
    const r = { k, n: 0, t: 0 as unknown as ReturnType<typeof setTimeout> };
    const tic = (d: number) => {
      if (rafale.current !== r) return;
      if (partie.current?.acheter(k)) r.n++;
      r.t = setTimeout(() => tic(Math.max(45, d * 0.85)), d);
    };
    r.t = setTimeout(() => tic(160), 420);
    rafale.current = r;
  };

  const p = partie.current;
  const e = p?.e;

  // Les dires du Roi qui dépendent de l'état (une fois chacun).
  const dispo = e ? ameliorationsDispo(e) : [];
  const trone = !!e && troneOuvert(e);
  const aDesAmeliorations = dispo.length > 0;
  useEffect(() => {
    if (aDesAmeliorations) direUneFois("up", "Une amélioration ! Elle double ce que rapporte ton toucher ou le travail de tes gobelins.");
  }, [aDesAmeliorations]);
  useEffect(() => {
    if (trone) direUneFois("troneVu", "Un milliard ! Ma tour est trop petite. Viens au trône, en haut à gauche.");
  }, [trone]);

  const ouvrirClassement = () => {
    setVue("classement");
    void envoyer(true);
  };

  const gagnables = e ? aGagner(e) : 0;
  const moi = classement.lignes.find((l) => l.toi) ?? classement.moi;

  return (
    <div className="tg-jeu" data-pret={etat !== "charge" || undefined}>
      <header className="tg-haut">
        <div className="tg-coin tg-gauche">
          <Link href="/jeux" className="rond tg-rond" aria-label="Retour aux jeux">
            <Icone nom="gauche" />
          </Link>
          {trone && (
            <button type="button" className={`tg-trone${gagnables ? " tg-pret" : ""}`} aria-label="Le trône : tour neuve et décrets" aria-haspopup="dialog" data-son="toucher" onClick={() => setVue("trone")}>
              <Couronne />
              {gagnables > 0 && <i>+{gagnables}</i>}
            </button>
          )}
        </div>
        <span className="tg-total">
          <span className="tg-piece tg-grande" aria-hidden="true" />
          <b ref={vOr} aria-live="off">
            0
          </b>
        </span>
        <span ref={vNom} className="tg-unite" />
        <span className="tg-stats">
          <span ref={vPs} className="tg-pilule">
            0 par seconde
          </span>
          {p && (
            <span className="tg-pilule tg-clic" title="Ce que rapporte un toucher sur le filon">
              <Doigt petit />+{court(p.valeurClic())} par toucher
            </span>
          )}
          <button type="button" className="tg-pilule tg-voir-classement" aria-label={moi ? `Classement : ${rang(moi.rang)}` : "Classement"} aria-haspopup="dialog" data-son="toucher" onClick={ouvrirClassement}>
            <Icone nom="trophee" />
            {moi && rang(moi.rang)}
          </button>
        </span>
        {p?.enFrenesie && <span className="tg-fren">Frénésie ×7 · {Math.ceil(p.frenesie)} s</span>}
        <div className="tg-coin tg-droite">
          <button type="button" className="rond tg-rond j-bouton-aide" aria-label="Comment jouer" aria-haspopup="dialog" data-son="toucher" onClick={() => setVue("aide")}>
            <span aria-hidden="true">?</span>
          </button>
          <BoutonReglages className="rond tg-rond" />
        </div>
      </header>

      <section ref={zone} className="tg-scene" aria-label="Le filon du Roi gobelin">
        <canvas
          ref={cv}
          role="button"
          tabIndex={0}
          aria-label="Le filon : touche pour piocher de l'or"
          onPointerDown={(ev) => {
            const r = ev.currentTarget.getBoundingClientRect();
            toucher(ev.clientX - r.left, ev.clientY - r.top);
          }}
          onKeyDown={(ev) => {
            if (ev.key !== " " && ev.key !== "Enter") return;
            ev.preventDefault();
            const c = scene.current?.centreFilon();
            if (c) toucher(c.x, c.y);
          }}
        />
        {etat === "charge" && <p className="tg-chargement">Les gobelins se préparent…</p>}
        {etat === "panne" && (
          <div className="tg-sans-3d">
            <button
              type="button"
              className="tg-batir"
              onClick={() => {
                partie.current?.toucher();
                jouerSon("clic");
                setTic((n) => n + 1);
              }}
            >
              Piocher
            </button>
            <p>Cet appareil ne sait pas dessiner la mine en 3D.</p>
          </div>
        )}
        <div className={`tg-roi${bulle ? " tg-vu" : ""}`} aria-live="polite">
          <img src={teteFigurine("gobelin")} alt="Le Roi gobelin" width={42} height={42} />
          <p>{bulle?.texte}</p>
        </div>
      </section>

      <section className="tg-panneau" onScroll={finRafale}>
        {e && <Ameliorations e={e} dispo={dispo} icones={icones.current} surAcheter={(u) => p?.acheterAmelioration(u.id)} surManque={(u) => annoncer(u.nom, `${u.eff} · il manque ${nombre(u.cout - e.or)} or`)} />}
        <h2 className="tg-ruban">
          <span>Recruter</span>
        </h2>
        {e && <Boutique e={e} icones={icones.current} surAppui={appuyer} surClavier={(k) => p?.acheter(k)} />}
        {!compte && (
          <p className="tg-sans-compte">
            Ta partie reste sur cet appareil. <LienEntree vers="/connexion">Connecte-toi</LienEntree> pour la retrouver partout et entrer au classement.
          </p>
        )}
      </section>

      <div className={`tg-toast${toast ? " tg-vu" : ""}`} role="status">
        {toast && (
          <>
            {toast.titre}
            {toast.sous && <small>{toast.sous}</small>}
          </>
        )}
      </div>
      {flash > 0 && <div key={flash} className="tg-flash" aria-hidden="true" />}

      <FeuilleAide ouverte={vue === "aide"} surFermer={() => setVue(null)} className="tg-feuille">
        <FicheJeu fiche={FICHES.tour} />
      </FeuilleAide>
      <FeuilleAide ouverte={vue === "classement"} surFermer={() => setVue(null)} titre="Classement" className="tg-feuille">
        <Classement c={classement} />
      </FeuilleAide>
      <FeuilleAide ouverte={vue === "trone" && !!e} surFermer={() => setVue(null)} titre="Le trône" className="tg-feuille tg-feuille-trone">
        {e && p && <Trone e={e} surBatir={() => p.batir()} surDecret={(id) => p.acheterDecret(id)} />}
      </FeuilleAide>
    </div>
  );
}

/* ---------- Les améliorations : ton toucher, tes gobelins ---------- */

function Ameliorations({ e, dispo, icones, surAcheter, surManque }: { e: Etat; dispo: Amelioration[]; icones: Image3d[]; surAcheter: (u: Amelioration) => void; surManque: (u: Amelioration) => void }) {
  // Quand la rangée dépasse, une flèche à droite dit qu'il y a une suite et y mène.
  const rangee = useRef<HTMLDivElement>(null);
  const [suite, setSuite] = useState(false);
  const mesurer = useCallback(() => {
    const r = rangee.current;
    if (r) setSuite(r.scrollLeft + r.clientWidth < r.scrollWidth - 8);
  }, []);
  const nombreDispo = dispo.length;
  useEffect(() => {
    if (!rangee.current) return;
    const regard = new ResizeObserver(mesurer);
    regard.observe(rangee.current);
    for (const g of rangee.current.children) regard.observe(g);
    return () => regard.disconnect();
  }, [nombreDispo, mesurer]);
  if (!nombreDispo) return null;
  const toucher = dispo.filter((u) => u.k === undefined);
  const gobelins = dispo.filter((u) => u.k !== undefined);
  const carte = (u: Amelioration) => {
    const g = gainAmelioration(e, u);
    // L'espace des milliers et celle du « k » ne se coupent pas en fin de ligne.
    const valeur = `+${court(g.valeur)}`.replaceAll(" ", "\u00a0");
    const gain = g.par === "s" ? `${valeur}/s` : `${valeur} par toucher`;
    const ok = e.or >= u.cout;
    return (
      <button
        key={u.id}
        type="button"
        className={`tg-up${ok ? " tg-ok" : ""}`}
        aria-label={`${u.nom}, ${gain}, ${court(u.cout)} or`}
        data-son="toucher"
        onClick={() => (ok ? surAcheter(u) : surManque(u))}
      >
        <span className="tg-med">
          {u.k !== undefined ? <Buste im={icones[u.k]} taille={54} /> : <Doigt or={u.pct} />}
          <i className="tg-ruban-med">{u.pct ? "+1 %" : "×2"}</i>
        </span>
        <b>{u.nom}</b>
        <em className="tg-gain">{gain}</em>
        <small>
          <span className="tg-piece" aria-hidden="true" />
          {court(u.cout)}
        </small>
      </button>
    );
  };
  return (
    <div className="tg-amelio">
      <h2 className="tg-ruban">
        <span>Améliorations</span>
      </h2>
      <div ref={rangee} className="tg-groupes" onScroll={mesurer}>
        {toucher.length > 0 && (
          <div className="tg-groupe">
            <h3>Ton toucher</h3>
            <div className="tg-ligne">{toucher.map(carte)}</div>
          </div>
        )}
        {gobelins.length > 0 && (
          <div className="tg-groupe">
            <h3>Tes gobelins</h3>
            <div className="tg-ligne">{gobelins.map(carte)}</div>
          </div>
        )}
      </div>
      {suite && (
        <button type="button" className="tg-suite" aria-label="Voir les autres améliorations" data-son="toucher" onClick={() => rangee.current?.scrollBy({ left: rangee.current.clientWidth * 0.8, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })}>
          <Icone nom="droite" />
        </button>
      )}
    </div>
  );
}

/* ---------- La boutique : les métiers se dévoilent un par un ---------- */

function Boutique({ e, icones, surAppui, surClavier }: { e: Etat; icones: Image3d[]; surAppui: (k: number) => void; surClavier: (k: number) => void }) {
  const vus = dejaVus(e);
  const ouverts = METIERS.filter((m) => m.tour <= e.tours).length;
  const montres = Math.min(ouverts, vus + 1);
  return (
    <div className="tg-liste">
      {METIERS.slice(0, montres).map((m, k) => {
        const mystere = k >= vus;
        const p = prix(e, k);
        const ok = !mystere && e.or >= p;
        const chacun = m.prod * multMetier(e, k) * multCour(e);
        return (
          <button
            key={m.id}
            type="button"
            className={`tg-bat${ok ? " tg-ok" : ""}${mystere ? " tg-mystere" : ""}`}
            aria-disabled={mystere || undefined}
            aria-label={mystere ? "Métier pas encore dévoilé" : `${m.nom}, ${net(p)} or${e.b[k] ? `, ${e.b[k]} déjà` : ""}`}
            onPointerDown={() => !mystere && surAppui(k)}
            onClick={(ev) => {
              // Le clavier (Entrée, Espace) ; le doigt et la souris passent par l'appui.
              if (ev.detail === 0 && !mystere) surClavier(k);
            }}
          >
            <span className="tg-ic">
              <Buste im={icones[k]} taille={60} />
            </span>
            <span className="tg-nom">
              <b>{mystere ? "???" : m.nom}</b>
              <small>
                {mystere ? (
                  "Pas encore"
                ) : (
                  <>
                    {m.quoi} <span className="tg-bloc">+{nombre(chacun)}/s</span>
                    {e.b[k] ? " chacun" : ""}
                  </>
                )}
              </small>
              <span className="tg-prix">
                <span className="tg-piece" aria-hidden="true" />
                {net(p)}
              </span>
            </span>
            <span className="tg-n">{e.b[k] || ""}</span>
            {!ok && !mystere && <i className="tg-jauge" style={{ width: `${Math.min(100, (e.or / p) * 100)}%` }} />}
          </button>
        );
      })}
    </div>
  );
}

/* ---------- Le classement ---------- */

function Classement({ c }: { c: ClassementTour }) {
  const lignes = c.moi && !c.lignes.some((l) => l.toi) ? [...c.lignes, c.moi] : c.lignes;
  if (!lignes.length) return <p className="tg-vide">Personne encore. À toi.</p>;
  return (
    <ol className="tg-classement">
      {lignes.map((l) => (
        <li key={`${l.rang}-${l.nom}`} data-toi={l.toi || undefined}>
          <span className="tg-r">{l.rang}</span>
          <img src={teteJoueur(l.figurine)} alt="" width={36} height={36} />
          <span className="tg-qui">{l.nom}</span>
          <span className="tg-score">
            <span>
              <Couronne />
              {l.couronnes}
            </span>
            <small>{court(l.vie)} or</small>
          </span>
        </li>
      ))}
    </ol>
  );
}

/* ---------- Le trône : la tour neuve et les décrets ---------- */

function Trone({ e, surBatir, surDecret }: { e: Etat; surBatir: () => void; surDecret: (id: string) => void }) {
  const [sur, setSur] = useState(false);
  useEffect(() => {
    if (!sur) return;
    const t = setTimeout(() => setSur(false), 3000);
    return () => clearTimeout(t);
  }, [sur]);
  const g = aGagner(e);
  const c = e.couronnes;
  const prochaine = prochaineCouronne(e);
  const reste = couronnesADepenser(e);
  const rangs = [...new Set(DECRETS.map((d) => d.rang))].sort((x, y) => x - y);
  return (
    <div className="tg-trone-contenu">
      <p className="tg-sous">{e.tours ? `${e.tours + 1}e tour` : "Ta première tour"}</p>
      <DessinTour e={e} gagnables={g} />
      <p className="tg-cour">
        <Couronne />
        <b>{c}</b> {c > 1 ? "couronnes" : "couronne"} <span>+{c * (a(e, "d8") ? 2 : 1)} % de production</span>
      </p>
      <section className="tg-neuve">
        <div className="tg-gain-neuve">
          <small>Bâtir une tour neuve</small>
          <b>{g ? `+${pluriel(g, "couronne")}` : "Pas encore"}</b>
        </div>
        <div className="tg-jauge-neuve">
          <i style={{ width: `${prochaine.part * 100}%` }} />
        </div>
        <p className="tg-petit">Prochaine couronne : encore {net(prochaine.reste)} or</p>
        <p className="tg-regle">Tu repars de zéro : or, gobelins, améliorations. Tu gardes tes couronnes et tes décrets.</p>
        <button
          type="button"
          className={`tg-batir${sur ? " tg-sur" : ""}`}
          disabled={g < 1}
          onClick={() => {
            if (!sur) return setSur(true);
            setSur(false);
            surBatir();
          }}
        >
          {sur ? "Sûr ? Touche encore pour bâtir" : "Bâtir la tour neuve"}
        </button>
      </section>
      <h2 className="tg-ruban">
        <span>Décrets du Roi</span>
      </h2>
      <p className="tg-dispo">
        <Couronne />
        {reste} à dépenser
      </p>
      <div className="tg-arbre">
        {rangs.map((r) => (
          <div key={r} className="tg-rang-arbre">
            {DECRETS.filter((d) => d.rang === r).map((d) => {
              const pris = a(e, d.id);
              const ouvert = d.req.every((x) => a(e, x));
              const ok = !pris && ouvert && reste >= d.cout;
              return (
                <button
                  key={d.id}
                  type="button"
                  className={`tg-dec${pris ? " tg-pris" : ""}${!ouvert && !pris ? " tg-ferme" : ""}${ok ? " tg-ok" : ""}`}
                  aria-disabled={!ok || undefined}
                  aria-label={`${d.nom} : ${d.eff}, ${pluriel(d.cout, "couronne")}${pris ? ", déjà pris" : ""}`}
                  onClick={() => ok && surDecret(d.id)}
                >
                  <span className="tg-med">
                    {ICONES_DECRETS[d.id] ?? <Couronne />}
                    <i className="tg-ruban-med">{d.cout}</i>
                  </span>
                  <b>{d.nom}</b>
                  <small>{d.eff}</small>
                </button>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

/** La tour dessinée : un étage par métier recruté, et la tour neuve en pointillés à côté. */
function DessinTour({ e, gagnables }: { e: Etat; gagnables: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const cle = e.b.join() + "|" + gagnables + "|" + couronnesTotales(e.vie);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const r = c.getBoundingClientRect();
    const d = Math.min(2, devicePixelRatio || 1);
    c.width = r.width * d;
    c.height = r.height * d;
    const x = c.getContext("2d");
    if (!x) return;
    x.scale(d, d);
    const w = r.width, h = r.height;
    const et = METIERS.map((_, k) => k).filter((k) => e.b[k] > 0);
    const n = Math.max(1, et.length), n1 = n + 2, pas = Math.min(24, (h - 50) / (n1 + 2.2)), lw = Math.min(110, w * 0.32), cx0 = w * 0.36, sol = h - 14;
    x.fillStyle = "#6b4a2a";
    x.fillRect(0, sol, w, 3);
    x.fillStyle = "#7d6a55";
    x.fillRect(cx0 - lw / 2 - 6, sol - pas * 0.8, lw + 12, pas * 0.8);
    et.forEach((k, i) => {
      const y = sol - pas * 0.8 - (i + 1) * pas;
      const t = METIERS[k].tenue.map((v) => Math.round(Math.min(1, v * 1.6 + 0.1) * 255));
      x.fillStyle = `rgb(${t})`;
      x.fillRect(cx0 - lw / 2, y, lw, pas - 2);
      x.fillStyle = "rgba(0,0,0,.25)";
      x.fillRect(cx0 - lw / 2, y + pas - 5, lw, 3);
      x.fillStyle = "#2a1a0c";
      x.fillRect(cx0 - lw * 0.36, y + pas * 0.25, pas * 0.4, pas * 0.45);
      x.fillRect(cx0 + lw * 0.36 - pas * 0.4, y + pas * 0.25, pas * 0.4, pas * 0.45);
      x.fillStyle = "#fff";
      x.font = `600 ${Math.min(12, pas * 0.5)}px Geologica,sans-serif`;
      x.textAlign = "center";
      x.fillText(String(e.b[k]), cx0, y + pas * 0.62);
    });
    const yt = sol - pas * 0.8 - et.length * pas;
    x.fillStyle = "#8e2f1c";
    x.beginPath();
    x.moveTo(cx0 - lw / 2 - 10, yt);
    x.lineTo(cx0, yt - pas * 1.6);
    x.lineTo(cx0 + lw / 2 + 10, yt);
    x.fill();
    x.strokeStyle = "#3a2412";
    x.lineWidth = 2;
    x.beginPath();
    x.moveTo(cx0, yt - pas * 1.6);
    x.lineTo(cx0, yt - pas * 2.5);
    x.stroke();
    x.fillStyle = "#f2b632";
    x.beginPath();
    x.moveTo(cx0, yt - pas * 2.5);
    x.lineTo(cx0 + 16, yt - pas * 2.2);
    x.lineTo(cx0, yt - pas * 1.9);
    x.fill();
    const cx1 = w * 0.76, lw1 = lw * 0.8;
    x.setLineDash([5, 4]);
    x.strokeStyle = gagnables ? "#d89a1c" : "rgba(140,110,70,.5)";
    x.lineWidth = 2;
    x.strokeRect(cx1 - lw1 / 2, sol - n1 * pas, lw1, n1 * pas);
    x.beginPath();
    x.moveTo(cx1 - lw1 / 2 - 8, sol - n1 * pas);
    x.lineTo(cx1, sol - n1 * pas - pas * 1.6);
    x.lineTo(cx1 + lw1 / 2 + 8, sol - n1 * pas);
    x.stroke();
    x.setLineDash([]);
    x.fillStyle = gagnables ? "#a8730c" : "rgba(140,110,70,.7)";
    x.font = "600 11px Geologica,sans-serif";
    x.textAlign = "center";
    x.fillText("Tour neuve", cx1, sol - n1 * pas - pas * 2);
    // Redessinée quand la tour change (cle), pas à chaque or gagné.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cle]);
  return <canvas ref={ref} className="tg-tour" aria-label="Ta tour : un étage par métier recruté. À droite, la tour neuve." />;
}
