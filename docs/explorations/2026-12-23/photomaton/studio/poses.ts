/** Toutes les poses, valables pour toutes les figurines. */
import type { Pose, PoseBras, Tenue } from "./corps";

const long: PoseBras = { u: [0.42, -0.9, 0.05], f: [0.22, -0.95, 0.22], main: "detendue", paume: [-0.6, 0, 0.5] };
const hanche: PoseBras = { vers: "hanche", main: "poing" };
const ciel: PoseBras = { u: [0.72, 0.68, 0.08], f: [0.38, 0.92, 0.08], main: "ouverte", paume: [0, 0, 1] };
const muscle: PoseBras = { u: [0.98, 0.02, 0.12], f: [0.16, 0.97, 0.14], main: "poing", paume: [-1, 0, 0.3] };

export const POSES = {
  naturelle: { nom: "Naturelle", famille: "Tranquille", g: long, d: long },
  hanches: { nom: "Mains sur les hanches", famille: "Tranquille", g: hanche, d: hanche, tete: { hoche: -0.05 } },
  contraposto: { nom: "Une main sur la hanche", famille: "Tranquille", g: hanche, d: long, tronc: { penche: 0.06 }, tete: { penche: -0.08 } },
  croises: { nom: "Bras croisés", famille: "Tranquille", g: { vers: "croise", main: "detendue" }, d: { vers: "croiseDessous", main: "poing" }, tete: { hoche: 0.04 } },
  pensif: { nom: "Le penseur", famille: "Tranquille", g: { vers: "menton", main: "poing" }, d: { vers: "croiseDessous", main: "detendue" }, tete: { penche: 0.1 } },
  coeur: { nom: "Main sur le cœur", famille: "Tranquille", g: { vers: "coeur", main: "detendue" }, d: long, tete: { penche: 0.08 } },
  salut: { nom: "Coucou", famille: "Salut", g: { u: [0.86, 0.45, 0.2], f: [0.3, 0.94, 0.15], main: "ouverte", paume: [0, 0, 1] }, d: long, tronc: { penche: -0.05 }, tete: { penche: -0.1 } },
  pouce: { nom: "Pouce levé", famille: "Salut", g: { u: [0.55, -0.6, 0.55], f: [0.1, 0.12, 1], main: "pouce", paume: [-1, 0, 0] }, d: hanche },
  deuxPouces: { nom: "Deux pouces", famille: "Salut", g: { u: [0.55, -0.55, 0.6], f: [0.12, 0.15, 1], main: "pouce", paume: [-1, 0, 0] }, d: { u: [0.55, -0.55, 0.6], f: [0.12, 0.15, 1], main: "pouce", paume: [-1, 0, 0] } },
  paix: { nom: "V de la victoire", famille: "Salut", g: { u: [0.85, 0.1, 0.45], f: [0.15, 0.95, 0.35], main: "victoire", paume: [0, 0, 1] }, d: hanche, tronc: { penche: -0.06 }, tete: { penche: -0.14 } },
  toi: { nom: "C'est toi", famille: "Salut", g: { u: [0.5, -0.1, 0.85], f: [0.05, 0.02, 1], main: "index", paume: [-1, 0, 0] }, d: hanche, tronc: { avance: 0.06, tourne: -0.12 } },
  militaire: { nom: "Garde-à-vous", famille: "Salut", g: { vers: "front", main: "detendue" }, d: { u: [0.3, -0.95, 0], f: [0.16, -0.98, 0.05], main: "detendue", paume: [-1, 0, 0] } },
  victoire: { nom: "Bras en l'air", famille: "Fête", g: ciel, d: ciel, tete: { hoche: -0.1 } },
  poing: { nom: "Poing levé", famille: "Fête", g: { u: [0.7, 0.7, 0.1], f: [0.25, 0.96, 0.05], main: "poing", paume: [-0.5, 0, 0.8] }, d: hanche, tronc: { penche: -0.07 }, tete: { hoche: -0.06 } },
  saut: { nom: "Saut de joie", famille: "Fête", g: ciel, d: ciel, saut: 0.42, jambes: { g: 0.35, d: -0.75, ecart: 0.28 }, tete: { hoche: -0.12 } },
  numeroUn: { nom: "Numéro un", famille: "Fête", g: { u: [0.72, 0.68, 0.1], f: [0.3, 0.95, 0.06], main: "index", paume: [0, 0, 1] }, d: hanche },
  dab: { nom: "Le dab", famille: "Fête", g: { u: [0.92, 0.36, 0.05], f: [0.9, 0.42, 0.06], main: "detendue", paume: [0, 0, 1] }, d: { u: [0.5, 0.25, 0.85], f: [-0.75, 0.5, 0.42], main: "detendue", paume: [0, 0, -1] }, tete: { tourne: -0.4, hoche: 0.3, penche: 0.16 }, tronc: { penche: 0.08 } },
  danse: { nom: "En pleine danse", famille: "Fête", g: { u: [0.9, 0.35, 0.2], f: [-0.15, 0.95, 0.3], main: "index", paume: [0, 0, 1] }, d: { u: [0.85, -0.5, 0.1], f: [0.6, -0.6, 0.55], main: "ouverte", paume: [0, -1, 0] }, tronc: { penche: -0.14, tourne: 0.2 }, tete: { penche: 0.2 }, jambes: { g: 0.5, d: -0.15, ecart: 0.18 } },
  muscles: { nom: "Les muscles", famille: "Frime", g: muscle, d: muscle, tete: { tourne: 0.3 } },
  biceps: { nom: "Un biceps", famille: "Frime", g: muscle, d: hanche, tete: { tourne: 0.45 }, tronc: { penche: 0.05 } },
  selfie: { nom: "Selfie", famille: "Frime", g: { u: [0.62, 0.32, 0.75], f: [0.3, 0.42, 0.86], main: "detendue", paume: [-0.7, 0.4, 0] }, d: { u: [0.85, 0.1, 0.4], f: [0.1, 0.95, 0.4], main: "victoire", paume: [0, 0, 1] }, tronc: { penche: 0.12 }, tete: { penche: 0.14 } },
  bisou: { nom: "Bisou volant", famille: "Frime", g: { vers: "bouche", main: "detendue" }, d: long, tete: { penche: 0.12 } },
  epaule: { nom: "Bras sur l'épaule", famille: "Ensemble", g: { vers: "voisin", main: "detendue" }, d: { vers: "voisin", main: "detendue" } },
  epauleGauche: { nom: "Un bras autour, un pouce", famille: "Ensemble", g: { vers: "voisin", main: "detendue" }, d: { u: [0.55, -0.55, 0.6], f: [0.12, 0.15, 1], main: "pouce", paume: [-1, 0, 0] } },
  oreilles: { nom: "Les oreilles de lapin", famille: "Ensemble", g: { u: [0.86, 0.5, -0.05], f: [0.55, 0.83, -0.05], main: "victoire", paume: [0, 0, 1] }, d: hanche, tete: { penche: -0.08 } },
  assis: { nom: "Assis", famille: "Au sol", g: { vers: "genou", main: "detendue" }, d: { vers: "genou", main: "detendue" }, assis: true, jambes: { ecart: 0.14 } },
  assisCool: { nom: "Assis, en arrière", famille: "Au sol", g: { u: [0.6, -0.65, -0.55], f: [0.25, -0.9, -0.35], main: "ouverte", paume: [0, 0.2, 1] }, d: { u: [0.6, -0.65, -0.55], f: [0.25, -0.9, -0.35], main: "ouverte", paume: [0, 0.2, 1] }, assis: true, jambes: { ecart: 0.2, g: 0.12 }, tronc: { avance: -0.2 }, tete: { hoche: 0.12 } },
  peur: { nom: "Oh non", famille: "Drame", g: { vers: "joue", main: "ouverte" }, d: { vers: "joue", main: "ouverte" }, tete: { hoche: 0.04 } },
  facepalm: { nom: "Je ne veux pas voir", famille: "Drame", g: { vers: "yeux", main: "detendue" }, d: { vers: "yeux", main: "detendue" }, tete: { hoche: 0.24, penche: -0.06 }, tronc: { avance: 0.08 } },
  abattu: { nom: "Abattu", famille: "Drame", g: { u: [0.2, -0.97, 0.12], f: [0.02, -0.98, 0.2], main: "detendue", paume: [-1, 0, 0] }, d: { u: [0.2, -0.97, 0.12], f: [0.02, -0.98, 0.2], main: "detendue", paume: [-1, 0, 0] }, tete: { hoche: 0.32 }, tronc: { avance: 0.16 } },
  hausse: { nom: "Aucune idée", famille: "Drame", g: { u: [0.75, -0.6, 0.2], f: [0.85, 0.42, 0.35], main: "ouverte", paume: [0, 1, 0.25] }, d: { u: [0.75, -0.6, 0.2], f: [0.85, 0.42, 0.35], main: "ouverte", paume: [0, 1, 0.25] }, tete: { penche: 0.18 } },
  combat: { nom: "En garde", famille: "Drame", g: { u: [0.5, -0.5, 0.65], f: [-0.25, 0.75, 0.62], main: "poing", paume: [-1, 0, -0.2] }, d: { u: [0.55, -0.4, 0.75], f: [-0.2, 0.55, 0.82], main: "poing", paume: [-1, 0, -0.2] }, tronc: { avance: 0.08, tourne: 0.3 }, jambes: { g: 0.25, d: -0.25 } },
  sieste: { nom: "Sieste debout", famille: "Drame", g: { vers: "joue", main: "detendue" }, d: { vers: "croiseDessous", main: "detendue" }, tete: { penche: 0.32, hoche: 0.1 } },
} as const satisfies Record<string, Pose>;
export type NomPose = keyof typeof POSES;

const porter: PoseBras = { u: [0.55, -0.62, 0.55], f: [0.08, 0.28, 0.95], main: "poing", paume: [-1, 0, 0] };
const brandir: PoseBras = { u: [0.72, 0.62, 0.25], f: [0.35, 0.92, 0.2], main: "poing", paume: [-0.7, 0, 0.6] };
/** Ce qu'une main peut tenir : le modèle, et comment. */
export const OBJETS: Record<string, { nom: string; modele: string; tenue: Tenue }> = {
  megaphone: { nom: "Porte-voix", modele: "megaphone", tenue: { bras: { u: [0.7, -0.05, 0.7], f: [-0.15, 0.62, 0.75], main: "poing", paume: [-1, 0, 0] }, haut: [0, 1, 0.1], avant: [0.35, 0.15, 1], echelle: 1.15 } },
  sceptre: { nom: "Sceptre", modele: "sceptre", tenue: { bras: { u: [0.75, -0.55, 0.35], f: [0.4, 0.3, 0.86], main: "poing", paume: [-1, 0, 0] }, haut: [0.05, 1, 0.05], avant: [0, 0, 1] } },
  baton: { nom: "Bâton de marche", modele: "baton", tenue: { bras: { u: [0.75, -0.55, 0.35], f: [0.4, 0.3, 0.86], main: "poing", paume: [-1, 0, 0] }, haut: [0.08, 1, 0.06], avant: [0, 0, 1] } },
  bouclier: { nom: "Roue de la chance", modele: "bouclier", tenue: { bras: { u: [0.6, -0.55, 0.55], f: [-0.25, 0.1, 0.95], main: "poing", paume: [-1, 0, 0] }, haut: [0, 1, 0], avant: [0.25, 0, 1] } },
  tablette: { nom: "Courbe des transferts", modele: "tablette", tenue: { bras: porter, haut: [0, 1, 0.1], avant: [-0.1, 0, 1] } },
  miel: { nom: "Pot de miel", modele: "miel", tenue: { bras: { ...porter, main: "detendue", paume: [0, 1, 0] }, haut: [0, 1, 0], avant: [0, 0, 1] } },
  maillet: { nom: "Maillet", modele: "maillet", tenue: { bras: brandir, haut: [0.25, 1, 0.1], avant: [0, 0, 1] } },
  casque: { nom: "Casque de mineur", modele: "casque", tenue: { bras: { ...porter, main: "detendue", paume: [0, 1, 0] }, haut: [0, 1, 0], avant: [0, 0, 1] } },
  feutre: { nom: "Feutre", modele: "feutre", tenue: { bras: { u: [0.72, 0.4, 0.4], f: [0.3, 0.9, 0.3], main: "poing", paume: [-0.4, 0, 0.8] }, haut: [-0.15, 1, 0.1], avant: [0, 0, 1] } },
  chatRoux: { nom: "Le chat roux", modele: "chat-roux", tenue: { bras: { u: [0.5, -0.75, 0.42], f: [-0.4, 0.05, 0.9], main: "detendue", paume: [0, 1, 0] }, deux: { u: [0.5, -0.75, 0.42], f: [-0.55, 0.0, 0.83], main: "detendue", paume: [-0.6, 0.7, 0] }, haut: [0, 1, 0], avant: [0, 0, 1] } },
  album: { nom: "Album", modele: "album", tenue: { bras: porter, haut: [0.08, 1, 0.05], avant: [-0.1, 0, 1] } },
  micro: { nom: "Micro", modele: "micro", tenue: { bras: { u: [0.6, -0.5, 0.65], f: [-0.45, 0.72, 0.55], main: "poing", paume: [-1, 0, 0] }, haut: [-0.25, 0.95, -0.3], avant: [0, 0.3, 1] } },
  cloche: { nom: "Cloche d'or", modele: "cloche-or", tenue: { bras: brandir, haut: [0.05, 1, 0], avant: [0, 0, 1], echelle: 1.1 } },
  pancarte: { nom: "Pancarte", modele: "pancarte", tenue: { bras: { u: [0.6, -0.2, 0.8], f: [-0.1, 0.55, 0.85], main: "poing", paume: [-1, 0, 0] }, haut: [0.05, 1, 0], avant: [0, 0, 1] } },
  ballon: { nom: "Ballon", modele: "ballon", tenue: { bras: { u: [0.6, -0.68, 0.45], f: [0.35, 0.1, 0.92], main: "detendue", paume: [0, 1, 0.1] }, haut: [0, 1, 0], avant: [0, 0, 1] } },
  coeur: { nom: "Cœur", modele: "coeur", tenue: { bras: { u: [0.6, -0.35, 0.7], f: [0.05, 0.75, 0.66], main: "poing", paume: [-1, 0, 0] }, haut: [0.1, 1, 0], avant: [0, 0, 1] } },
};
