"use client";

/**
 * L'accueil commun des jeux (docs/design/accueil-jeux/README.md) : le jeu se montre en jouant tout seul, avec un titre,
 * une phrase et une action. Les commandes sont derrière le « ? ». Au téléphone : tout sur un écran, l'action en bas.
 * Sur ordinateur : la démo en grand, le titre et l'action dans un panneau à gauche. Chaque jeu garde ses couleurs
 * (classe propre au jeu sur la racine).
 */
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { BoutonReglages } from "@/components/site/Reglages";
import { Icone } from "@/components/ui/Icone";
import { useSaisieRattrapee } from "@/components/ui/useSaisieRattrapee";
import { LONGUEUR_CODE, lireCode } from "@/lib/balance";
import { FeuilleAide } from "./aide";
import { partir } from "./plein-jour/depart";
import type { JeuClavier } from "./touches";

export function AccueilJeu({
  className,
  titre,
  phrase,
  demo,
  aide,
  action,
  second,
  retour = "/jeux",
  classeFeuille,
  clavier,
}: {
  className?: string;
  /** La classe du jeu posée sur la feuille « Comment jouer » (elle s'ouvre hors de l'accueil, sur le document). */
  classeFeuille?: string;
  titre: ReactNode;
  phrase: ReactNode;
  /** La démo qui joue toute seule (décorative : aria-hidden à l'intérieur). */
  demo: ReactNode;
  /** Le contenu de « Comment jouer » ; reçoit de quoi fermer la feuille. */
  aide: ReactNode | ((fermer: () => void) => ReactNode);
  /** L'action principale (le seul bouton rouge). */
  action: ReactNode;
  /** Ce qui vient en petit sous l'action (« J'ai un code », le meilleur score…). */
  second?: ReactNode;
  retour?: string;
  /** Le jeu se joue au clavier : ses touches sont dans les réglages. */
  clavier?: JeuClavier;
}) {
  const [aideOuverte, setAideOuverte] = useState(false);
  const fermer = () => setAideOuverte(false);
  return (
    <div className={`j-accueil${className ? ` ${className}` : ""}`}>
      <div className="j-coin">
        <Link href={retour} className="rond j-rond" aria-label="Retour aux jeux" onNavigate={partir}>
          <Icone nom="gauche" />
        </Link>
        <span className="j-coin-d">
          <button type="button" className="rond j-rond j-bouton-aide" aria-label="Comment jouer" aria-haspopup="dialog" data-son="toucher" onClick={() => setAideOuverte(true)}>
            <span aria-hidden="true">?</span>
          </button>
          <BoutonReglages className="rond j-rond" clavier={clavier} />
        </span>
      </div>
      <div className="j-accueil-texte">
        <h1 className="j-accueil-titre">{titre}</h1>
        <p className="j-accueil-phrase">{phrase}</p>
        {/* La fiche du jeu, en vue (le PO, 21/12) : la même que le « ? ». */}
        <button type="button" className="j-voir-fiche" aria-haspopup="dialog" data-son="toucher" onClick={() => setAideOuverte(true)}>
          <span aria-hidden="true">?</span>
          La fiche du jeu
        </button>
      </div>
      <FeuilleAide ouverte={aideOuverte} surFermer={fermer} className={classeFeuille}>
        {typeof aide === "function" ? aide(fermer) : aide}
      </FeuilleAide>
      <div className="j-accueil-demo">{demo}</div>
      <div className="j-accueil-actions">
        {action}
        {second}
      </div>
    </div>
  );
}

/** Sur un grand écran, la démo grandit pour tenir sa place à côté du texte, sans dépasser cette échelle. */
const PLUS_GRANDE_DEMO = 1.6;

/**
 * Une démo dessinée à taille fixe (`largeur` x `hauteur`), agrandie ou réduite pour tenir dans la place qu'on lui laisse.
 * Ses animations CSS (toutes de `duree` ms) repartent ensemble, même si l'écran s'affiche par morceaux.
 */
export function CadreDemo({ largeur, hauteur, duree, className, children }: { largeur: number; hauteur: number; duree: number; className?: string; children: ReactNode }) {
  const cadre = useRef<HTMLDivElement>(null);
  const [k, setK] = useState(1);
  useEffect(() => {
    const el = cadre.current;
    if (!el) return;
    const o = new ResizeObserver(([e]) => {
      const { width, height } = e.contentRect;
      setK(Math.max(0.4, Math.min(PLUS_GRANDE_DEMO, width / largeur, height / hauteur)));
    });
    o.observe(el);
    // Toutes les animations de la démo sur la même horloge.
    const caler = () => {
      if (!el.getAnimations || !document.timeline) return;
      const t = Number(document.timeline.currentTime ?? 0);
      const depart = t - (t % duree);
      for (const a of el.getAnimations({ subtree: true })) {
        const d = a.effect?.getTiming().duration;
        if (d === duree) a.startTime = depart;
      }
    };
    const minuteurs = [0, 400, 1500].map((t) => setTimeout(caler, t));
    return () => {
      o.disconnect();
      minuteurs.forEach(clearTimeout);
    };
  }, [largeur, hauteur, duree]);
  return (
    <div ref={cadre} className="j-cadre-demo" aria-hidden="true">
      <div className={`j-demo${className ? ` ${className}` : ""}`} style={{ width: largeur, height: hauteur, scale: k }}>
        {children}
      </div>
    </div>
  );
}

/** « J'ai un code » : replié en un petit bouton, déplié en un champ et « Rejoindre ». */
export function JaiUnCode({ children }: { children: (fermer: () => void) => ReactNode }) {
  const [ouvert, setOuvert] = useState(false);
  if (!ouvert)
    return (
      <button type="button" className="bouton texte j-code" onClick={() => setOuvert(true)}>
        J&apos;ai un code
      </button>
    );
  return <>{children(() => setOuvert(false))}</>;
}

/** Taper le code reçu d'un ami : les codes sont communs à tous les jeux en salon, /jouer/CODE choisit le jeu. */
export function SaisieCode({ depart = "" }: { /** Un code déjà tapé, à corriger. */ depart?: string }) {
  const router = useRouter();
  const [code, setCode] = useState(depart);
  const champ = useSaisieRattrapee<HTMLInputElement>(code, (t) => setCode(t.toUpperCase()));
  const lu = lireCode(code);
  return (
    <form
      className="j-code-form"
      onSubmit={(e) => {
        e.preventDefault();
        if (!lu) return;
        partir();
        router.push(`/jouer/${lu}`);
      }}
    >
      <label>
        <span className="cache">Code du salon</span>
        <input
          ref={champ}
          className="saisie"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="Code"
          maxLength={LONGUEUR_CODE + 3}
          autoCapitalize="characters"
          autoComplete="off"
          spellCheck={false}
          autoFocus
        />
      </label>
      <button type="submit" className="bouton second" disabled={!lu}>
        Rejoindre
      </button>
    </form>
  );
}
