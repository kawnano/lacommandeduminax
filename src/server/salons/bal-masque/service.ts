import "server-only";
import { z } from "zod";
import { estCode, LONGUEUR_PSEUDO } from "@/lib/balance";
import { ENCORE, IDS, THEMES } from "@/lib/bal-masque/regles";
import { MAX_BAL, MIN_BAL, TEMPS, type GesteBal } from "@/lib/bal-masque/salon";
import { estFigurine } from "@/lib/figurines";
import type { Resultat } from "@/lib/types";
import { echec, ok } from "../../resultat";
import { consommer } from "../../auth/limiteur";
import { identiteDuCompte, jetonAppareil, jetonAppareilOuNouveau } from "../joueur";
import * as moteur from "./moteur";

/**
 * Ce que font les routes de src/app/api/bal-masque/ : vérifier le geste, trouver qui le fait, appeler le moteur.
 * Même jeton d'appareil que les autres salons.
 */
const texte = (max: number) =>
  z
    .string()
    .transform((t) => t.normalize("NFC").replace(/[\p{Cc}\p{Cf}]/gu, "").replace(/\s+/g, " ").trim())
    .pipe(z.string().min(1).max(max));

const perso = z.enum(IDS);
const taille = z.number().int().min(MIN_BAL).max(MAX_BAL);
const sans = z.enum(["proche", "parfois", "rien"]);
const theme = z.enum(THEMES);
const temps = z.union([z.literal(TEMPS[0]), z.literal(TEMPS[1]), z.literal(TEMPS[2])]);

const schemaOuverture = z.object({ seul: z.object({ perso, theme: theme.default("melange"), taille, sans }).optional() });
const schemaGeste = z.discriminatedUnion("type", [
  z.object({ type: z.literal("rejoindre"), pseudo: texte(LONGUEUR_PSEUDO).optional(), figurine: z.string().max(20).refine(estFigurine).optional(), perso: perso.optional() }),
  z.object({ type: z.literal("quitter") }),
  z.object({ type: z.literal("perso"), perso }),
  z.object({ type: z.literal("regler"), reglages: z.object({ theme, taille, sans, temps }).partial() }),
  z.object({ type: z.literal("lancer") }),
  z.object({ type: z.literal("pret") }),
  z.object({ type: z.literal("dire"), mot: texte(40) }),
  z.object({ type: z.literal("idee") }),
  z.object({ type: z.literal("voter"), pour: z.enum([...IDS, ENCORE]) }),
]);

async function enResultat<T>(travail: () => Promise<T>): Promise<Resultat<T>> {
  try {
    return ok(await travail());
  } catch (e) {
    if (e instanceof moteur.ErreurBal) return echec(e.code, e.message);
    throw e;
  }
}

/** Ouvrir un salon : entre amis (limité avec ceux des autres jeux), ou une partie contre l'ordinateur, lancée tout de suite. */
export async function ouvrir(brut: unknown, adresse: string): Promise<Resultat<{ code: string }>> {
  const o = schemaOuverture.safeParse(brut ?? {});
  if (!o.success) return echec("INVALIDE", "Requête illisible.");
  const { seul } = o.data;
  if (!(seul ? consommer(`bal:seul:${adresse}`, 120, 3_600_000) : consommer(`salon:ouvrir:${adresse}`, 20, 3_600_000))) return echec("TROP_DE_TENTATIVES", "Beaucoup de parties d'un coup. Réessaie plus tard.");
  return enResultat(async () => {
    if (!seul) return { code: moteur.creerSalon() };
    const compte = await identiteDuCompte();
    const jeton = await jetonAppareilOuNouveau();
    const code = moteur.creerSalon({ seul: true, reglages: { theme: seul.theme, taille: seul.taille, sans: seul.sans } });
    moteur.rejoindre(code, jeton, compte ?? { nom: "Toi", figurine: seul.perso, compteId: null, admin: false }, seul.perso);
    moteur.lancer(code, jeton);
    return { code };
  });
}

/** Un geste d'un joueur dans une partie. */
export async function agir(code: string, brut: unknown, adresse: string): Promise<Resultat<{ moi?: string; idee?: string }>> {
  if (!estCode(code)) return echec("INTROUVABLE", "Ce salon n'existe pas.");
  const g = schemaGeste.safeParse(brut);
  if (!g.success) return echec("INVALIDE", "Vérifie ce que tu as écrit.");
  if (!consommer(`salon:geste:${adresse}`, 240, 60_000)) return echec("TROP_DE_TENTATIVES", "Doucement.");
  const geste = g.data as GesteBal;
  return enResultat(async () => {
    if (geste.type === "rejoindre") {
      if (!moteur.existe(code)) throw new moteur.ErreurBal("INTROUVABLE", "Ce salon est fermé.");
      const compte = await identiteDuCompte();
      const identite = compte ?? (geste.pseudo && geste.figurine ? { nom: geste.pseudo, figurine: geste.figurine, compteId: null, admin: false } : null);
      if (!identite) throw new moteur.ErreurBal("INVALIDE", "Choisis un pseudo et une figurine.");
      return { moi: moteur.rejoindre(code, await jetonAppareilOuNouveau(), identite, geste.perso) };
    }
    const jeton = await jetonAppareil();
    if (!jeton) throw new moteur.ErreurBal("INTERDIT", "Rejoins le salon d'abord.");
    switch (geste.type) {
      case "quitter":
        moteur.quitter(code, jeton);
        break;
      case "perso":
        moteur.choisirPerso(code, jeton, geste.perso);
        break;
      case "regler":
        moteur.regler(code, jeton, geste.reglages);
        break;
      case "lancer":
        moteur.lancer(code, jeton);
        break;
      case "pret":
        moteur.pret(code, jeton);
        break;
      case "dire":
        moteur.dire(code, jeton, geste.mot);
        break;
      case "idee":
        return { idee: moteur.suggerer(code, jeton) };
      case "voter":
        moteur.voter(code, jeton, geste.pour);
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
