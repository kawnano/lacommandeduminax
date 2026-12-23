"use client";

import { Children, useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { PartieEnCours } from "@/lib/presence";
import { CartePartie } from "./CartePartie";
import { ranger, type Fiche } from "./parties";
import { useParties } from "./useParties";

/** Le temps passé sur chaque affiche avant la suivante. */
const PAUSE_AFFICHE = 3200;
/** Et sur une partie qu'on peut rejoindre : le temps de voir qui joue. */
const PAUSE_PARTIE = 6000;
/** Une partie s'ouvre pendant qu'on regarde : son affiche tombe à droite, puis le carrousel tourne vers elle. */
const VERS_LA_NEUVE = 1400;
/** Après un geste (doigt, souris, clavier), le carrousel attend avant de repartir seul. */
const REPRISE = 4000;
/** Le doigt doit glisser de tant de pixels avant que le carrousel le suive (en dessous : un simple toucher). */
const SEUIL_GLISSE = 8;
/** L'écart entre le centre de l'affiche du milieu et celui d'une voisine, en largeur d'affiche. Sur ordinateur, `--pas` les rapproche (navigation.css). */
const PAS = 0.72;

/** Le décalage d'une affiche par rapport au milieu, sur le cercle : entre -n/2 et n/2, jamais de « retour au début ». */
function decalage(i: number, pos: number, n: number) {
  const d = (((i - pos) % n) + n) % n;
  return d > n / 2 ? d - n : d;
}

/**
 * La place d'une affiche selon son décalage : au milieu, en grand et nette ; à gauche et à droite, plus petite, tournée vers le milieu,
 * floue et derrière ; au-delà, cachée derrière ses voisines (jamais hors de l'écran). Sur un grand écran, une deuxième voisine se montre
 * de chaque côté : `--vus` et `--loin` (grands-ecrans.css), et `data-deuxieme` ci-dessous.
 */
function place(o: number): CSSProperties {
  const a = Math.abs(o);
  const proche = Math.min(a, 1);
  const cote = Math.max(-1, Math.min(1, o));
  const suite = Math.max(-1, Math.min(1, o - cote));
  return {
    transform: `translateX(calc(${cote * 100}% * var(--pas, ${PAS}) + ${suite * 100}% * var(--loin, 0))) rotateY(${-cote * 16}deg) scale(${1 - 0.2 * proche - 0.12 * Math.max(0, Math.min(a, 2) - 1)})`,
    filter: a < 0.02 ? undefined : `blur(${(proche * 3 + Math.max(0, a - 1) * 2).toFixed(2)}px) brightness(${(1 - 0.18 * proche).toFixed(3)})`,
    opacity: `clamp(0, var(--vus, 2) - ${a}, 1)`,
    zIndex: 10 - Math.round(a * 3),
    visibility: a >= 3 ? "hidden" : undefined,
    // Son image ne se télécharge qu'à l'approche : à l'arrivée, l'accueil ne demande que les affiches proches du milieu.
    contentVisibility: a >= 3 ? "hidden" : undefined,
  };
}

/**
 * Le carrousel des affiches de l'accueil (le PO, 21/12) : les jeux tournent en cercle, sans fin et sans retour au début. Un seul jeu
 * au milieu, en avant ; ses voisins de gauche et de droite derrière, flous. Il avance seul d'une affiche toutes les 3,2 s et s'arrête
 * dès qu'on le touche, le survole ou y entre au clavier. On le fait tourner du doigt (glisser), avec les flèches, ou en touchant une
 * voisine. Il ne bouge pas seul avec « mouvements réduits », hors de l'écran ou quand l'onglet est caché.
 * `membre` : les parties en cours de ses amis passent devant, tenues à jour (docs/design/parties-en-cours/README.md).
 */
export function Carrousel({ membre, children }: { membre?: { parties: PartieEnCours[]; figurine: string } | null; children: ReactNode }) {
  return membre ? (
    <AvecParties parties={membre.parties} figurine={membre.figurine}>
      {children}
    </AvecParties>
  ) : (
    <Cercle fiches={AUCUNE} moi="">
      {children}
    </Cercle>
  );
}

const AUCUNE: Fiche[] = [];
function AvecParties({ parties, figurine, children }: { parties: PartieEnCours[]; figurine: string; children: ReactNode }) {
  return (
    <Cercle fiches={useParties(parties)} moi={figurine}>
      {children}
    </Cercle>
  );
}

function Cercle({ fiches, moi, children }: { fiches: Fiche[]; moi: string; children: ReactNode }) {
  const jeux = Children.toArray(children);
  /** Les affiches dans l'ordre du cercle : le code d'une partie, ou « jeu-0 », « jeu-1 »… À l'arrivée, les parties passent devant. */
  const [cles, setCles] = useState(() => [...fiches.map((f) => f.code), ...jeux.map((_, i) => `jeu-${i}`)]);
  const [neuve, setNeuve] = useState<string | null>(null);
  const n = cles.length;
  const liste = useRef<HTMLUListElement>(null);
  /** La position sur le cercle : un nombre qui ne fait que monter ou descendre (le jeu du milieu = pos modulo n). */
  const [pos, setPos] = useState(0);
  const [glisse, setGlisse] = useState(false);
  const milieu = ((Math.round(pos) % n) + n) % n;
  const partieAuMilieu = !cles[milieu].startsWith("jeu-");

  // Une partie s'ouvre ou se ferme : l'affiche du milieu ne bouge pas. Rien ne change sous le doigt.
  if (!glisse) {
    const suite = ranger(cles, milieu, fiches, (i) => Math.abs(decalage(i, pos, n)) >= 3);
    if (suite.length !== cles.length || suite.some((c, i) => c !== cles[i])) {
      const ajoutee = suite.find((c) => !cles.includes(c));
      setCles(suite);
      setPos(suite.indexOf(cles[milieu]));
      if (ajoutee) setNeuve(ajoutee);
    }
  }

  const pause = useRef({ geste: false, survol: false, reprise: undefined as ReturnType<typeof setTimeout> | undefined });

  /** Un geste arrête le carrousel ; il repart seul après un moment, sauf tant que la souris ou le focus est dessus. */
  const toucher = useCallback(() => {
    const p = pause.current;
    p.geste = true;
    clearTimeout(p.reprise);
    p.reprise = setTimeout(() => (p.geste = false), REPRISE);
  }, []);

  const aller = useCallback(
    (sens: number) => {
      toucher();
      setPos((p) => Math.round(p) + sens);
    },
    [toucher],
  );

  // L'avance automatique.
  useEffect(() => {
    const ul = liste.current;
    if (!ul || n < 2) return;
    const reduit = matchMedia("(prefers-reduced-motion: reduce)");
    let visible = true;
    const vu = new IntersectionObserver(([e]) => (visible = e.isIntersecting), { threshold: 0.5 });
    vu.observe(ul);
    const minuteur = setInterval(() => {
      const p = pause.current;
      if (p.geste || p.survol || !visible || document.hidden || reduit.matches) return;
      setPos((x) => Math.round(x) + 1);
    }, partieAuMilieu ? PAUSE_PARTIE : PAUSE_AFFICHE);
    return () => {
      clearInterval(minuteur);
      vu.disconnect();
    };
  }, [n, milieu, partieAuMilieu]);
  useEffect(() => {
    const p = pause.current;
    return () => clearTimeout(p.reprise);
  }, []);

  // Vers la partie qui vient de s'ouvrir, sauf si on touche le carrousel ou si les mouvements sont réduits.
  useEffect(() => {
    if (!neuve) return;
    const t = setTimeout(() => {
      setNeuve(null);
      const p = pause.current;
      if (!p.geste && !p.survol && !matchMedia("(prefers-reduced-motion: reduce)").matches) setPos((x) => Math.round(x) + 1);
    }, VERS_LA_NEUVE);
    return () => clearTimeout(t);
  }, [neuve]);

  // Le doigt (ou la souris) fait tourner le cercle : l'affiche suit, puis se pose sur la plus proche.
  const glisser = useRef<{ x: number; depart: number; largeur: number; id: number; parti: boolean; bloque: boolean } | null>(null);
  /** Le moment où le dernier glissé s'est terminé : le « clic » qui le suit n'ouvre rien. */
  const finGlisse = useRef(-1e9);
  const vientDeGlisser = () => performance.now() - finGlisse.current < 350;
  function surAppui(e: React.PointerEvent<HTMLUListElement>) {
    if (e.button !== 0 || n < 2) return;
    const largeur = (liste.current?.querySelector("li")?.offsetWidth ?? 200) * PAS;
    glisser.current = { x: e.clientX, depart: pos, largeur, id: e.pointerId, parti: false, bloque: false };
    pause.current.survol = true;
    toucher();
  }
  function surMouvement(e: React.PointerEvent<HTMLUListElement>) {
    const g = glisser.current;
    if (!g || g.id !== e.pointerId) return;
    const dx = e.clientX - g.x;
    if (!g.parti) {
      if (Math.abs(dx) < SEUIL_GLISSE) return;
      g.parti = true;
      setGlisse(true);
      liste.current?.setPointerCapture(e.pointerId);
    }
    setPos(g.depart - dx / g.largeur);
  }
  function surRelache(e: React.PointerEvent<HTMLUListElement>) {
    const g = glisser.current;
    if (!g || g.id !== e.pointerId) return;
    glisser.current = null;
    if (e.pointerType !== "mouse") pause.current.survol = false;
    toucher();
    if (!g.parti) return;
    finGlisse.current = performance.now();
    setGlisse(false);
    const dx = e.clientX - g.x;
    // Un petit coup de doigt suffit à passer au suivant ; un grand geste fait tourner de plusieurs affiches.
    const brut = g.depart - dx / g.largeur;
    setPos(Math.abs(dx) < g.largeur / 2 && Math.abs(dx) > 24 ? g.depart - Math.sign(dx) : Math.round(brut));
  }

  return (
    <ul
      ref={liste}
      className="carrousel-jeux"
      data-glisse={glisse || undefined}
      onPointerDown={surAppui}
      onPointerMove={surMouvement}
      onPointerUp={surRelache}
      onPointerCancel={surRelache}
      onClickCapture={(e) => {
        if (!vientDeGlisser()) return;
        e.preventDefault();
        e.stopPropagation();
      }}
      onDragStart={(e) => e.preventDefault()}
      onPointerEnter={(e) => e.pointerType === "mouse" && (pause.current.survol = true)}
      onPointerLeave={(e) => {
        if (e.pointerType !== "mouse") return;
        pause.current.survol = false;
        toucher();
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          e.preventDefault();
          aller(e.key === "ArrowLeft" ? -1 : 1);
        }
      }}
      onFocus={() => (pause.current.survol = true)}
      onBlur={() => {
        pause.current.survol = false;
        toucher();
      }}
    >
      {cles.map((cle, i) => {
        const fiche = fiches.find((f) => f.code === cle);
        const o = decalage(i, pos, n);
        const centre = Math.abs(o) < 0.5;
        return (
          <li
            key={cle}
            style={place(o)}
            data-neuve={cle === neuve || undefined}
            data-centre={centre || undefined}
            data-deuxieme={(Math.abs(o) >= 2 && Math.abs(o) < 3) || undefined}
            // Une voisine touchée vient au milieu (elle ne s'ouvre pas) ; le focus clavier fait de même.
            onClickCapture={(e) => {
              if (centre) return;
              e.preventDefault();
              e.stopPropagation();
              aller(Math.round(o));
            }}
            // Au clavier seulement : un appui de souris donne aussi le focus, mais c'est le clic qui décide.
            onFocus={(e) => !centre && (e.target as HTMLElement).matches(":focus-visible") && setPos((p) => Math.round(p) + Math.round(o))}
          >
            {fiche ? <CartePartie partie={fiche} moi={moi} taille="petite" /> : jeux[Number(cle.slice(4))]}
          </li>
        );
      })}
    </ul>
  );
}
