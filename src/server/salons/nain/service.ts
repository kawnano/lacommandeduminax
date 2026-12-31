import "server-only";
import { z } from "zod";
import { estCode, LONGUEUR_PSEUDO } from "@/lib/balance";
import { estFigurine } from "@/lib/figurines";
import type { GesteNain } from "@/lib/nain";
import type { Resultat } from "@/lib/types";
import { echec, ok } from "../../resultat";
import { consommer } from "../../auth/limiteur";
import { identiteDuCompte, jetonAppareil, jetonAppareilOuNouveau } from "../joueur";
import { QUESTIONS } from "../questions";
import { chargerVues } from "../questions/base";
import * as moteur from "./moteur";
import { membreEnLigne } from "../../presence/memoire";

/**
 * Ce que font les routes de src/app/api/nain/ : vérifier le geste, trouver qui le fait, appeler le moteur.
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
    reglages: z.object({ temps: z.union([z.literal(10), z.literal(15), z.literal(20)]), double: z.boolean() }).partial(),
  }),
  z.object({ type: z.literal("lancer") }),
  z.object({ type: z.literal("repondre"), choix: z.number().int().min(0).max(3) }),
]);

const schemaOuvrir = z.object({ defier: z.string().max(64).optional() }).catch({});

async function enResultat<T>(travail: () => Promise<T>): Promise<Resultat<T>> {
  try {
    return ok(await travail());
  } catch (e) {
    if (e instanceof moteur.ErreurNain) return echec(e.code, e.message);
    throw e;
  }
}

/** Ouvrir un salon (limité par adresse, avec ceux des autres jeux). `defier` : le compte d'un membre en ligne, à inviter. */
export async function ouvrir(brut: unknown, adresse: string): Promise<Resultat<{ code: string }>> {
  if (!consommer(`salon:ouvrir:${adresse}`, 20, 3_600_000)) return echec("TROP_DE_TENTATIVES", "Beaucoup de salons d'un coup. Réessaie plus tard.");
  const { defier } = schemaOuvrir.parse(brut ?? {});
  return enResultat(async () => {
    if (!defier) return { code: moteur.creerSalon() };
    const moi = await identiteDuCompte();
    if (!moi?.compteId) throw new moteur.ErreurNain("INTERDIT", "Connecte-toi pour défier quelqu'un.");
    const cible = membreEnLigne(defier);
    if (!cible || cible.id === moi.compteId) throw new moteur.ErreurNain("INTROUVABLE", "Plus en ligne. Invite-le avec le lien.");
    return { code: moteur.creerSalon({ compteId: cible.id, nom: cible.nom, figurine: cible.figurine }) };
  });
}

/** Un geste d'un joueur dans un duel. */
export async function agir(code: string, brut: unknown, adresse: string): Promise<Resultat<{ moi?: string }>> {
  if (!estCode(code)) return echec("INTROUVABLE", "Ce duel n'existe pas.");
  const g = schemaGeste.safeParse(brut);
  if (!g.success) return echec("INVALIDE", "Vérifie ce que tu as écrit.");
  const geste = g.data as GesteNain;
  if (!consommer(`salon:geste:${adresse}`, 240, 60_000)) return echec("TROP_DE_TENTATIVES", "Doucement.");
  return enResultat(async () => {
    if (geste.type === "rejoindre") {
      if (!moteur.existe(code)) throw new moteur.ErreurNain("INTROUVABLE", "Ce duel est terminé.");
      const compte = await identiteDuCompte();
      const identite =
        compte ??
        (geste.pseudo && geste.figurine ? { nom: geste.pseudo, figurine: geste.figurine, compteId: null, admin: false } : null);
      if (!identite) throw new moteur.ErreurNain("INVALIDE", "Choisis un pseudo et une figurine.");
      await chargerVues(identite.compteId);
      return { moi: moteur.rejoindre(code, await jetonAppareilOuNouveau(), identite) };
    }
    const jeton = await jetonAppareil();
    if (!jeton) throw new moteur.ErreurNain("INTERDIT", "Rejoins le duel d'abord.");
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
      case "repondre":
        moteur.repondre(code, jeton, geste.choix);
        break;
    }
    return {};
  });
}

/** Ouvrir le flux d'un joueur ; null si cet appareil n'est pas dans le duel. */
export async function flux(code: string): Promise<{ jeton: string } | null> {
  if (!estCode(code)) return null;
  const jeton = await jetonAppareil();
  return jeton && moteur.joueurPresent(code, jeton) ? { jeton } : null;
}

export { ecouter, existe, joueurPresent } from "./moteur";
