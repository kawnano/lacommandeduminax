import "server-only";
import { eq, sql } from "drizzle-orm";
import { questionVue } from "../../../../db/schema";
import { db } from "../../db";
import { modeSimulation } from "../../mode";
import { brancherEcriture, dejaRepris, reprendre } from "./vues";

/** Les questions vues par chaque membre, gardées en base (db/schema/quiz.ts). Une erreur de base ne gêne jamais une partie. */

/** Relit ce qu'un membre a déjà vu, une fois : à son arrivée dans un salon. */
export async function chargerVues(compteId: string | null): Promise<void> {
  if (!compteId || modeSimulation() || dejaRepris(compteId)) return;
  try {
    const lignes = await db().select({ question: questionVue.question, vueLe: questionVue.vueLe }).from(questionVue).where(eq(questionVue.compteId, compteId));
    reprendre(compteId, lignes);
  } catch (e) {
    console.error("[quiz] questions vues non relues", e);
  }
}

export async function garderVue(comptes: readonly string[], question: string, vueLe: Date): Promise<void> {
  await db()
    .insert(questionVue)
    .values(comptes.map((compteId) => ({ compteId, question, vueLe })))
    .onConflictDoUpdate({ target: [questionVue.compteId, questionVue.question], set: { vueLe: sql`excluded.vue_le` } });
}

brancherEcriture((comptes, question, le) => {
  if (modeSimulation()) return;
  garderVue(comptes, question, le).catch((e) => console.error("[quiz] question vue non gardée", e));
});
