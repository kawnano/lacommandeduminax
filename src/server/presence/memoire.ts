import "server-only";
import type { MembreEnLigne } from "@/lib/presence";

/**
 * Qui est sur le site en ce moment. Chaque onglet d'un membre connecté se signale toutes les 20 s au plus
 * (src/components/site/presence.ts) ; on ne garde que l'heure et le jeu ouvert, en mémoire, rien en base.
 */
const EN_LIGNE_MS = 60_000;

type Vu = MembreEnLigne & { vuLe: number };
const CLE = Symbol.for("minax.presence");
type AvecPresence = typeof globalThis & { [CLE]?: Map<string, Vu> };
const vus = () => ((globalThis as AvecPresence)[CLE] ??= new Map());

export function signaler(m: MembreEnLigne, maintenant = Date.now()) {
  vus().set(m.id, { ...m, vuLe: maintenant });
  for (const [id, v] of vus()) if (maintenant - v.vuLe > 10 * EN_LIGNE_MS) vus().delete(id);
}

const membre = ({ id, nom, figurine, jeu }: Vu): MembreEnLigne => ({ id, nom, figurine, jeu });

/** Les membres vus il y a moins d'une minute, sauf soi, les plus récents d'abord. */
export function enLigne(sauf: string, maintenant = Date.now()): MembreEnLigne[] {
  return [...vus().values()]
    .filter((v) => v.id !== sauf && maintenant - v.vuLe <= EN_LIGNE_MS)
    .sort((a, b) => b.vuLe - a.vuLe)
    .map(membre);
}

export function membreEnLigne(id: string, maintenant = Date.now()): MembreEnLigne | null {
  const v = vus().get(id);
  return v && maintenant - v.vuLe <= EN_LIGNE_MS ? membre(v) : null;
}

/** Un compte qui se cache : il disparaît tout de suite, sans attendre la minute. */
export function oublier(id: string) {
  vus().delete(id);
}

/** Pour les tests. */
export function _oublierTout() {
  vus().clear();
}
