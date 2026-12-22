/**
 * Brique commune du site : comptes, groupes, sessions, passkeys, fichiers.
 * Elle ne sait rien des Awards. Toute modification passe par une migration (`npm run db:generate`).
 *
 * Règles : identifiants `uuid` aléatoires ; jetons (session, réinitialisation) gardés
 * seulement sous forme d'empreinte SHA-256 ; aucun e-mail.
 */
import { sql } from "drizzle-orm";
import {
  type AnyPgColumn,
  boolean,
  check,
  customType,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const octets = customType<{ data: Uint8Array<ArrayBuffer>; driverData: Buffer }>({
  dataType: () => "bytea",
  toDriver: (valeur) => Buffer.from(valeur),
  fromDriver: (valeur) => new Uint8Array(valeur),
});

const horodatage = (nom: string) => timestamp(nom, { withTimezone: true, mode: "date" });
const creeLe = () => horodatage("cree_le").notNull().defaultNow();

export const roleMembre = pgEnum("role_membre", ["proprietaire", "organisateur", "membre"]);
export const typeFichier = pgEnum("type_fichier", ["image", "video"]);

export const compte = pgTable(
  "compte",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    /** En minuscules, sert à se connecter. */
    identifiant: text("identifiant").notNull(),
    /** Prénom ou pseudo affiché. */
    nomAffiche: text("nom_affiche").notNull(),
    /** argon2id ; vide si la personne n'utilise qu'une passkey. */
    motDePasseHash: text("mot_de_passe_hash"),
    /** Ancienne photo de profil : plus jamais lue ni montrée depuis le 17/12 (l'avatar est une figurine). Vidée quand le compte choisit une figurine. */
    photoId: uuid("photo_id").references((): AnyPgColumn => fichier.id, { onDelete: "set null" }),
    /** Figurine choisie par le compte (id de `bande.json`, ou « base ») ; vide : devinée d'après le pseudo (`src/lib/figurines.ts`). */
    figurine: text("figurine"),
    adminSite: boolean("admin_site").notNull().default(false),
    /** Réglage « Visible en ligne » : éteint, le compte n'apparaît nulle part comme connecté, et ne voit plus les autres. */
    visibleEnLigne: boolean("visible_en_ligne").notNull().default(true),
    /** Dernière fois vu sur le site, à la minute près (src/server/en-ligne.ts). Pas noté quand le compte se cache. */
    vuLe: horodatage("vu_le"),
    creeLe: creeLe(),
    desactiveLe: horodatage("desactive_le"),
  },
  (t) => [
    uniqueIndex("compte_identifiant_unique").on(t.identifiant),
    check("compte_identifiant_format", sql`${t.identifiant} ~ '^[a-z0-9][a-z0-9_-]{1,29}$'`),
    check("compte_nom_affiche_longueur", sql`char_length(${t.nomAffiche}) between 1 and 40`),
  ],
);

export const groupe = pgTable(
  "groupe",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    nom: text("nom").notNull(),
    /** true pour la communauté unique de la V1 (une seule possible). */
    communaute: boolean("communaute").notNull().default(false),
    creeLe: creeLe(),
  },
  (t) => [uniqueIndex("groupe_une_seule_communaute").on(t.communaute).where(sql`${t.communaute}`)],
);

export const membre = pgTable(
  "membre",
  {
    groupeId: uuid("groupe_id")
      .notNull()
      .references(() => groupe.id, { onDelete: "cascade" }),
    compteId: uuid("compte_id")
      .notNull()
      .references(() => compte.id, { onDelete: "cascade" }),
    role: roleMembre("role").notNull().default("membre"),
    creeLe: creeLe(),
  },
  (t) => [primaryKey({ columns: [t.groupeId, t.compteId] }), index("membre_compte").on(t.compteId)],
);

export const session = pgTable(
  "session",
  {
    /** Empreinte SHA-256 (hexadécimal) du jeton du cookie ; le jeton lui-même n'est jamais gardé. */
    id: text("id").primaryKey(),
    compteId: uuid("compte_id")
      .notNull()
      .references(() => compte.id, { onDelete: "cascade" }),
    expireLe: horodatage("expire_le").notNull(),
    creeLe: creeLe(),
  },
  (t) => [index("session_compte").on(t.compteId)],
);

export const passkey = pgTable(
  "passkey",
  {
    /** Identifiant de la clé (base64url), donné par l'appareil. */
    id: text("id").primaryKey(),
    compteId: uuid("compte_id")
      .notNull()
      .references(() => compte.id, { onDelete: "cascade" }),
    clePublique: octets("cle_publique").notNull(),
    compteur: integer("compteur").notNull().default(0),
    transports: text("transports").array(),
    nom: text("nom").notNull(),
    creeLe: creeLe(),
    utiliseeLe: horodatage("utilisee_le"),
  },
  (t) => [index("passkey_compte").on(t.compteId)],
);

export const objetDefi = pgEnum("objet_defi", ["inscription", "connexion", "ajout"]);

/** Défi d'une inscription, connexion ou ajout de passkey (5 minutes, à usage unique). */
export const defiPasskey = pgTable(
  "defi_passkey",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    defi: text("defi").notNull(),
    objet: objetDefi("objet").notNull(),
    /** Ajout : le compte connecté. */
    compteId: uuid("compte_id").references(() => compte.id, { onDelete: "cascade" }),
    /** Inscription : pseudo choisi et id du futur compte. */
    donnees: jsonb("donnees").$type<{ pseudo: string; compteId: string }>(),
    expireLe: horodatage("expire_le").notNull(),
  },
  (t) => [index("defi_passkey_expire").on(t.expireLe)],
);

/** Lien de réinitialisation à usage unique, créé par un organisateur (24 h). */
export const reinitialisation = pgTable(
  "reinitialisation",
  {
    /** Empreinte SHA-256 du jeton du lien. */
    id: text("id").primaryKey(),
    compteId: uuid("compte_id")
      .notNull()
      .references(() => compte.id, { onDelete: "cascade" }),
    creeParId: uuid("cree_par_id").references(() => compte.id, { onDelete: "set null" }),
    expireLe: horodatage("expire_le").notNull(),
    utiliseLe: horodatage("utilise_le"),
    creeLe: creeLe(),
  },
  (t) => [index("reinitialisation_compte").on(t.compteId)],
);

/** Photo ou vidéo rangée sur le disque du serveur (`DOSSIER_FICHIERS`). */
export const fichier = pgTable(
  "fichier",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    proprietaireId: uuid("proprietaire_id").references((): AnyPgColumn => compte.id, { onDelete: "set null" }),
    type: typeFichier("type").notNull(),
    mime: text("mime").notNull(),
    /** Chemin relatif dans `DOSSIER_FICHIERS`, choisi par le serveur (jamais par le navigateur). */
    chemin: text("chemin").notNull(),
    taille: integer("taille").notNull(),
    largeur: integer("largeur"),
    hauteur: integer("hauteur"),
    /** Petite image : vignette d'une photo, image d'attente d'une vidéo. */
    cheminVignette: text("chemin_vignette"),
    /** false tant qu'une vidéo est en cours de réduction. */
    pret: boolean("pret").notNull().default(true),
    /** La réduction d'une vidéo a échoué : le fichier n'est plus utilisable. */
    echoue: boolean("echoue").notNull().default(false),
    creeLe: creeLe(),
  },
  (t) => [
    uniqueIndex("fichier_chemin_unique").on(t.chemin),
    check("fichier_taille_positive", sql`${t.taille} >= 0`),
    index("fichier_en_attente").on(t.creeLe).where(sql`${t.pret} = false and ${t.echoue} = false`),
  ],
);
