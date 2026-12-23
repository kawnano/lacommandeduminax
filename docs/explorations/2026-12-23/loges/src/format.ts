/**
 * Ce qu'est un objet de loge. Un objet = une entrée, sans image ni fichier : il se modèle au chargement (volume.ts).
 * Repère : posé au sol, centré en x et z, l'avant vers +z. Au mur : le dos en z = 0, centré en x et y. Au plafond : le haut en y = 0.
 * Une figurine mesure environ 1,5 ; la pièce fait 8 de large, 6,5 de profond, 3,6 de haut.
 */
import type { Volume } from "./volume";

export type P3 = [number, number, number];

/** Où il se pose : au sol, au mur, au plafond, à plat sous les autres (tapis), ou sur un meuble qui a un `dessus` (sinon au sol). */
export type Pose = "sol" | "mur" | "plafond" | "tapis" | "objet";
export type Rayon = "assises" | "tables" | "lumieres" | "deco" | "jeux" | "murs" | "trophees";

/** Ce que la figurine vient y faire. */
export type Geste = "asseoir" | "dormir" | "jouer" | "danser" | "regarder" | "frapper" | "manger" | "admirer" | "sonner" | "miroir" | "arroser" | "sauter" | "fouiller";

/** Une place : où se mettre pour s'en servir, et vers où regarder (0 : vers +z). `y` : hauteur des fesses (assis) ou du dos (couché). */
export type Place = { x: number; y: number; z: number; ry?: number };

/** L'état d'un objet posé : allumé ou non, depuis quand on s'en sert (secondes), et si quelqu'un s'en sert. */
export type EtatObjet = { allume: boolean; depuis: number; occupe: boolean; t: number };
/** Le mouvement d'une partie, autour de son pivot. */
export type Bouge = { x?: number; y?: number; z?: number; rx?: number; ry?: number; rz?: number; e?: number };

export type Partie = {
  id: string;
  pivot: P3;
  /** Modelée autour du pivot (l'origine est le pivot). */
  faire: (m: Volume, c: readonly string[]) => void;
  bouger: (e: EtatObjet) => Bouge;
};

/** Une image vivante sur l'objet : un écran, une affiche. Un rectangle de l sur h, face à +z tourné de `ry`, penché de `rx`. */
export type Ecran = { x: number; y: number; z: number; l: number; h: number; ry?: number; rx?: number; quoi: "affiche" | "tele" | "borne" | "ardoise" | "photo"; lueur?: number };

export type Meuble = {
  id: string;
  nom: string;
  rayon: Rayon;
  /** L'univers d'où il vient : mine, toits, poste, manege, bal, ring, stade, etage, classe, rue, theatre, bureau, foret. Vide : la maison. */
  univers?: string;
  pose: Pose;
  /** Place prise : largeur (x), profondeur (z), hauteur (y). */
  l: number;
  p: number;
  h: number;
  /** Où l'on peut poser un petit objet : hauteur, et taille du plateau. */
  dessus?: { y: number; l: number; p: number; x?: number; z?: number }[];
  places?: Place[];
  geste?: Geste;
  /** Une lumière : d'où elle part, sa couleur, sa portée, sa force. */
  lampe?: { x: number; y: number; z: number; c: P3; portee: number; force: number };
  /** Déjà allumé quand on le pose. */
  allume?: boolean;
  /** Les couleurs que l'on peut choisir : chaque ligne est une version complète. */
  couleurs?: readonly (readonly string[])[];
  corps: (m: Volume, c: readonly string[]) => void;
  /** Ce qui est transparent : une vitre, un verre, de l'eau. */
  verre?: (m: Volume, c: readonly string[]) => void;
  parties?: readonly Partie[];
  ecrans?: readonly Ecran[];
  /** Un trophée : comment on le gagne. */
  trophee?: { jeu: string; quoi: string; but: number; unite: string };
  prix?: number;
  /** Un meuble rare du Bazar : son modèle est un fichier (pieces.ts) au lieu de `corps`, à cette échelle. */
  fichier?: string;
  echelle?: number;
};
