import "server-only";
import { and, eq, inArray, isNull } from "drizzle-orm";
import type { OeuvreDTO, RechercheCatalogueDTO, SourceCatalogueDTO, SourceQuestion, TypeOeuvre } from "@/lib/types";
import { oeuvre } from "../../../db/schema";
import { db } from "../db";
import { imageCatalogue } from "./adresses";
import { anilist } from "./sources/anilist";
import { deezer } from "./sources/deezer";
import { openlibrary } from "./sources/openlibrary";
import { steam } from "./sources/steam";
import { tmdb } from "./sources/tmdb";
import { relireYoutube, youtube } from "./sources/youtube";
import type { Fiche, NomSource, Source } from "./types";

/**
 * Catalogue d'œuvres (B5) : recherche dans les catalogues externes, par notre serveur seulement,
 * avec un cache court des réponses (titres, années, adresses d'images ; jamais les images Deezer).
 * Une œuvre n'entre dans notre table `oeuvre` que lorsqu'un membre la choisit.
 */

export const SOURCES: readonly Source[] = [deezer, anilist, steam, openlibrary, tmdb, youtube];
const PAR_NOM = new Map<NomSource, Source>(SOURCES.map((s) => [s.nom, s]));

/** Les types d'œuvres à chercher pour une question, dans l'ordre d'affichage. */
export function typesPourQuestion(source: SourceQuestion | null): TypeOeuvre[] {
  switch (source) {
    case null:
    case "membre":
      return [];
    case "libre":
      // « Culture & internet » : un lien ou un nom tapé, et des vidéos et chaînes YouTube à choisir.
      return ["video", "chaine"];
    case "ecran":
      return ["serie", "anime"];
    case "tout":
      return ["film", "serie", "anime", "jeu", "album", "livre"];
    default:
      return [source];
  }
}

/** CATALOGUE_EXTERNE=non coupe tous les catalogues (tests automatiques, ou panne à contourner). */
export const cataloguesCoupes = () => process.env.CATALOGUE_EXTERNE === "non";

/** Le catalogue qui sait chercher ce type d'œuvre, s'il est allumé. */
export function sourcePourType(type: TypeOeuvre): Source | null {
  if (cataloguesCoupes()) return null;
  return SOURCES.find((s) => s.types.includes(type) && s.actif()) ?? null;
}

// --- Cache des réponses (en mémoire, quelques heures) ---------------------------------------

const DUREE_CACHE = 6 * 60 * 60 * 1000;
const MAX_RECHERCHES = 500;
const MAX_FICHES = 3000;
const recherches = new Map<string, { fiches: Fiche[]; expire: number }>();
const fiches = new Map<string, { fiche: Fiche; expire: number }>();

function garder<V>(carte: Map<string, V>, cle: string, valeur: V, max: number) {
  carte.delete(cle);
  carte.set(cle, valeur);
  while (carte.size > max) carte.delete(carte.keys().next().value!);
}

export function viderCache(): void {
  recherches.clear();
  fiches.clear();
}

export const normaliserRecherche = (t: string) =>
  t
    .normalize("NFC")
    .replace(/[\p{Cc}\p{Cf}]/gu, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 80);

/** Cherche un type d'œuvre dans son catalogue (réponse en cache si elle est récente). */
async function chercherType(type: TypeOeuvre, texte: string, limite: number): Promise<{ source: Source; fiches: Fiche[] } | null> {
  const source = sourcePourType(type);
  if (!source) return null;
  const cle = `${source.nom}:${type}:${limite}:${texte.toLowerCase()}`;
  const enCache = recherches.get(cle);
  if (enCache && enCache.expire > Date.now()) return { source, fiches: enCache.fiches };
  const trouvees = await source.chercher(type, texte, limite);
  const expire = Date.now() + DUREE_CACHE;
  garder(recherches, cle, { fiches: trouvees, expire }, MAX_RECHERCHES);
  for (const f of trouvees) garder(fiches, f.cle, { fiche: f, expire }, MAX_FICHES);
  return { source, fiches: trouvees };
}

/** Les fiches d'un catalogue pour ce titre, avec le même cache que la recherche ; vide s'il est éteint. */
export async function chercherFiches(type: TypeOeuvre, texte: string, limite: number): Promise<Fiche[]> {
  return (await chercherType(type, normaliserRecherche(texte), limite))?.fiches ?? [];
}

export function oeuvreDepuisFiche(f: Fiche): OeuvreDTO {
  return { cle: f.cle, type: f.type, titre: f.titre, sousTitre: f.sousTitre, annee: f.annee, affiche: imageCatalogue(f.image), aUnExtrait: f.aUnExtrait, url: f.url };
}

const attribution = (s: Source): SourceCatalogueDTO => ({ nom: s.libelle, site: s.site, mention: s.mention });

/**
 * Recherche pour une question : chaque type d'œuvre accepté, en parallèle, résultats entremêlés.
 * Un catalogue en panne n'empêche jamais les autres de répondre (et le texte libre reste possible).
 */
export async function chercher(sourceQuestion: SourceQuestion | null, brut: string): Promise<RechercheCatalogueDTO> {
  return chercherTypes(typesPourQuestion(sourceQuestion), brut);
}

/** La même recherche sur une liste de types d'œuvres (Recos : tout ce qui se conseille). */
export async function chercherTypes(types: readonly TypeOeuvre[], brut: string): Promise<RechercheCatalogueDTO> {
  const texte = normaliserRecherche(brut);
  if (texte.length < 2 || !types.length) return { resultats: [], sources: [] };
  const limite = types.length > 2 ? 4 : types.length === 2 ? 6 : 10;
  const reponses = await Promise.allSettled(types.map((t) => chercherType(t, texte, limite)));
  const listes: Fiche[][] = [];
  const sources = new Map<NomSource, Source>();
  for (const r of reponses) {
    if (r.status !== "fulfilled" || !r.value) continue;
    listes.push(r.value.fiches);
    if (r.value.fiches.length) sources.set(r.value.source.nom, r.value.source);
  }
  const vues = new Set<string>();
  const resultats: OeuvreDTO[] = [];
  for (let i = 0; i < Math.max(0, ...listes.map((l) => l.length)); i++) {
    for (const l of listes) {
      const f = l[i];
      if (f && !vues.has(f.cle)) {
        vues.add(f.cle);
        resultats.push(oeuvreDepuisFiche(f));
      }
    }
  }
  return { resultats: resultats.slice(0, 12).map((o) => ({ genre: "oeuvre", cle: o.cle, oeuvre: o })), sources: [...sources.values()].map(attribution) };
}

/** Toutes les mentions à afficher pour une question (même quand aucun résultat n'est encore là). */
export function sourcesPourQuestion(sourceQuestion: SourceQuestion | null): SourceCatalogueDTO[] {
  const vues = new Map<NomSource, Source>();
  for (const t of typesPourQuestion(sourceQuestion)) {
    const s = sourcePourType(t);
    if (s) vues.set(s.nom, s);
  }
  return [...vues.values()].map(attribution);
}

// --- Entrée d'une œuvre dans notre catalogue ---------------------------------------------

/** Découpe une clé de catalogue (« deezer:album:302127 ») ; null si elle n'en a pas la forme exacte. */
export function lireCle(cle: string): { source: Source; type: TypeOeuvre; id: string } | null {
  const m = /^([a-z]+):([a-z]+):([A-Za-z0-9_-]+)$/.exec(cle);
  if (!m) return null;
  const source = PAR_NOM.get(m[1] as NomSource);
  const type = m[2] as TypeOeuvre;
  if (!source || !source.types.includes(type) || !source.formeId.test(m[3])) return null;
  return { source, type, id: m[3] };
}

export const estCleCatalogue = (cle: string) => lireCle(cle) !== null;

/**
 * Fait entrer dans la table `oeuvre` les œuvres de catalogue choisies par un membre et pas encore connues.
 * Les informations viennent du cache des recherches, sinon du catalogue lui-même : jamais du navigateur.
 * Une clé introuvable est simplement ignorée (l'appelant refusera alors le choix).
 */
export async function enregistrer(cles: readonly string[]): Promise<void> {
  const aLire = [...new Set(cles.filter(estCleCatalogue))];
  if (!aLire.length) return;
  const connues = new Set((await db().select({ cle: oeuvre.cle }).from(oeuvre).where(inArray(oeuvre.cle, aLire))).map((l) => l.cle));
  const nouvelles = aLire.filter((c) => !connues.has(c));
  const lues = await Promise.all(
    nouvelles.map(async (cle) => {
      const enCache = fiches.get(cle);
      if (enCache && enCache.expire > Date.now()) return enCache.fiche;
      const { source, type, id } = lireCle(cle)!;
      if (!source.actif() || cataloguesCoupes()) return null;
      return source.parId(type, id).catch(() => null);
    }),
  );
  const valeurs = lues
    .filter((f): f is Fiche => f !== null && nouvelles.includes(f.cle))
    .map((f) => ({ cle: f.cle, type: f.type, titre: f.titre, sousTitre: f.sousTitre, annee: f.annee, source: f.source, image: f.image, url: f.url, aUnExtrait: f.aUnExtrait }));
  if (valeurs.length) await db().insert(oeuvre).values(valeurs).onConflictDoNothing();
}

// --- Images des suggestions de l'équipe --------------------------------------------------

const normaliserTitre = (t: string) =>
  t
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/** La fiche qui correspond à une suggestion de l'équipe : même titre (ou presque), même année si on la connaît. */
export function meilleureFiche(titre: string, anneeVoulue: string | null, candidates: Fiche[]): Fiche | null {
  const voulu = normaliserTitre(titre);
  if (!voulu) return null;
  const proches = candidates.filter((f) => {
    const t = normaliserTitre(f.titre);
    return t === voulu || t.startsWith(`${voulu} `) || voulu.startsWith(`${t} `);
  });
  const exactes = proches.filter((f) => normaliserTitre(f.titre) === voulu);
  const parAnnee = (l: Fiche[]) => (anneeVoulue ? l.find((f) => f.annee === anneeVoulue) : undefined);
  // Sinon, un titre qui reprend au moins la moitié des mots (« Frieren S2 » → « Frieren … Season 2 »).
  const mots = voulu.split(" ");
  const partage = (f: Fiche) => {
    const siens = new Set(normaliserTitre(f.titre).split(" "));
    return mots.filter((m) => siens.has(m)).length / mots.length;
  };
  const voisines = candidates.filter((f) => partage(f) >= 0.5);
  return parAnnee(exactes) ?? exactes[0] ?? parAnnee(proches) ?? proches[0] ?? parAnnee(voisines) ?? voisines[0] ?? null;
}

type LigneOeuvre = typeof oeuvre.$inferSelect;
const enCours = new Map<string, Promise<void>>();

async function chercherImage(o: LigneOeuvre): Promise<void> {
  const source = sourcePourType(o.type as TypeOeuvre);
  if (!source) return; // catalogue éteint (TMDB sans clé) : on réessaiera quand il sera allumé
  const recherche = o.sousTitre && (o.type === "son" || o.type === "album") ? `${o.titre} ${o.sousTitre}` : o.titre;
  let trouvees: Fiche[];
  try {
    trouvees = (await chercherType(o.type as TypeOeuvre, normaliserRecherche(recherche), 8))?.fiches ?? [];
  } catch {
    return; // catalogue en panne : on réessaiera plus tard
  }
  const f = meilleureFiche(o.titre, o.annee, trouvees);
  const maj = { chercheLe: new Date(), image: f?.image ?? null, url: o.url ?? f?.url ?? null };
  await db().update(oeuvre).set(maj).where(and(eq(oeuvre.id, o.id), isNull(oeuvre.image)));
  Object.assign(o, maj);
}

/**
 * Suggestions de l'équipe sans image : on la cherche une fois dans le bon catalogue.
 * On attend au plus `delaiMs` ; ce qui n'a pas fini sera prêt à l'affichage suivant.
 * Modifie les lignes reçues pour qu'elles portent tout de suite l'image trouvée.
 */
export async function completerImages(lignes: LigneOeuvre[], delaiMs = 3000): Promise<void> {
  const aChercher = lignes.filter((o) => o.source === "manuel" && !o.image && !o.chercheLe && o.type !== "libre");
  if (!aChercher.length) return;
  const travaux = aChercher.map((o) => {
    let p = enCours.get(o.cle);
    if (!p) {
      p = chercherImage(o)
        .catch(() => {})
        .finally(() => enCours.delete(o.cle));
      enCours.set(o.cle, p);
    } else {
      p = p.then(async () => {
        const [l] = await db().select({ image: oeuvre.image, chercheLe: oeuvre.chercheLe, url: oeuvre.url }).from(oeuvre).where(eq(oeuvre.id, o.id));
        if (l) Object.assign(o, l);
      });
    }
    return p;
  });
  await Promise.race([Promise.allSettled(travaux), new Promise((r) => setTimeout(r, delaiMs).unref?.())]);
}

// --- YouTube : rien de plus de 30 jours sans être relu ---------------------------------------

const RELIRE_APRES = 25 * 24 * 60 * 60 * 1000;
let relectureEnCours: Promise<void> | null = null;

/**
 * Les conditions de YouTube interdisent de garder titres et miniatures plus de 30 jours sans les relire.
 * Les vidéos et chaînes lues il y a plus de 25 jours sont relues d'un coup (1 unité par lot de 50) ;
 * une vidéo supprimée ou privée perd sa miniature. On attend au plus `delaiMs` : sinon, ce sera prêt
 * à l'affichage suivant. Modifie les lignes reçues.
 */
export async function rafraichirYoutube(lignes: LigneOeuvre[], delaiMs = 1500): Promise<void> {
  if (!youtube.actif() || cataloguesCoupes()) return;
  const limite = Date.now() - RELIRE_APRES;
  const vieilles = lignes.filter((o) => o.source === "youtube" && (o.chercheLe ?? o.creeLe).getTime() < limite);
  if (!vieilles.length || relectureEnCours) return;
  relectureEnCours = (async () => {
    const lues = await relireYoutube(vieilles.map((o) => o.cle));
    const maintenant = new Date();
    for (const o of vieilles) {
      const f = lues.get(o.cle);
      const maj = f ? { titre: f.titre, sousTitre: f.sousTitre, image: f.image, chercheLe: maintenant } : { image: null, chercheLe: maintenant };
      await db().update(oeuvre).set(maj).where(eq(oeuvre.id, o.id));
      Object.assign(o, maj);
    }
  })()
    .catch(() => {})
    .finally(() => {
      relectureEnCours = null;
    });
  await Promise.race([relectureEnCours, new Promise((r) => setTimeout(r, delaiMs).unref?.())]);
}
