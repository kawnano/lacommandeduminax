import "server-only";
import { z } from "zod";
import { estCode, LONGUEUR_PSEUDO } from "@/lib/balance";
import { estFigurine } from "@/lib/figurines";
import type { GestePoids } from "@/lib/poids-lourd/melee";
import { DEMI, IDS, OBJETS } from "@/lib/poids-lourd/regles";
import type { Resultat } from "@/lib/types";
import { echec, ok } from "../../resultat";
import { consommer } from "../../auth/limiteur";
import { identiteDuCompte, jetonAppareil, jetonAppareilOuNouveau } from "../joueur";
import * as moteur from "./moteur";

/**
 * Ce que font les routes de src/app/api/poids-lourd/ : vérifier le geste, trouver qui le fait, appeler le moteur.
 * Même jeton d'appareil que les autres salons. Les commandes du combat ont leur propre limite, plus large que les gestes.
 */
const texte = (max: number) =>
  z
    .string()
    .transform((t) => t.normalize("NFC").replace(/[\p{Cc}\p{Cf}]/gu, "").replace(/\s+/g, " ").trim())
    .pipe(z.string().min(1).max(max));

const perso = z.enum(IDS);
const compte = z.number().int().min(0).max(1_000_000);
const axe = z.number().min(-1).max(1);
const place = z.number().min(-DEMI - 1).max(DEMI + 1);

const schemaGeste = z.discriminatedUnion("type", [
  z.object({ type: z.literal("rejoindre"), pseudo: texte(LONGUEUR_PSEUDO).optional(), figurine: z.string().max(20).refine(estFigurine).optional(), perso: perso.optional() }),
  z.object({ type: z.literal("quitter") }),
  z.object({ type: z.literal("perso"), perso }),
  z.object({ type: z.literal("taille"), taille: z.union([z.literal(4), z.literal(6), z.literal(9)]) }),
  z.object({ type: z.literal("lancer") }),
  z.object({ type: z.literal("objet"), objet: z.enum(OBJETS), x: place, z: place }),
  z.object({
    type: z.literal("entree"),
    x: axe,
    z: axe,
    frappe: z.boolean(),
    saisir: z.boolean(),
    n: compte,
    appuis: z.tuple([compte, compte]),
  }),
]);

async function enResultat<T>(travail: () => Promise<T>): Promise<Resultat<T>> {
  try {
    return ok(await travail());
  } catch (e) {
    if (e instanceof moteur.ErreurPoids) return echec(e.code, e.message);
    throw e;
  }
}

/** Ouvrir un salon (limité par adresse, avec ceux des autres jeux). */
export async function ouvrir(adresse: string): Promise<Resultat<{ code: string }>> {
  if (!consommer(`salon:ouvrir:${adresse}`, 20, 3_600_000)) return echec("TROP_DE_TENTATIVES", "Beaucoup de salons d'un coup. Réessaie plus tard.");
  return enResultat(async () => ({ code: moteur.creerSalon() }));
}

/** Un geste d'un joueur dans un combat. */
export async function agir(code: string, brut: unknown, adresse: string): Promise<Resultat<{ moi?: string }>> {
  if (!estCode(code)) return echec("INTROUVABLE", "Ce salon n'existe pas.");
  const g = schemaGeste.safeParse(brut);
  if (!g.success) return echec("INVALIDE", "Vérifie ce que tu as écrit.");
  const geste = g.data as GestePoids;
  // Les commandes : au plus une vingtaine d'envois par seconde et par joueur, à plusieurs derrière la même adresse.
  const limite = geste.type === "entree" ? consommer(`poids:touches:${adresse}`, 9000, 60_000) : consommer(`salon:geste:${adresse}`, 240, 60_000);
  if (!limite) return echec("TROP_DE_TENTATIVES", "Doucement.");
  return enResultat(async () => {
    if (geste.type === "rejoindre") {
      if (!moteur.existe(code)) throw new moteur.ErreurPoids("INTROUVABLE", "Ce salon est fermé.");
      const compte = await identiteDuCompte();
      const identite =
        compte ?? (geste.pseudo && geste.figurine ? { nom: geste.pseudo, figurine: geste.figurine, compteId: null, admin: false } : null);
      if (!identite) throw new moteur.ErreurPoids("INVALIDE", "Choisis un pseudo et une figurine.");
      return { moi: moteur.rejoindre(code, await jetonAppareilOuNouveau(), identite, geste.perso) };
    }
    const jeton = await jetonAppareil();
    if (!jeton) throw new moteur.ErreurPoids("INTERDIT", "Rejoins le salon d'abord.");
    switch (geste.type) {
      case "quitter":
        moteur.quitter(code, jeton);
        break;
      case "perso":
        moteur.choisirPerso(code, jeton, geste.perso);
        break;
      case "taille":
        moteur.choisirTaille(code, jeton, geste.taille);
        break;
      case "objet":
        moteur.objet(code, jeton, geste.objet, geste.x, geste.z);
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

/** Ouvrir le flux d'un joueur ; null si cet appareil n'est pas dans le salon. */
export async function flux(code: string): Promise<{ jeton: string } | null> {
  if (!estCode(code)) return null;
  const jeton = await jetonAppareil();
  return jeton && moteur.joueurPresent(code, jeton) ? { jeton } : null;
}

export { ecouter, existe, joueurPresent } from "./moteur";
