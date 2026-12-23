/* eslint-disable @next/next/no-img-element -- images fixes, déjà aux trois tailles utiles */
import type { ComponentProps } from "react";
import type { JeuSalon } from "@/lib/presence";
import { imageSite } from "@/lib/images";
import type { IdJeu } from "./cartes";

/** La largeur d'une affiche à l'écran : dans le carrousel de l'accueil (`petite`), dans la grille de Jeux (`grande`). */
const LARGEURS = { petite: "(min-width: 100rem) 30rem, (min-width: 68.75rem) 24rem, (min-width: 48rem) 15rem, 12rem", grande: "(min-width: 48rem) 15rem, 46vw" };

type Reste = Pick<ComponentProps<"img">, "loading" | "fetchPriority">;

/**
 * La scène d'une affiche, une image en 3D faite par docs/design/affiches-jeux/atelier/ (le PO, 22/12 : toutes au niveau du Bal masqué).
 * `vide` : le même décor sans les figurines, pour y poser ceux qui jouent (CartePartie.tsx).
 */
export function Scene({ jeu, taille, vide = false, ...reste }: ({ jeu: IdJeu; vide?: false } | { jeu: JeuSalon; vide: true }) & { taille: "petite" | "grande" } & Reste) {
  const image = `/jeux/affiches/${jeu}${vide ? "-salle" : ""}`;
  return <img className="cj-scene" src={imageSite(`${image}.webp`)} srcSet={`${imageSite(`${image}.webp`)} 480w, ${imageSite(`${image}-moyen.webp`)} 640w, ${imageSite(`${image}-2x.webp`)} ${vide ? 720 : 960}w`} sizes={LARGEURS[taille]} alt="" width={480} height={640} decoding="async" draggable={false} {...reste} />;
}
