import "server-only";
import { cataloguesCoupes, chercherFiches, meilleureFiche } from "../../catalogue/service";
import { RECHERCHES, type Recherche } from "./cartons";

/**
 * L'image d'un carton illustré : cherchée une fois dans le bon catalogue (AniList, TMDB, Deezer), à la première partie qui la sort.
 * On ne garde ici que son adresse, en mémoire ; images.ts du catalogue la relaie, et la garde quand ses conditions le permettent.
 */
const ECHEC_MS = 10 * 60_000;
const adresses = new Map<string, { image: Promise<string | null>; jusqua: number }>();

async function chercher(r: Recherche): Promise<string | null> {
  const fiches = await chercherFiches(r.type, r.avec ? `${r.titre} ${r.avec}` : r.titre, 8);
  const imagees = fiches.filter((f) => f.image);
  // Un morceau a des dizaines de reprises : d'abord celui du bon artiste.
  const siennes = r.avec ? imagees.filter((f) => f.sousTitre?.toLowerCase() === r.avec!.toLowerCase()) : [];
  const f = meilleureFiche(r.titre, r.annee, siennes.length ? siennes : imagees);
  // AniList écrit les noms à sa façon (« Gokuu Son ») : sa première réponse est la bonne.
  return (f ?? (r.type === "personnage" ? imagees[0] : null))?.image ?? null;
}

/** L'adresse de l'image chez le catalogue ; null si la carte n'existe pas ou si aucun catalogue ne la donne. */
export async function imageDuCarton(id: string): Promise<string | null> {
  const r = RECHERCHES.get(id);
  if (!r || cataloguesCoupes()) return null;
  const deja = adresses.get(id);
  if (deja && Date.now() < deja.jusqua) return deja.image;
  const e = { image: chercher(r).catch(() => null), jusqua: Infinity };
  adresses.set(id, e);
  // Rien trouvé, ou catalogue muet : on réessaiera un peu plus tard.
  if (!(await e.image)) e.jusqua = Date.now() + ECHEC_MS;
  return e.image;
}
