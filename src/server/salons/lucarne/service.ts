import "server-only";
import { z } from "zod";
import { estCode, LONGUEUR_PSEUDO } from "@/lib/balance";
import { estFigurine } from "@/lib/figurines";
import type { GesteLucarne } from "@/lib/lucarne/duel";
import { IDS_FIGURINES } from "@/lib/lucarne/regles";
import type { Resultat } from "@/lib/types";
import { echec, ok } from "../../resultat";
import { consommer } from "../../auth/limiteur";
import { identiteDuCompte, jetonAppareil, jetonAppareilOuNouveau } from "../joueur";
import * as moteur from "./moteur";

/**
 * Ce que font les routes de src/app/api/lucarne/ : vérifier le geste, trouver qui le fait, appeler le moteur.
 * Même jeton d'appareil que les autres salons. Les touches du match ont leur propre limite, plus large que les gestes.
 */
const texte = (max: number) =>
  z
    .string()
    .transform((t) => t.normalize("NFC").replace(/[\p{Cc}\p{Cf}]/gu, "").replace(/\s+/g, " ").trim())
    .pipe(z.string().min(1).max(max));

const perso = z.enum(IDS_FIGURINES);
const compte = z.number().int().min(0).max(1_000_000);

const schemaGeste = z.discriminatedUnion("type", [
  z.object({ type: z.literal("rejoindre"), pseudo: texte(LONGUEUR_PSEUDO).optional(), figurine: z.string().max(20).refine(estFigurine).optional(), perso: perso.optional() }),
  z.object({ type: z.literal("quitter") }),
  z.object({ type: z.literal("perso"), perso }),
  z.object({ type: z.literal("lancer") }),
  z.object({
    type: z.literal("entree"),
    n: compte,
    g: z.boolean(),
    d: z.boolean(),
    saut: z.boolean(),
    frappe: z.boolean(),
    pouvoir: z.boolean(),
    appuis: z.tuple([compte, compte, compte]),
  }),
]);

async function enResultat<T>(travail: () => Promise<T>): Promise<Resultat<T>> {
  try {
    return ok(await travail());
  } catch (e) {
    if (e instanceof moteur.ErreurLucarne) return echec(e.code, e.message);
    throw e;
  }
}

/** Ouvrir un salon (limité par adresse, avec ceux des autres jeux). */
export async function ouvrir(adresse: string): Promise<Resultat<{ code: string }>> {
  if (!consommer(`salon:ouvrir:${adresse}`, 20, 3_600_000)) return echec("TROP_DE_TENTATIVES", "Beaucoup de salons d'un coup. Réessaie plus tard.");
  return enResultat(async () => ({ code: moteur.creerSalon() }));
}

/** Un geste d'un joueur dans un duel. */
export async function agir(code: string, brut: unknown, adresse: string): Promise<Resultat<{ moi?: string }>> {
  if (!estCode(code)) return echec("INTROUVABLE", "Ce duel n'existe pas.");
  const g = schemaGeste.safeParse(brut);
  if (!g.success) return echec("INVALIDE", "Vérifie ce que tu as écrit.");
  const geste = g.data as GesteLucarne;
  // Les touches : une requête à chaque appui ou relâché, deux joueurs par adresse au plus.
  const limite = geste.type === "entree" ? consommer(`lucarne:touches:${adresse}`, 2400, 60_000) : consommer(`salon:geste:${adresse}`, 240, 60_000);
  if (!limite) return echec("TROP_DE_TENTATIVES", "Doucement.");
  return enResultat(async () => {
    if (geste.type === "rejoindre") {
      if (!moteur.existe(code)) throw new moteur.ErreurLucarne("INTROUVABLE", "Ce duel est terminé.");
      const compte = await identiteDuCompte();
      const identite =
        compte ?? (geste.pseudo && geste.figurine ? { nom: geste.pseudo, figurine: geste.figurine, compteId: null, admin: false } : null);
      if (!identite) throw new moteur.ErreurLucarne("INVALIDE", "Choisis un pseudo et une figurine.");
      return { moi: moteur.rejoindre(code, await jetonAppareilOuNouveau(), identite, geste.perso) };
    }
    const jeton = await jetonAppareil();
    if (!jeton) throw new moteur.ErreurLucarne("INTERDIT", "Rejoins le duel d'abord.");
    switch (geste.type) {
      case "quitter":
        moteur.quitter(code, jeton);
        break;
      case "perso":
        moteur.choisirPerso(code, jeton, geste.perso);
        break;
      case "lancer":
        moteur.lancer(code, jeton);
        break;
      case "entree":
        moteur.entree(code, jeton, geste);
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
