import "server-only";
import { z } from "zod";
import { LONGUEUR_BOUT, LONGUEUR_INDICE, LONGUEUR_PSEUDO, estCode, type Geste } from "@/lib/balance";
import { FIGURINES, estFigurine } from "@/lib/figurines";
import type { Resultat } from "@/lib/types";
import { echec, ok } from "../resultat";
import { consommer } from "../auth/limiteur";
import { imageCarte } from "../tierlist/service";
import { CARTES_CLASSIQUES } from "./cartes-classiques";
import { effacerCarte, garderCarte, nombreNosCartes, nosCartes } from "./cartes";
import { identiteDuCompte, jetonAppareil, jetonAppareilOuNouveau } from "./joueur";
import * as moteur from "./moteur";

/**
 * Ce que font les routes de src/app/api/salons/ : vérifier le geste, trouver qui le fait, appeler le moteur.
 * Le moteur (moteur.ts) tient les salons en mémoire ; ici, la base, les cookies et les limites.
 */
moteur.fournirClassiques(CARTES_CLASSIQUES);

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

const schemaIndice = z.discriminatedUnion("genre", [
  z.object({ genre: z.literal("mot"), texte: texte(LONGUEUR_INDICE) }),
  z.object({ genre: z.literal("membre"), figurine: z.string().refine((f) => FIGURINES.includes(f)) }),
  z.object({ genre: z.literal("oeuvre"), titre: texte(140), image: z.string().max(800).refine(imageAcceptee).nullable() }),
]);

const position = z.number().finite().min(0).max(100);

const schemaGeste = z.discriminatedUnion("type", [
  z.object({ type: z.literal("rejoindre"), pseudo: texte(LONGUEUR_PSEUDO).optional(), figurine: z.string().max(20).refine(estFigurine).optional() }),
  z.object({ type: z.literal("quitter") }),
  z.object({
    type: z.literal("regler"),
    reglages: z
      .object({
        tours: z.union([z.literal(1), z.literal(2), z.literal(3)]),
        tempsIndice: z.union([z.literal(0), z.literal(30), z.literal(60), z.literal(90)]),
        tempsPose: z.union([z.literal(0), z.literal(20), z.literal(30), z.literal(45), z.literal(60)]),
        tetes: z.enum(["cachees", "visibles"]),
        classiques: z.boolean(),
        nosCartes: z.boolean(),
      })
      .partial(),
  }),
  z.object({ type: z.literal("carte"), gauche: texte(LONGUEUR_BOUT), droite: texte(LONGUEUR_BOUT) }),
  z.object({ type: z.literal("retirerCarte"), id: z.string().max(20) }),
  z.object({ type: z.literal("lancer") }),
  z.object({ type: z.literal("indice"), indice: schemaIndice }),
  z.object({ type: z.literal("bouger"), position }),
  z.object({ type: z.literal("poser"), position, pose: z.boolean() }),
  z.object({ type: z.literal("passer") }),
  z.object({ type: z.literal("suivante") }),
  z.object({ type: z.literal("rejouer") }),
]);

async function enResultat<T>(travail: () => Promise<T>): Promise<Resultat<T>> {
  try {
    return ok(await travail());
  } catch (e) {
    if (e instanceof moteur.ErreurSalon) return echec(e.code, e.message);
    throw e;
  }
}

/** Ouvrir un salon (limité par adresse). */
export async function ouvrir(adresse: string): Promise<Resultat<{ code: string }>> {
  if (!consommer(`salon:ouvrir:${adresse}`, 20, 3_600_000)) return echec("TROP_DE_TENTATIVES", "Beaucoup de salons d'un coup. Réessaie plus tard.");
  return enResultat(async () => ({ code: moteur.creerSalon(await nombreNosCartes()) }));
}

/** Un geste d'un joueur dans un salon. */
export async function agir(code: string, brut: unknown, adresse: string): Promise<Resultat<{ moi?: string }>> {
  if (!estCode(code)) return echec("INTROUVABLE", "Ce salon n'existe pas.");
  const g = schemaGeste.safeParse(brut);
  if (!g.success) return echec("INVALIDE", "Vérifie ce que tu as écrit.");
  const geste = g.data as Geste;
  // Une tête qui glisse : huit envois par seconde et par joueur, à neuf derrière la même adresse (le même wifi).
  const limite = geste.type === "bouger" ? 4500 : 240;
  if (!consommer(`salon:${geste.type === "bouger" ? "bouger" : "geste"}:${adresse}`, limite, 60_000)) return echec("TROP_DE_TENTATIVES", "Doucement.");
  return enResultat(async () => {
    if (geste.type === "rejoindre") {
      if (!moteur.existe(code)) throw new moteur.ErreurSalon("INTROUVABLE", "Ce salon n'existe plus.");
      const compte = await identiteDuCompte();
      const identite =
        compte ??
        (geste.pseudo && geste.figurine ? { nom: geste.pseudo, figurine: geste.figurine, compteId: null, admin: false } : null);
      if (!identite) throw new moteur.ErreurSalon("INVALIDE", "Choisis un pseudo et une figurine.");
      return { moi: moteur.rejoindre(code, await jetonAppareilOuNouveau(), identite) };
    }
    const jeton = await jetonAppareil();
    if (!jeton) throw new moteur.ErreurSalon("INTERDIT", "Rejoins le salon d'abord.");
    switch (geste.type) {
      case "quitter":
        moteur.quitter(code, jeton);
        break;
      case "regler":
        moteur.regler(code, jeton, geste.reglages);
        break;
      case "carte": {
        if (!consommer(`salon:carte:${jeton}`, 30, 3_600_000)) throw new moteur.ErreurSalon("TROP_DE_TENTATIVES", "Beaucoup de cartes d'un coup.");
        if (!moteur.joueurPresent(code, jeton)) throw new moteur.ErreurSalon("INTERDIT", "Rejoins le salon d'abord.");
        const compte = await identiteDuCompte();
        const carte = { gauche: geste.gauche, droite: geste.droite };
        const dbId = compte?.compteId ? await garderCarte(carte, compte.compteId) : null;
        moteur.ajouterCarte(code, jeton, carte, dbId, await nombreNosCartes());
        break;
      }
      case "retirerCarte": {
        const dbId = moteur.retirerCarte(code, jeton, geste.id);
        if (dbId) {
          await effacerCarte(dbId);
          moteur.mettreAJourNosCartes(code, await nombreNosCartes());
        }
        break;
      }
      case "lancer":
        moteur.lancer(code, jeton, await nosCartes());
        break;
      case "indice":
        moteur.donnerIndice(code, jeton, geste.indice);
        break;
      case "bouger":
        moteur.bouger(code, jeton, geste.position);
        break;
      case "poser":
        moteur.poser(code, jeton, geste.position, geste.pose);
        break;
      case "passer":
        moteur.passer(code, jeton);
        break;
      case "suivante":
        moteur.suivante(code, jeton);
        break;
      case "rejouer":
        moteur.rejouer(code, jeton);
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
