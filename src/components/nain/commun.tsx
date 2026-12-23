"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BoutonReglages } from "@/components/site/Reglages";
import { BoutonAide, GestesQuiz } from "@/components/jeux/aide";
import { FicheJeu } from "@/components/jeux/fiche";
import { FICHES } from "@/components/jeux/fiches";
import { BoutonQuitter } from "@/components/jeux/salon";
import type { GesteNain } from "@/lib/nain";
import type { Resultat } from "@/lib/types";

export type ReponseServeur = Resultat<{ moi?: string }>;
export type Agir = (g: GesteNain) => Promise<ReponseServeur>;
export type Decalage = React.RefObject<number>;

export async function envoyerNain(code: string, geste: GesteNain): Promise<ReponseServeur> {
  try {
    const r = await fetch(`/api/nain/${code}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(geste) });
    return (await r.json()) as ReponseServeur;
  } catch {
    return { ok: false, erreur: "INVALIDE", message: "Réseau coupé. Réessaie." };
  }
}

/** L'heure du serveur, rafraîchie tant que `actif` (chrono, compte à rebours). */
export function useMaintenant(actif: boolean, decalage: Decalage, pas = 100) {
  const [t, setT] = useState(() => Date.now() + decalage.current);
  useEffect(() => {
    if (!actif) return;
    const i = setInterval(() => setT(Date.now() + decalage.current), pas);
    return () => clearInterval(i);
  }, [actif, decalage, pas]);
  return t;
}

/** L'aide du nain : les règles en étapes, la commande pour répondre. */
export function AideNain() {
  return (
    <>
      <FicheJeu fiche={FICHES.nain} />
      <GestesQuiz />
    </>
  );
}

/** Comment jouer, les réglages (son, apparence) et quitter le duel, dans le coin : aux mêmes places sur tous les écrans du jeu. */
export function Coin({ agir, enPartie }: { agir?: Agir; enPartie?: boolean }) {
  const router = useRouter();
  return (
    <span className="bl-coin">
      <BoutonAide className="bl-rond">
        <AideNain />
      </BoutonAide>
      <BoutonReglages className="bl-rond" clavier="quiz" />
      <BoutonQuitter
        libelle="Quitter le duel"
        question="Quitter le duel ?"
        texte="Le duel s'arrête, et tu le perds."
        enPartie={enPartie}
        quitter={async () => {
          if (agir) await agir({ type: "quitter" });
          router.push("/jeux");
        }}
      />
    </span>
  );
}

/** Le titre du jeu, le 5 dans un tampon rond comme les numéros d'édition. `balise` : span quand il est déjà dans un titre. */
export function TitreNain({ balise: Balise = "h1" }: { balise?: "h1" | "span" }) {
  return (
    <Balise className="nn-titre">
      <span>Le nain</span>
      <span className="nn-titre-bas">
        et les <span className="nn-tampon">5</span> questions
      </span>
    </Balise>
  );
}

export const nombre = (n: number) => n.toLocaleString("fr-FR");
