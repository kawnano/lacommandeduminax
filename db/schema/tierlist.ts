/**
 * Tierlist : chacun crée une tierlist sur ce qu'il veut, la classe, partage l'image et compare avec la bande.
 * Brief : docs/briefs/tierlist.md. Décisions : docs/decisions/validees/2026-12-17-tierlist.md.
 * Une tierlist créée sans compte n'a pas d'auteur ; un classement n'est gardé que pour un compte.
 */
import { sql } from "drizzle-orm";
import { boolean, check, index, integer, jsonb, pgEnum, pgTable, text, timestamp, unique, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { oeuvre } from "./catalogue";
import { compte } from "./commun";

const horodatage = (nom: string) => timestamp(nom, { withTimezone: true, mode: "date" });

export const genreCarte = pgEnum("genre_carte", ["bande", "oeuvre", "mot", "personne"]);

export const tierlist = pgTable(
  "tierlist",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    titre: text("titre").notNull(),
    /** Les lignes, de la meilleure à la moins bonne (« S », « A »… ou « Validé », « Bof »…). */
    lignes: jsonb("lignes").$type<string[]>().notNull(),
    /** Vide : créée sans compte. */
    auteurId: uuid("auteur_id").references(() => compte.id, { onDelete: "set null" }),
    /** Créée sans compte : empreinte (SHA-256) de la clé gardée sur l'appareil qui l'a créée, pour la modifier ensuite. */
    cleEdition: text("cle_edition"),
    /** Importée (ancienne tierlist faite ailleurs) : sa clé d'origine, pour la réimporter sans doublon. */
    origine: text("origine").unique("tierlist_origine_unique"),
    /** Visible seulement avec un compte. */
    reservee: boolean("reservee").notNull().default(false),
    /** Retirée par l'admin ou son auteur : plus listée ni jouable. */
    retireeLe: horodatage("retiree_le"),
    creeLe: horodatage("cree_le").notNull().defaultNow(),
  },
  (t) => [
    index("tierlist_recentes").on(t.creeLe).where(sql`${t.retireeLe} is null`),
    index("tierlist_auteur").on(t.auteurId),
    check("tierlist_titre_longueur", sql`char_length(${t.titre}) between 1 and 80`),
  ],
);

export const carteTierlist = pgTable(
  "carte_tierlist",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tierlistId: uuid("tierlist_id")
      .notNull()
      .references(() => tierlist.id, { onDelete: "cascade" }),
    ordre: integer("ordre").notNull(),
    genre: genreCarte("genre").notNull(),
    titre: text("titre").notNull(),
    sousTitre: text("sous_titre"),
    /** bande : id de la figurine (`bande.json`). personne : la figurine choisie pour elle ; `titre` est son nom. */
    figurine: text("figurine"),
    /** oeuvre : la fiche du catalogue commun. */
    oeuvreId: uuid("oeuvre_id").references(() => oeuvre.id, { onDelete: "set null" }),
  },
  (t) => [uniqueIndex("carte_tierlist_ordre").on(t.tierlistId, t.ordre), check("carte_tierlist_titre_longueur", sql`char_length(${t.titre}) between 1 and 140`)],
);

export const classementTierlist = pgTable(
  "classement_tierlist",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tierlistId: uuid("tierlist_id")
      .notNull()
      .references(() => tierlist.id, { onDelete: "cascade" }),
    compteId: uuid("compte_id")
      .notNull()
      .references(() => compte.id, { onDelete: "cascade" }),
    /** Id de carte → index de la ligne. Une carte absente a été passée. */
    places: jsonb("places").$type<Record<string, number>>().notNull(),
    aveugle: boolean("aveugle").notNull().default(false),
    majLe: horodatage("maj_le").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("classement_tierlist_unique").on(t.tierlistId, t.compteId), index("classement_tierlist_compte").on(t.compteId)],
);

/**
 * Le classement d'une tierlist importée, fait ailleurs par un ami : il n'a pas forcément de compte.
 * Il garde son nom d'alors et la figurine du membre ; il s'ajoute aux classements des comptes. Un seul par tierlist : son auteur.
 */
export const classementImporte = pgTable(
  "classement_importe",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tierlistId: uuid("tierlist_id")
      .notNull()
      .references(() => tierlist.id, { onDelete: "cascade" }),
    nom: text("nom").notNull(),
    /** Id de la figurine (`bande.json`), vide si ce n'est pas un membre. */
    figurine: text("figurine"),
    /** Comme `classement_tierlist.places`. */
    places: jsonb("places").$type<Record<string, number>>().notNull(),
    faitLe: horodatage("fait_le").notNull(),
  },
  (t) => [uniqueIndex("classement_importe_unique").on(t.tierlistId), check("classement_importe_nom_longueur", sql`char_length(${t.nom}) between 1 and 40`)],
);

export const valeurReactionTierlist = pgEnum("reaction_tierlist_valeur", ["aime", "nul"]);

/** Une réaction par personne et par classement. `cible_id` : le compte qui l'a fait ; vide : le classement importé de cette tierlist. */
export const reactionTierlist = pgTable(
  "reaction_tierlist",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tierlistId: uuid("tierlist_id")
      .notNull()
      .references(() => tierlist.id, { onDelete: "cascade" }),
    cibleId: uuid("cible_id").references(() => compte.id, { onDelete: "cascade" }),
    compteId: uuid("compte_id")
      .notNull()
      .references(() => compte.id, { onDelete: "cascade" }),
    valeur: valeurReactionTierlist("valeur").notNull(),
    creeLe: horodatage("cree_le").notNull().defaultNow(),
  },
  (t) => [unique("reaction_tierlist_unique").on(t.tierlistId, t.cibleId, t.compteId).nullsNotDistinct(), index("reaction_tierlist_cible").on(t.cibleId), index("reaction_tierlist_compte").on(t.compteId)],
);

/** Un mot laissé sur un classement ; `cible_id` comme pour les réactions. */
export const motTierlist = pgTable(
  "mot_tierlist",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    tierlistId: uuid("tierlist_id")
      .notNull()
      .references(() => tierlist.id, { onDelete: "cascade" }),
    cibleId: uuid("cible_id").references(() => compte.id, { onDelete: "cascade" }),
    compteId: uuid("compte_id")
      .notNull()
      .references(() => compte.id, { onDelete: "cascade" }),
    texte: text("texte").notNull(),
    creeLe: horodatage("cree_le").notNull().defaultNow(),
  },
  (t) => [
    index("mot_tierlist_tierlist").on(t.tierlistId, t.creeLe),
    index("mot_tierlist_cible").on(t.cibleId),
    index("mot_tierlist_compte").on(t.compteId),
    check("mot_tierlist_longueur", sql`char_length(${t.texte}) between 1 and 120`),
  ],
);
