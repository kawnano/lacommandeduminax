import "server-only";
import { z } from "zod";
import { estZone, MAX_SECONDES_PAR_ENVOI, type Zone } from "@/lib/activite";
import { consommer } from "../auth/limiteur";
import { jetonDuCookie } from "../auth/sessions";
import { modeSimulation } from "../mode";
import { compteDepuisJeton } from "../session";
import { ajouterTemps } from "./service";

/** Ce que la page envoie : les secondes passées depuis le dernier envoi, par partie du site. */
const schema = z.object({ zones: z.record(z.string().max(20), z.number().finite().min(0).max(MAX_SECONDES_PAR_ENVOI)) }).strict();

/** Un compte ne passe pas plus de temps sur le site qu'il ne s'en écoule, même sur deux appareils ; trois minutes d'avance pour les envois en retard. */
const AVANCE_S = 180;
const MAX_COMPTES = 5000;
const CLE = Symbol.for("minax.temps-disponible");
function disponibles(): Map<string, { s: number; le: number }> {
  const g = globalThis as typeof globalThis & { [CLE]?: Map<string, { s: number; le: number }> };
  return (g[CLE] ??= new Map());
}

/** Compte ces secondes, dans la limite du temps écoulé depuis les précédentes. Rend les secondes comptées. */
export function noterTemps(compteId: string, zones: Partial<Record<Zone, number>>, maintenant = Date.now()): number {
  const m = disponibles();
  const d = m.get(compteId);
  const libre = d ? Math.min(AVANCE_S, d.s + Math.max(0, maintenant - d.le) / 1000) : AVANCE_S;
  const pris = ajouterTemps(compteId, zones, new Date(maintenant), Math.floor(libre));
  // Le plus récent à la fin ; au-delà de trois minutes, un compte a retrouvé toute son avance : on peut l'oublier.
  m.delete(compteId);
  m.set(compteId, { s: libre - pris, le: maintenant });
  for (const [id, x] of m) {
    if (m.size <= MAX_COMPTES && maintenant - x.le < AVANCE_S * 1000) break;
    m.delete(id);
  }
  return pris;
}

/**
 * Un signal de présence (POST /api/temps). Rend `suivre: false` à un visiteur sans compte :
 * sa page arrête d'envoyer. Aucune adresse, aucune page précise n'est gardée : seulement le compte, le jour et la partie du site.
 */
export async function signalTemps(brut: unknown): Promise<{ suivre: boolean }> {
  if (modeSimulation()) return { suivre: false };
  const moi = await compteDepuisJeton(await jetonDuCookie());
  if (!moi || moi.desactive) return { suivre: false };
  const lu = schema.safeParse(brut);
  if (!lu.success || !consommer(`temps:${moi.id}`, 6, 60_000)) return { suivre: true };
  const zones: Partial<Record<Zone, number>> = {};
  for (const [z, s] of Object.entries(lu.data.zones)) if (estZone(z)) zones[z] = s;
  noterTemps(moi.id, zones);
  return { suivre: true };
}
