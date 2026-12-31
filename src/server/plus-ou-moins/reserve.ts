import "server-only";
import { and, desc, eq, gt, lt } from "drizzle-orm";
import type { IdMesure } from "@/lib/plus-ou-moins";
import { cartePlus } from "../../../db/schema";
import { adresseAcceptee } from "../catalogue/adresses";
import { cataloguesCoupes } from "../catalogue/service";
import { tmdb } from "../catalogue/sources/tmdb";
import { youtube } from "../catalogue/sources/youtube";
import { db } from "../db";
import { modeSimulation } from "../mode";
import { ARTISTES_CONNUS } from "./artistes";
import { acteursDuFilm, albumsDe, artistesDuMoment, chercherArtiste, jaquette, lireActeur, lireAlbum, lireArtiste, lireChaines, lireTitre, lireTmdb, listeTmdb, titresDe, voisinsDe, type Lue } from "./catalogues";
import { FIXES, type IdPaquet, type Ligne } from "./contenu";
import { CHAINES } from "./donnees/chaines";
import type { Carte, Paquet, Paquets } from "./tirage";

/**
 * La réserve de cartes : des milliers de films, acteurs, séries, animés, artistes, morceaux, albums et chaînes connus, avec leurs vraies valeurs,
 * dans notre base ; et les jaquettes des jeux vidéo que Steam connaît.
 * Elle se remplit toute seule en arrière-plan quand quelqu'un ouvre le jeu, sans faire attendre personne et sans gêner la recherche
 * d'œuvres (la moitié du quota au plus). Une partie ne contacte jamais un catalogue. Tant qu'un paquet n'est pas assez rempli,
 * ses cartes écrites à la main le remplacent.
 */

const JOUR = 86_400_000;
/** Une carte est relue tous les mois (notes, épisodes, fans) ; jamais relue depuis trois mois, elle est oubliée. */
const A_RELIRE = 30 * JOUR;
const A_OUBLIER = 90 * JOUR;
/** YouTube demande de ne rien garder plus de trente jours sans le relire. */
const YOUTUBE_A_RELIRE = 7 * JOUR;
const YOUTUBE_A_OUBLIER = 29 * JOUR;
/** En dessous, un paquet garde ses cartes écrites à la main. */
const PAQUET_MIN = 60;
const VUE_MS = 10 * 60_000;

/** Vingt œuvres par page. */
const PAGES_FILMS = 100;
const PAGES_FILMS_FRANCAIS = 25;
const PAGES_SERIES = 50;
const PAGES_SERIES_FRANCAISES = 5;
const PAGES_ANIMES = 20;
/** Les acteurs des films de ces premières pages : les plus vus, et les plus vus en France. */
const PAGES_ACTEURS = 20;
const PAGES_ACTEURS_FRANCAIS = 10;
/** Ce qu'on garde d'un artiste choisi par nous, et d'un de ses voisins. */
const CHOISI = { titres: 8, albums: 3 };
const VOISIN = { titres: 3, albums: 1 };

/** Les paquets que la réserve sait remplir, et ce qu'elle y mesure. */
const MESURES_RESERVE = {
  films: ["recettes", "duree", "note", "sortie", "budget", "rentabilite"],
  series: ["episodes", "saisons", "note", "debut", "finSerie"],
  animes: ["episodes", "saisons", "note", "debut", "finSerie"],
  acteurs: ["naissance", "premierFilm", "filmsTournes", "noteFilms"],
  youtubeurs: ["abonnes", "vuesYoutube", "videos", "chaine"],
  artistes: ["fans"],
  titres: ["dureeTitre", "sortie", "tempo", "popularite"],
  albums: ["dureeAlbum", "morceaux", "fans", "sortie"],
} as const satisfies Partial<Record<IdPaquet, readonly IdMesure[]>>;
type PaquetReserve = keyof typeof MESURES_RESERVE;

type Etat = { vue: { le: number; paquets: Paquets; images: Map<string, string> } | null; enCours: boolean; prochain: number };
const CLE = Symbol.for("minax.plusOuMoins.reserve");
function etat(): Etat {
  const g = globalThis as typeof globalThis & { [CLE]?: Etat };
  return (g[CLE] ??= { vue: null, enCours: false, prochain: 0 });
}

// ——— Lire ———

/** Ce qui se calcule à partir du reste : combien de fois un film a rapporté son budget. */
function completer(v: Carte["valeurs"]): Carte["valeurs"] {
  const r = v.recettes && v.budget ? Math.round((v.recettes / v.budget) * 10) / 10 : 0;
  return r > 0 ? { ...v, rentabilite: r } : v;
}

/** L'adresse d'une carte écrite à la main : tirée de son nom, elle ne bouge pas quand on en ajoute d'autres. */
const idFixe = (paquet: IdPaquet, nom: string, sous: string | null) =>
  `${paquet}-${`${nom} ${sous ?? ""}`.replace(/œ/g, "oe").replace(/\+/g, " plus").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;

function paquetFixe(id: IdPaquet): Paquet {
  const { mesures, lignes } = FIXES[id];
  return {
    mesures,
    cartes: (lignes as readonly Ligne[]).map(([nom, sous, v, dessin]) => ({
      id: idFixe(id, nom, sous),
      nom,
      sous,
      image: null,
      dessin,
      valeurs: completer(Object.fromEntries(mesures.flatMap((m, k) => (v[k] == null ? [] : [[m, v[k]]])))),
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
  const vues = new Set<string>();
  const gardees = lignes.filter((l) => {
    if (!l.image || mesures.filter((m) => l.valeurs[m] !== undefined).length < min) return false;
    // Le même morceau en deux exemplaires (seul, puis sur l'album) : le plus connu suffit.
    const cle = l.sous && `${l.nom}|${l.sous}`.toLowerCase();
    if (cle && vues.has(cle)) return false;
    if (cle) vues.add(cle);
    return true;
  });
  if (gardees.length < PAQUET_MIN) return null;
  const fois = new Map<string, number>();
  for (const l of gardees) fois.set(l.nom, (fois.get(l.nom) ?? 0) + 1);
  return {
    mesures,
    cartes: gardees.map(({ id: carte, nom, sous, valeurs }): Carte => {
      const v: Carte["valeurs"] = completer({ ...valeurs });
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
    const { id, paquet, nom, sous, image, valeurs, majLe } = cartePlus;
    const perimee = Date.now() - YOUTUBE_A_OUBLIER;
    const lignes = (await db().select({ id, paquet, nom, sous, image, valeurs, majLe }).from(cartePlus).orderBy(desc(cartePlus.notoriete), cartePlus.id)).filter((l) => l.paquet !== "youtubeurs" || l.majLe.getTime() > perimee);
    for (const l of lignes) if (l.image && adresseAcceptee(l.image)) images.set(l.id, l.image);
    for (const cle of Object.keys(MESURES_RESERVE) as PaquetReserve[]) {
      const p = paquetReserve(cle, lignes.filter((l) => l.paquet === cle));
      if (p) paquets[cle] = p;
    }
    // Les jeux vidéo gardent nos valeurs ; la réserve ne leur apporte que leur jaquette.
    paquets.jeux = { ...paquets.jeux, cartes: paquets.jeux.cartes.map((c) => (images.has(c.id) ? { ...c, image: `/api/plus-ou-moins/image/${c.id}` } : c)) };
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
export const PAUSE = { tmdb: 800, deezer: 300, steam: 2500 };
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
    const suivre = async (type: "film" | "serie" | "anime", page: number, francais = false) => {
      for (const id of aLire(await lire(() => listeTmdb(type, page, francais)))) {
        // Deux niveaux : une œuvre introuvable (null) est notée ; un catalogue muet ne l'est pas.
        const r = await lire(async () => ({ lue: await lireTmdb(type, id) }));
        if (r) await garder(id, ({ film: "films", serie: "series", anime: "animes" } as const)[type], r.lue);
      }
    };
    const acteursDe = async (page: number, francais = false) => {
      for (const film of (await lire(() => listeTmdb("film", page, francais))) ?? []) {
        // Le générique d'un film ne change plus : on note qu'il est lu, une fois tous ses acteurs gardés.
        const generique = film.replace("film", "generique");
        if (!aLire([generique]).length) continue;
        for (const id of aLire(await lire(() => acteursDuFilm(film)))) {
          const r = await lire(async () => ({ lue: await lireActeur(id) }));
          if (r) await garder(id, "acteurs", r.lue);
        }
        if (fini()) await garder(generique, "acteurs", null);
      }
    };
    // Tout avance ensemble : chaque sujet est jouable au bout de quelques minutes.
    for (let page = 1; page <= PAGES_FILMS; page++) {
      await suivre("film", page);
      if (page <= PAGES_SERIES) await suivre("serie", page);
      if (page <= PAGES_ANIMES) await suivre("anime", page);
      if (page <= PAGES_ACTEURS) await acteursDe(page);
      if (page <= PAGES_ACTEURS_FRANCAIS) await acteursDe(page, true);
      if (page <= PAGES_FILMS_FRANCAIS) await suivre("film", page, true);
      if (page <= PAGES_SERIES_FRANCAISES) await suivre("serie", page, true);
    }
    return fini();
  };

  const parDeezer = async () => {
    const { lire, fini } = lecteur("deezer");
    const detail = async (ids: readonly string[] | null, paquet: IdPaquet, lireUn: (id: string) => Promise<Lue | null>) => {
      for (const id of aLire(ids)) {
        const r = await lire(async () => ({ lue: await lireUn(id) }));
        if (r) await garder(id, paquet, r.lue);
      }
    };
    const suivre = async (artiste: Lue, garde: typeof CHOISI) => {
      if (!aLire([artiste.id]).length) return;
      await detail(await lire(() => titresDe(artiste.id, garde.titres)), "titres", lireTitre);
      await detail(await lire(() => albumsDe(artiste.id, garde.albums)), "albums", lireAlbum);
      // L'artiste en dernier : interrompu en route, il sera repris au passage suivant.
      if (fini()) await garder(artiste.id, "artistes", artiste);
    };
    // Les artistes choisis à la main d'abord : ils sont sûrs d'être connus. Dans le désordre, pour que tous les genres avancent ensemble.
    const choisis: Lue[] = [];
    for (const nom of ARTISTES_CONNUS.toSorted(() => Math.random() - 0.5)) {
      const a = await lire(() => chercherArtiste(nom));
      if (!a) continue;
      choisis.push(a);
      await suivre(a, CHOISI);
    }
    for (const id of (await lire(artistesDuMoment)) ?? []) {
      const a = recentes.has(id) ? null : await lire(() => lireArtiste(id));
      if (a) await suivre(a, VOISIN);
    }
    for (const { id } of choisis) for (const a of (await lire(() => voisinsDe(id))) ?? []) await suivre(a, VOISIN);
    return fini();
  };

  /** Une poignée d'appels pour toutes les chaînes : la recherche YouTube du site garde son quota. */
  const parYoutube = async () => {
    if (!youtube.actif()) return true;
    const fraiches = await db().select({ id: cartePlus.id }).from(cartePlus).where(and(eq(cartePlus.paquet, "youtubeurs"), gt(cartePlus.majLe, new Date(Date.now() - YOUTUBE_A_RELIRE)))).limit(1);
    if (fraiches.length) return true;
    try {
      for (let i = 0; i < CHAINES.length; i += 50) for (const c of await lireChaines(CHAINES.slice(i, i + 50).map(([id]) => id))) await garder(c.id, "youtubeurs", c);
      return true;
    } catch {
      return false;
    }
  };

  const parSteam = async () => {
    const { lire, fini } = lecteur("steam");
    for (const { id, nom } of paquetFixe("jeux").cartes) {
      if (!aLire([id]).length) continue;
      const r = await lire(async () => ({ image: await jaquette(nom) }));
      if (r) await garder(id, "jeux", { id, paquet: "jeux", nom, sous: null, image: r.image, valeurs: {}, notoriete: 0 });
    }
    return fini();
  };

  const finis = await Promise.all([parTmdb(), parDeezer(), parYoutube(), parSteam()]);
  await db().delete(cartePlus).where(lt(cartePlus.majLe, new Date(Date.now() - A_OUBLIER)));
  await db().delete(cartePlus).where(and(eq(cartePlus.paquet, "youtubeurs"), lt(cartePlus.majLe, new Date(Date.now() - YOUTUBE_A_OUBLIER))));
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
