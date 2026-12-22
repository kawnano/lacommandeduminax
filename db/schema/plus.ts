/**
 * Plus ou moins (docs/design/plus-ou-moins/) : la réserve de cartes et la meilleure barre de chaque compte.
 * La réserve est remplie par notre serveur à partir de TMDB et de Deezer (src/server/plus-ou-moins/reserve.ts) : on peut la vider, elle se refait.
 */
import { sql } from "drizzle-orm";
import { check, index, integer, jsonb, pgTable, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { compte } from "./commun";

export const cartePlus = pgTable(
  "carte_plus",
  {
    /** `<source>-<type>-<id>`, par exemple « tmdb-film-27205 ». */
    id: text("id").primaryKey(),
    paquet: text("paquet").notNull(),
    nom: text("nom").notNull(),
    sous: text("sous"),
    /** L'adresse de l'image chez le catalogue ; le navigateur la reçoit de notre serveur. */
    image: text("image"),
    /** Une valeur par mesure connue (src/lib/plus-ou-moins.ts) ; vide : œuvre lue, mais inutilisable. */
    valeurs: jsonb("valeurs").$type<Record<string, number>>().notNull(),
    /** Votes, fans ou écoutes : les plus connues sortent d'abord. */
    notoriete: integer("notoriete").notNull(),
    majLe: timestamp("maj_le", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
  },
  (t) => [index("carte_plus_paquet").on(t.paquet, t.notoriete)],
);

export const scorePlus = pgTable(
  "score_plus",
  {
    compteId: uuid("compte_id")
      .primaryKey()
      .references(() => compte.id, { onDelete: "cascade" }),
    kilos: integer("kilos").notNull(),
    /** Bonnes réponses d'affilée. */
    bonnes: integer("bonnes").notNull(),
    sujet: text("sujet").notNull(),
    faitLe: timestamp("fait_le", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
  },
  (t) => [index("score_plus_kilos").on(t.kilos), check("score_plus_positif", sql`${t.kilos} >= 0 and ${t.bonnes} >= 0`)],
);
