"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BoutonReglages } from "@/components/site/Reglages";
import { BoutonAide, GestesQuiz } from "@/components/jeux/aide";
import { FicheJeu } from "@/components/jeux/fiche";
import { FICHES } from "@/components/jeux/fiches";
import { BoutonQuitter } from "@/components/jeux/salon";
import { NB_ETAGES, type GesteEtage } from "@/lib/etage";
import type { Resultat } from "@/lib/types";

export type ReponseServeur = Resultat<{ moi?: string }>;
export type Agir = (g: GesteEtage) => Promise<ReponseServeur>;
export type Decalage = React.RefObject<number>;

export async function envoyerEtage(code: string, geste: GesteEtage): Promise<ReponseServeur> {
  try {
    const r = await fetch(`/api/etage/${code}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(geste) });
    return (await r.json()) as ReponseServeur;
  } catch {
    return { ok: false, erreur: "INVALIDE", message: "Réseau coupé. Réessaie." };
  }
}

/** L'heure du serveur, rafraîchie tant que `actif` (chrono, portes). */
export function useMaintenant(actif: boolean, decalage: Decalage, pas = 100) {
  const [t, setT] = useState(() => Date.now() + decalage.current);
  useEffect(() => {
    if (!actif) return;
    const i = setInterval(() => setT(Date.now() + decalage.current), pas);
    return () => clearInterval(i);
  }, [actif, decalage, pas]);
  return t;
}

/** L'aide de Dernier étage : les règles en étapes, la commande pour répondre. */
export function AideEtage() {
  return (
    <>
      <FicheJeu fiche={FICHES.etage} />
      <GestesQuiz />
      <p>On peut descendre avant, avec le gain.</p>
    </>
  );
}
export const BoutonAideEtage = () => (
  <BoutonAide className="bl-rond" classeFeuille="de">
    <AideEtage />
  </BoutonAide>
);

/** Comment jouer, les réglages (son, apparence) et quitter, dans le coin : aux mêmes places sur tous les écrans du jeu. En partie, l'aide est de l'autre côté du cadran. */
export function Coin({ agir, enPartie }: { agir?: Agir; enPartie?: boolean }) {
  const router = useRouter();
  return (
    <span className="bl-coin de-coin">
      {!enPartie && <BoutonAideEtage />}
      <BoutonReglages className="bl-rond" clavier="quiz" />
      <BoutonQuitter
        libelle="Quitter la cabine"
        question="Quitter la cabine ?"
        texte="Les autres continuent sans toi."
        enPartie={enPartie}
        classeFeuille="de"
        quitter={async () => {
          if (agir) await agir({ type: "quitter" });
          router.push("/jeux");
        }}
      />
    </span>
  );
}

/* Arrondi au centième : le serveur et le navigateur ne calculent pas les cosinus au même dernier chiffre. */
const arrondi = (n: number) => Math.round(n * 100) / 100;

/** Le cadran d'étage au-dessus des portes : l'aiguille avance d'un cran par étage ; les étages de sécurité ont un cran plus long. */
export function Cadran({ etage, surs, chute }: { etage: number; surs: readonly number[]; chute?: boolean }) {
  const tics = Array.from({ length: NB_ETAGES + 1 }, (_, i) => {
    const a = Math.PI - (i * Math.PI) / NB_ETAGES;
    const long = surs.includes(i) || i === NB_ETAGES;
    const r1 = 46;
    const r2 = long ? 38 : 42;
    return (
      <line
        key={i}
        className="de-tic"
        data-ok={i <= etage && etage > 0 ? "" : undefined}
        data-sur={long ? "" : undefined}
        x1={arrondi(56 + r1 * Math.cos(a))}
        y1={arrondi(54 - r1 * Math.sin(a))}
        x2={arrondi(56 + r2 * Math.cos(a))}
        y2={arrondi(54 - r2 * Math.sin(a))}
      />
    );
  });
  return (
    <div className="de-cadran" data-chute={chute ? "" : undefined} style={{ "--e": etage } as React.CSSProperties} role="img" aria-label={etage ? `Étage ${etage}` : "Rez-de-chaussée"}>
      <svg viewBox="0 0 112 62" aria-hidden="true">
        <path className="de-cadran-fond" d="M4 54a52 52 0 0 1 104 0z" />
        <path className="de-cadran-arc" d="M4 54a52 52 0 0 1 104 0" />
        <g>{tics}</g>
        <g className="de-aiguille">
          <line x1="56" y1="54" x2="56" y2="12" />
          <circle cx="56" cy="54" r="5" />
        </g>
      </svg>
      <b aria-hidden="true">{etage || "RDC"}</b>
    </div>
  );
}

/** La pièce des gains (fictifs). */
export const Piece = () => <span className="de-piece" aria-hidden="true" />;

/** Le titre du jeu, au néon Art déco. */
export function TitreEtage({ sous }: { sous?: boolean }) {
  return (
    <h1 className="de-titre">
      Dernier étage
      {sous && <small>Quiz à paliers, joué ensemble</small>}
    </h1>
  );
}

/** Une phrase de la liste, toujours la même pour la même clé (pas de saut d'une phrase à l'autre quand l'écran se redessine). */
export function choisir(phrases: readonly string[], cle: string): string {
  let h = 0;
  for (let i = 0; i < cle.length; i++) h = (h * 31 + cle.charCodeAt(i)) | 0;
  return phrases[Math.abs(h) % phrases.length];
}

/** L'interphone de la cabine : l'animateur du jeu. */
export const LIGNES = {
  premier: "Votez. La majorité répond pour tout le monde.",
  securite: ["Étage de sécurité. Ce gain est gardé.", "Palier atteint. On ne redescendra pas plus bas."],
  presse: ["Plus que quelques secondes.", "On se décide."],
  tous: "Tout le monde a voté.",
  verrou: ["Réponse verrouillée.", "Le groupe a parlé.", "On verrouille."],
  juste: ["Ça monte.", "Étage suivant.", "Bien vu.", "Les câbles tiennent."],
  unanime: ["Tout le monde d'accord.", "Unanimes. Rare."],
  serre: ["De justesse.", "Ça a débattu, mais c'est bon."],
  faux: ["Accrochez-vous.", "Mauvais bouton."],
  service: "Ascenseur de service. Autre question, même étage.",
  descendre: "Tout le monde descend.",
  personne: "Personne n'a voté. La cabine lâche.",
  sommet: "Dernier étage. Tout le monde descend.",
} as const;

export const LETTRES = ["A", "B", "C", "D"];
