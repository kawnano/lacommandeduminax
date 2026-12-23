"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import phrases from "@/components/accueil/phrases.json";
import { imageBande } from "@/lib/figurines";
import { decorDuTheme, imageSoir } from "./decors";

/**
 * L'animateur du thème (choix du PO, 17/12, maquette « le comptoir » v5) : une figurine de la bande par thème,
 * en entier, face à nous, jamais dans une case ni découpée.
 * Ordinateur (« scene ») : debout au-dessus de l'assiette, sa bulle au-dessus de la tête.
 * Téléphone (« titre ») : petite, à côté du titre ; sa bulle n'apparaît que quand elle réagit.
 * Derrière elle, le décor de son thème (docs/design/jungles-habillage/README.md).
 * Elle dit une phrase, réagit quand on ajoute ou retire un choix, et laisse la place à la suivante à chaque thème.
 */

/** Son image en pied : grande (ordinateur) ou petite (téléphone). */
export function imageAnimateur(id: string, taille: "l" | "s"): string {
  return imageBande(`/bande/animateur/${id}-${taille}.webp`);
}

/** Le haut de la tête, en fraction de la hauteur de l'image : la bulle se pose juste au-dessus. */
export const HAUT_TETE: Record<string, number> = {
  nain: 0.423,
  gobelin: 0.152,
  chat: 0.077,
  parrain: 0.232,
  randonneur: 0.173,
  coureur: 0.114,
  gorille: 0.216,
  ours: 0.111,
  durag: 0.193,
};

const RELANCES = ["Alors ?", "À toi.", "On t'écoute.", "Sois honnête.", "Pas de pression.", "Réfléchis bien."];
const REACTIONS = ["Logique.", "Validé.", "Respect.", "Bien vu.", "Ça se défend.", "Osé."];

/** Un nombre stable tiré d'un texte : la même question donne la même phrase au serveur et au navigateur. */
function hachage(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
  return Math.abs(h);
}

/** Une phrase à laquelle tout le monde répond reste sur l'accueil : ici, la figurine est seule. */
function relance(membre: string, cle: string): string {
  const siennes = phrases.filter((p) => p.membre === membre && !p.reponse).map((p) => p.phrase);
  const toutes = [...siennes, ...RELANCES];
  return toutes[hachage(cle) % toutes.length];
}

type Props = {
  /** Le rang du thème dans la piste (0 pour le premier). */
  rang: number;
  /** Le nom du thème : la figurine l'annonce en arrivant. */
  theme: string;
  /** La question affichée : la phrase change avec elle. */
  cle: string;
  /** Le nombre de choix posés sur l'assiette : elle réagit quand ça monte ou descend. */
  choix: number;
  /** Le titre du dernier choix ajouté, s'il y en a un. */
  dernier?: string | null;
  /** « scene » : au-dessus de l'assiette sur ordinateur. « titre » : à côté du titre sur téléphone.
   * (Classes animateur-scene et animateur-titre : .scene et .titre sont prises ailleurs, la scène dorée des figurines et les titres.) */
  variante: "scene" | "titre";
  /** Une phrase fixe à la place de ses relances (les nommés). */
  phrase?: string;
};

export function Animateur({ rang, theme, cle, choix, dernier, variante, phrase }: Props) {
  const { id: decor, figurine: membre } = decorDuTheme(theme, rang);
  const [reaction, setReaction] = useState<string | null>(null);
  const [saut, setSaut] = useState(0);
  const image = useRef<HTMLImageElement>(null);
  const avant = useRef(choix);
  const cleAvant = useRef(cle);
  const membreAvant = useRef(membre);

  useEffect(() => {
    let texte: string | null = null;
    let duree = 2600;
    if (membreAvant.current !== membre) {
      // Nouveau thème : la figurine suivante arrive et l'annonce.
      membreAvant.current = membre;
      cleAvant.current = cle;
      avant.current = choix;
      texte = `${theme}. Je prends la suite.`;
      duree = 2200;
    } else if (cleAvant.current !== cle) {
      // Nouvelle question du même thème : on repart de zéro, sans réagir au changement de compte.
      cleAvant.current = cle;
      avant.current = choix;
      setReaction(null);
      return;
    } else {
      const ecart = choix - avant.current;
      avant.current = choix;
      if (ecart === 0) return;
      const mot = REACTIONS[hachage(`${cle}-${choix}`) % REACTIONS.length];
      texte = ecart > 0 ? (dernier ? `${dernier}. ${mot}` : mot) : "Tu changes d'avis ?";
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches)
        image.current?.animate(
          [{ transform: "none" }, { transform: "translateY(-5%) rotate(-3deg)" }, { transform: "none" }, { transform: "translateY(-2%)" }, { transform: "none" }],
          { duration: 600, easing: "ease-out" },
        );
    }
    setReaction(texte);
    setSaut((s) => s + 1);
    const t = window.setTimeout(() => setReaction(null), duree);
    return () => window.clearTimeout(t);
  }, [choix, cle, dernier, membre, theme]);

  const bulle = reaction ?? phrase ?? relance(membre, cle);
  const grande = variante === "scene";
  return (
    <div className={`animateur animateur-${variante}`} style={{ "--tete": HAUT_TETE[membre] ?? 0.15 } as CSSProperties} aria-hidden="true">
      <p key={`${bulle}-${saut}`} className={`animateur-bulle${reaction ? " reagit" : ""}`}>
        {bulle}
      </p>
      {/* eslint-disable-next-line @next/next/no-img-element -- décor du thème, déjà réduit, servi par notre serveur */}
      <img key={decor} className="decor" src={imageSoir(decor)} alt="" width={900} height={900} loading="lazy" decoding="async" />
      {/* eslint-disable-next-line @next/next/no-img-element -- image fixe servie par notre serveur, une seule par thème */}
      <img
        key={membre}
        ref={image}
        src={imageAnimateur(membre, grande ? "l" : "s")}
        alt=""
        width={grande ? 720 : 330}
        height={grande ? 960 : 440}
        loading="lazy"
        decoding="async"
      />
    </div>
  );
}
