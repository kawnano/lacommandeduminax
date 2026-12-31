import "server-only";
import { and, asc, desc, eq, inArray, isNull, ne, sql } from "drizzle-orm";
import { z } from "zod";
import {
  GENRE_OEUVRE,
  LONGUEUR_MOT,
  LONGUEUR_NOM,
  LONGUEUR_OU,
  LONGUEUR_PHRASE,
  LONGUEUR_POINT,
  LONGUEUR_PRECISION,
  MAX_POINTS,
  RECENTE_JOURS,
  THEME_DE,
  TYPES_VERBE,
  idPlaylistYoutube,
  lireLien,
  serviceDe,
  type ApercuPlaylist,
  type EntreeFil,
  type GenreReco,
  type Moments,
  type MotReco,
  type OeuvreMoment,
  type PersonneReco,
  type Reaction,
  type RecoDTO,
  type RechercheRecosDTO,
  type Service,
  type TomateDTO,
  type Verbe,
} from "@/lib/recos";
import type { Id, TypeOeuvre } from "@/lib/types";
import { compte, importPlaylist, membre, momentReco, motReco, oeuvre, reactionsReco, reco, reglageRecos } from "../../../db/schema";
import { ErreurAcces } from "../acces";
import { imageCatalogue } from "../catalogue/adresses";
import { chercherTypes, enregistrer, estCleCatalogue, lireCle } from "../catalogue/service";
import { numeroImdb } from "../catalogue/sources/tmdb";
import { idCommunaute } from "../communaute";
import { db } from "../db";
import { avecFigurine, colonnesFigurine } from "../figurine";
import { fichierDe } from "../fichiers/service";
import type { CompteConnecte } from "../session";
import { completerAnnonces, noterAnnonce } from "./annonces";
import { importActif, lectureActive, lirePlaylist } from "./youtube";

/**
 * Recos (docs/design/recos/README.md) : conseiller, réagir, répondre, garder dans sa liste, dire ce qu'on regarde en ce moment.
 * Réservé aux comptes. L'appelant a déjà vérifié la session et l'entrée (schémas ci-dessous).
 */

const estUuid = (id: string) => /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(id);
const introuvable = () => new ErreurAcces("INTROUVABLE", "Cette reco n'est plus là.");

const propre = (t: string) => t.normalize("NFC").replace(/[\p{Cc}\p{Cf}]/gu, "").replace(/\s+/g, " ").trim();
const texteCourt = (max: number, min = 0) => z.string().max(max * 4).transform(propre).pipe(z.string().min(min).max(max));

/** Un long texte garde ses retours à la ligne, une ligne vide au plus. */
const enLignes = (t: string) => t.split(/\r\n|\r|\n/).map(propre).join("\n").replace(/\n{3,}/g, "\n\n").trim();
const points = z.array(texteCourt(LONGUEUR_POINT)).max(MAX_POINTS * 2).default([]).transform((l) => l.filter(Boolean)).pipe(z.array(z.string()).max(MAX_POINTS));
const avis = { phrase: z.string().max(LONGUEUR_PHRASE * 4).transform(enLignes).pipe(z.string().max(LONGUEUR_PHRASE)), plus: points, moins: points };
export const schemaReco = z.discriminatedUnion("genre", [
  z.object({ genre: z.literal("oeuvre"), cle: z.string().min(3).max(300).refine(estCleCatalogue), ...avis }),
  z.object({ genre: z.literal("playlist"), lien: z.string().max(LONGUEUR_OU), nom: texteCourt(LONGUEUR_NOM).optional(), ...avis }),
  z.object({
    genre: z.enum(["resto", "bonplan", "film", "serie", "anime", "musique", "livre", "jeu"]),
    nom: texteCourt(LONGUEUR_NOM, 1),
    precision: texteCourt(LONGUEUR_PRECISION).optional(),
    ou: texteCourt(LONGUEUR_OU).optional(),
    photoId: z.string().refine(estUuid).optional(),
    ...avis,
  }),
]);
export const schemaMot = texteCourt(LONGUEUR_MOT, 1);

// --- Les personnes ----------------------------------------------------------------------------

/** Tous les comptes actifs : leurs têtes et leurs noms. */
export async function personnes(): Promise<PersonneReco[]> {
  const lignes = await db()
    .select({ id: compte.id, nom: compte.nomAffiche, ...colonnesFigurine })
    .from(compte)
    .innerJoin(membre, and(eq(membre.compteId, compte.id), eq(membre.groupeId, await idCommunaute())))
    .where(isNull(compte.desactiveLe))
    .orderBy(asc(compte.creeLe));
  return lignes.map(avecFigurine);
}

// --- Lire --------------------------------------------------------------------------------------

/** L'affiche en grand (500 px de large, 1000 pour une pochette) : celle du catalogue est plus petite, faite pour une vignette. */
const enGrand = (image: string | null) => imageCatalogue(image?.replace("image.tmdb.org/t/p/w342/", "image.tmdb.org/t/p/w500/").replace(/(dzcdn\.net\/images\/.*\/)500x500/, "$11000x1000") ?? null)?.url ?? null;

const enLigne = and(isNull(reco.retireeLe), eq(reco.muette, false));

/** Tout le fil, de la plus récente à la plus ancienne : une reco ancienne redécouverte depuis moins de 14 jours remonte. */
export async function fil(maintenant = Date.now()): Promise<EntreeFil[]> {
  const limite = maintenant - RECENTE_JOURS * 86_400_000;
  const lignes = await db()
    .select({ id: reco.id, genre: reco.genre, creeLe: reco.creeLe, remonteeLe: reco.remonteeLe })
    .from(reco)
    .innerJoin(compte, eq(compte.id, reco.auteurId))
    .where(and(enLigne, isNull(compte.desactiveLe)))
    .orderBy(desc(reco.creeLe));
  return lignes
    .map((l) => {
      const cree = l.creeLe.getTime();
      const vu = cree >= limite ? cree : Math.max(cree, l.remonteeLe?.getTime() ?? 0);
      return { id: l.id, theme: THEME_DE[l.genre], vieux: vu < limite, vu };
    })
    .sort((a, b) => b.vu - a.vu)
    .map(({ id, theme, vieux }) => ({ id, theme, vieux }));
}

function numeroSteam(cle: string | undefined): string | null {
  const c = cle ? lireCle(cle) : null;
  return c?.source.nom === "steam" ? c.id : null;
}

/** Les recos demandées, dans l'ordre demandé ; celles qui ont disparu sont sautées. */
export async function lire(ids: readonly Id[], moiId: Id): Promise<RecoDTO[]> {
  const demandes = [...new Set(ids.filter(estUuid))];
  if (!demandes.length) return [];
  const [lignes, reactions, mots, moments, importees] = await Promise.all([
    db()
      .select({ r: reco, oeuvreImage: oeuvre.image, o: oeuvre })
      .from(reco)
      .leftJoin(oeuvre, eq(oeuvre.id, reco.oeuvreId))
      .where(and(inArray(reco.id, demandes), isNull(reco.retireeLe))),
    db().select().from(reactionsReco).where(inArray(reactionsReco.recoId, demandes)).orderBy(desc(reactionsReco.creeLe)),
    db().select().from(motReco).where(inArray(motReco.recoId, demandes)).orderBy(asc(motReco.creeLe)),
    db()
      .select({ recoId: reco.id, verbe: momentReco.verbe })
      .from(reco)
      .innerJoin(momentReco, and(eq(momentReco.compteId, reco.auteurId), eq(momentReco.oeuvreId, reco.oeuvreId)))
      .where(inArray(reco.id, demandes)),
    db().select().from(importPlaylist).where(and(inArray(importPlaylist.recoId, demandes), eq(importPlaylist.compteId, moiId))),
  ]);
  await relirePlaylists(lignes.map((l) => l.r));
  completerAnnonces(lignes.flatMap((l) => l.o ?? []));
  const parId = new Map(lignes.map((l) => [l.r.id, l]));
  const reacs = Map.groupBy(reactions, (x) => x.recoId);
  const paroles = Map.groupBy(mots, (x) => x.recoId);
  const dedans = new Map(moments.map((m) => [m.recoId, m.verbe]));
  const copiees = new Map(importees.map((i) => [i.recoId, i.playlist]));
  return demandes.flatMap((id) => {
    const l = parId.get(id);
    if (!l) return [];
    const { r } = l;
    return {
      id,
      genre: r.genre,
      de: r.auteurId,
      creeLe: r.creeLe.toISOString(),
      encore: dedans.get(id) ?? null,
      titre: r.titre,
      precision: r.genre === "playlist" && r.nbTitres ? `${r.nbTitres} titre${r.nbTitres > 1 ? "s" : ""}` : r.precision,
      phrase: r.phrase,
      plus: r.plus,
      moins: r.moins,
      image: r.photoId ? `/api/fichiers/${r.photoId}` : enGrand(r.genre === "playlist" ? r.image : l.oeuvreImage),
      adresse: r.adresse,
      lien: r.lien,
      service: r.service,
      importable: r.auteurId !== moiId && importActif() && idPlaylistYoutube(r.lien) !== null,
      importee: copiees.has(id) ? `https://music.youtube.com/playlist?list=${copiees.get(id)}` : null,
      imdb: l.o?.imdb ?? null,
      steam: numeroSteam(l.o?.cle),
      annonce: l.o?.annonce ? { video: l.o.annonce, ici: l.o.annonceIci } : null,
      reactions: (reacs.get(id) ?? []).map((x) => ({ de: x.compteId, valeur: x.valeur })),
      mots: (paroles.get(id) ?? []).map((x): MotReco => ({ id: x.id, de: x.compteId, texte: x.texte })),
    };
  });
}

/** Ma liste : les recos marquées d'un signet, la dernière d'abord. */
export async function liste(moiId: Id): Promise<Id[]> {
  const l = await db()
    .select({ id: reactionsReco.recoId })
    .from(reactionsReco)
    .innerJoin(reco, eq(reco.id, reactionsReco.recoId))
    .where(and(eq(reactionsReco.compteId, moiId), eq(reactionsReco.valeur, "note"), isNull(reco.retireeLe)))
    .orderBy(desc(reactionsReco.creeLe));
  return l.map((x) => x.id);
}

const precisionDe = (o: { sousTitre: string | null; annee: string | null }) => o.sousTitre ?? o.annee;

/** Ce que chacun regarde, écoute, lit ou joue en ce moment. */
export async function moments(): Promise<Record<Id, Moments>> {
  const lignes = await db()
    .select({ m: momentReco, o: oeuvre, recoId: sql<Id | null>`(select r.id from ${reco} r where r.auteur_id = ${momentReco.compteId} and r.oeuvre_id = ${momentReco.oeuvreId} and r.retiree_le is null order by r.muette, r.cree_le desc limit 1)` })
    .from(momentReco)
    .innerJoin(oeuvre, eq(oeuvre.id, momentReco.oeuvreId));
  const tous: Record<Id, Moments> = {};
  for (const { m, o, recoId } of lignes) (tous[m.compteId] ??= {})[m.verbe] = momentDTO(o, recoId);
  return tous;
}
const momentDTO = (o: typeof oeuvre.$inferSelect, recoId: Id | null): OeuvreMoment => ({ cle: o.cle, recoId, genre: GENRE_OEUVRE[o.type as TypeOeuvre] ?? "film", titre: o.titre, precision: precisionDe(o), image: enGrand(o.image) });

export async function reglages(moiId: Id): Promise<{ service: Service | null; youtube: { connecte: boolean } }> {
  const [l] = await db().select({ service: reglageRecos.service, le: reglageRecos.youtubeLe }).from(reglageRecos).where(eq(reglageRecos.compteId, moiId));
  return { service: l?.service ?? null, youtube: { connecte: Boolean(l?.le) } };
}

export async function chercher(texte: string, verbe: Verbe | null): Promise<RechercheRecosDTO> {
  const types = verbe ? TYPES_VERBE[verbe] : (Object.keys(GENRE_OEUVRE) as TypeOeuvre[]);
  const r = await chercherTypes(types, texte);
  return {
    sources: r.sources,
    resultats: r.resultats.flatMap((c) => {
      const genre = c.genre === "oeuvre" ? GENRE_OEUVRE[c.oeuvre.type] : undefined;
      return c.genre === "oeuvre" && genre ? [{ cle: c.cle, genre, titre: c.oeuvre.titre, precision: precisionDe(c.oeuvre), image: c.oeuvre.affiche?.url ?? null }] : [];
    }),
  };
}

// --- Conseiller -----------------------------------------------------------------------------------

/** La fiche d'une œuvre du catalogue, relue chez lui si besoin (jamais dans ce qu'envoie le navigateur). */
async function oeuvreDe(cle: string): Promise<typeof oeuvre.$inferSelect & { genre: GenreReco }> {
  await enregistrer([cle]);
  const [o] = await db().select().from(oeuvre).where(eq(oeuvre.cle, cle));
  const genre = o && GENRE_OEUVRE[o.type as TypeOeuvre];
  if (!o || !genre) throw new ErreurAcces("INVALIDE", "Je ne la retrouve pas. Cherche-la encore une fois.");
  return { ...o, genre };
}

/** Cherche une fois le numéro IMDb, pour « Regarder ». Sans lui, on ouvrira la recherche de Stremio. */
async function noterImdb(o: typeof oeuvre.$inferSelect): Promise<void> {
  const cle = lireCle(o.cle);
  if (o.imdb || cle?.source.nom !== "tmdb" || (cle.type !== "film" && cle.type !== "serie")) return;
  const imdb = await numeroImdb(cle.type, cle.id).catch(() => null);
  if (imdb) await db().update(oeuvre).set({ imdb }).where(eq(oeuvre.id, o.id));
}

/** Au-delà, la reco part sans attendre : la bande-annonce arrive à la lecture suivante. */
const ATTENTE_ANNONCE = 2500;
const attendre = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

export async function ajouter(entree: z.infer<typeof schemaReco>, moiId: Id): Promise<Id> {
  const commun = { auteurId: moiId, phrase: entree.phrase, plus: entree.plus, moins: entree.moins };
  let valeurs: typeof reco.$inferInsert;
  if (entree.genre === "oeuvre") {
    const o = await oeuvreDe(entree.cle);
    await Promise.all([noterImdb(o), Promise.race([noterAnnonce(o), attendre(ATTENTE_ANNONCE)])]);
    valeurs = { ...commun, genre: o.genre, titre: o.titre.slice(0, 140), precision: precisionDe(o), oeuvreId: o.id };
  } else if (entree.genre === "playlist") {
    const lien = lireLien(entree.lien);
    const p = await apercuPlaylist(lien);
    const titre = p.titre ?? entree.nom;
    if (!titre) throw new ErreurAcces("INVALIDE", "Donne un nom à ta playlist.");
    valeurs = { ...commun, genre: "playlist", titre: titre.slice(0, 140), lien, service: p.service, nbTitres: p.nbTitres, image: p.brute, relueLe: new Date() };
  } else {
    if (entree.photoId && !(await fichierDe(entree.photoId, moiId, "image"))) throw new ErreurAcces("INVALIDE", "Remets ta photo.");
    const lien = entree.ou ? lireLien(entree.ou) : null;
    valeurs = { ...commun, genre: entree.genre, titre: entree.nom, precision: entree.precision || null, photoId: entree.photoId, lien, adresse: lien ? null : entree.ou?.slice(0, 200) || null };
  }
  const [r] = await db().insert(reco).values(valeurs).returning({ id: reco.id });
  return r.id;
}

/** Retire une reco : celui qui l'a conseillée, ou l'admin. */
export async function retirer(id: string, moi: CompteConnecte): Promise<void> {
  if (!estUuid(id)) throw introuvable();
  const [r] = await db().select({ auteurId: reco.auteurId }).from(reco).where(and(eq(reco.id, id), isNull(reco.retireeLe)));
  if (!r) throw introuvable();
  if (r.auteurId !== moi.id && !moi.adminSite) throw new ErreurAcces("INTERDIT", "Seul celui qui l'a conseillée peut la retirer.");
  await db().update(reco).set({ retireeLe: new Date() }).where(eq(reco.id, id));
}

// --- Réagir, répondre -------------------------------------------------------------------------------

async function vivante(id: string): Promise<{ id: Id; auteurId: Id }> {
  const [r] = estUuid(id) ? await db().select({ id: reco.id, auteurId: reco.auteurId }).from(reco).where(and(eq(reco.id, id), isNull(reco.retireeLe))) : [];
  if (!r) throw introuvable();
  return r;
}
const remonter = (id: Id) => db().update(reco).set({ remonteeLe: new Date() }).where(eq(reco.id, id));

/** Pose, change ou enlève (`null`) sa réaction. On ne réagit pas à sa propre reco. */
export async function reagir(id: string, valeur: Reaction | null, moiId: Id): Promise<void> {
  const r = await vivante(id);
  if (r.auteurId === moiId) throw new ErreurAcces("INTERDIT", "C'est ta reco.");
  if (!valeur) {
    await db().delete(reactionsReco).where(and(eq(reactionsReco.recoId, id), eq(reactionsReco.compteId, moiId)));
    return;
  }
  const maj = { valeur, creeLe: new Date(), recueLe: null };
  await db()
    .insert(reactionsReco)
    .values({ recoId: id, compteId: moiId, ...maj })
    .onConflictDoUpdate({ target: [reactionsReco.recoId, reactionsReco.compteId], set: maj, setWhere: ne(reactionsReco.valeur, valeur) });
  if (valeur !== "nul") await remonter(id);
}

export async function ecrire(id: string, texte: string, moiId: Id): Promise<Id> {
  await vivante(id);
  const [m] = await db().insert(motReco).values({ recoId: id, compteId: moiId, texte }).returning({ id: motReco.id });
  await remonter(id);
  return m.id;
}

export async function effacerMot(id: string, moi: CompteConnecte): Promise<void> {
  if (!estUuid(id)) return;
  await db().delete(motReco).where(moi.adminSite ? eq(motReco.id, id) : and(eq(motReco.id, id), eq(motReco.compteId, moi.id)));
}

// --- En ce moment -------------------------------------------------------------------------------------

/** Dit ce qu'on regarde, écoute, lit ou joue ; `null` : plus rien. */
export async function poserMoment(verbe: Verbe, cle: string | null, moiId: Id): Promise<OeuvreMoment | null> {
  if (!cle) {
    await db().delete(momentReco).where(and(eq(momentReco.compteId, moiId), eq(momentReco.verbe, verbe)));
    return null;
  }
  const o = await oeuvreDe(cle);
  if (!TYPES_VERBE[verbe].some((t) => GENRE_OEUVRE[t] === o.genre)) throw new ErreurAcces("INVALIDE", "Choisis autre chose.");
  const maj = { oeuvreId: o.id, majLe: new Date() };
  await db().insert(momentReco).values({ compteId: moiId, verbe, ...maj }).onConflictDoUpdate({ target: [momentReco.compteId, momentReco.verbe], set: maj });
  return (await moments())[moiId]?.[verbe] ?? null;
}

/** Garde dans ma liste ce que quelqu'un regarde en ce moment : sa reco si elle existe, sinon une fiche gardée hors du fil. */
export async function noterMoment(chezId: string, verbe: Verbe, moiId: Id): Promise<Id> {
  if (!estUuid(chezId) || chezId === moiId) throw introuvable();
  const [m] = await db().select({ o: oeuvre }).from(momentReco).innerJoin(oeuvre, eq(oeuvre.id, momentReco.oeuvreId)).where(and(eq(momentReco.compteId, chezId), eq(momentReco.verbe, verbe)));
  if (!m) throw introuvable();
  const [deja] = await db().select({ id: reco.id }).from(reco).where(and(eq(reco.auteurId, chezId), eq(reco.oeuvreId, m.o.id), isNull(reco.retireeLe))).orderBy(asc(reco.muette)).limit(1);
  const id = deja?.id ?? (await db().insert(reco).values({ auteurId: chezId, genre: GENRE_OEUVRE[m.o.type as TypeOeuvre] ?? "film", titre: m.o.titre.slice(0, 140), precision: precisionDe(m.o), oeuvreId: m.o.id, muette: true }).returning({ id: reco.id }))[0].id;
  if (!deja) await noterImdb(m.o);
  await reagir(id, "note", moiId);
  return id;
}

export async function choisirService(service: Service, moiId: Id): Promise<void> {
  await db().insert(reglageRecos).values({ compteId: moiId, service }).onConflictDoUpdate({ target: reglageRecos.compteId, set: { service } });
}

// --- Les tomates reçues ---------------------------------------------------------------------------------

export const MAX_TOMATES = 5;

/** Les tomates lancées sur mes recos depuis ma dernière visite, les premières d'abord (5 au plus à la fois). */
export async function tomates(moiId: Id): Promise<TomateDTO[]> {
  const lignes = await db()
    .select({ recoId: reco.id, titre: reco.titre, id: compte.id, nom: compte.nomAffiche, ...colonnesFigurine })
    .from(reactionsReco)
    .innerJoin(reco, eq(reco.id, reactionsReco.recoId))
    .innerJoin(compte, eq(compte.id, reactionsReco.compteId))
    .where(and(eq(reco.auteurId, moiId), eq(reco.muette, false), isNull(reco.retireeLe), eq(reactionsReco.valeur, "nul"), isNull(reactionsReco.recueLe), isNull(compte.desactiveLe)))
    .orderBy(asc(reactionsReco.creeLe))
    .limit(MAX_TOMATES);
  return lignes.map(avecFigurine).map(({ recoId, titre, ...de }) => ({ recoId, titre, de }));
}

/** Reçues : elles ne reviendront pas. */
export async function tomatesRecues(recues: readonly { recoId: Id; de: Id }[], moiId: Id): Promise<void> {
  const l = recues.filter((t) => estUuid(t.recoId) && estUuid(t.de)).slice(0, MAX_TOMATES);
  if (!l.length) return;
  await db()
    .update(reactionsReco)
    .set({ recueLe: new Date() })
    .where(
      and(
        sql`(${reactionsReco.recoId}, ${reactionsReco.compteId}) in (${sql.join(l.map((t) => sql`(${t.recoId}::uuid, ${t.de}::uuid)`), sql`, `)})`,
        inArray(reactionsReco.recoId, db().select({ id: reco.id }).from(reco).where(eq(reco.auteurId, moiId))),
      ),
    );
}

// --- Les playlists -----------------------------------------------------------------------------------------

/** Ce qu'on sait d'une playlist à partir de son lien. YouTube : lu avec la clé du site ; les autres : le service seulement. */
export async function apercuPlaylist(lien: string | null): Promise<ApercuPlaylist & { brute: string | null }> {
  const service = serviceDe(lien);
  if (!service) throw new ErreurAcces("INVALIDE", "Colle un lien de playlist Spotify, YouTube Music ou Apple Music.");
  const id = idPlaylistYoutube(lien);
  if (!id || !lectureActive()) return { service, titre: null, nbTitres: null, image: null, brute: null };
  const p = await lirePlaylist(id).catch(() => null);
  if (!p) throw new ErreurAcces("INVALIDE", "YouTube Music ne la montre pas. Passe-la en publique ou « non répertoriée ».");
  return { service, titre: p.titre, nbTitres: p.nbTitres, image: enGrand(p.image), brute: p.image };
}

const RELIRE_APRES = 25 * 86_400_000;
/** YouTube interdit de garder un nom ou une pochette plus de 30 jours sans les relire. Modifie les lignes reçues. */
async function relirePlaylists(lignes: (typeof reco.$inferSelect)[]): Promise<void> {
  if (!lectureActive()) return;
  const vieilles = lignes.filter((r) => r.service === "youtube" && (r.relueLe ?? r.creeLe).getTime() < Date.now() - RELIRE_APRES);
  await Promise.all(
    vieilles.map(async (r) => {
      const id = idPlaylistYoutube(r.lien);
      const p = id ? await lirePlaylist(id).catch(() => undefined) : null;
      if (p === undefined) return;
      const maj = { relueLe: new Date(), image: p?.image ?? null, nbTitres: p?.nbTitres ?? null, ...(p ? { titre: p.titre } : {}) };
      Object.assign(r, maj);
      await db().update(reco).set(maj).where(eq(reco.id, r.id));
    }),
  );
}
