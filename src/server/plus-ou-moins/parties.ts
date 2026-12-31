import "server-only";
import { randomBytes } from "node:crypto";
import { REGLES, type DebutDTO, type IdSujet, type TourDTO } from "@/lib/plus-ou-moins";
import { ErreurAcces } from "../acces";
import { lirePaquets } from "./reserve";
import { avancer, commencer, poidsDuTour, reponseJuste, tourDTO, type Tirage } from "./tirage";

/**
 * Les parties en cours, en mémoire : c'est le serveur qui connaît la seconde valeur et qui compte les kilos, la page ne fait que montrer.
 * Les dix secondes sont comptées par la page (elle se met en pause pendant les réglages) : au pire, un ami prend son temps.
 * Une partie abandonnée est oubliée au bout d'une demi-heure, ou quand le serveur redémarre.
 */

type Joueur = { compteId: string | null; nom: string; appareil?: string };
/** `dernier` : le verdict de la réponse d'avant, redonné tel quel si la page la renvoie (réseau coupé en route). */
type Partie = { joueur: Joueur; debut: Date; tirage: Tirage; kilos: number; vueLe: number; finie: boolean; dernier: { n: number; verdict: Verdict } | null };
export type PartieFinie = { joueur: Joueur; debut: Date; sujet: IdSujet; kilos: number; bonnes: number };

const OUBLI_MS = 30 * 60_000;
const PARTIES_MAX = 2000;
const CLE = Symbol.for("minax.plusOuMoins.parties");
function parties(): Map<string, Partie> {
  const g = globalThis as typeof globalThis & { [CLE]?: Map<string, Partie> };
  return (g[CLE] ??= new Map());
}

/**
 * Les cartes que chacun a vues dernièrement (par compte, sinon par appareil) : la partie suivante en montre d'autres.
 * En mémoire seulement : au redémarrage du serveur, on repart des plus connues.
 */
const VUES_MAX = 600;
const JOUEURS_MAX = 1000;
const CLE_VUES = Symbol.for("minax.plusOuMoins.vues");
function vuesParJoueur(): Map<string, string[]> {
  const g = globalThis as typeof globalThis & { [CLE_VUES]?: Map<string, string[]> };
  return (g[CLE_VUES] ??= new Map());
}
const cleDe = (j: Joueur) => j.compteId ?? j.appareil ?? null;
function retenir(j: Joueur, vues: readonly string[]) {
  const cle = cleDe(j);
  if (!cle) return;
  const tous = vuesParJoueur();
  // Retiré puis remis : les joueurs restent rangés du plus ancien au plus récent.
  tous.delete(cle);
  if (tous.size >= JOUEURS_MAX) tous.delete(tous.keys().next().value!);
  tous.set(cle, vues.slice(-VUES_MAX));
}

export async function ouvrir(sujet: IdSujet, joueur: Joueur): Promise<DebutDTO> {
  const paquets = await lirePaquets();
  const toutes = parties();
  const maintenant = Date.now();
  for (const [id, p] of toutes) if (maintenant - p.vueLe > OUBLI_MS) toutes.delete(id);
  // Pleine : la plus ancienne laisse sa place.
  if (toutes.size >= PARTIES_MAX) toutes.delete(toutes.keys().next().value!);
  const id = randomBytes(18).toString("base64url");
  const tirage = commencer(paquets, sujet, Math.random, vuesParJoueur().get(cleDe(joueur) ?? ""));
  retenir(joueur, tirage.vues);
  toutes.set(id, { joueur, debut: new Date(), tirage, kilos: REGLES.barreVide, vueLe: maintenant, finie: false, dernier: null });
  return { partie: id, tour: tourDTO(tirage) };
}

export type Verdict = {
  juste: boolean;
  valeur: number;
  kilos: number;
  suite: TourDTO | null;
  compteId: string | null;
  /** La partie à garder : une seule fois, quand la barre tombe. */
  finie: PartieFinie | null;
};

/** Une réponse à la comparaison `n` ; null : le temps est écoulé. Une erreur termine la partie. */
export function repondre(id: string, n: number, reponse: "plus" | "moins" | null): Verdict {
  const p = parties().get(id);
  if (!p) throw new ErreurAcces("INTROUVABLE", "La barre est déjà par terre. Relance une partie.");
  if (p.dernier?.n === n) return { ...p.dernier.verdict, finie: null };
  if (p.finie || n !== p.tirage.bonnes) throw new ErreurAcces("INVALIDE", "Cette carte a déjà eu sa réponse.");
  const { tirage } = p;
  const juste = reponse === reponseJuste(tirage);
  const valeur = tirage.b.valeurs[tirage.mesure]!;
  if (juste) {
    p.kilos += poidsDuTour(tirage);
    p.tirage = avancer(tirage);
    retenir(p.joueur, p.tirage.vues);
  }
  p.vueLe = Date.now();
  const verdict: Verdict = { juste, valeur, kilos: p.kilos, suite: juste ? tourDTO(p.tirage) : null, compteId: p.joueur.compteId, finie: juste ? null : fermer(id) };
  p.dernier = { n, verdict };
  return verdict;
}

/** Repose la barre : la partie s'arrête là, ses kilos comptent. null si elle est déjà finie. */
export function fermer(id: string): PartieFinie | null {
  const p = parties().get(id);
  if (!p || p.finie) return null;
  p.finie = true;
  return { joueur: p.joueur, debut: p.debut, sujet: p.tirage.sujet, kilos: p.kilos, bonnes: p.tirage.bonnes };
}
