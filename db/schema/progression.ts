/**
 * La progression (src/lib/progression.ts, docs/design/navigation/progression.md) : l'XP et les Minax de chaque compte.
 * `gain` est le livre de comptes : une ligne par gain ou par achat, avec une clé qui ne sert qu'une fois par compte
 * (« defi:2026-12-22:buts », « commande:2026-12-22 », « niveau:4 »). C'est elle qui empêche de recevoir deux fois la même chose.
 * `progression` garde les totaux, changés dans la même transaction. Le serveur seul y écrit.
 */
import { sql } from "drizzle-orm";
import { check, index, integer, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { compte } from "./commun";

export const progression = pgTable(
  "progression",
  {
    compteId: uuid("compte_id")
      .primaryKey()
      .references(() => compte.id, { onDelete: "cascade" }),
    /** Toute l'XP gagnée depuis le début ; le niveau s'en déduit. */
    xp: integer("xp").notNull().default(0),
    /** Les Minax en poche. */
    minax: integer("minax").notNull().default(0),
    /** Ce qui est porté : l'identifiant d'un objet du Bazar (src/lib/bazar.ts), ou rien. */
    compagnon: text("compagnon"),
    aura: text("aura"),
    changeLe: timestamp("change_le", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
  },
  (t) => [check("progression_positive", sql`${t.xp} >= 0 and ${t.minax} >= 0`)],
);

export const gain = pgTable(
  "gain",
  {
    compteId: uuid("compte_id")
      .notNull()
      .references(() => compte.id, { onDelete: "cascade" }),
    cle: text("cle").notNull(),
    xp: integer("xp").notNull().default(0),
    /** Négatif pour un achat. */
    minax: integer("minax").notNull().default(0),
    creeLe: timestamp("cree_le", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
    /** Quand la personne a vu ce gain à l'écran ; vide : à montrer. */
    vuLe: timestamp("vu_le", { withTimezone: true, mode: "date" }),
  },
  (t) => [
    primaryKey({ columns: [t.compteId, t.cle] }),
    // Lu sur toutes les pages : les gains à montrer et les achats, sans relire tout le livre de comptes (src/server/progression/service.ts, même condition).
    index("gain_a_montrer").on(t.compteId).where(sql`${t.vuLe} is null or ${t.cle} like 'achat:%'`),
    check("gain_cle_format", sql`${t.cle} ~ '^[a-z0-9:-]{1,60}$'`),
    check("gain_xp_positive", sql`${t.xp} >= 0`),
  ],
);
