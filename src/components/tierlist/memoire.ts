import type { CarteDTO, Places } from "@/lib/tierlist";

/**
 * Ce que cet appareil garde d'une tierlist : le classement fini d'un visiteur (ou pas encore enregistré), et le classement commencé,
 * pour le reprendre après avoir quitté. Les cartes ont pu changer entre-temps : on ne rend que ce qui existe encore.
 */

/** Un geste à annuler : la carte, et la ligne d'où elle venait (null : elle était dans la pile). `passe` : elle a été passée. */
export type Geste = { id: string; de: number | null; passe?: true };
export type Memoire = { places: Places; aveugle: boolean };
/** `moi` : le compte qui a commencé, ou null sans compte (repris tel quel après une inscription). */
export type Brouillon = Memoire & { file: string[]; histo: Geste[]; moi: string | null };
type Tierlist = { id: string; cartes: Pick<CarteDTO, "id">[]; lignes: string[] };

const cleLocale = (id: string) => `tierlist:${id}`;
const cleBrouillon = (id: string) => `tierlist:commencee:${id}`;

function lire<T>(cle: string): T | null {
  try {
    const brut = localStorage.getItem(cle);
    return brut ? (JSON.parse(brut) as T) : null;
  } catch {
    return null;
  }
}
function ecrire(cle: string, valeur: unknown) {
  try {
    localStorage.setItem(cle, JSON.stringify(valeur));
  } catch {
    /* navigation privée : tant pis, l'image reste possible */
  }
}
function effacer(cle: string) {
  try {
    localStorage.removeItem(cle);
  } catch {
    /* rien n'était gardé */
  }
}

/** Les places des cartes qui existent encore, sur des lignes qui existent. */
export function placesValides(t: Tierlist, places: Places | undefined): Places {
  const ids = new Set(t.cartes.map((c) => c.id));
  return Object.fromEntries(Object.entries(places ?? {}).filter(([id, n]) => ids.has(id) && Number.isInteger(n) && n >= 0 && n < t.lignes.length));
}

export function lireLocal(t: Tierlist): Memoire | null {
  const m = lire<Memoire>(cleLocale(t.id));
  const places = placesValides(t, m?.places);
  return m && Object.keys(places).length ? { places, aveugle: !!m.aveugle } : null;
}
export const ecrireLocal = (id: string, m: Memoire) => ecrire(cleLocale(id), m);
export const effacerLocal = (id: string) => effacer(cleLocale(id));

export function lireBrouillon(t: Tierlist, moi: string | null): Brouillon | null {
  const b = lire<Brouillon>(cleBrouillon(t.id));
  if (!b || (b.moi && b.moi !== moi) || !Array.isArray(b.file) || !Array.isArray(b.histo)) return null;
  const places = placesValides(t, b.places);
  const ids = t.cartes.map((c) => c.id);
  const histo = b.histo.filter((g) => ids.includes(g.id));
  const connues = new Set([...Object.keys(places), ...histo.map((g) => g.id), ...b.file]);
  // Les cartes ajoutées depuis passent à la fin.
  const file = [...b.file.filter((id) => ids.includes(id) && places[id] === undefined), ...ids.filter((id) => !connues.has(id))];
  return file.length && file.length < ids.length ? { places, aveugle: !!b.aveugle, file, histo, moi: b.moi } : null;
}
export const ecrireBrouillon = (id: string, b: Brouillon) => ecrire(cleBrouillon(id), b);
export const effacerBrouillon = (id: string) => effacer(cleBrouillon(id));
