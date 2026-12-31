/**
 * Catalogue commun des œuvres (films, sons, jeux…), partagé par les Awards et les futures fonctionnalités.
 * Sources : les suggestions écrites par l'équipe (`manuel`), les textes libres des membres (`libre`)
 * et les catalogues externes validés par le PO le 16/12 (deezer, anilist, steam, openlibrary ; tmdb plus tard),
 * interrogés par notre serveur seulement (src/server/catalogue/).
 */
import { boolean, index, pgEnum, pgTable, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { fichier } from "./commun";

export const typeOeuvre = pgEnum("type_oeuvre", ["artiste", "son", "album", "film", "serie", "anime", "jeu", "livre", "personnage", "video", "chaine", "lien", "libre"]);

export const oeuvre = pgTable(
  "oeuvre",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** Clé stable : "manuel:film:dune", "libre:texte-normalise"… (voir OeuvreDTO.cle). */
    cle: text("cle").notNull(),
    type: typeOeuvre("type").notNull(),
    titre: text("titre").notNull(),
    sousTitre: text("sous_titre"),
    annee: text("annee"),
    /** D'où vient la fiche : manuel (équipe), libre (tapé par un membre), ou le catalogue externe (deezer, anilist…). */
    source: text("source").notNull(),
    afficheId: uuid("affiche_id").references(() => fichier.id, { onDelete: "set null" }),
    url: text("url"),
    aUnExtrait: boolean("a_un_extrait").notNull().default(false),
    /**
     * Adresse de l'image chez le catalogue externe. Jamais montrée telle quelle au navigateur :
     * elle passe par /api/catalogue/image (notre serveur). Deezer : relayée sans être gardée.
     */
    image: text("image"),
    /** Suggestion de l'équipe : quand on a cherché son image dans les catalogues (une fois suffit). */
    chercheLe: timestamp("cherche_le", { withTimezone: true, mode: "date" }),
    /** Film ou série conseillé dans Recos : son numéro IMDb (« tt1375666 »), pour ouvrir sa fiche dans Stremio. */
    imdb: text("imdb"),
    /** Bande-annonce montrée dans Recos : l'identifiant de la vidéo YouTube, et si YouTube permet de la lire sur notre site. */
    annonce: text("annonce"),
    annonceIci: boolean("annonce_ici").notNull().default(true),
    annonceChercheeLe: timestamp("annonce_cherchee_le", { withTimezone: true, mode: "date" }),
    creeLe: timestamp("cree_le", { withTimezone: true, mode: "date" }).notNull().defaultNow(),
  },
  (t) => [uniqueIndex("oeuvre_cle_unique").on(t.cle), index("oeuvre_type").on(t.type)],
);
