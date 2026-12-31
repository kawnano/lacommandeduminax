/** Les quiz (Dernier étage, le nain) : les questions que chaque membre a déjà vues, pour lui en poser d'autres. */
import { sql } from "drizzle-orm";
import { check, pgTable, primaryKey, text, timestamp, uuid } from "drizzle-orm/pg-core";
import { compte } from "./commun";

export const questionVue = pgTable(
  "question_vue",
  {
    compteId: uuid("compte_id")
      .notNull()
      .references(() => compte.id, { onDelete: "cascade" }),
    /** L'empreinte de l'énoncé (`idQuestion` de src/server/salons/questions/). */
    question: text("question").notNull(),
    /** La dernière fois qu'elle lui a été posée. */
    vueLe: timestamp("vue_le", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.compteId, t.question] }), check("question_vue_format", sql`${t.question} ~ '^[A-Za-z0-9_-]{12}$'`)],
);
