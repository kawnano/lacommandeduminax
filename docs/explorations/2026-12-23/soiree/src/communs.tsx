/* eslint-disable @next/next/no-img-element -- portraits déjà à la bonne taille */
/** Ce que partagent le grand écran et les téléphones : la tête d'un joueur, l'affiche d'une épreuve, le minuteur. */
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { portraitFigurine } from "@/lib/figurines";
import type { NomExpression } from "@/lib/expressions";
import type { IdEpreuve, JoueurVue } from "./commun";

/** L'adresse d'une image. Dans la maquette publiée, elles sont déjà dans la page (GS_IMAGES). */
export const fichier = (chemin: string) => (globalThis as { GS_IMAGES?: Record<string, string> }).GS_IMAGES?.[chemin.split("?")[0]] ?? chemin;
export const couleurDe = (j: { couleur: string } | undefined) => ({ "--mq": j?.couleur ?? "#fff" }) as CSSProperties;
export const calmeVoulu = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** La petite tête sur sa couleur, son nom dessous : la même partout. */
export function Tete({ j, moi, nom = true, humeur, children, className = "" }: { j: JoueurVue; moi?: string; nom?: boolean; humeur?: NomExpression; children?: React.ReactNode; className?: string }) {
  return (
    <span className={`gs-tete ${className}`} style={couleurDe(j)} data-absent={!j.enLigne || undefined}>
      <img src={humeur ? fichier(`/soiree/tetes/${j.figurine}-${humeur}.webp`) : fichier(portraitFigurine(j.figurine, 256))} alt={nom ? "" : j.nom} width={128} height={128} draggable={false} />
      {nom && <b>{j.id === moi ? "Toi" : j.nom}</b>}
      {children}
    </span>
  );
}
const DU_SITE: Partial<Record<IdEpreuve, string>> = { balance: "/jeux/affiches/balance", poids: "/jeux/affiches/poids" };
export const Affiche = ({ id, className = "" }: { id: IdEpreuve; className?: string }) => (
  <img className={`gs-affiche ${className}`} src={fichier(DU_SITE[id] ? `${DU_SITE[id]}-moyen.webp` : `/soiree/affiches/${id}.webp`)} alt="" width={640} height={853} draggable={false} />
);

/** Le temps qui reste, en barre ; le nombre n'apparaît que pour les cinq dernières secondes. */
export function Minuteur({ reste, duree, arrete, cle }: { reste: number | null; duree: number | null; arrete: boolean; cle: string }) {
  const [s, setS] = useState<number | null>(null);
  const fin = useRef(0);
  useEffect(() => {
    if (reste === null || arrete) return;
    fin.current = performance.now() + reste;
    const lire = () => setS(Math.ceil(Math.max(0, fin.current - performance.now()) / 1000));
    const debut = setTimeout(lire, 0);
    const i = setInterval(lire, 200);
    return () => {
      clearTimeout(debut);
      clearInterval(i);
    };
  }, [reste, arrete]);
  if (reste === null || duree === null) return null;
  return (
    <div className="gs-minuteur" role="timer" data-presse={(s !== null && s <= 5) || undefined}>
      <i key={`${cle}|${Math.round(reste)}`} style={{ animationDuration: `${duree}ms`, animationDelay: `${reste - duree}ms`, animationPlayState: arrete ? "paused" : "running" }} />
      {s !== null && s <= 5 && s > 0 && <b key={s}>{s}</b>}
    </div>
  );
}
export const ordinal = (n: number) => (n === 1 ? "1er" : `${n}e`);
export const signe = (n: number) => (n > 0 ? `+${n}` : String(n));
