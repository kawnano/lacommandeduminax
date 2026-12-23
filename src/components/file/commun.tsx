"use client";

/* eslint-disable @next/next/no-img-element -- portraits des membres et affiches relayées par notre serveur */
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BoutonAide } from "@/components/jeux/aide";
import { FicheJeu } from "@/components/jeux/fiche";
import { FICHES } from "@/components/jeux/fiches";
import { BoutonQuitter } from "@/components/jeux/salon";
import { BoutonReglages } from "@/components/site/Reglages";
import { useTicFinal } from "./sons";
import { texteSecondes, type GesteFile, type ReponseFile } from "@/lib/file";
import { portraitNet } from "@/lib/figurines";
import type { Resultat } from "@/lib/types";

export type ReponseServeur = Resultat<{ moi?: string }>;
export type Agir = (g: GesteFile) => Promise<ReponseServeur>;
export type Decalage = React.RefObject<number>;

export async function envoyerFile(code: string, geste: GesteFile): Promise<ReponseServeur> {
  try {
    const r = await fetch(`/api/file/${code}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(geste) });
    return (await r.json()) as ReponseServeur;
  } catch {
    return { ok: false, erreur: "INVALIDE", message: "Réseau coupé. Réessaie." };
  }
}

/** L'heure du serveur, rafraîchie tant que `actif` (minuteurs, appel des tickets). */
export function useMaintenant(actif: boolean, decalage: Decalage, pas = 250) {
  const [t, setT] = useState(() => Date.now() + decalage.current);
  useEffect(() => {
    if (!actif) return;
    const i = setInterval(() => setT(Date.now() + decalage.current), pas);
    return () => clearInterval(i);
  }, [actif, decalage, pas]);
  return t;
}

/** L'anneau du minuteur, à gauche du bouton : toujours à la même place. Sans minuteur, un anneau plein et « ∞ ». */
export function Minuteur({ finLe, duree, decalage }: { finLe: number | null; duree: number; decalage: Decalage }) {
  const maintenant = useMaintenant(finLe !== null, decalage);
  const reste = finLe === null ? 0 : Math.max(0, (finLe - maintenant) / 1000);
  useTicFinal(finLe === null || !duree ? null : Math.ceil(reste));
  if (finLe === null || !duree)
    return (
      <div className="lf-minuteur" role="timer" aria-label="Sans minuteur">
        <span>∞</span>
      </div>
    );
  const part = Math.min(100, (reste / duree) * 100);
  return (
    <div className="lf-minuteur" role="timer" aria-label={`${Math.ceil(reste)} secondes`} data-presse={reste <= 5 ? "" : undefined} style={{ "--part": `${part}%` } as React.CSSProperties}>
      <span>{texteSecondes(reste)}</span>
    </div>
  );
}

// --- Dessins (au trait, grille de 24) -------------------------------------------------

type Svg = { className?: string };
const trait = { fill: "none", stroke: "currentColor", strokeLinecap: "round", strokeLinejoin: "round" } as const;

export const Haut = ({ className }: Svg) => (
  <svg className={className} viewBox="0 0 24 24" aria-hidden="true" {...trait} strokeWidth={2.8}>
    <path d="M5 15l7-7 7 7" />
  </svg>
);
export const Bas = ({ className }: Svg) => (
  <svg className={className} viewBox="0 0 24 24" aria-hidden="true" {...trait} strokeWidth={2.8}>
    <path d="M5 9l7 7 7-7" />
  </svg>
);
export const Oeil = ({ className }: Svg) => (
  <svg className={className} viewBox="0 0 24 24" aria-hidden="true" {...trait} strokeWidth={2.2}>
    <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
    <circle cx="12" cy="12" r="3" />
  </svg>
);
export const Coche = ({ className }: Svg) => (
  <svg className={className} viewBox="0 0 24 24" aria-hidden="true" {...trait} strokeWidth={4}>
    <path d="M5 12l5 5 9-10" />
  </svg>
);
export const Micro = ({ className }: Svg) => (
  <svg className={className} viewBox="0 0 24 24" aria-hidden="true" {...trait} strokeWidth={1.8}>
    <rect x="9" y="3" width="6" height="11" rx="3" />
    <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
  </svg>
);
export const Mot = ({ className }: Svg) => (
  <svg className={className} viewBox="0 0 24 24" aria-hidden="true" {...trait} strokeWidth={2.4}>
    <path d="M5 6h14M12 6v13" />
  </svg>
);
export const Membre = ({ className }: Svg) => (
  <svg className={className} viewBox="0 0 24 24" aria-hidden="true" {...trait} strokeWidth={2.2}>
    <circle cx="12" cy="9" r="5" />
    <path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6" />
  </svg>
);
export const Affiche = ({ className }: Svg) => (
  <svg className={className} viewBox="0 0 24 24" aria-hidden="true" {...trait} strokeWidth={2.2}>
    <rect x="5" y="2.5" width="14" height="19" rx="2" />
    <path d="M5 15l4-4 4 4 2-2 4 4" />
  </svg>
);
/** Un boulon du manège : la patience de l'équipe. Tombé, il n'en reste que la trace. */
export const Boulon = ({ tombe }: { tombe?: boolean }) => (
  <svg className="lf-boulon" viewBox="0 0 24 24" aria-hidden="true" data-tombe={tombe ? "" : undefined}>
    <path fillRule="evenodd" d="M12 1.8 20.8 6.9v10.2L12 22.2 3.2 17.1V6.9zM12 7.6a4.4 4.4 0 1 0 0 8.8 4.4 4.4 0 0 0 0-8.8z" />
  </svg>
);

/** Une réponse, dans la file : le mot, la tête du membre avec son nom, ou l'affiche avec le titre. */
export function Reponse({ reponse, noms, vide = "…" }: { reponse: ReponseFile | null | undefined; noms: Record<string, string>; vide?: string }) {
  if (!reponse) return <span className="lf-rep-texte lf-rep-vide">{vide}</span>;
  if (reponse.genre === "mot") return <span className="lf-rep-texte">{reponse.texte}</span>;
  if (reponse.genre === "membre")
    return (
      <>
        <img className="lf-rep-membre" {...portraitNet(reponse.figurine, 128)} alt="" />
        <span className="lf-rep-texte">{noms[reponse.figurine] ?? reponse.figurine}</span>
      </>
    );
  return (
    <>
      {reponse.image ? (
        <img className="lf-rep-affiche" src={reponse.image} alt="" />
      ) : (
        <span className="lf-rep-affiche lf-rep-sans" aria-hidden="true">
          {reponse.titre.replace(/^(Le |La |Les |L')/i, "").charAt(0)}
        </span>
      )}
      <span className="lf-rep-texte">{reponse.titre}</span>
    </>
  );
}

/** Quitter le salon pour de bon, retour aux jeux. Comment jouer et les réglages (son, apparence) restent à portée, à côté ; en partie, la place manque pour l'aide. */
export function Quitter({ agir, enPartie }: { agir?: Agir; enPartie?: boolean }) {
  const router = useRouter();
  return (
    <span className="bl-coin">
      {!enPartie && (
        <BoutonAide className="bl-rond" classeFeuille="lf">
          <FicheJeu fiche={FICHES.file} />
        </BoutonAide>
      )}
      <BoutonReglages className="bl-rond" />
      <BoutonQuitter
        libelle="Quitter le salon"
        question="Quitter la partie ?"
        texte="Les autres continuent sans toi."
        enPartie={enPartie}
        classeFeuille="lf"
        quitter={async () => {
          if (agir) await agir({ type: "quitter" });
          router.push("/jeux");
        }}
      />
    </span>
  );
}
