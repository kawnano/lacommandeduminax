/** La page Jeux (docs/design/jeux-ranges/) : les favoris de chaque compte. Les jeux joués récemment se lisent dans l'historique (activite.ts). */
import { sql } from "drizzle-orm";
import { check, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { compte } from "./commun";

export const jeuFavori = pgTable(
  "jeu_favori",
  {
    compteId: uuid("compte_id")
      .notNull()
      .references(() => compte.id, { onDelete: "cascade" }),
    /** Le jeu (`IDS_JEUX` de src/lib/jeux-ranges.ts). */
    jeu: text("jeu").notNull(),
    creeLe: timestamp("cree_le", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.compteId, t.jeu] }), check("jeu_favori_format", sql`${t.jeu} ~ '^[a-z0-9-]{1,30}$'`)],
);
