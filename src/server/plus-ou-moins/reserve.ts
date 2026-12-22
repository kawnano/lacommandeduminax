import "server-only";
import { desc, gt, lt } from "drizzle-orm";
import type { IdMesure } from "@/lib/plus-ou-moins";
import { cartePlus } from "../../../db/schema";
import { adresseAcceptee } from "../catalogue/adresses";
import { cataloguesCoupes } from "../catalogue/service";
import { tmdb } from "../catalogue/sources/tmdb";
import { db } from "../db";
import { modeSimulation } from "../mode";
import { chercherArtiste, LISTES_ARTISTES, lireArtiste, lireTitre, lireTmdb, listeTmdb, titresDe, type Lue } from "./catalogues";
import { FIXES, type IdPaquet } from "./contenu";
import type { Carte, Paquet, Paquets } from "./tirage";

/**
 * La réserve de cartes : des centaines de films, séries, artistes et morceaux connus, avec leurs vraies valeurs, dans notre base.
 * Elle se remplit toute seule en arrière-plan quand quelqu'un ouvre le jeu, sans faire attendre personne et sans gêner la recherche
 * d'œuvres (la moitié du quota au plus). Une partie ne contacte jamais un catalogue. Tant qu'un paquet n'est pas assez rempli,
 * ses cartes écrites à la main le remplacent.
 */

const JOUR = 86_400_000;
/** Une carte est relue tous les mois (notes, épisodes, fans) ; jamais relue depuis trois mois, elle est oubliée. */
const A_RELIRE = 30 * JOUR;
const A_OUBLIER = 90 * JOUR;
/** En dessous, un paquet garde ses cartes écrites à la main. */
const PAQUET_MIN = 60;
const VUE_MS = 5 * 60_000;

const PAGES_FILMS = 20;
const PAGES_SERIES = 12;
const PAGES_FRANCAISES = 3;

/** Les paquets que la réserve sait remplir, et ce qu'elle y mesure. */
const MESURES_RESERVE = {
  films: ["recettes", "duree", "note", "sortie", "budget"],
  series: ["episodes", "saisons", "note", "debut"],
  artistes: ["fans"],
  titres: ["dureeTitre", "sortie", "tempo"],
} as const satisfies Partial<Record<IdPaquet, readonly IdMesure[]>>;
type PaquetReserve = keyof typeof MESURES_RESERVE;

type Etat = { vue: { le: number; paquets: Paquets; images: Map<string, string> } | null; enCours: boolean; prochain: number };
const CLE = Symbol.for("minax.plusOuMoins.reserve");
function etat(): Etat {
  const g = globalThis as typeof globalThis & { [CLE]?: Etat };
  return (g[CLE] ??= { vue: null, enCours: false, prochain: 0 });
}

// ——— Lire ———

function paquetFixe(id: IdPaquet): Paquet {
  const { mesures, lignes } = FIXES[id];
  return {
    mesures,
    cartes: lignes.map(([nom, sous, v, dessin], i) => ({
      id: `${id}-${i}`,
      nom,
      sous,
      image: null,
      dessin,
      valeurs: Object.fromEntries(mesures.flatMap((m, k) => (v[k] === null ? [] : [[m, v[k]]]))),
    })),
  };
}
const paquetsFixes = () => Object.fromEntries((Object.keys(FIXES) as IdPaquet[]).map((id) => [id, paquetFixe(id)])) as Paquets;

type LigneReserve = Pick<typeof cartePlus.$inferSelect, "id" | "nom" | "sous" | "image" | "valeurs">;

/** Les cartes d'un paquet de la réserve ; null s'il n'y en a pas assez. */
export function paquetReserve(id: PaquetReserve, lignes: readonly LigneReserve[]): Paquet | null {
  const mesures: readonly IdMesure[] = MESURES_RESERVE[id];
  // Une œuvre dont on ne sait qu'une chose reviendrait toujours avec la même question.
  const min = Math.min(2, mesures.length);
  const gardees = lignes.filter((l) => l.image && mesures.filter((m) => l.valeurs[m] !== undefined).length >= min);
  if (gardees.length < PAQUET_MIN) return null;
  const fois = new Map<string, number>();
  for (const l of gardees) fois.set(l.nom, (fois.get(l.nom) ?? 0) + 1);
  return {
    mesures,
    cartes: gardees.map(({ id: carte, nom, sous, valeurs }): Carte => {
      const v: Carte["valeurs"] = { ...valeurs };
      let precision = sous;
      // Deux œuvres du même nom (« Le Roi lion ») : l'année les distingue, on ne la demande donc plus.
      if (!sous && fois.get(nom)! > 1) {
        const an = v.sortie ?? v.debut;
        delete v.sortie;
        delete v.debut;
        precision = an ? String(an) : null;
      }
      return { id: carte, nom, sous: precision, image: `/api/plus-ou-moins/image/${carte}`, dessin: null, valeurs: v };
    }),
  };
}

async function vue() {
  const e = etat();
  if (e.vue && Date.now() - e.vue.le < VUE_MS) return e.vue;
  const paquets = paquetsFixes();
  const images = new Map<string, string>();
  if (!modeSimulation()) {
    const lignes = await db().select().from(cartePlus).orderBy(desc(cartePlus.notoriete), cartePlus.id);
    for (const l of lignes) if (l.image && adresseAcceptee(l.image)) images.set(l.id, l.image);
    for (const id of Object.keys(MESURES_RESERVE) as PaquetReserve[]) {
      const p = paquetReserve(id, lignes.filter((l) => l.paquet === id));
      if (p) paquets[id] = p;
    }
  }
  return (e.vue = { le: Date.now(), paquets, images });
}

/** Tous les paquets, vraies œuvres d'abord. */
export const lirePaquets = async (): Promise<Paquets> => (await vue()).paquets;

/** L'adresse de l'image d'une carte de la réserve, chez le catalogue ; null si la carte n'existe pas. */
export async function imageDeCarte(id: string): Promise<string | null> {
  return (await vue()).images.get(id) ?? null;
}

// ——— Remplir ———

const attendre = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));
/** Moins de la moitié des quotas (src/server/catalogue/http.ts) : la recherche d'œuvres garde sa place. */
export const PAUSE = { tmdb: 800, deezer: 300 };
const ECHECS_MAX = 6;

/** Enchaîne les lectures d'un catalogue, une à la fois ; s'arrête s'il ne répond plus. */
function lecteur(source: keyof typeof PAUSE) {
  let echecs = 0;
  const lire = async <T,>(f: () => Promise<T>): Promise<T | null> => {
    if (echecs >= ECHECS_MAX) return null;
    await attendre(PAUSE[source]);
    try {
      const r = await f();
      echecs = 0;
      return r;
    } catch {
      if (++echecs === ECHECS_MAX) console.error(`[plus-ou-moins] ${source} ne répond plus, la réserve reprendra plus tard`);
      return null;
    }
  };
  return { lire, fini: () => echecs < ECHECS_MAX };
}

async function garder(id: string, paquet: IdPaquet, lue: Lue | null) {
  // Une œuvre inutilisable est notée vide : on ne la redemande pas à chaque passage.
  const v = { id, paquet, nom: lue?.nom ?? "", sous: lue?.sous ?? null, image: lue?.image ?? null, valeurs: (lue?.valeurs ?? {}) as Record<string, number>, notoriete: lue?.notoriete ?? 0, majLe: new Date() };
  await db().insert(cartePlus).values(v).onConflictDoUpdate({ target: cartePlus.id, set: v });
}

/** Rend faux si un catalogue s'est tu en route : il faudra revenir plus tôt. */
export async function remplir(): Promise<boolean> {
  const recentes = new Set((await db().select({ id: cartePlus.id }).from(cartePlus).where(gt(cartePlus.majLe, new Date(Date.now() - A_RELIRE)))).map((l) => l.id));
  const aLire = (ids: readonly string[] | null) => (ids ?? []).filter((id) => !recentes.has(id) && recentes.add(id));

  const parTmdb = async () => {
    if (!tmdb.actif()) return true;
    const { lire, fini } = lecteur("tmdb");
    const suivre = async (type: "film" | "serie", page: number, francais: boolean) => {
      for (const id of aLire(await lire(() => listeTmdb(type, page, francais)))) {
        // Deux niveaux : une œuvre introuvable (null) est notée ; un catalogue muet ne l'est pas.
        const r = await lire(async () => ({ lue: await lireTmdb(type, id) }));
        if (r) await garder(id, type === "film" ? "films" : "series", r.lue);
      }
    };
    // Films et séries avancent ensemble : les deux sujets sont jouables au bout de quelques minutes.
    for (let page = 1; page <= PAGES_FILMS; page++) {
      await suivre("film", page, false);
      if (page <= PAGES_SERIES) await suivre("serie", page, false);
      if (page <= PAGES_FRANCAISES) await suivre("film", page, true);
    }
    return fini();
  };

  const parDeezer = async () => {
    const { lire, fini } = lecteur("deezer");
    const suivre = async (ids: readonly string[] | null) => {
      for (const id of aLire(ids)) {
        const r = await lire(async () => ({ lue: await lireArtiste(id) }));
        if (!r) continue;
        await garder(id, "artistes", r.lue);
        if (!r.lue) continue;
        for (const titre of aLire(await lire(() => titresDe(id)))) {
          const t = await lire(async () => ({ lue: await lireTitre(titre) }));
          if (t) await garder(titre, "titres", t.lue);
        }
      }
    };
    // Les artistes choisis à la main d'abord : ils sont sûrs d'être connus.
    for (const [nom] of FIXES.artistes.lignes) await suivre(await lire(() => chercherArtiste(nom)));
    for (const liste of LISTES_ARTISTES) await suivre(await lire(liste));
    return fini();
  };

  const finis = await Promise.all([parTmdb(), parDeezer()]);
  await db().delete(cartePlus).where(lt(cartePlus.majLe, new Date(Date.now() - A_OUBLIER)));
  return finis.every(Boolean);
}

/** Remplit ou rafraîchit la réserve en arrière-plan, au plus deux fois par jour. Ne fait jamais attendre, n'échoue jamais. */
export function entretenirReserve(): void {
  const e = etat();
  if (modeSimulation() || cataloguesCoupes() || e.enCours || Date.now() < e.prochain) return;
  e.enCours = true;
  e.prochain = Date.now() + JOUR / 2;
  remplir()
    .then((fini) => {
      if (!fini) e.prochain = Date.now() + JOUR / 24;
    })
    .catch((err) => {
      e.prochain = Date.now() + JOUR / 24;
      console.error("[plus-ou-moins] réserve non remplie", err);
    })
    .finally(() => {
      e.enCours = false;
      e.vue = null;
    });
}

/** Pour les tests : oublie ce qui est gardé en mémoire. */
export function _oublierReserve(): void {
  (globalThis as { [CLE]?: Etat })[CLE] = undefined;
}
