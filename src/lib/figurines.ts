/**
 * L'avatar de chaque compte est une figurine 3D, jamais une photo (décision du PO du 17/12) :
 * celle que chacun choisit (une de la bande, ou la base, neutre, encore à peindre ; plusieurs comptes peuvent avoir la même).
 * Partout (profil, en-tête, awards, récap), on montre le même portrait standard de sa tête
 * (public/bande/portraits/, fait par docs/design/comptoir/figurines/portraits.mjs).
 *
 * Figurine personnalisée (l'atelier, 18/12) : son id est `perso.<compte>.<empreinte>` ; `portraitFigurine` et `imageFigurine`
 * donnent alors le portrait que le compte a enregistré (servi par /api/figurines/). Les écrans ne changent pas.
 * Ailleurs (images de la bande en pied, animateurs…), une figurine personnalisée compte comme la base (`figurineDeLaBande`).
 * Figurine rapide (Tierlist, 22/12) : son id est `rapide.<cinq chiffres>` et dit tout d'elle (src/lib/figurine-rapide.ts) ; le serveur
 * dessine son portrait. Seules les cartes de Tierlist en portent.
 * Voir docs/architecture/avatar-figurine.md.
 */
import type { ImageRef } from "./types";
import bande from "../components/site/bande.json";
import { figurineActuelle, figurineDuNom, SPECIALES, type Prenoms } from "./bande";

/** Les figurines de la bande (une par membre). */
export const FIGURINES: readonly string[] = bande.ids;

/** La figurine de base : celle de tous les inscrits qui ne sont pas dans la bande. */
export const FIGURINE_BASE = "base";

/** Les figurines spéciales (des personnages tout faits, hors des membres : src/lib/bande.ts). */
export { SPECIALES };

/** Toutes les figurines toutes faites qu'on peut prendre, dans l'ordre des écrans de choix : la base, les membres, les spéciales. */
export const A_CHOISIR: readonly string[] = [FIGURINE_BASE, ...FIGURINES, ...SPECIALES];

/** Une figurine qu'un compte peut prendre : un membre de la bande, une spéciale, ou la base. */
export function estFigurine(id: string): boolean {
  return A_CHOISIR.includes(id);
}

/**
 * L'adresse d'une image de la bande (`/bande/...`), avec l'empreinte des images (?v=, calculée par next.config.ts).
 * Ces images sont gardées un an par les navigateurs : sans elle, une figurine refaite resterait l'ancienne.
 */
export function imageBande(chemin: string): string {
  const v = process.env.BANDE_VERSION;
  return v ? `${chemin}?v=${v}` : chemin;
}

/** Le chemin d'une image de la bande, sans l'empreinte : pour la relire sur le disque. */
export function sansVersion(url: string): string {
  return url.replace(/\?v=[0-9a-f]+$/, "");
}

export const TAILLES_PORTRAIT = [128, 256, 512] as const;
const TAILLES = TAILLES_PORTRAIT;
export type TaillePortrait = (typeof TAILLES)[number];
type Taille = TaillePortrait;

const PERSO = /^perso\.([0-9a-z_-]{1,64})\.([0-9a-f]{8})$/;

/** L'id d'une figurine personnalisée : le compte qui l'a faite et l'empreinte de son apparence (src/lib/atelier.ts). */
export function idPerso(compteId: string, empreinte: string): string {
  return `perso.${compteId}.${empreinte}`;
}
/** Une figurine faite dans l'atelier ? Renvoie son compte et son empreinte. */
export function lirePerso(id: string | null | undefined): { compteId: string; empreinte: string } | null {
  const m = id ? PERSO.exec(id) : null;
  return m ? { compteId: m[1], empreinte: m[2] } : null;
}
/** La figurine de la bande à montrer quand il faut une image de la bande (en pied, animateur…) : la base pour une figurine personnalisée. */
export function figurineDeLaBande(id: string): string {
  return lirePerso(id) ? FIGURINE_BASE : id;
}

/** Les figurines qui n'ont pas de version de saison : le Père Noël de La lucarne porte déjà son bonnet. */
export const sansHabit = (id: string) => id === "pere-noel";

/**
 * Le portrait rond d'une figurine, à une taille (128, 256 ou 512 px de côté). La tête peut dépasser du rond par le haut.
 * `habit` : la version de saison (« -noel », le bonnet), quand le serveur sait déjà que la page la montrera
 * (sinon src/components/site/HabitsDeSaison.tsx la pose dans le navigateur).
 */
export function portraitFigurine(id: string, taille: Taille = 256, habit: "" | "-noel" = ""): string {
  const p = lirePerso(id);
  if (p) return `/api/figurines/${p.compteId}/${p.empreinte}-${taille}.webp`;
  if (id.startsWith("rapide.")) return imageBande(`/api/figurines/rapide/${id.slice(7)}-${taille}.webp`);
  return imageBande(`/bande/portraits/${id}${sansHabit(id) ? "" : habit}-${taille}.webp`);
}

/** Les trois tailles du portrait, pour `srcSet` : le navigateur prend la plus petite qui reste nette. */
export function srcSetFigurine(id: string): string {
  return TAILLES.map((t) => `${portraitFigurine(id, t)} ${t}w`).join(", ");
}

/**
 * Une image et sa version deux fois plus grande, à étaler sur un `<img>` : les écrans fins (Retina, téléphones) prennent la grande, les autres
 * gardent la légère. À utiliser dès qu'une image s'affiche plus grande que la moitié de son fichier, sinon elle est floue sur ces écrans.
 */
const nette = (src: string, double: string) => ({ src, srcSet: `${src} 1x, ${double} 2x` });
/** La figurine en pied (3 de large pour 4 de haut). */
export const enPied = (id: string) => nette(imageBande(`/bande/entiere/${id}.webp`), imageBande(`/bande/entiere/${id}-2x.webp`));
/** Un compagnon du Bazar (docs/design/comptoir/figurines/compagnons.mjs), au même cadre que les figurines en pied. */
export const imageCompagnon = (id: string) => nette(imageBande(`/bande/compagnons/${id}.webp`), imageBande(`/bande/compagnons/${id}-2x.webp`));
/** La tête et le haut du corps, sur un carré. */
export const teteNette = (id: string) => nette(imageBande(`/bande/tetes/${id}.webp`), imageBande(`/bande/tetes/${id}-2x.webp`));
/** Le portrait affiché à sa taille réelle ou presque. */
export const portraitNet = (id: string, taille: 128 | 256, habit: "" | "-noel" = "") => nette(portraitFigurine(id, taille, habit), portraitFigurine(id, taille === 128 ? 256 : 512, habit));

/** Le portrait d'une figurine, comme une image : grand (512) et vignette (256). */
export function imageFigurine(id: string): ImageRef {
  return { url: portraitFigurine(id, 512), urlVignette: portraitFigurine(id, 256), largeur: 512, hauteur: 512 };
}

/**
 * La figurine d'un compte : celle qu'il a choisie (`compte.figurine`, « base » compris),
 * sinon celle de la bande qui porte son pseudo (rôle ou prénom de BANDE_PRENOMS), sinon la base.
 */
export function figurineDuCompte(prenoms: Prenoms, choisie: string | null | undefined, identifiant: string | null | undefined): string {
  if (choisie === FIGURINE_BASE || lirePerso(choisie)) return choisie as string;
  return figurineActuelle(prenoms, choisie) ?? figurineDuNom(prenoms, identifiant) ?? FIGURINE_BASE;
}
