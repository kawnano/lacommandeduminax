/**
 * Les façades du kit de décor (docs/design/decor/), vues de face, rangées dans facades.webp (le jour)
 * et facades-nuit.webp (les fenêtres allumées). Fichier écrit par docs/design/decor/planche.py : ne pas le modifier à la main.
 * rect : place dans la planche, en pixels (96 par unité du jeu). largeur, haut, corniche : en unités du jeu.
 * vitrine : bords de la vitrine, depuis le milieu de la façade. Le bandeau de l'enseigne va de 1,62 à 1,88 de haut.
 */
export type Facade = { id: string; rect: [number, number, number, number]; largeur: number; haut: number; corniche: number; mur: string; bois: string; store: string | null; vitrine: [number, number]; enseigne: string };

export const PX_FACADE = 96;

export const FACADES: readonly Facade[] = [
  { id: "cafe", rect: [0, 0, 470, 603], largeur: 4.9, haut: 6.28, corniche: 4.95, mur: "#f6c3bb", bois: "#c62a1b", store: "#c62a1b", vitrine: [-2.10, 1.00], enseigne: "CAFÉ" },
  { id: "banque", rect: [472, 0, 557, 704], largeur: 5.8, haut: 7.33, corniche: 6.00, mur: "#f1e8d6", bois: "#2b3f7a", store: null, vitrine: [-2.55, 1.45], enseigne: "BANQUE" },
  { id: "tabac", rect: [1031, 0, 470, 518], largeur: 4.9, haut: 5.40, corniche: 4.95, mur: "#d4603f", bois: "#2f7d4f", store: "#2f7d4f", vitrine: [-2.10, 1.00], enseigne: "TABAC" },
  { id: "impots", rect: [0, 706, 557, 619], largeur: 5.8, haut: 6.45, corniche: 6.00, mur: "#c6d1d7", bois: "#2b3f7a", store: null, vitrine: [-2.55, 2.55], enseigne: "IMPÔTS" },
  { id: "boulangerie", rect: [559, 706, 384, 502], largeur: 4.0, haut: 5.23, corniche: 3.90, mur: "#f7d978", bois: "#9a5f2a", store: "#3b6fb6", vitrine: [-1.65, 0.55], enseigne: "BOULANGERIE" },
  { id: "pharmacie", rect: [945, 706, 384, 603], largeur: 4.0, haut: 6.28, corniche: 4.95, mur: "#cde8c4", bois: "#2f7d4f", store: "#2f7d4f", vitrine: [-1.65, 0.55], enseigne: "PHARMACIE" },
  { id: "mercato", rect: [1331, 706, 470, 603], largeur: 4.9, haut: 6.28, corniche: 4.95, mur: "#f4e7cc", bois: "#1d2733", store: "#f2c230", vitrine: [-2.10, 1.00], enseigne: "MERCATO" },
  { id: "pressing", rect: [0, 1327, 470, 704], largeur: 4.9, haut: 7.33, corniche: 6.00, mur: "#bfe1f2", bois: "#2b3f7a", store: "#2b3f7a", vitrine: [-2.10, 1.00], enseigne: "PRESSING" },
  { id: "snack", rect: [472, 1327, 384, 418], largeur: 4.0, haut: 4.35, corniche: 3.90, mur: "#e9823f", bois: "#c62a1b", store: "#f2c230", vitrine: [-1.65, 0.55], enseigne: "SNACK" },
  { id: "loto", rect: [858, 1327, 470, 603], largeur: 4.9, haut: 6.28, corniche: 4.95, mur: "#e4d3f2", bois: "#5b3a8a", store: "#7b5cff", vitrine: [-2.10, 1.00], enseigne: "LOTO" },
  { id: "huissier", rect: [1330, 1327, 557, 704], largeur: 5.8, haut: 7.33, corniche: 6.00, mur: "#ddd5c6", bois: "#6b2c2a", store: null, vitrine: [-2.55, 1.45], enseigne: "HUISSIER" },
  { id: "fromages", rect: [0, 2033, 470, 603], largeur: 4.9, haut: 6.28, corniche: 4.95, mur: "#fff0b0", bois: "#d08a1e", store: "#e08a1e", vitrine: [-2.10, 1.00], enseigne: "FROMAGES" },
  { id: "barbier", rect: [472, 2033, 384, 603], largeur: 4.0, haut: 6.28, corniche: 4.95, mur: "#7f97b8", bois: "#16191b", store: "#c62a1b", vitrine: [-1.65, 0.55], enseigne: "BARBIER" },
  { id: "primeur", rect: [858, 2033, 470, 502], largeur: 4.9, haut: 5.23, corniche: 3.90, mur: "#e7f1cc", bois: "#2f7d4f", store: "#2f9e6e", vitrine: [-2.10, 1.00], enseigne: "PRIMEUR" },
];
