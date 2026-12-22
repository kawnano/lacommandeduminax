/**
 * Comment chaque figurine 3D (public/bande/corps) bouge quand un jeu l'anime en « grosse tête » :
 * tête agrandie autour du cou (`tete`, rayon `hr`), corps réduit (`corps`), jambes qui pivotent à la hanche
 * (`hanche`, `larg` ; `zmin`/`zmax` gardent la cape ou le chat hors des jambes), pied du modèle (`bas`).
 * Mesurées sur les fichiers de public/bande/corps. L'agrandissement de la tête ne regarde que la hauteur (le seuil du cou) :
 * une figurine dont la tête est enfoncée dans les épaules (le Gorille) ou touche ce qu'elle porte (le Nain et son porte-voix) garde `tete: 1`.
 * `cou` se place au menton, jamais plus haut : au-dessus, le bas du visage s'étire avec le corps.
 * Sans navigateur : les règles des jeux (collisions de La lucarne) les lisent aussi sur le serveur.
 * Le dessin est dans src/components/jeux/figurines3d.ts ; mode d'emploi : docs/design/modeles/LISEZMOI.md.
 */

export type Proportions = { hr: number; cou: number; hanche: number; larg: number; zmin?: number; zmax?: number; tete: number; corps: number; bas: number };

export const PROPORTIONS = {
  nain: { hr: 0.45, cou: -0.82, hanche: -1.2, larg: 0.34, tete: 1, corps: 1, bas: -1.43 },
  gobelin: { hr: 0.52, cou: -0.36, hanche: -1.12, larg: 0.38, zmin: -0.25, tete: 1.4, corps: 0.8, bas: -1.45 },
  chat: { hr: 0.55, cou: -0.27, hanche: -1.0, larg: 0.4, zmax: 0.22, tete: 1.45, corps: 0.8, bas: -1.44 },
  parrain: { hr: 0.6, cou: -0.18, hanche: -1.28, larg: 0.42, tete: 1.5, corps: 0.8, bas: -1.45 },
  randonneur: { hr: 0.55, cou: -0.26, hanche: -1.1, larg: 0.4, tete: 1.45, corps: 0.8, bas: -1.45 },
  coureur: { hr: 0.51, cou: -0.34, hanche: -1.0, larg: 0.42, tete: 1.4, corps: 0.82, bas: -1.44 },
  gorille: { hr: 0.39, cou: -0.36, hanche: -1.1, larg: 0.48, tete: 1.0, corps: 1.0, bas: -1.44 },
  ours: { hr: 0.62, cou: -0.25, hanche: -1.0, larg: 0.42, tete: 1.45, corps: 0.8, bas: -1.44 },
  durag: { hr: 0.55, cou: -0.15, hanche: -1.25, larg: 0.4, tete: 1.5, corps: 0.8, bas: -1.44 },
  rat: { hr: 0.52, cou: -0.31, hanche: -1.1, larg: 0.4, tete: 1.45, corps: 0.8, bas: -1.44 },
  controleur: { hr: 0.55, cou: -0.26, hanche: -1.12, larg: 0.38, tete: 1.45, corps: 0.8, bas: -1.47 },
  fee: { hr: 0.5, cou: -0.67, hanche: -1.12, larg: 0.29, tete: 1.12, corps: 0.9, bas: -1.44 },
  troll: { hr: 0.55, cou: -0.34, hanche: -1.1, larg: 0.42, tete: 1.4, corps: 0.82, bas: -1.43 },
  livreur: { hr: 0.55, cou: -0.27, hanche: -1.1, larg: 0.4, tete: 1.45, corps: 0.8, bas: -1.44 },
  arbitre: { hr: 0.55, cou: -0.27, hanche: -1.1, larg: 0.4, tete: 1.45, corps: 0.8, bas: -1.44 },
  dore: { hr: 0.55, cou: -0.27, hanche: -1.1, larg: 0.4, tete: 1.45, corps: 0.8, bas: -1.44 },
  "pere-noel": { hr: 0.55, cou: -0.28, hanche: -1.1, larg: 0.44, tete: 1.45, corps: 0.8, bas: -1.44 },
} as const satisfies Record<string, Proportions>;

/** La figurine de base (`base.corps`) : un jeu la pose à la place d'une figurine qui n'a pas de modèle animé (celles de l'atelier). */
export const PROPORTIONS_BASE: Proportions = PROPORTIONS.arbitre;

export type IdAnimable = keyof typeof PROPORTIONS;
export const estAnimable = (x: unknown): x is IdAnimable => typeof x === "string" && Object.hasOwn(PROPORTIONS, x);
