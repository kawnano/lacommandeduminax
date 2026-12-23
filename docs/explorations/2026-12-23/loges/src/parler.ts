/** La loge en mots : ce que lit un lecteur d'écran, et ce qui se dit quand on range au clavier. Sans navigateur. */
import { surnomDansPhrase } from "@/lib/bande";
import type { Geste, Meuble } from "./format";
import { meubleDe, poseDe, SALLE, type Loge, type Objet } from "./monde";
import { MURS, SOLS } from "./piece";
import { METAUX } from "./profils";
import { COMPAGNONS } from "./vie";

const GESTES: Record<Geste, string> = {
  asseoir: "s'asseoir", dormir: "dormir", jouer: "jouer", danser: "danser", regarder: "regarder", frapper: "frapper", manger: "manger", admirer: "admirer",
  sonner: "faire sonner", miroir: "se regarder", arroser: "arroser", sauter: "sauter", fouiller: "fouiller",
};
export const faireAvec = (m: Meuble) => (m.geste ? GESTES[m.geste] : "");

/** Où est un objet, comme on le dirait en regardant la pièce. */
export function ouEst(loge: Loge, o: Objet): string {
  if (o.mur) return o.mur === "fond" ? "sur le mur du fond" : `sur le mur de ${o.mur}`;
  const support = loge.objets.find((q) => q.i === o.sur);
  if (support) return `sur : ${meubleDe(support).nom}`;
  const { x, z } = poseDe(loge, o);
  const large = x < -1.3 ? "à gauche" : x > 1.3 ? "à droite" : "";
  const long = z < -1.1 ? "au fond" : z > 1.1 ? "devant" : "";
  const zone = [long, large].filter(Boolean).join(" ") || "au milieu";
  return meubleDe(o).pose === "plafond" ? `au plafond, ${zone}` : zone;
}
const metres = (v: number) => `${(Math.round(Math.max(0, v) * 10) / 10).toLocaleString("fr")} m`;
/** Plus précis, pendant qu'on le pousse au clavier. */
export function ouPrecis(loge: Loge, o: Objet): string {
  const { x, y, z } = poseDe(loge, o);
  if (o.mur) return `${ouEst(loge, o)}, à ${metres(y)} du sol`;
  if (o.sur !== undefined) return ouEst(loge, o);
  return `${ouEst(loge, o)}, à ${metres(x + SALLE.l / 2)} du mur de gauche et ${metres(z + SALLE.p / 2)} du mur du fond`;
}
/** Vers où il regarde, en huitièmes de tour. */
export const versOu = (r = 0) => ["face à vous", "tourné devant à droite", "tourné vers la droite", "tourné au fond à droite", "dos à vous", "tourné au fond à gauche", "tourné vers la gauche", "tourné devant à gauche"][((r % 8) + 8) % 8];
export const nomTrophee = (o: Objet) => `trophée ${["de ", "d'", "d'"][o.c ?? 0]}${METAUX[(o.c ?? 0) as 0 | 1 | 2]}`;

/** Toute la loge en deux phrases. */
export function decrire(loge: Loge, hote: string): string {
  const mur = MURS.find((q) => q.id === loge.mur)?.nom;
  const sol = SOLS.find((q) => q.id === loge.sol)?.nom;
  const heure = { jour: "le jour", soir: "le soir", nuit: "la nuit" }[loge.heure];
  const gros = loge.objets.map(meubleDe).filter((m) => m.pose === "sol" || m.trophee).sort((a, b) => b.l * b.p * b.h - a.l * a.p * a.h);
  const noms = [...new Set(gros.map((m) => m.nom))].slice(0, 6).join(", ");
  const ami = loge.compagnon && COMPAGNONS[loge.compagnon]?.nom;
  return `La loge ${surnomDansPhrase(hote, { de: "de " })}, ${heure}. Murs : ${mur}. Sol : ${sol}. ${loge.objets.length} objets${noms ? `, dont ${noms}` : ""}.${ami ? ` Compagnon : ${ami}.` : ""}`;
}

/** Le nom d'une couleur, pour qu'un choix de couleurs ne soit pas « couleur 1, couleur 2 ». */
export function nomCouleur(hex: string): string {
  const n = parseInt(hex.slice(1, 7), 16);
  const [r, v, b] = [n >> 16, (n >> 8) & 255, n & 255].map((c) => c / 255);
  const max = Math.max(r, v, b);
  const min = Math.min(r, v, b);
  const l = (max + min) / 2;
  const d = max - min;
  const s = d ? d / (1 - Math.abs(2 * l - 1)) : 0;
  if (s < 0.12 || d < 0.05) return l > 0.88 ? "blanc" : l > 0.62 ? "gris clair" : l > 0.25 ? "gris" : "noir";
  const t = (60 * (max === r ? (v - b) / d + (v < b ? 6 : 0) : max === v ? (b - r) / d + 2 : (r - v) / d + 4)) % 360;
  if (l > 0.86) return t > 20 && t < 70 ? "crème" : "blanc";
  if (t >= 14 && t < 48 && l < 0.42) return "brun";
  if (t >= 20 && t < 50 && s < 0.5) return "beige";
  const nom = t < 14 || t >= 345 ? (l > 0.68 ? "rose" : "rouge") : t < 38 ? "orange" : t < 66 ? "jaune" : t < 165 ? "vert" : t < 195 ? "turquoise" : t < 255 ? "bleu" : t < 292 ? "violet" : "rose";
  return `${nom}${l < 0.27 ? " foncé" : l > 0.72 && nom !== "rose" ? " clair" : ""}`;
}
export const nomCouleurs = (c: readonly string[]) => [...new Set(c.slice(0, 2).map(nomCouleur))].join(" et ");
