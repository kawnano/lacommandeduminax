"use client";

/* eslint-disable @next/next/no-img-element -- portraits déjà à la bonne taille */
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { FIGURINE_BASE, lirePerso, portraitFigurine, portraitNet } from "@/lib/figurines";
import { estAGagner, estDebloque, estVisible, joursDeFetes, OBJECTIFS, type Compteurs } from "@/lib/lucarne/objectifs";
import { Gestes, type Commande } from "@/components/jeux/aide";
import { actionAppuyee, ecrireTouche, useTouches, type TableTouches } from "@/components/jeux/touches";
import { FicheJeu } from "@/components/jeux/fiche";
import { Nom, teinte } from "@/components/jeux/marque";
import { FICHES } from "@/components/jeux/fiches";
import { FIGURINES, PAR_ID, type IdFigurine } from "@/lib/lucarne/regles";
import { toileRendue } from "@/components/jeux/toile-rendue";
import { habitDeSaison } from "@/components/site/periode";
import { demarrerMoteur, type GesteDemo, type GesteIndice, type Moteur, type Tableau, type Touche } from "./moteur";
import type { Match } from "@/lib/lucarne/regles";

/** Le portrait d'une figurine de La lucarne (habit de saison compris). */
export const portrait = (id: string) => portraitFigurine(id, 128, habitDeSaison());
/** Le même, à étaler sur un `<img>` : net sur les écrans fins. */
export const net = (id: string) => portraitNet(id, 128, habitDeSaison());

/** Le portrait d'un joueur du classement ou d'un salon : figurine de l'atelier, de la bande, ou la base. */
export function teteJoueur(f: string | null): string {
  if (!f) return portraitFigurine(FIGURINE_BASE, 128);
  return lirePerso(f) ? portraitFigurine(f, 128) : portrait(f);
}

const suivreToucher = (rappel: () => void) => {
  const m = matchMedia("(pointer: coarse)");
  m.addEventListener("change", rappel);
  return () => m.removeEventListener("change", rappel);
};
/** Vrai au téléphone et à la tablette : les boutons du match apparaissent. */
export const useTactile = () => useSyncExternalStore(suivreToucher, () => matchMedia("(pointer: coarse)").matches, () => false);

/** Le moteur, démarré une fois avec ses trois toiles ; il prévient quand le tableau change et quand le match finit. */
export function useScene(tactile: boolean, surFin: (m: Match) => void, rappels: { surDemo?: (g: GesteDemo) => void; surIndice?: (g: GesteIndice) => void } = {}) {
  const racine = useRef<HTMLDivElement>(null);
  const fond = useRef<HTMLCanvasElement>(null);
  const gl = useRef<HTMLCanvasElement>(null);
  const devant = useRef<HTMLCanvasElement>(null);
  const moteur = useRef<Moteur | null>(null);
  const [etat, setEtat] = useState<"chargement" | "pret" | "echec">("chargement");
  /** Une page retrouvée a besoin d'une toile 3D neuve (../jeux/toile-rendue.ts). */
  const [neuve, setNeuve] = useState(0);
  const [tableau, setTableau] = useState<Tableau | null>(null);
  const tactileRef = useRef(tactile);
  const finRef = useRef(surFin);
  const rappelsRef = useRef(rappels);
  useEffect(() => {
    tactileRef.current = tactile;
    finRef.current = surFin;
    rappelsRef.current = rappels;
  });

  useEffect(() => {
    if (toileRendue(gl.current!)) return setNeuve((n) => n + 1);
    const m = demarrerMoteur({
      toiles: { fond: fond.current!, gl: gl.current!, devant: devant.current! },
      racine: racine.current!,
      tactile: () => tactileRef.current,
      surPret: () => setEtat("pret"),
      surEchec: () => setEtat("echec"),
      surTableau: setTableau,
      surFin: (x) => finRef.current(x),
      surDemo: (g) => rappelsRef.current.surDemo?.(g),
      surIndice: (g) => rappelsRef.current.surIndice?.(g),
    });
    if (!m) {
      setEtat("echec");
      return;
    }
    moteur.current = m;
    const observateur = new ResizeObserver(() => m.mesurer());
    observateur.observe(racine.current!);
    return () => {
      observateur.disconnect();
      m.arreter();
      moteur.current = null;
      // Next garde la page quittée, cachée : si on y revient, la scène se recharge.
      setEtat("chargement");
    };
  }, [neuve]);

  useEffect(() => {
    moteur.current?.mesurer();
  }, [tactile]);

  const toiles = (
    <>
      <canvas ref={fond} className="lu-toile" aria-hidden="true" />
      <canvas key={neuve} ref={gl} className="lu-toile" aria-hidden="true" />
      <canvas ref={devant} className="lu-toile" aria-hidden="true" />
    </>
  );
  return { racine, moteur, etat, tableau, toiles };
}

/** Le clavier pendant le match, avec les touches choisies dans les réglages. `pause` : Échap ou la touche de pause (rien si une feuille est ouverte). */
export function useClavier(actif: boolean, moteur: React.RefObject<Moteur | null>, pause?: () => void) {
  const pauseRef = useRef(pause);
  useEffect(() => {
    pauseRef.current = pause;
  });
  useEffect(() => {
    if (!actif) return;
    // Ce que fait chaque touche tenue, noté à l'appui : au lâcher, on relâche bien la même chose, même si la feuille des réglages s'est ouverte entre-temps.
    const tenues = new Map<string, Touche>();
    const lacher = (code: string) => {
      const t = tenues.get(code);
      if (!t) return false;
      tenues.delete(code);
      // Deux touches pour la même action : elle ne s'arrête qu'une fois les deux relevées.
      if (![...tenues.values()].includes(t)) moteur.current?.appuyer(t, false);
      return true;
    };
    const bas = (e: KeyboardEvent) => {
      if (document.querySelector("dialog[open]")) return;
      const action = actionAppuyee("lucarne", e);
      if (e.key === "Escape" || action === "pause") {
        if (pauseRef.current) {
          e.preventDefault();
          pauseRef.current();
        }
        return;
      }
      if (!action) return;
      e.preventDefault();
      tenues.set(e.code, action as Touche);
      moteur.current?.appuyer(action as Touche, true);
    };
    const haut = (e: KeyboardEvent) => {
      if (lacher(e.code)) e.preventDefault();
    };
    const tout = () => {
      tenues.clear();
      (["g", "d", "saut", "frappe", "pouvoir"] as const).forEach((t) => moteur.current?.appuyer(t, false));
    };
    addEventListener("keydown", bas);
    addEventListener("keyup", haut);
    addEventListener("blur", tout);
    return () => {
      removeEventListener("keydown", bas);
      removeEventListener("keyup", haut);
      removeEventListener("blur", tout);
      tout();
    };
  }, [actif, moteur]);
}

const minutes = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

/** `couleur` : en duel seulement, celle du joueur (contre l'ordinateur, il n'y a qu'un joueur). */
type JoueurHud = { perso: IdFigurine; nom: string; couleur?: number };

/** Le haut du match : les deux joueurs, leur jauge de pouvoir, le score et le temps. */
export function Hud({ tableau, gauche, droite, children }: { tableau: Tableau | null; gauche: JoueurHud; droite: JoueurHud; children?: ReactNode }) {
  const t = tableau ?? { buts: [0, 0], secondes: 60, butEnOr: false, jauges: [0, 0] };
  return (
    <div className="lu-hud">
      {[gauche, droite].map((j, k) => (
        <div key={k} className="lu-joueur" data-cote={k ? "droite" : "gauche"}>
          {j.couleur === undefined ? <img className="lu-portrait" {...net(j.perso)} alt="" /> : <img className="lu-portrait mq-portrait" {...net(j.perso)} alt="" style={teinte(j.couleur)} />}
          <div>
            <div className="lu-nom">{j.couleur === undefined ? j.nom : <Nom couleur={j.couleur}>{j.nom}</Nom>}</div>
            <div className="lu-jauge" data-pleine={t.jauges[k] >= 1}>
              <i style={{ width: `${t.jauges[k] * 100}%` }} />
            </div>
          </div>
        </div>
      ))}
      <div className="lu-tableau" aria-live="polite">
        <div className="lu-score">
          <span className="cache">Score </span>
          {t.buts[0]} - {t.buts[1]}
        </div>
        <div className="lu-temps" data-or={t.butEnOr}>
          {t.butEnOr ? "But en or" : minutes(t.secondes)}
        </div>
      </div>
      {children}
    </div>
  );
}

const ICONES: Record<Touche, ReactNode> = {
  g: <path d="M15 5l-7 7 7 7" />,
  d: <path d="M9 5l7 7-7 7" />,
  saut: <path d="M12 19V5M6 11l6-6 6 6" />,
  frappe: (
    <>
      <path d="M6 4v9l-2 4h9l4-2h3" />
      <circle cx="19" cy="9" r="2.6" />
    </>
  ),
  pouvoir: null,
};
const NOMS: Record<Touche, string> = { g: "Gauche", d: "Droite", saut: "Sauter", frappe: "Frapper", pouvoir: "Pouvoir" };

/** Les boutons du match au toucher : chaque doigt garde sa touche, plusieurs à la fois ; on glisse d'une flèche à l'autre. */
export function Commandes({ moteur, perso, jauge }: { moteur: React.RefObject<Moteur | null>; perso: IdFigurine; jauge: number }) {
  const zone = useRef<HTMLDivElement>(null);
  const doigts = useRef(new Map<number, HTMLElement>());

  useEffect(() => {
    const z = zone.current!;
    const doigtsPris = doigts.current;
    const sous = (x: number, y: number) => (document.elementFromPoint(x, y)?.closest("[data-t]") as HTMLElement | null) ?? null;
    const appuyer = (id: number, el: HTMLElement) => {
      doigtsPris.set(id, el);
      el.dataset.appui = "";
      moteur.current?.appuyer(el.dataset.t as Touche, true);
    };
    const relacher = (id: number) => {
      const el = doigtsPris.get(id);
      if (!el) return;
      delete el.dataset.appui;
      doigtsPris.delete(id);
      moteur.current?.appuyer(el.dataset.t as Touche, false);
    };
    const bas = (e: PointerEvent) => {
      const el = sous(e.clientX, e.clientY);
      if (!el) return;
      e.preventDefault();
      appuyer(e.pointerId, el);
      try {
        z.setPointerCapture(e.pointerId);
      } catch {
        /* rien */
      }
    };
    const bouge = (e: PointerEvent) => {
      const avant = doigtsPris.get(e.pointerId);
      if (!avant) return;
      const el = sous(e.clientX, e.clientY);
      if (!el || el === avant) return;
      const fleche = (x: HTMLElement) => x.dataset.t === "g" || x.dataset.t === "d";
      if (fleche(avant) && fleche(el)) {
        relacher(e.pointerId);
        appuyer(e.pointerId, el);
      }
    };
    const fin = (e: PointerEvent) => relacher(e.pointerId);
    const menu = (e: Event) => e.preventDefault();
    z.addEventListener("pointerdown", bas);
    z.addEventListener("pointermove", bouge);
    for (const ev of ["pointerup", "pointercancel", "lostpointercapture"] as const) z.addEventListener(ev, fin);
    z.addEventListener("contextmenu", menu);
    return () => {
      for (const id of [...doigtsPris.keys()]) relacher(id);
      z.removeEventListener("pointerdown", bas);
      z.removeEventListener("pointermove", bouge);
      for (const ev of ["pointerup", "pointercancel", "lostpointercapture"] as const) z.removeEventListener(ev, fin);
      z.removeEventListener("contextmenu", menu);
    };
  }, [moteur]);

  const bouton = (t: Touche) => (
    <button key={t} type="button" className="lu-touche" data-t={t} aria-label={NOMS[t]} data-son="aucun" tabIndex={-1}>
      {t === "pouvoir" ? (
        <>
          <img {...net(perso)} alt="" />
          <svg viewBox="0 0 36 36" aria-hidden="true">
            <circle cx="18" cy="18" r="15" strokeDasharray="94.2" strokeDashoffset={94.2 * (1 - jauge)} />
          </svg>
        </>
      ) : (
        <svg viewBox="0 0 24 24" aria-hidden="true">
          {ICONES[t]}
        </svg>
      )}
    </button>
  );
  return (
    <div className="lu-commandes" ref={zone}>
      <div className="lu-pave">{(["g", "d"] as const).map(bouton)}</div>
      <div className="lu-pave lu-pave-droit" data-pret={jauge >= 1}>
        {(["pouvoir", "frappe", "saut"] as const).map(bouton)}
      </div>
    </div>
  );
}

/** Les commandes du match pour « Comment jouer » : touches à l'ordinateur, boutons au doigt. */
const commandes = (t: TableTouches): Commande[] => [
  { action: "Bouger", doigt: "cote", touches: [ecrireTouche(t.g[0]), ecrireTouche(t.d[0])] },
  { action: "Sauter", doigt: "haut", touches: [ecrireTouche(t.saut[0])], detail: "une tête" },
  { action: "Frapper", doigt: "toucher", touches: [ecrireTouche(t.frappe[0])] },
  { action: "Pouvoir", doigt: "toucher", touches: [ecrireTouche(t.pouvoir[0])], detail: "jauge pleine" },
  { action: "Pause", touches: [ecrireTouche(t.pause[0])] },
];

/** Le contenu de « Comment jouer » ; `jouer` : le bouton pour lancer depuis la feuille. */
export function CommentJouer({ jouer }: { jouer?: ReactNode }) {
  const touches = useTouches("lucarne");
  return (
    <>
      <FicheJeu fiche={FICHES.lucarne} />
      <Gestes clavierSeulement commandes={commandes(touches)} />
      {jouer}
    </>
  );
}

/** Le nom affiché : un personnage secret pas encore gagné ne dit pas qui il est. */
export const nomVisible = (id: IdFigurine, c: Compteurs) => (estAGagner(id) && OBJECTIFS[id].secret && !estDebloque(id, c) ? "Personnage secret" : PAR_ID[id].nom);

/** La fiche d'une figurine : nom, pouvoir, trois jauges ; verrouillée, son objectif et où on en est. */
export function Fiche({ id, compteurs }: { id: IdFigurine; compteurs: Compteurs }) {
  const f = PAR_ID[id];
  const barre = (v: number) => <i style={{ "--v": `${Math.round(((v - 0.85) / 0.4) * 100)}%` } as React.CSSProperties} />;
  const o = estAGagner(id) && !estDebloque(id, compteurs) ? OBJECTIFS[id] : null;
  if (o) {
    const v = Math.min(o.total, o.valeur(compteurs));
    return (
      <div className="lu-carte lu-fiche">
        <b>{nomVisible(id, compteurs)}</b>
        {!o.secret && (
          <>
            <span className="lu-pv">{f.pouvoir}</span>
            <p>{f.texte}</p>
          </>
        )}
        <div className="lu-objectif">
          <span className="lu-cadenas" aria-hidden="true" />
          <div>
            <strong>{o.texte}</strong>
            {o.fetes && <small>Seulement pendant les fêtes : encore {joursDeFetes()} jours</small>}
          </div>
          <em aria-label={`${v} sur ${o.total}`}>
            {v}/{o.total}
          </em>
          <i style={{ "--v": `${Math.round((v / o.total) * 100)}%` } as React.CSSProperties} />
        </div>
      </div>
    );
  }
  return (
    <div className="lu-carte lu-fiche">
      <b>{f.nom}</b>
      <span className="lu-pv">{f.pouvoir}</span>
      <p>{f.texte}</p>
      <div className="lu-stats">
        <span>Vitesse</span>
        {barre(f.v)}
        <span>Saut</span>
        {barre(f.s)}
        <span>Frappe</span>
        {barre(f.f)}
      </div>
    </div>
  );
}

/**
 * Les figurines, en ronds : celles de départ, puis celles à gagner (en ombre avec un cadenas tant que leur objectif
 * n'est pas atteint). `verrous` faux : seulement les figurines jouables (le duel).
 */
export function Grille({ choisie, choisir, compteurs, verrous = true }: { choisie: IdFigurine; choisir: (id: IdFigurine) => void; compteurs: Compteurs; verrous?: boolean }) {
  const liste = FIGURINES.filter((f) => (verrous ? estVisible(f.id, compteurs) : estDebloque(f.id, compteurs)));
  return (
    <div className="lu-grille" role="radiogroup" aria-label="Figurine" data-nombre={liste.length > 16 ? "tres" : liste.length > 9 ? "beaucoup" : undefined}>
      {liste.map((f) => {
        const ok = estDebloque(f.id, compteurs);
        return (
          <button key={f.id} type="button" role="radio" aria-checked={f.id === choisie} aria-label={ok ? f.nom : `${nomVisible(f.id, compteurs)}, verrouillé`} data-verrou={ok ? undefined : ""} onClick={() => choisir(f.id)}>
            <img {...net(f.id)} alt="" />
          </button>
        );
      })}
    </div>
  );
}

/** L'écran de chargement, et ce qu'on dit si la 3D ne marche pas. */
export function Chargement({ etat }: { etat: "chargement" | "pret" | "echec" }) {
  if (etat === "pret") return null;
  return (
    <div className="lu-chargement" aria-busy={etat === "chargement"}>
      <span>La lucarne</span>
      {etat === "echec" && <p>Ce navigateur ne sait pas afficher la 3D.</p>}
    </div>
  );
}
