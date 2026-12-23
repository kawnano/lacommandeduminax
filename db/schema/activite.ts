/**
 * Historique : toutes les parties jouées et le temps passé sur le site, gardés chez nous pour plus tard (XP, missions, récaps).
 * Rien n'est montré pour l'instant. Écritures légères (src/server/activite/) : une par partie finie,
 * et le temps passé additionné en mémoire puis écrit d'un coup chaque minute.
 */
import { sql } from "drizzle-orm";
import { boolean, check, date, index, integer, jsonb, pgTable, primaryKey, smallint, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { compte } from "./commun";

/** Une partie finie, quel que soit le jeu. */
export const partie = pgTable(
  "partie",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Le jeu : balance, file, course, nain… (`JEUX` de src/server/activite/service.ts). */
    jeu: text("jeu").notNull(),
    debutLe: timestamp("debut_le", { withTimezone: true, mode: "date" }).notNull(),
    finLe: timestamp("fin_le", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
    /** Durée de jeu, en secondes. */
    duree: integer("duree").notNull(),
    /** Les réglages choisis avant de lancer (tours, minuteurs…). */
    reglages: jsonb("reglages").$type<Record<string, unknown>>(),
    /** Le résumé propre au jeu (manches, score commun, tampon…). Jamais de réponse secrète. */
    resultat: jsonb("resultat").$type<Record<string, unknown>>(),
  },
  (t) => [
    index("partie_jeu_fin").on(t.jeu, t.finLe),
    // La commande du jour, sur toutes les pages : les parties des dernières heures, sans relire toutes les autres.
    index("partie_fin").on(t.finLe),
    check("partie_jeu_format", sql`${t.jeu} ~ '^[a-z0-9-]{1,30}$'`),
    check("partie_duree_positive", sql`${t.duree} >= 0`),
  ],
);

/** Chaque joueur d'une partie, avec ou sans compte. */
export const partieJoueur = pgTable(
  "partie_joueur",
  {
    partieId: uuid("partie_id")
      .notNull()
      .references(() => partie.id, { onDelete: "cascade" }),
    /** Ordre d'arrivée dans la partie (0, 1, 2…). */
    place: smallint("place").notNull(),
    /** Vide pour un joueur sans compte. */
    compteId: uuid("compte_id").references(() => compte.id, { onDelete: "set null" }),
    /** Sans compte : l'empreinte du jeton de l'appareil (src/server/salons/joueur.ts), pour rendre ses parties à qui crée son compte. Vide sinon. */
    appareil: text("appareil"),
    /** Le nom affiché dans la partie (pseudo pour un joueur sans compte). */
    nom: text("nom").notNull(),
    figurine: text("figurine"),
    score: integer("score"),
    /** 1 pour le premier ; ex æquo : même rang. Vide pour un jeu sans classement. */
    rang: smallint("rang"),
    gagnant: boolean("gagnant"),
  },
  (t) => [primaryKey({ columns: [t.partieId, t.place] }), index("partie_joueur_compte").on(t.compteId), index("partie_joueur_appareil").on(t.appareil).where(sql`${t.appareil} is not null`)],
);

/** Temps passé sur le site par un compte, par jour (heure de Paris) et par partie du site. */
export const tempsPasse = pgTable(
  "temps_passe",
  {
    compteId: uuid("compte_id")
      .notNull()
      .references(() => compte.id, { onDelete: "cascade" }),
    jour: date("jour", { mode: "string" }).notNull(),
    /** accueil, jungles, jeux, tierlist… (`ZONES` de src/lib/activite.ts). */
    zone: text("zone").notNull(),
    secondes: integer("secondes").notNull(),
  },
  (t) => [primaryKey({ columns: [t.compteId, t.jour, t.zone] }), check("temps_passe_positif", sql`${t.secondes} >= 0`)],
);
