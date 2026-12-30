/**
 * Recos : se conseiller des films, des sons, des restos, des bons plans, réagir et répondre.
 * Design : docs/design/recos/README.md. Décisions : docs/decisions/validees/2026-12-24-recos-*.md.
 * Tout est réservé aux comptes. Une œuvre vient du catalogue commun ; un resto, un bon plan ou une playlist est décrit ici.
 */
import { sql } from "drizzle-orm";
import { boolean, check, index, integer, pgEnum, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { oeuvre } from "./catalogue";
import { compte, fichier, octets } from "./commun";

const horodatage = (nom: string) => timestamp(nom, { withTimezone: true, mode: "date" });

export const genreReco = pgEnum("genre_reco", ["film", "serie", "anime", "musique", "playlist", "livre", "jeu", "resto", "bonplan"]);
export const reactionReco = pgEnum("reaction_reco_valeur", ["aime", "nul", "note"]);
export const serviceMusique = pgEnum("service_musique", ["spotify", "youtube", "apple"]);
export const verbeMoment = pgEnum("verbe_moment", ["regarde", "ecoute", "lit", "joue"]);

export const reco = pgTable(
  "reco",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    auteurId: uuid("auteur_id")
      .notNull()
      .references(() => compte.id, { onDelete: "cascade" }),
    /** Conseillée à quelqu'un en particulier ; tout le monde la voit quand même. */
    genre: genreReco("genre").notNull(),
    titre: text("titre").notNull(),
    precision: text("precision"),
    /** L'avis, puis ses points forts et ses points faibles, courts. */
    phrase: text("phrase").notNull().default(""),
    plus: text("plus").array().notNull().default([]),
    moins: text("moins").array().notNull().default([]),
    oeuvreId: uuid("oeuvre_id").references(() => oeuvre.id, { onDelete: "set null" }),
    photoId: uuid("photo_id").references(() => fichier.id, { onDelete: "set null" }),
    /** Une adresse tapée (resto, boutique). */
    adresse: text("adresse"),
    /** Un site, une carte, ou la playlist. */
    lien: text("lien"),
    /** Playlist : chez qui, combien de titres, sa pochette chez le service, et quand on l'a relue (30 jours au plus pour YouTube). */
    service: serviceMusique("service"),
    nbTitres: integer("nb_titres"),
    image: text("image"),
    relueLe: horodatage("relue_le"),
    /** Gardée dans une liste depuis « En ce moment » de quelqu'un : elle n'est pas dans le fil. */
    muette: boolean("muette").notNull().default(false),
    creeLe: horodatage("cree_le").notNull().defaultNow(),
    /** Dernier j'aime, marque-page ou mot : une reco ancienne remonte quand quelqu'un la découvre. */
    remonteeLe: horodatage("remontee_le"),
    retireeLe: horodatage("retiree_le"),
  },
  (t) => [
    index("reco_fil").on(t.creeLe).where(sql`${t.retireeLe} is null`),
    index("reco_auteur").on(t.auteurId),
    check("reco_titre_longueur", sql`char_length(${t.titre}) between 1 and 140`),
    check("reco_phrase_longueur", sql`char_length(${t.phrase}) <= 1500`),
    check("reco_points_longueur", sql`cardinality(${t.plus}) <= 6 and cardinality(${t.moins}) <= 6 and char_length(array_to_string(${t.plus} || ${t.moins}, '')) <= 1200`),
  ],
);

/** Une réaction par personne et par reco ; « note » la garde dans sa liste. */
export const reactionsReco = pgTable(
  "reaction_reco",
  {
    recoId: uuid("reco_id")
      .notNull()
      .references(() => reco.id, { onDelete: "cascade" }),
    compteId: uuid("compte_id")
      .notNull()
      .references(() => compte.id, { onDelete: "cascade" }),
    valeur: reactionReco("valeur").notNull(),
    creeLe: horodatage("cree_le").notNull().defaultNow(),
    /** Une tomate : quand celui qui a conseillé l'a reçue. */
    recueLe: horodatage("recue_le"),
  },
  (t) => [
    primaryKey({ columns: [t.recoId, t.compteId] }),
    index("reaction_reco_compte").on(t.compteId),
    index("reaction_reco_tomates").on(t.recoId).where(sql`${t.valeur} = 'nul' and ${t.recueLe} is null`),
  ],
);

export const motReco = pgTable(
  "mot_reco",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    recoId: uuid("reco_id")
      .notNull()
      .references(() => reco.id, { onDelete: "cascade" }),
    compteId: uuid("compte_id")
      .notNull()
      .references(() => compte.id, { onDelete: "cascade" }),
    texte: text("texte").notNull(),
    creeLe: horodatage("cree_le").notNull().defaultNow(),
  },
  (t) => [index("mot_reco_reco").on(t.recoId, t.creeLe), check("mot_reco_longueur", sql`char_length(${t.texte}) between 1 and 120`)],
);

/** Ce que chacun regarde, écoute, lit ou joue en ce moment : une œuvre par verbe. */
export const momentReco = pgTable(
  "moment_reco",
  {
    compteId: uuid("compte_id")
      .notNull()
      .references(() => compte.id, { onDelete: "cascade" }),
    verbe: verbeMoment("verbe").notNull(),
    oeuvreId: uuid("oeuvre_id")
      .notNull()
      .references(() => oeuvre.id, { onDelete: "cascade" }),
    majLe: horodatage("maj_le").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.compteId, t.verbe] })],
);

/** Où chacun écoute sa musique, et sa connexion à YouTube (le jeton est chiffré, la clé n'est pas dans la base). */
export const reglageRecos = pgTable("reglage_recos", {
  compteId: uuid("compte_id")
    .primaryKey()
    .references(() => compte.id, { onDelete: "cascade" }),
  service: serviceMusique("service"),
  youtube: octets("youtube"),
  youtubeLe: horodatage("youtube_le"),
});

/** Une playlist déjà copiée dans le compte YouTube Music de quelqu'un. */
export const importPlaylist = pgTable(
  "import_playlist",
  {
    recoId: uuid("reco_id")
      .notNull()
      .references(() => reco.id, { onDelete: "cascade" }),
    compteId: uuid("compte_id")
      .notNull()
      .references(() => compte.id, { onDelete: "cascade" }),
    playlist: text("playlist").notNull(),
    faitLe: horodatage("fait_le").notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.recoId, t.compteId] })],
);
