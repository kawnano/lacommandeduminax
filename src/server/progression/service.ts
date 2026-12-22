import "server-only";
import { and, asc, eq, gte, inArray, isNull } from "drizzle-orm";
import { BONUS_COMMANDE, cadeauDe, defisDuJour, etatDesDefis, MINAX_BIENVENUE, niveauDe, progressionDe, type CommandeDTO, type GainDTO, type Journee } from "@/lib/progression";
import type { Id } from "@/lib/types";
import { classementTierlist, gain, partie, partieJoueur, progression } from "../../../db/schema";
import { jourParis } from "@/lib/jour";
import { db } from "../db";

/**
 * La progression d'un compte : défis du jour, XP, niveaux, Minax. Tout part de ce que le serveur a déjà noté
 * (les parties finies, les Tierlists classées) ; le navigateur ne demande jamais un gain.
 */

type Transaction = Parameters<Parameters<ReturnType<typeof db>["transaction"]>[0]>[0];
type Ligne = { cle: string; xp?: number; minax?: number };

/** Ce qu'un compte a fait dans la journée (heure de Paris). */
async function journee(compteId: Id, jour: string, maintenant: Date): Promise<Journee> {
  // Un jour de Paris dure au plus 25 heures : on lit un peu large, puis on garde les bonnes heures.
  const depuis = new Date(maintenant.getTime() - 26 * 3_600_000);
  const [parties, classees] = await Promise.all([
    db()
      .select({ jeu: partie.jeu, finLe: partie.finLe, duree: partie.duree, score: partieJoueur.score, gagnant: partieJoueur.gagnant, resultat: partie.resultat })
      .from(partieJoueur)
      .innerJoin(partie, eq(partie.id, partieJoueur.partieId))
      .where(and(eq(partieJoueur.compteId, compteId), gte(partie.finLe, depuis))),
    db().select({ le: classementTierlist.majLe }).from(classementTierlist).where(and(eq(classementTierlist.compteId, compteId), gte(classementTierlist.majLe, depuis))),
  ]);
  return { parties: parties.filter((p) => jourParis(p.finLe) === jour), tierlists: classees.filter((c) => jourParis(c.le) === jour).length };
}

/**
 * Écrit des gains, chacun une seule fois, et met les totaux à jour. La ligne du compte est verrouillée : deux parties finies
 * en même temps ne se marchent pas dessus. Un niveau passé donne son cadeau dans la même transaction.
 */
async function crediter(tx: Transaction, compteId: Id, lignes: Ligne[]): Promise<void> {
  await tx.insert(progression).values({ compteId }).onConflictDoNothing();
  const [avant] = await tx.select().from(progression).where(eq(progression.compteId, compteId)).for("update");
  let { xp, minax } = avant;
  const ecrire = async (l: Ligne[]) => {
    if (!l.length) return;
    const neuves = await tx
      .insert(gain)
      .values(l.map((x) => ({ compteId, cle: x.cle, xp: x.xp ?? 0, minax: x.minax ?? 0 })))
      .onConflictDoNothing()
      .returning({ xp: gain.xp, minax: gain.minax });
    for (const n of neuves) {
      xp += n.xp;
      minax += n.minax;
    }
  };
  await ecrire(lignes);
  const niveaux: Ligne[] = [];
  for (let n = niveauDe(avant.xp).niveau + 1; n <= niveauDe(xp).niveau; n++) niveaux.push({ cle: `niveau:${n}`, minax: cadeauDe(n).minax });
  await ecrire(niveaux);
  if (xp !== avant.xp || minax !== avant.minax) await tx.update(progression).set({ xp, minax, changeLe: new Date() }).where(eq(progression.compteId, compteId));
}

/**
 * Regarde la journée d'un compte et attribue ce qui est gagné. Peut être rappelée sans risque : rien n'est donné deux fois.
 * Appelée après chaque partie, et à l'affichage de l'accueil (si l'écriture d'une partie a échoué, rien n'est perdu).
 */
export async function avancer(compteId: Id, maintenant = new Date()): Promise<CommandeDTO> {
  const jour = jourParis(maintenant);
  const defis = etatDesDefis(jour, await journee(compteId, jour, maintenant));
  const finie = defis.every((d) => d.fait);
  const dus: Ligne[] = [
    { cle: "bienvenue", minax: MINAX_BIENVENUE },
    ...defis.filter((d) => d.fait).map((d) => ({ cle: `defi:${jour}:${d.id}`, xp: d.xp })),
    ...(finie ? [{ cle: `commande:${jour}`, minax: BONUS_COMMANDE }] : []),
  ];
  const deja = await db().select({ cle: gain.cle }).from(gain).where(and(eq(gain.compteId, compteId), inArray(gain.cle, dus.map((d) => d.cle))));
  if (deja.length < dus.length) await db().transaction((tx) => crediter(tx, compteId, dus));

  const [[total], aVoir] = await Promise.all([
    db().select().from(progression).where(eq(progression.compteId, compteId)),
    db().select().from(gain).where(and(eq(gain.compteId, compteId), isNull(gain.vuLe))).orderBy(asc(gain.creeLe), asc(gain.cle)),
  ]);
  return { le: Date.now(), defis, faits: defis.filter((d) => d.fait).length, finie, progression: progressionDe(total?.xp ?? 0, total?.minax ?? 0), gains: aVoir.map(enGain).filter((g) => g !== null) };
}

/** Un gain à montrer. La bienvenue et les achats n'ont pas besoin d'être annoncés. */
function enGain(g: typeof gain.$inferSelect): GainDTO | null {
  const [genre, a, b] = g.cle.split(":");
  const base = { cle: g.cle, xp: g.xp, minax: g.minax, titre: null };
  if (genre === "defi") return { ...base, nom: defisDuJour(a).find((d) => d.id === b)?.nom ?? "Défi" };
  if (genre === "commande") return { ...base, nom: "Commande complète" };
  if (genre === "niveau") return { ...base, nom: `Niveau ${a}`, titre: cadeauDe(Number(a)).titre };
  return null;
}

/** La personne a vu ces gains : on ne les montrera plus. */
export async function marquerVus(compteId: Id, cles: string[]): Promise<void> {
  if (!cles.length) return;
  await db().update(gain).set({ vuLe: new Date() }).where(and(eq(gain.compteId, compteId), inArray(gain.cle, cles), isNull(gain.vuLe)));
}

/** Après une partie ou une Tierlist, sans faire attendre le jeu. Une erreur est notée et n'arrête rien : l'accueil rattrapera. */
export function noterProgres(comptes: readonly (Id | null)[], quand = new Date()): void {
  for (const id of new Set(comptes)) if (id) avancer(id, quand).catch((e) => console.error("[progression] défis non comptés", e));
}
