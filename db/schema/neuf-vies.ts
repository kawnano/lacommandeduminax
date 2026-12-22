/**
 * Les neuf vies (docs/design/neuf-vies/) : la plus haute montée de chaque compte.
 * Une ligne par compte, gardée seulement si la nouvelle montée va plus haut. Sans compte, le record reste sur l'appareil.
 */
import { check, index, integer, pgTable, timestamp, uuid } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { compte } from "./commun";

export const scoreNeufVies = pgTable(
  "score_neuf_vies",
  {
    compteId: uuid("compte_id")
      .primaryKey()
      .references(() => compte.id, { onDelete: "cascade" }),
    /** Le plus haut mètre où le Chat s'est posé. */
    hauteur: integer("hauteur").notNull(),
    sardines: integer("sardines").notNull(),
    /** Durée de la montée, en secondes. */
    duree: integer("duree").notNull(),
    faitLe: timestamp("fait_le", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
  },
  (t) => [index("score_neuf_vies_hauteur").on(t.hauteur), check("score_neuf_vies_positif", sql`${t.hauteur} >= 0 and ${t.sardines} >= 0 and ${t.duree} >= 0`)],
);
