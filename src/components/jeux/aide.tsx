"use client";

/**
 * Le kit commun de l'accueil des jeux (docs/design/accueil-jeux/README.md, décision du 19/12) :
 * - les commandes ne s'affichent plus tout le temps : elles sont derrière un « ? » et dans Pause (`BoutonAide`, `FeuilleAide`) ;
 * - elles se montrent selon l'appareil : gestes au doigt, touches au clavier (`useClavier`, `Gestes`) ;
 * - à la première partie, le geste s'affiche juste avant qu'il serve, une seule fois sur l'appareil (`Indice`, `dejaVu`).
 */
import { useEffect, useId, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Icone } from "@/components/ui/Icone";
import { ACTIONS, ecrireTouche, useTouches } from "./touches";

/* ---------- Doigt ou clavier ---------- */
const CLAVIER = "(hover: hover) and (pointer: fine)";
const suivreClavier = (rappel: () => void) => {
  const m = matchMedia(CLAVIER);
  m.addEventListener("change", rappel);
  return () => m.removeEventListener("change", rappel);
};
/** Vrai sur un ordinateur (souris et clavier), faux au doigt. */
export function useClavier() {
  return useSyncExternalStore(suivreClavier, () => matchMedia(CLAVIER).matches, () => false);
}

/* ---------- Ce qui a déjà été montré sur cet appareil ---------- */
const VUS = "minax:indices";
function lireVus(): string[] {
  try {
    const l: unknown = JSON.parse(localStorage.getItem(VUS) ?? "[]");
    return Array.isArray(l) ? l.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}
/** Vrai si l'indice `cle` (par exemple « course:saut ») a déjà été montré sur cet appareil. */
export function dejaVu(cle: string) {
  return lireVus().includes(cle);
}
export function marquerVu(cle: string) {
  const l = lireVus();
  if (l.includes(cle)) return;
  try {
    localStorage.setItem(VUS, JSON.stringify([...l, cle]));
  } catch {
    /* navigation privée : l'indice reviendra, tant pis */
  }
}

/* ---------- Les gestes et les touches ---------- */
export type Doigt = "haut" | "bas" | "gauche" | "droite" | "cote" | "toucher" | "glisser";
const TRACES: Record<Doigt, string> = {
  haut: "M22 32V12M16 18l6-6 6 6",
  bas: "M22 12v20M16 26l6 6 6-6",
  gauche: "M32 22H12M18 16l-6 6 6 6",
  droite: "M12 22h20M26 16l6 6-6 6",
  cote: "M11 22h22M16 17l-5 5 5 5M28 17l5 5-5 5",
  toucher: "M22 15.5a6.5 6.5 0 1 0 .01 0ZM22 6v3M22 35v3M6 22h3M35 22h3",
  glisser: "M13 30 31 14M24 14h7v7",
};
/** Le dessin d'un geste au doigt, au trait de l'action. */
export function DessinGeste({ doigt }: { doigt: Doigt }) {
  return (
    <svg className="j-geste" viewBox="0 0 44 44" aria-hidden="true">
      <path d={TRACES[doigt]} />
    </svg>
  );
}
/** Une touche du clavier dessinée. */
export function Touche({ children }: { children: ReactNode }) {
  return <kbd className="j-touche">{children}</kbd>;
}

export type Commande = {
  /** Ce qu'on fait, en un ou deux mots : « Sauter ». */
  action: string;
  /** Le geste au doigt ; absent, la commande n'existe qu'au clavier (la pause, par exemple). */
  doigt?: Doigt;
  /** Les touches ; absentes, la commande n'existe qu'au doigt. */
  touches?: string[];
  /** Ce qu'il faut savoir en plus, très court : « les factures ». */
  detail?: string;
  /** Un dessin propre au jeu, au-dessus du geste (l'obstacle, par exemple). */
  visuel?: ReactNode;
};
/** Les commandes du jeu, en cases : le geste au doigt, ou les touches au clavier, selon l'appareil. */
export function Gestes({ commandes, clavierSeulement = false }: { commandes: Commande[]; /** Sous une fiche qui montre déjà les gestes : rien au doigt, les touches au clavier. */ clavierSeulement?: boolean }) {
  const clavier = useClavier();
  if (clavierSeulement && !clavier) return null;
  const vues = commandes.filter((c) => (clavier ? c.touches?.length : c.doigt));
  return (
    <ul className="j-gestes" style={{ ["--n" as string]: Math.min(vues.length, 4) }}>
      {vues.map((c) => (
        <li key={c.action}>
          {c.visuel}
          <span className="j-geste-quoi">{clavier ? c.touches!.map((t) => <Touche key={t}>{t}</Touche>) : <DessinGeste doigt={c.doigt!} />}</span>
          <b>{c.action}</b>
          {c.detail && <span>{c.detail}</span>}
        </li>
      ))}
    </ul>
  );
}

/** La commande des quiz à quatre réponses, avec les touches choisies dans les réglages. */
export function GestesQuiz() {
  const t = useTouches("quiz");
  const rangee = (place: number) => ACTIONS.quiz.map((a) => ecrireTouche(t[a.id][place]));
  return <Gestes clavierSeulement commandes={[{ action: "Répondre", doigt: "toucher", touches: rangee(0), detail: `ou ${rangee(1).join(", ")}` }]} />;
}

/* ---------- La feuille « Comment jouer » ---------- */
/**
 * La feuille « Comment jouer » : monte du bas au téléphone, se pose au centre sur ordinateur. Posée sur le document
 * (et pas dans la scène du jeu, qui bloque le défilement au doigt). Fermée quand la page est quittée.
 */
export function FeuilleAide({ ouverte, surFermer, titre = "Comment jouer", className, children }: { ouverte: boolean; surFermer: () => void; titre?: string; className?: string; children: ReactNode }) {
  const feuille = useRef<HTMLDialogElement>(null);
  const id = useId();
  useEffect(() => {
    const d = feuille.current;
    if (!ouverte || !d) return;
    if (!d.open) d.showModal();
    return () => d.close();
  }, [ouverte]);
  if (!ouverte) return null;
  return createPortal(
    <dialog
      ref={feuille}
      className={`feuille j-aide${className ? ` ${className}` : ""}`}
      aria-labelledby={id}
      onClose={surFermer}
      onClick={(e) => {
        // Un appui sur le voile, autour de la feuille, la ferme.
        if (e.target === e.currentTarget) e.currentTarget.close();
      }}
    >
      <header>
        <h2 id={id} className="j-aide-titre">
          {titre}
        </h2>
        <button type="button" className="rond j-fermer" aria-label="Fermer" onClick={() => feuille.current?.close()}>
          <Icone nom="croix" />
        </button>
      </header>
      <div className="j-aide-corps">{children}</div>
    </dialog>,
    document.body,
  );
}

/** Le « ? » rond qui ouvre « Comment jouer ». `avantOuvrir` sert par exemple à mettre la partie en pause. */
export function BoutonAide({ className = "rond", classeFeuille, avantOuvrir, titre, children }: { className?: string; /** La classe du jeu, pour ses couleurs sur la feuille. */ classeFeuille?: string; avantOuvrir?: () => void; titre?: string; children: ReactNode | ((fermer: () => void) => ReactNode) }) {
  const [ouverte, setOuverte] = useState(false);
  const fermer = () => setOuverte(false);
  return (
    <>
      <button
        type="button"
        className={`${className} j-bouton-aide`}
        aria-label="Comment jouer"
        aria-haspopup="dialog"
        data-son="toucher"
        onClick={() => {
          avantOuvrir?.();
          setOuverte(true);
        }}
      >
        <span aria-hidden="true">?</span>
      </button>
      <FeuilleAide ouverte={ouverte} surFermer={fermer} titre={titre} className={classeFeuille}>
        {typeof children === "function" ? children(fermer) : children}
      </FeuilleAide>
    </>
  );
}

/* ---------- L'indice de première partie ---------- */
/**
 * Le geste à faire, montré juste avant qu'il serve, à la première partie seulement : un doigt qui glisse au téléphone,
 * la touche au clavier, et le mot. Ne prend pas le focus et laisse passer les appuis.
 */
export function Indice({ doigt, touche, texte, className }: { doigt: Doigt; touche?: string; texte: string; className?: string }) {
  const clavier = useClavier();
  return (
    <div className={`j-indice${className ? ` ${className}` : ""}`} data-doigt={doigt} role="status">
      {clavier && touche ? <Touche>{touche}</Touche> : <span className="j-doigt" aria-hidden="true" />}
      <span className="j-indice-mot">{texte}</span>
    </div>
  );
}

/** La légende d'une démo : le geste en deux ou trois mots, au moment où il arrive. */
export function LegendeDemo({ doigt, texte, className }: { doigt: Doigt; texte: string; className?: string }) {
  return (
    <div className={`j-legende${className ? ` ${className}` : ""}`} aria-hidden="true">
      <DessinGeste doigt={doigt} />
      <span>{texte}</span>
    </div>
  );
}

/** Les règles d'un jeu en quelques étapes numérotées : un mot en gras, la suite en une ligne. */
export function Etapes({ etapes }: { etapes: { titre: string; detail: string }[] }) {
  return (
    <ol className="j-etapes">
      {etapes.map((e, i) => (
        <li key={e.titre}>
          <span aria-hidden="true">{i + 1}</span>
          <p>
            <b>{e.titre}</b> {e.detail}
          </p>
        </li>
      ))}
    </ol>
  );
}
