/**
 * Ce que fait la figurine entière : poses, victoires, entrées en scène. Des formules sans modèle : elles vont à toutes les figurines, et à
 * celles qui viendront. `u` : l'avancement de 0 à 1 ; `t` : le temps en secondes.
 */
import type { NomExpression } from "@/lib/expressions";

export type Geste = {
  x: number; y: number; z: number;
  /** Degrés, autour du milieu du corps (`pivot` : 0 aux pieds, 1 au milieu). */
  rx: number; ry: number; rz: number; pivot: number;
  /** Écrasée (positif : étirée). */
  ecrase: number; s: number;
  tx: number; ty: number; tz: number;
  jD: number; jG: number;
  /** Les bras levés, en degrés (celles qui en ont de libres). */
  bD: number; bG: number;
  /** 0 : là, 1 : dissoute. */
  fondu: number; flash: number;
  humeur?: NomExpression;
  /** Le sol tremble. */
  choc: number;
};
export const repos = (): Geste => ({ x: 0, y: 0, z: 0, rx: 0, ry: 0, rz: 0, pivot: 0, ecrase: 0, s: 1, tx: 0, ty: 0, tz: 0, jD: 0, jG: 0, bD: 0, bG: 0, fondu: 0, flash: 0, choc: 0 });

/** Un jet de petits volumes : lequel, combien, d'où, comment. */
export type Jet = { fx: string; n: number; mode: "gerbe" | "pluie" | "anneau" | "tourbillon" | "chute" | "montee"; a: number; duree?: number; taille?: number;
  /** Il part du compagnon, pas de la figurine. */
  ami?: boolean };
export type Fait = { id: string; nom: string; obtention: string; prix?: number; comment?: string; collection?: string; exemple?: number[]; teinte: string; duree: number; signe: string; jets?: Jet[]; faire: (g: Geste, u: number, t: number) => void };

const { sin, cos, PI, abs, min, max, pow } = Math;
const borne = (x: number, a = 0, b = 1) => max(a, min(b, x));
/** De 0 à 1 entre a et b, en douceur. */
export const pente = (a: number, b: number, x: number) => { const v = borne((x - a) / (b - a)); return v * v * (3 - 2 * v); };
const entre = (u: number, a: number, b: number) => borne((u - a) / (b - a));
const saut = (v: number) => 4 * v * (1 - v);
export const rebond = (v: number) => { const n = 7.5625, d = 2.75; return v < 1 / d ? n * v * v : v < 2 / d ? n * (v -= 1.5 / d) * v + 0.75 : v < 2.5 / d ? n * (v -= 2.25 / d) * v + 0.9375 : n * (v -= 2.625 / d) * v + 0.984375; };
export const elan = (v: number) => 1 + 2.7 * pow(v - 1, 3) + 1.7 * pow(v - 1, 2);

export const POSES: Fait[] = [
  { id: "pose-naturel", nom: "Naturel", obtention: "bazar", prix: 0, teinte: "#cfd8dc", duree: 0, signe: "naturel", faire: (g, _u, t) => { g.tz = 2 * sin(t * 0.9); g.ty = 5 * sin(t * 0.5); } },
  { id: "pose-frime", nom: "La frime", obtention: "bazar", prix: 90, teinte: "#f1b24a", duree: 0, signe: "frime", faire: (g, _u, t) => { g.ry = -24; g.rz = -6; g.tz = 9 + 2 * sin(t * 1.8); g.tx = -8; g.ty = 20; g.jG = 14; g.bG = 34; g.humeur = "malicieux"; g.ecrase = 0.012 * sin(t * 3.6); } },
  { id: "pose-heros", nom: "Le héros", obtention: "bazar", prix: 110, teinte: "#4f7fd9", duree: 0, signe: "heros", faire: (g, _u, t) => { g.y = 0.55 + 0.07 * sin(t * 2); g.rx = 34; g.pivot = 1; g.tx = -30; g.jD = -16 + 4 * sin(t * 4); g.jG = -26; g.bD = 95; g.bG = 20; g.ry = 28; g.rz = 4 * sin(t * 1.3); g.humeur = "fier"; } },
  { id: "pose-poirier", nom: "Le poirier", obtention: "bazar", prix: 120, teinte: "#59b27a", duree: 0, signe: "poirier", faire: (g, _u, t) => { g.rz = 180 + 5 * sin(t * 1.7); g.pivot = 1; g.jD = 22 * sin(t * 2.6); g.jG = -22 * sin(t * 2.6); g.humeur = "effort"; g.ecrase = 0.015 * sin(t * 5); } },
  { id: "pose-boude", nom: "Il boude", obtention: "bazar", prix: 60, teinte: "#8a93a8", duree: 0, signe: "boude", faire: (g, _u, t) => { g.ry = 152; g.ty = 26 * pente(0.6, 0.9, sin(t * 0.8)); g.tx = 12; g.humeur = "boude"; } },
  { id: "pose-sieste", nom: "La sieste", obtention: "bazar", prix: 80, teinte: "#6d6bb8", duree: 0, signe: "sieste", faire: (g, _u, t) => { g.rz = 82; g.pivot = 0; g.y = 0.42; g.x = 0.95; g.rx = 0; g.ecrase = 0.02 * sin(t * 1.6); g.jD = 10; g.jG = -8; g.humeur = "dort"; } },
  { id: "pose-danse", nom: "Le pas chassé", obtention: "bazar", prix: 130, teinte: "#e2609a", duree: 0, signe: "danse", faire: (g, _u, t) => { const b = t * 5.2; g.x = 0.13 * sin(b / 2); g.rz = 8 * sin(b / 2); g.y = 0.07 * abs(sin(b)); g.jD = 26 * max(0, sin(b)); g.jG = 26 * max(0, -sin(b)); g.tz = -10 * sin(b / 2); g.ry = 16 * sin(b / 2); g.bD = 30 + 26 * sin(b); g.bG = 30 - 26 * sin(b); g.ecrase = 0.05 * sin(b * 2); g.humeur = "content"; } },
  { id: "pose-equilibre", nom: "Sur un pied", obtention: "bazar", prix: 70, teinte: "#e8895a", duree: 0, signe: "equilibre", faire: (g, _u, t) => { g.rz = -9 + 5 * sin(t * 3.1) + 2 * sin(t * 7); g.jG = 52; g.tz = 12 - 5 * sin(t * 3.1); g.bD = 42 + 16 * sin(t * 6); g.bG = 42 + 16 * sin(t * 6 + 1); g.humeur = "concentre"; } },
];

export const VICTOIRES: Fait[] = [
  { id: "vic-salto", nom: "Le salto", obtention: "bazar", prix: 120, teinte: "#4e8fe0", duree: 1.9, signe: "salto", jets: [{ fx: "fx-etoile", n: 12, mode: "gerbe", a: 0.62 }], faire: (g, u) => { const e = entre(u, 0, 0.16), v = entre(u, 0.16, 0.62), a = entre(u, 0.62, 1); g.pivot = 1; g.ecrase = -0.22 * sin(PI * e) - 0.2 * sin(PI * entre(u, 0.62, 0.78)); g.y = 1.25 * saut(v); g.rx = -360 * pente(0, 1, v); g.humeur = a > 0 ? "victoire" : "effort"; g.bD = g.bG = 75 * pente(0, 0.3, a); g.jD = g.jG = 40 * saut(v); g.choc = a > 0 && a < 0.2 ? 1 - a * 5 : 0; } },
  { id: "vic-toupie", nom: "La toupie", obtention: "bazar", prix: 90, teinte: "#f08a3c", duree: 2.2, signe: "toupie", jets: [{ fx: "fx-confetti", n: 22, mode: "tourbillon", a: 0.15 }], faire: (g, u, t) => { const v = pente(0, 0.75, u); g.ry = 1800 * v; g.ecrase = 0.14 * sin(PI * entre(u, 0, 0.75)); g.bD = g.bG = 88 * sin(PI * entre(u, 0, 0.8)); const e = entre(u, 0.75, 1); g.rz = 13 * sin(e * 14) * (1 - e); g.tz = -14 * sin(e * 14) * (1 - e); g.humeur = e > 0 ? "ko" : "rire"; void t; } },
  { id: "vic-sumo", nom: "Le sumo", obtention: "bazar", prix: 100, teinte: "#c9503d", duree: 2.6, signe: "sumo", jets: [{ fx: "fx-nuage", n: 8, mode: "anneau", a: 0.4 }, { fx: "fx-nuage", n: 10, mode: "anneau", a: 0.8 }], faire: (g, u) => { const v = u < 0.5 ? u * 2 : u * 2 - 1, c = u < 0.5 ? 1 : -1, h = sin(PI * entre(v, 0.05, 0.78)); g.rz = -17 * c * h; if (c > 0) g.jG = 24 * h; else g.jD = 24 * h; g.tz = 10 * c * h; g.y = 0.12 * h; const p = entre(v, 0.78, 1); g.ecrase = p > 0 ? -0.2 * (1 - p) : 0.03 * h; g.choc = p > 0 ? 1.4 * (1 - p) : 0; g.humeur = "rage"; g.bD = g.bG = 26 * h; } },
  { id: "vic-fusee", nom: "Le décollage", obtention: "bazar", prix: 180, teinte: "#40327e", duree: 3, signe: "fusee", jets: [{ fx: "fx-nuage", n: 14, mode: "anneau", a: 0.22 }, { fx: "fx-etoile", n: 14, mode: "pluie", a: 0.45 }, { fx: "fx-nuage", n: 8, mode: "anneau", a: 0.76 }], faire: (g, u, t) => { const a = entre(u, 0, 0.22), v = entre(u, 0.22, 0.48), d = entre(u, 0.6, 0.76), f = entre(u, 0.76, 1); if (u < 0.22) { g.x = 0.035 * sin(t * 90) * a; g.ecrase = -0.18 * a; g.humeur = "effort"; } else if (u < 0.6) { g.y = 5 * v * v; g.ecrase = 0.22; g.humeur = "choque"; g.jD = 6 * sin(t * 40); } else { g.y = 5 * (1 - d * d); g.ecrase = d < 1 ? 0.18 : -0.34 * (1 - f) * cos(f * 12); g.choc = d >= 1 ? 1.6 * (1 - min(1, f * 3)) : 0; g.humeur = f > 0.35 ? "fier" : "peur"; g.bD = g.bG = d < 1 ? 80 : 40 * f; } } },
  { id: "vic-glisse", nom: "La glissade", obtention: "bazar", prix: 140, teinte: "#2d9d94", duree: 2.8, signe: "glisse", jets: [{ fx: "fx-note", n: 9, mode: "montee", a: 0.1 }], faire: (g, u, t) => { const v = sin(2 * PI * u); g.ry = 72; g.x = -0.5 * v; g.jD = 24 * sin(t * 9); g.jG = -24 * sin(t * 9); g.rx = -9; g.tx = 9 * sin(t * 9); g.y = 0; g.humeur = "siffle"; const e = pente(0.88, 1, u); g.ry = 72 * (1 - e); g.x *= 1 - e; } },
  { id: "vic-geant", nom: "Le géant", obtention: "exploit", comment: "Gagne dix fois de suite", exemple: [6, 10], collection: "epreuves", teinte: "#7b3fb0", duree: 2.6, signe: "geant", jets: [{ fx: "fx-eclair", n: 7, mode: "gerbe", a: 0.34 }], faire: (g, u, t) => { const a = elan(entre(u, 0.05, 0.36)), b = pente(0.8, 1, u); g.s = 1 + 0.42 * (u < 0.05 ? 0 : a) * (1 - b); g.x = u < 0.34 ? 0.02 * sin(t * 70) : 0; g.humeur = "crie"; g.bD = g.bG = 60 * a * (1 - b); g.choc = u > 0.3 && u < 0.42 ? 1 : 0; g.tx = -14 * a * (1 - b); } },
  { id: "vic-pluie", nom: "Le jackpot", obtention: "exploit", comment: "Atteins le 15e étage", exemple: [11, 15], collection: "epreuves", teinte: "#b8861f", duree: 3, signe: "jackpot", jets: [{ fx: "fx-piece", n: 34, mode: "pluie", a: 0.02 }], faire: (g, u, t) => { const b = t * 7; g.y = 0.2 * abs(sin(b)); g.ecrase = 0.09 * sin(b * 2); g.tx = -18; g.bD = 70 + 14 * sin(b); g.bG = 70 - 14 * sin(b); g.rz = 5 * sin(b); g.humeur = "emerveille"; void u; } },
  { id: "vic-coeur", nom: "Le bisou", obtention: "bazar", prix: 80, teinte: "#e6798f", duree: 2.1, signe: "bisou", jets: [{ fx: "fx-coeur", n: 10, mode: "montee", a: 0.4 }], faire: (g, u) => { const a = sin(PI * entre(u, 0, 0.45)), b = pente(0.45, 0.6, u); g.rx = 12 * a; g.tz = 8 * a - 10 * b * (1 - pente(0.85, 1, u)); g.humeur = u < 0.5 ? "bisou" : "clin"; g.ecrase = 0.05 * a; g.bG = 40 * a; } },
];

export const ENTREES: Fait[] = [
  { id: "ent-pouf", nom: "Pouf", obtention: "bazar", prix: 0, teinte: "#9aa7b4", duree: 0.9, signe: "pouf", jets: [{ fx: "fx-nuage", n: 12, mode: "gerbe", a: 0.02, taille: 1.3 }], faire: (g, u) => { g.s = u < 0.14 ? 0.001 : elan(entre(u, 0.14, 0.75)); g.humeur = "content"; } },
  { id: "ent-chute", nom: "Tombé du ciel", obtention: "bazar", prix: 110, teinte: "#5fa6dd", duree: 1.9, signe: "chute", jets: [{ fx: "fx-nuage", n: 14, mode: "anneau", a: 0.34 }], faire: (g, u, t) => { const v = entre(u, 0, 0.34), a = entre(u, 0.34, 1); g.y = 6 * (1 - v * v); g.rz = v < 1 ? 26 * sin(t * 18) : 0; g.pivot = 1; g.jD = v < 1 ? 34 * sin(t * 26) : 0; g.jG = v < 1 ? -34 * sin(t * 26) : 0; g.bD = g.bG = v < 1 ? 85 : 0; g.ecrase = v < 1 ? 0.1 : -0.46 * Math.exp(-5 * a) * cos(a * 16); g.choc = v < 1 ? 0 : 1.8 * (1 - min(1, a * 3)); g.humeur = v < 1 ? "crie" : a < 0.5 ? "ko" : "gene"; } },
  { id: "ent-tornade", nom: "La tornade", obtention: "bazar", prix: 140, teinte: "#3f7f8f", duree: 1.9, signe: "tornade", jets: [{ fx: "fx-nuage", n: 26, mode: "tourbillon", a: 0 }], faire: (g, u) => { const v = pente(0, 0.8, u); g.ry = -1440 * (1 - v) * (1 - v); g.s = 0.05 + 0.95 * pente(0.1, 0.62, u); g.y = 0.9 * sin(PI * entre(u, 0, 0.8)); g.humeur = u > 0.8 ? "ko" : "choque"; g.rz = 8 * sin(entre(u, 0.8, 1) * 14) * (1 - u) * 5; } },
  { id: "ent-eclair", collection: "peur", nom: "Le coup de tonnerre", obtention: "bazar", prix: 170, teinte: "#2f2a66", duree: 1.5, signe: "eclair", jets: [{ fx: "fx-eclair", n: 5, mode: "chute", a: 0 }, { fx: "fx-etoile", n: 12, mode: "gerbe", a: 0.24 }], faire: (g, u) => { const f = entre(u, 0.24, 0.7); g.s = u < 0.22 ? 0.001 : 1; g.flash = u < 0.22 ? 0 : 1 - f; g.choc = u > 0.22 ? 1.5 * (1 - f) : 0; g.ecrase = u > 0.22 ? 0.16 * (1 - f) * cos(f * 14) : 0; g.humeur = "malicieux"; } },
  { id: "ent-teleport", nom: "La téléportation", obtention: "bazar", prix: 200, teinte: "#1f6e78", duree: 1.8, signe: "teleport", jets: [{ fx: "fx-etoile", n: 14, mode: "montee", a: 0.1, taille: 0.6 }], faire: (g, u) => { g.fondu = 1 - pente(0.05, 0.85, u); g.y = 0.25 * (1 - pente(0.3, 1, u)); g.humeur = u < 0.8 ? "neutre" : "surpris"; } },
  { id: "ent-ressort", nom: "Le diable en boîte", obtention: "bazar", prix: 130, teinte: "#c14a86", duree: 1.7, signe: "ressort", jets: [{ fx: "fx-confetti", n: 26, mode: "gerbe", a: 0.1 }], faire: (g, u) => { const a = entre(u, 0.08, 1); g.y = u < 0.08 ? -2.6 : 0.95 * saut(borne(a / 0.45)); g.s = u < 0.08 ? 0.001 : min(1, a * 9); g.ecrase = 0.42 * Math.exp(-4 * a) * cos(a * 20); g.bD = g.bG = 90 * (1 - pente(0.4, 0.9, a)); g.humeur = "rire"; } },
  { id: "ent-jackpot", nom: "Livraison d'or", obtention: "exploit", comment: "Finis 100 commandes du jour", exemple: [42, 100], teinte: "#8a5a12", duree: 2.3, signe: "or", jets: [{ fx: "fx-piece", n: 40, mode: "chute", a: 0 }], faire: (g, u) => { const v = entre(u, 0.38, 0.62); g.y = u < 0.38 ? -2.6 : -1.6 * (1 - v) + 0.5 * saut(entre(u, 0.5, 0.8)); g.s = u < 0.38 ? 0.001 : 1; g.humeur = "victoire"; g.bD = g.bG = 82 * sin(PI * entre(u, 0.4, 1)); g.ecrase = -0.16 * sin(PI * entre(u, 0.8, 0.95)); } },
];

export const MINES: { id: string; nom: string; humeur: NomExpression; teinte: string; obtention: string; prix: number }[] = [
  { id: "mine-neutre", nom: "Au repos", humeur: "neutre", teinte: "#cfd8dc", obtention: "bazar", prix: 0 },
  { id: "mine-malicieux", nom: "Un sale coup en tête", humeur: "malicieux", teinte: "#8b5fbf", obtention: "bazar", prix: 40 },
  { id: "mine-amoureux", nom: "Le béguin", humeur: "amoureux", teinte: "#f0a0b4", obtention: "bazar", prix: 60 },
  { id: "mine-blase", nom: "Rien à faire", humeur: "blase", teinte: "#9aa39a", obtention: "bazar", prix: 40 },
  { id: "mine-rage", nom: "Mauvais perdant", humeur: "rage", teinte: "#dd6a4a", obtention: "bazar", prix: 50 },
  { id: "mine-fourire", nom: "Le fou rire", humeur: "fourire", teinte: "#f3c64f", obtention: "bazar", prix: 60 },
  { id: "mine-larmes", nom: "Le drame", humeur: "larmes", teinte: "#79aee0", obtention: "bazar", prix: 50 },
  { id: "mine-sceptique", nom: "Mon œil", humeur: "sceptique", teinte: "#c9a46a", obtention: "bazar", prix: 40 },
];

/** Des petits volumes qui tournent autour de la figurine. */
export const AURAS: { id: string; nom: string; fx: string[]; n: number; teinte: string; obtention: string; prix?: number; comment?: string; collection?: string; haut: number; r: number; vitesse: number }[] = [
  { id: "aura-etoiles", nom: "Trois étoiles", fx: ["fx-etoile"], n: 6, teinte: "#3b2a7a", obtention: "bazar", prix: 150, haut: 1.9, r: 0.82, vitesse: 0.9 },
  { id: "aura-coeurs", nom: "Le chouchou", fx: ["fx-coeur"], n: 6, teinte: "#f7c9cf", obtention: "bazar", prix: 140, haut: 1.4, r: 1, vitesse: 0.7 },
  { id: "aura-musique", nom: "Ça tourne en boucle", fx: ["fx-note"], n: 6, teinte: "#ffd36b", obtention: "bazar", prix: 160, haut: 1.3, r: 1.05, vitesse: 1.1 },
  { id: "aura-orage", collection: "peur", nom: "L'orage", fx: ["fx-nuage", "fx-eclair"], n: 8, teinte: "#4d5f86", obtention: "bazar", prix: 180, haut: 2.25, r: 0.62, vitesse: 0.5 },
  { id: "aura-fortune", nom: "La fortune", fx: ["fx-piece"], n: 9, teinte: "#17645f", obtention: "exploit", comment: "Gagne 1 000 Minax en tout", haut: 1.2, r: 1.1, vitesse: 1 },
];

/** Des décors de profil : une lumière, et de vrais volumes qui y flottent. */
export type Decor = { id: string; nom: string; fond: [string, string]; fx: string; n: number; mode: "derive" | "scintille" | "tombe" | "monte"; taille: number; obtention: string; prix?: number; comment?: string; collection?: string };
export const DECORS: Decor[] = [
  { id: "decor-ciel", nom: "Grand ciel", collection: "bain", fond: ["#d9f1ff", "#5fa8df"], fx: "fx-nuage", n: 14, mode: "derive", taille: 0.95, obtention: "bazar", prix: 120 },
  { id: "decor-nuit", nom: "Pluie d'étoiles", fond: ["#6a4fc4", "#1e1546"], fx: "fx-etoile", n: 30, mode: "scintille", taille: 0.27, obtention: "bazar", prix: 140 },
  { id: "decor-coffre", nom: "Salle des coffres", fond: ["#2f9c8d", "#0b3b3c"], fx: "fx-piece", n: 30, mode: "tombe", taille: 0.32, obtention: "bazar", prix: 190 },
  { id: "decor-coeur", nom: "Coup de cœur", fond: ["#ffe3e6", "#ee8fa3"], fx: "fx-coeur", n: 24, mode: "monte", taille: 0.33, obtention: "bazar", prix: 130 },
  { id: "decor-bal", nom: "Dernière danse", fond: ["#3f6fd6", "#121e52"], fx: "fx-confetti", n: 44, mode: "tombe", taille: 0.26, obtention: "bazar", prix: 150 },
  { id: "decor-studio", nom: "Le studio", fond: ["#ffe9a6", "#e8923a"], fx: "fx-note", n: 20, mode: "monte", taille: 0.38, obtention: "bazar", prix: 130 },
];
