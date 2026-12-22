/**
 * La tour du Roi gobelin (docs/design/tour-gobelin/) : la partie de chaque compte, gardée telle quelle (jeu idle :
 * on reprend où on en était, sur n'importe quel appareil). Couronnes, or gagné depuis le début et tours servent au classement.
 * Sans compte, la partie reste sur l'appareil.
 */
import { check, doublePrecision, index, integer, jsonb, pgTable, timestamp, uuid } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { compte } from "./commun";

export const tourGobelin = pgTable(
  "tour_gobelin",
  {
    compteId: uuid("compte_id")
      .primaryKey()
      .references(() => compte.id, { onDelete: "cascade" }),
    /** L'état complet de la partie (src/lib/tour-gobelin/regles.ts, type Etat), relu par lireEtat. */
    etat: jsonb("etat").notNull(),
    couronnes: integer("couronnes").notNull().default(0),
    /** Or gagné depuis le début, toutes tours. */
    vie: doublePrecision("vie").notNull().default(0),
    tours: integer("tours").notNull().default(0),
    majLe: timestamp("maj_le", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
  },
  (t) => [index("tour_gobelin_classement").on(t.couronnes, t.vie), check("tour_gobelin_positif", sql`${t.couronnes} >= 0 and ${t.vie} >= 0 and ${t.tours} >= 0`)],
);
