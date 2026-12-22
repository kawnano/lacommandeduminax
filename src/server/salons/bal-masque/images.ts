import "server-only";
import { cataloguesCoupes, chercherFiches, meilleureFiche } from "../../catalogue/service";
import { RECHERCHES, type Recherche } from "./cartons";

/**
 * L'image d'un carton illustré : cherchée une fois dans le bon catalogue (AniList, TMDB, Deezer), à la première partie qui la sort.
 * On ne garde ici que son adresse, en mémoire ; images.ts du catalogue la relaie, et la garde quand ses conditions le permettent.
 */
const ECHEC_MS = 10 * 60_000;
const adresses = new Map<string, { image: Promise<string | null>; jusqua: number }>();

const imagees = async (r: Recherche, texte: string) => (await chercherFiches(r.type, texte, 8)).filter((f) => f.image);

/** Un morceau a des dizaines de reprises : on ne veut que celui du bon artiste, cherché avec son nom, puis sans. */
async function chercherMorceau(r: Recherche, artiste: string): Promise<string | null> {
  for (const texte of [`${r.titre} ${artiste}`, r.titre]) {
    const siens = (await imagees(r, texte)).filter((f) => f.sousTitre?.toLowerCase() === artiste.toLowerCase() && f.titre.toLowerCase().startsWith(r.titre.toLowerCase()));
    if (siens.length) return siens[0].image;
  }
  return null;
}

async function chercher(r: Recherche): Promise<string | null> {
  if (r.avec) return chercherMorceau(r, r.avec);
  const toutes = await imagees(r, r.titre);
  // Un film de la bonne année passe avant un autre du même nom (un an d'écart selon le pays).
  const datees = r.annee ? toutes.filter((f) => f.annee && Math.abs(Number(f.annee) - Number(r.annee)) <= 1) : [];
  const fiches = datees.length ? datees : toutes;
  // AniList écrit parfois les noms à sa façon : à défaut du bon titre, sa première réponse.
  return (meilleureFiche(r.titre, r.annee, fiches) ?? (r.type === "personnage" ? fiches[0] : null))?.image ?? null;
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
