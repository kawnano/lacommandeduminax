import "server-only";
import { z } from "zod";
import { estCode, LONGUEUR_PSEUDO } from "@/lib/balance";
import { LONGUEUR_BOUT_FILE, LONGUEUR_QUESTION, LONGUEUR_REPONSE, PAQUETS, type GesteFile } from "@/lib/file";
import { FIGURINES, estFigurine } from "@/lib/figurines";
import type { Resultat } from "@/lib/types";
import { echec, ok } from "../../resultat";
import { consommer } from "../../auth/limiteur";
import { imageCarte } from "../../tierlist/service";
import { identiteDuCompte, jetonAppareil, jetonAppareilOuNouveau } from "../joueur";
import { CARTES_FILE } from "./cartes";
import * as moteur from "./moteur";

/**
 * Ce que font les routes de src/app/api/file/ : vérifier le geste, trouver qui le fait, appeler le moteur.
 * Même jeton d'appareil et mêmes limites que les salons de La balance.
 */
moteur.fournirCartes(CARTES_FILE);

const texte = (max: number) =>
  z
    .string()
    .transform((t) => t.normalize("NFC").replace(/[\p{Cc}\p{Cf}]/gu, "").replace(/\s+/g, " ").trim())
    .pipe(z.string().min(1).max(max));

/** Une affiche ne vient que de notre serveur (`/api/tierlist/image?u=…`, adresse d'un catalogue accepté). */
const imageAcceptee = (img: string) => {
  try {
    return imageCarte(new URL(img, "http://x").searchParams.get("u")) === img;
  } catch {
    return false;
  }
};

const schemaReponse = z.discriminatedUnion("genre", [
  z.object({ genre: z.literal("mot"), texte: texte(LONGUEUR_REPONSE) }),
  z.object({ genre: z.literal("membre"), figurine: z.string().refine((f) => FIGURINES.includes(f)) }),
  z.object({ genre: z.literal("oeuvre"), titre: texte(140), image: z.string().max(800).refine(imageAcceptee).nullable() }),
]);

const schemaGeste = z.discriminatedUnion("type", [
  z.object({ type: z.literal("rejoindre"), pseudo: texte(LONGUEUR_PSEUDO).optional(), figurine: z.string().max(20).refine(estFigurine).optional() }),
  z.object({ type: z.literal("quitter") }),
  z.object({
    type: z.literal("regler"),
    reglages: z
      .object({
        plage: z.union([z.literal(10), z.literal(100)]),
        manches: z.union([z.literal(3), z.literal(5), z.literal(8)]),
        patience: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(5)]),
        tempsEcrire: z.union([z.literal(0), z.literal(30), z.literal(45), z.literal(60)]),
        tempsRanger: z.union([z.literal(0), z.literal(60), z.literal(90), z.literal(120)]),
        oral: z.boolean(),
        cachees: z.boolean(),
        perso: z.boolean(),
        paquets: z.object(Object.fromEntries(PAQUETS.map((p) => [p, z.boolean()]))).partial(),
      })
      .partial(),
  }),
  z.object({ type: z.literal("carte"), question: texte(LONGUEUR_QUESTION), bas: texte(LONGUEUR_BOUT_FILE), haut: texte(LONGUEUR_BOUT_FILE) }),
  z.object({ type: z.literal("retirerCarte"), id: z.string().max(20) }),
  z.object({ type: z.literal("lancer") }),
  z.object({ type: z.literal("repondre"), reponse: schemaReponse.nullable(), valide: z.boolean() }),
  z.object({ type: z.literal("bouger"), sens: z.union([z.literal(-1), z.literal(1)]) }),
  z.object({ type: z.literal("pret"), pret: z.boolean() }),
  z.object({ type: z.literal("passer"), phase: z.enum(["ecrire", "ranger"]).optional() }),
  z.object({ type: z.literal("suivante") }),
  z.object({ type: z.literal("salon") }),
]);

async function enResultat<T>(travail: () => Promise<T>): Promise<Resultat<T>> {
  try {
    return ok(await travail());
  } catch (e) {
    if (e instanceof moteur.ErreurFile) return echec(e.code, e.message);
    throw e;
  }
}

/** Ouvrir un salon de La file (limité par adresse, avec les salons de La balance). */
export async function ouvrir(adresse: string): Promise<Resultat<{ code: string }>> {
  if (!consommer(`salon:ouvrir:${adresse}`, 20, 3_600_000)) return echec("TROP_DE_TENTATIVES", "Beaucoup de salons d'un coup. Réessaie plus tard.");
  return enResultat(async () => ({ code: moteur.creerSalon() }));
}

/** Un geste d'un joueur dans un salon. */
export async function agir(code: string, brut: unknown, adresse: string): Promise<Resultat<{ moi?: string }>> {
  if (!estCode(code)) return echec("INTROUVABLE", "Ce salon n'existe pas.");
  const g = schemaGeste.safeParse(brut);
  if (!g.success) return echec("INVALIDE", "Vérifie ce que tu as écrit.");
  const geste = g.data as GesteFile;
  // Se déplacer dans la file : un envoi par place, à neuf derrière la même adresse (le même wifi).
  if (!(geste.type === "bouger" ? consommer(`file:bouger:${adresse}`, 2400, 60_000) : consommer(`salon:geste:${adresse}`, 240, 60_000))) return echec("TROP_DE_TENTATIVES", "Doucement.");
  return enResultat(async () => {
    if (geste.type === "rejoindre") {
      if (!moteur.existe(code)) throw new moteur.ErreurFile("INTROUVABLE", "Ce salon n'existe plus.");
      const compte = await identiteDuCompte();
      const identite =
        compte ??
        (geste.pseudo && geste.figurine ? { nom: geste.pseudo, figurine: geste.figurine, compteId: null, admin: false } : null);
      if (!identite) throw new moteur.ErreurFile("INVALIDE", "Choisis un pseudo et une figurine.");
      return { moi: moteur.rejoindre(code, await jetonAppareilOuNouveau(), identite) };
    }
    const jeton = await jetonAppareil();
    if (!jeton) throw new moteur.ErreurFile("INTERDIT", "Rejoins le salon d'abord.");
    switch (geste.type) {
      case "quitter":
        moteur.quitter(code, jeton);
        break;
      case "regler":
        moteur.regler(code, jeton, geste.reglages);
        break;
      case "carte":
        if (!consommer(`salon:carte:${jeton}`, 30, 3_600_000)) throw new moteur.ErreurFile("TROP_DE_TENTATIVES", "Beaucoup de cartes d'un coup.");
        moteur.ajouterCarte(code, jeton, { question: geste.question, bas: geste.bas, haut: geste.haut });
        break;
      case "retirerCarte":
        moteur.retirerCarte(code, jeton, geste.id);
        break;
      case "lancer":
        moteur.lancer(code, jeton);
        break;
      case "repondre":
        moteur.repondre(code, jeton, geste.reponse, geste.valide);
        break;
      case "bouger":
        moteur.bouger(code, jeton, geste.sens);
        break;
      case "pret":
        moteur.pret(code, jeton, geste.pret);
        break;
      case "passer":
        moteur.passer(code, jeton, geste.phase);
        break;
      case "suivante":
        moteur.suivante(code, jeton);
        break;
      case "salon":
        moteur.salon(code, jeton);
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
