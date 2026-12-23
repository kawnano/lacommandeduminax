/**
 * Les pirates de l'ordinateur : chacun a son caractère, retient qui l'a volé, tient compte de ce qu'on dit, et un tic le trahit
 * souvent quand il ment. Sans navigateur.
 */
import type { NomExpression } from "@/lib/expressions";
import type { Acte, IdPirate, Partie } from "./regles";

export type Caractere = {
  /** L'envie de voler et de surveiller, sur 1. */
  vol: number;
  garde: number;
  /** À quel point il retient ce qu'on lui a fait. */
  rancune: number;
  /** À quel point une menace le fait renoncer. */
  peur: number;
  /** Le visage qui le trahit, comment on le raconte dans le carnet, et combien de fois sur 1 il apparaît. */
  tic: NomExpression;
  signe: string;
  /** Le même, juste après s'être fait démasquer. */
  trahi: string;
  fuite: number;
};
export const CARACTERES: Record<IdPirate, Caractere> = {
  nain: { vol: 0.3, garde: 0.2, rancune: 0.7, peur: 0.5, tic: "gene", signe: "Rougit quand il ment", trahi: "Il rougissait", fuite: 0.85 },
  gobelin: { vol: 0.35, garde: 0.24, rancune: 0.8, peur: 0.3, tic: "langue", signe: "Tire la langue quand il ment", trahi: "Il tirait la langue", fuite: 0.8 },
  chat: { vol: 0.28, garde: 0.22, rancune: 0.4, peur: 0.6, tic: "rire", signe: "Rit trop quand il ment", trahi: "Il riait trop", fuite: 0.8 },
  parrain: { vol: 0.35, garde: 0.27, rancune: 1.3, peur: 0.15, tic: "inquiet", signe: "Transpire quand il ment", trahi: "Il transpirait", fuite: 0.7 },
  randonneur: { vol: 0.24, garde: 0.25, rancune: 0.5, peur: 0.8, tic: "peur", signe: "Tremble quand il ment", trahi: "Il tremblait", fuite: 0.9 },
  coureur: { vol: 0.31, garde: 0.2, rancune: 0.5, peur: 0.6, tic: "baille", signe: "Bâille quand il ment", trahi: "Il bâillait", fuite: 0.8 },
  gorille: { vol: 0.31, garde: 0.28, rancune: 0.9, peur: 0.2, tic: "effort", signe: "Serre les dents quand il ment", trahi: "Il serrait les dents", fuite: 0.85 },
  ours: { vol: 0.24, garde: 0.26, rancune: 0.6, peur: 0.6, tic: "emu", signe: "A les yeux humides quand il ment", trahi: "Il avait les yeux humides", fuite: 0.9 },
  durag: { vol: 0.32, garde: 0.23, rancune: 0.6, peur: 0.3, tic: "clin", signe: "Fait un clin d'œil quand il ment", trahi: "Il te faisait un clin d'œil", fuite: 0.65 },
};
/** Les visages de tout le monde quand rien ne cloche. */
const CALMES: readonly NomExpression[] = ["neutre", "sourire", "sceptique", "defi"];
/** Un honnête a parfois l'air louche. */
const FAUX_TIC = 0.1;
/** Ceux qui promettent de partager accusent parfois quelqu'un ; un voleur un peu plus souvent, un grand équipage un peu moins. */
const ACCUSE = 0.38;
const ACCUSE_VOLEUR = 0.48;

export type Parole = { dit: Acte; visage: NomExpression; tic: boolean; /** En promettant de partager, il montre quelqu'un du doigt. */ accuse: number | null };

function tirer<T>(h: number, poids: readonly (readonly [T, number])[]): T {
  let r = h * poids.reduce((s, [, p]) => s + Math.max(0, p), 0);
  for (const [x, p] of poids) if ((r -= Math.max(0, p)) <= 0) return x;
  return poids[poids.length - 1][0];
}

/** Une accusation rend un peu plus louche. */
const SOUPCON = 0.07;

/** À quel point `moi` se méfie de chacun (soi : 0). */
export function mefiance(p: Partie, moi: number, paroles?: readonly (Acte | null)[], accuses?: readonly (number | null)[]): number[] {
  const c = CARACTERES[p.pirates[moi].figurine];
  const riche = Math.max(...p.pirates.map((q) => q.or), 1);
  return p.pirates.map((q, i) => {
    if (i === moi) return 0;
    const tauxVol = (q.vu.vols + 0.6) / (q.vu.coffres + 2.4);
    const dit = paroles?.[i];
    const parole = dit?.quoi === "voler" ? 0.5 : dit?.quoi === "surveiller" ? -0.12 : 0;
    return Math.max(0.02, tauxVol * 1.6 + p.pirates[moi].rancune[i] * c.rancune * 0.35 + (q.or / riche) * 0.12 + parole + (accuses?.filter((a) => a === i).length ?? 0) * SOUPCON);
  });
}
const choisirCible = (p: Partie, moi: number, paroles?: readonly (Acte | null)[], accuses?: readonly (number | null)[]) => tirer(p.hasard(), mefiance(p, moi, paroles, accuses).map((m, i) => [i, i === moi ? 0 : m ** 2.2] as const));

/** Ce qu'il a en tête avant de parler. */
export function intention(p: Partie, moi: number): Acte {
  const q = p.pirates[moi];
  const c = CARACTERES[q.figurine];
  const { particularite } = p.coffres[p.tour];
  const rang = p.pirates.filter((o) => o.or > q.or).length / (p.pirates.length - 1);
  const danger = Math.max(...p.pirates.map((o) => o.rancune[moi]));
  // Un gros coffre tente, être dernier aussi ; s'être fait prendre calme.
  // Plus on est nombreux, plus un voleur risque d'en croiser un autre : chacun se retient.
  const foule = Math.min(1, (3.9 / p.pirates.length) ** 0.8);
  const vol = foule * c.vol * (1 + (particularite === "double" || particularite === "dernier" ? 0.25 : 0) + rang * 0.35) * (1 - Math.min(0.6, danger * 0.3));
  const colere = Math.max(...q.rancune) * c.rancune;
  const garde = c.garde * foule ** 0.5 * (1 + Math.min(1, colere * 0.7));
  const quoi = tirer<Acte["quoi"]>(p.hasard(), [
    ["voler", vol],
    ["surveiller", garde],
    ["partager", Math.max(0.12, 1 - vol - garde)],
  ]);
  return quoi === "surveiller" ? { quoi, qui: choisirCible(p, moi) } : { quoi };
}

/** Ce qu'il annonce, et la tête qu'il fait. */
export function parler(p: Partie, moi: number, pense: Acte): Parole {
  const c = CARACTERES[p.pirates[moi].figurine];
  const h = p.hasard();
  let dit: Acte = pense;
  if (pense.quoi === "voler") dit = h < 0.07 ? pense : h < 0.78 ? { quoi: "partager" } : { quoi: "surveiller", qui: choisirCible(p, moi) };
  else if (pense.quoi === "surveiller") dit = h < 0.68 ? pense : { quoi: "partager" };
  const ment = dit.quoi !== pense.quoi;
  const tic = p.hasard() < (ment ? c.fuite : FAUX_TIC);
  const visage = tic ? c.tic : dit.quoi === "surveiller" ? "suspicieux" : dit.quoi === "voler" ? "malicieux" : CALMES[Math.floor(p.hasard() * CALMES.length)];
  const accuse = dit.quoi === "partager" && p.hasard() < (pense.quoi === "voler" ? ACCUSE_VOLEUR : ACCUSE) * Math.min(1, 6 / p.pirates.length) ? choisirCible(p, moi) : null;
  return { dit, visage, tic, accuse };
}

/** Son vrai choix, après avoir entendu tout le monde : une menace fait renoncer, un voleur annoncé attire les regards. */
export function decider(p: Partie, moi: number, pense: Acte, paroles: readonly (Acte | null)[], accuses?: readonly (number | null)[]): Acte {
  const c = CARACTERES[p.pirates[moi].figurine];
  const menaces = paroles.filter((d) => d?.quoi === "surveiller" && d.qui === moi).length;
  if (pense.quoi === "voler") return menaces && p.hasard() < 1 - (1 - c.peur) ** menaces ? { quoi: "partager" } : pense;
  if (pense.quoi === "surveiller") return p.hasard() < 0.5 ? { quoi: "surveiller", qui: choisirCible(p, moi, paroles, accuses) } : pense;
  const annonces = paroles.flatMap((d, i) => (d?.quoi === "voler" && i !== moi ? [i] : []));
  if (annonces.length && p.hasard() < 0.3) return { quoi: "surveiller", qui: annonces[Math.floor(p.hasard() * annonces.length)] };
  return pense;
}

/** Le perroquet se pose sur un menteur (jamais sur une personne : elle n'a pas encore choisi). */
export function menteurDuPerroquet(p: Partie, penses: readonly (Acte | null)[], paroles: readonly (Acte | null)[]): number | null {
  const m = penses.flatMap((a, i) => (a && paroles[i] && a.quoi !== paroles[i].quoi ? [i] : []));
  return m.length ? m[Math.floor(p.hasard() * m.length)] : null;
}
