import "server-only";
import { and, desc, eq, isNotNull, isNull, ne } from "drizzle-orm";
import type { MembreVu } from "@/lib/en-ligne";
import { compte } from "../../db/schema";
import { jetonDuCookie } from "./auth/sessions";
import { consommer } from "./auth/limiteur";
import { db } from "./db";
import { avecFigurine, colonnesFigurine } from "./figurine";
import { modeSimulation } from "./mode";
import { oublier } from "./presence/memoire";
import { compteDepuisJeton } from "./session";

/**
 * Ce que la base garde de « Qui est en ligne » : la dernière connexion de chacun et son réglage « Visible en ligne ».
 * Qui est là en ce moment reste en mémoire (src/server/presence/). Un compte caché n'est noté ni montré nulle part, et ne voit plus les autres.
 */
const CLE = Symbol.for("minax.enLigne");
type Etat = { notes: Map<string, number>; caches: Promise<Set<string>> | null };
type AvecEtat = typeof globalThis & { [CLE]?: Etat };
const etat = () => ((globalThis as AvecEtat)[CLE] ??= { notes: new Map(), caches: null });

const INTERVALLE_NOTE_MS = 60_000;
const MAX_DERNIERS = 20;

/** Note qu'un compte est là : une écriture par minute au plus, lancée sans être attendue. */
export function noterVu(compteId: string, maintenant = Date.now()): void {
  const { notes } = etat();
  if (maintenant - (notes.get(compteId) ?? 0) < INTERVALLE_NOTE_MS) return;
  notes.set(compteId, maintenant);
  db()
    .update(compte)
    .set({ vuLe: new Date(maintenant) })
    .where(and(eq(compte.id, compteId), eq(compte.visibleEnLigne, true)))
    .catch((e: unknown) => {
      notes.delete(compteId);
      console.error("[en-ligne] dernière connexion non écrite", e);
    });
}

/** Les comptes qui se cachent, lus une fois en base puis gardés en mémoire (un seul serveur par site). */
export function comptesCaches(): Promise<ReadonlySet<string>> {
  const e = etat();
  e.caches ??= db()
    .select({ id: compte.id })
    .from(compte)
    .where(eq(compte.visibleEnLigne, false))
    .then(
      (l) => new Set(l.map((c) => c.id)),
      (err: unknown) => {
        e.caches = null;
        throw err;
      },
    );
  return e.caches;
}

/** Allume ou éteint « Visible en ligne ». */
export async function changerVisibilite(compteId: string, visible: boolean): Promise<void> {
  await db().update(compte).set({ visibleEnLigne: visible }).where(eq(compte.id, compteId));
  const e = etat();
  e.caches = null;
  e.notes.delete(compteId);
  if (!visible) oublier(compteId);
}

/** Les derniers membres vus sur le site, les plus récents d'abord, sauf soi. Vide pour un visiteur ou un compte caché. */
export async function derniersVus(): Promise<MembreVu[]> {
  if (modeSimulation()) return [];
  const moi = await compteDepuisJeton(await jetonDuCookie());
  if (!moi || moi.desactive || !consommer(`vus:${moi.id}`, 60, 60_000)) return [];
  if ((await comptesCaches()).has(moi.id)) return [];
  const lignes = await db()
    .select({ id: compte.id, nom: compte.nomAffiche, vuLe: compte.vuLe, ...colonnesFigurine })
    .from(compte)
    .where(and(isNotNull(compte.vuLe), eq(compte.visibleEnLigne, true), isNull(compte.desactiveLe), ne(compte.id, moi.id)))
    .orderBy(desc(compte.vuLe))
    .limit(MAX_DERNIERS);
  return lignes.map((l) => ({ ...avecFigurine(l), vuLe: l.vuLe!.toISOString() }));
}
