/**
 * Les façades du kit de décor (docs/design/decor/), vues de face, rangées dans facades.webp (le jour)
 * et facades-nuit.webp (les fenêtres allumées). Fichier écrit par docs/design/decor/planche.py : ne pas le modifier à la main.
 * rect : place dans la planche, en pixels (96 par unité du jeu). largeur, haut, corniche : en unités du jeu.
 * vitrine : bords de la vitrine, depuis le milieu de la façade. Le bandeau de l'enseigne va de 1,62 à 1,88 de haut.
 */
export type Facade = { id: string; rect: [number, number, number, number]; largeur: number; haut: number; corniche: number; mur: string; bois: string; store: string | null; vitrine: [number, number]; enseigne: string };

export const PX_FACADE = 96;

export const FACADES: readonly Facade[] = [
  { id: "cafe", rect: [0, 0, 470, 603], largeur: 4.9, haut: 6.28, corniche: 4.95, mur: "#f0cbbd", bois: "#2f4a5c", store: "#b8473a", vitrine: [-2.10, 1.00], enseigne: "CAFÉ" },
  { id: "banque", rect: [472, 0, 557, 704], largeur: 5.8, haut: 7.33, corniche: 6.00, mur: "#ece2cc", bois: "#6b2c2a", store: null, vitrine: [-2.55, 1.45], enseigne: "BANQUE" },
  { id: "tabac", rect: [1031, 0, 470, 518], largeur: 4.9, haut: 5.40, corniche: 4.95, mur: "#a9503a", bois: "#355c45", store: "#3f7a66", vitrine: [-2.10, 1.00], enseigne: "TABAC" },
  { id: "impots", rect: [0, 706, 557, 619], largeur: 5.8, haut: 6.45, corniche: 6.00, mur: "#d6dadb", bois: "#1f3a5f", store: null, vitrine: [-2.55, 2.55], enseigne: "IMPÔTS" },
  { id: "boulangerie", rect: [559, 706, 384, 502], largeur: 4.0, haut: 5.23, corniche: 3.90, mur: "#f1dd9c", bois: "#7a5a2c", store: "#b8473a", vitrine: [-1.65, 0.55], enseigne: "BOULANGERIE" },
  { id: "pharmacie", rect: [945, 706, 384, 603], largeur: 4.0, haut: 6.28, corniche: 4.95, mur: "#cfdcc4", bois: "#2f5a3f", store: "#3f7a66", vitrine: [-1.65, 0.55], enseigne: "PHARMACIE" },
  { id: "mercato", rect: [1331, 706, 470, 603], largeur: 4.9, haut: 6.28, corniche: 4.95, mur: "#e7dcc6", bois: "#22292c", store: "#b8473a", vitrine: [-2.10, 1.00], enseigne: "MERCATO" },
  { id: "pressing", rect: [0, 1327, 470, 704], largeur: 4.9, haut: 7.33, corniche: 6.00, mur: "#c9dbe3", bois: "#2b2f33", store: "#2f4a5c", vitrine: [-2.10, 1.00], enseigne: "PRESSING" },
];
