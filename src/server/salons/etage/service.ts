import "server-only";
import { z } from "zod";
import { estCode, LONGUEUR_PSEUDO } from "@/lib/balance";
import { DESCENDRE, type GesteEtage } from "@/lib/etage";
import { estFigurine } from "@/lib/figurines";
import type { Resultat } from "@/lib/types";
import { echec, ok } from "../../resultat";
import { consommer } from "../../auth/limiteur";
import { identiteDuCompte, jetonAppareil, jetonAppareilOuNouveau } from "../joueur";
import { QUESTIONS } from "../questions";
import { chargerVues } from "../questions/base";
import * as moteur from "./moteur";

/**
 * Ce que font les routes de src/app/api/etage/ : vérifier le geste, trouver qui le fait, appeler le moteur.
 * Même jeton d'appareil et mêmes limites que les salons de La balance.
 */
moteur.fournirQuestions(QUESTIONS);

const texte = (max: number) =>
  z
    .string()
    .transform((t) => t.normalize("NFC").replace(/[\p{Cc}\p{Cf}]/gu, "").replace(/\s+/g, " ").trim())
    .pipe(z.string().min(1).max(max));

const schemaGeste = z.discriminatedUnion("type", [
  z.object({ type: z.literal("rejoindre"), pseudo: texte(LONGUEUR_PSEUDO).optional(), figurine: z.string().max(20).refine(estFigurine).optional() }),
  z.object({ type: z.literal("quitter") }),
  z.object({
    type: z.literal("regler"),
    reglages: z.object({ rythme: z.enum(["court", "normal", "long"]), jokers: z.boolean() }).partial(),
  }),
  z.object({ type: z.literal("lancer") }),
  z.object({ type: z.literal("voter"), choix: z.number().int().min(0).max(DESCENDRE).nullable() }),
  z.object({ type: z.literal("joker"), joker: z.enum(["confiance", "palier", "service"]), cible: z.string().max(40).optional() }),
]);

async function enResultat<T>(travail: () => Promise<T>): Promise<Resultat<T>> {
  try {
    return ok(await travail());
  } catch (e) {
    if (e instanceof moteur.ErreurEtage) return echec(e.code, e.message);
    throw e;
  }
}

/** Ouvrir une cabine (limité par adresse, avec les salons des autres jeux). */
export async function ouvrir(adresse: string): Promise<Resultat<{ code: string }>> {
  if (!consommer(`salon:ouvrir:${adresse}`, 20, 3_600_000)) return echec("TROP_DE_TENTATIVES", "Beaucoup de salons d'un coup. Réessaie plus tard.");
  return enResultat(async () => ({ code: moteur.creerSalon() }));
}

/** Un geste d'un joueur dans une cabine. */
export async function agir(code: string, brut: unknown, adresse: string): Promise<Resultat<{ moi?: string }>> {
  if (!estCode(code)) return echec("INTROUVABLE", "Cette cabine n'existe pas.");
  const g = schemaGeste.safeParse(brut);
  if (!g.success) return echec("INVALIDE", "Vérifie ce que tu as écrit.");
  const geste = g.data as GesteEtage;
  if (!consommer(`salon:geste:${adresse}`, 240, 60_000)) return echec("TROP_DE_TENTATIVES", "Doucement.");
  return enResultat(async () => {
    if (geste.type === "rejoindre") {
      if (!moteur.existe(code)) throw new moteur.ErreurEtage("INTROUVABLE", "Cette cabine est fermée.");
      const compte = await identiteDuCompte();
      const identite =
        compte ??
        (geste.pseudo && geste.figurine ? { nom: geste.pseudo, figurine: geste.figurine, compteId: null, admin: false } : null);
      if (!identite) throw new moteur.ErreurEtage("INVALIDE", "Choisis un pseudo et une figurine.");
      await chargerVues(identite.compteId);
      return { moi: moteur.rejoindre(code, await jetonAppareilOuNouveau(), identite) };
    }
    const jeton = await jetonAppareil();
    if (!jeton) throw new moteur.ErreurEtage("INTERDIT", "Monte dans la cabine d'abord.");
    switch (geste.type) {
      case "quitter":
        moteur.quitter(code, jeton);
        break;
      case "regler":
        moteur.regler(code, jeton, geste.reglages);
        break;
      case "lancer":
        moteur.lancer(code, jeton);
        break;
      case "voter":
        moteur.voter(code, jeton, geste.choix);
        break;
      case "joker":
        moteur.jouerJoker(code, jeton, geste.joker, geste.cible);
        break;
    }
    return {};
  });
}

/** Ouvrir le flux d'un joueur ; null si cet appareil n'est pas dans la cabine. */
export async function flux(code: string): Promise<{ jeton: string } | null> {
  if (!estCode(code)) return null;
  const jeton = await jetonAppareil();
  return jeton && moteur.joueurPresent(code, jeton) ? { jeton } : null;
}

export { ecouter, existe, joueurPresent } from "./moteur";
