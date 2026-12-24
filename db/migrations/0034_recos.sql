CREATE TYPE "public"."genre_reco" AS ENUM('film', 'serie', 'anime', 'musique', 'playlist', 'livre', 'jeu', 'resto', 'bonplan');--> statement-breakpoint
CREATE TYPE "public"."reaction_reco_valeur" AS ENUM('aime', 'nul', 'note');--> statement-breakpoint
CREATE TYPE "public"."service_musique" AS ENUM('spotify', 'youtube', 'apple');--> statement-breakpoint
CREATE TYPE "public"."verbe_moment" AS ENUM('regarde', 'ecoute', 'lit', 'joue');--> statement-breakpoint
CREATE TABLE "import_playlist" (
	"reco_id" uuid NOT NULL,
	"compte_id" uuid NOT NULL,
	"playlist" text NOT NULL,
	"fait_le" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "import_playlist_reco_id_compte_id_pk" PRIMARY KEY("reco_id","compte_id")
);
--> statement-breakpoint
CREATE TABLE "moment_reco" (
	"compte_id" uuid NOT NULL,
	"verbe" "verbe_moment" NOT NULL,
	"oeuvre_id" uuid NOT NULL,
	"maj_le" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "moment_reco_compte_id_verbe_pk" PRIMARY KEY("compte_id","verbe")
);
--> statement-breakpoint
CREATE TABLE "mot_reco" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"reco_id" uuid NOT NULL,
	"compte_id" uuid NOT NULL,
	"texte" text NOT NULL,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "mot_reco_longueur" CHECK (char_length("mot_reco"."texte") between 1 and 120)
);
--> statement-breakpoint
CREATE TABLE "reaction_reco" (
	"reco_id" uuid NOT NULL,
	"compte_id" uuid NOT NULL,
	"valeur" "reaction_reco_valeur" NOT NULL,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL,
	"recue_le" timestamp with time zone,
	CONSTRAINT "reaction_reco_reco_id_compte_id_pk" PRIMARY KEY("reco_id","compte_id")
);
--> statement-breakpoint
CREATE TABLE "reco" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"auteur_id" uuid NOT NULL,
	"genre" "genre_reco" NOT NULL,
	"titre" text NOT NULL,
	"precision" text,
	"phrase" text DEFAULT '' NOT NULL,
	"oeuvre_id" uuid,
	"photo_id" uuid,
	"adresse" text,
	"lien" text,
	"service" "service_musique",
	"nb_titres" integer,
	"image" text,
	"relue_le" timestamp with time zone,
	"muette" boolean DEFAULT false NOT NULL,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL,
	"remontee_le" timestamp with time zone,
	"retiree_le" timestamp with time zone,
	CONSTRAINT "reco_titre_longueur" CHECK (char_length("reco"."titre") between 1 and 140),
	CONSTRAINT "reco_phrase_longueur" CHECK (char_length("reco"."phrase") <= 80)
);
--> statement-breakpoint
CREATE TABLE "reglage_recos" (
	"compte_id" uuid PRIMARY KEY NOT NULL,
	"service" "service_musique",
	"youtube" "bytea",
	"youtube_le" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "oeuvre" ADD COLUMN "imdb" text;--> statement-breakpoint
ALTER TABLE "import_playlist" ADD CONSTRAINT "import_playlist_reco_id_reco_id_fk" FOREIGN KEY ("reco_id") REFERENCES "public"."reco"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "import_playlist" ADD CONSTRAINT "import_playlist_compte_id_compte_id_fk" FOREIGN KEY ("compte_id") REFERENCES "public"."compte"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "moment_reco" ADD CONSTRAINT "moment_reco_compte_id_compte_id_fk" FOREIGN KEY ("compte_id") REFERENCES "public"."compte"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "moment_reco" ADD CONSTRAINT "moment_reco_oeuvre_id_oeuvre_id_fk" FOREIGN KEY ("oeuvre_id") REFERENCES "public"."oeuvre"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mot_reco" ADD CONSTRAINT "mot_reco_reco_id_reco_id_fk" FOREIGN KEY ("reco_id") REFERENCES "public"."reco"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mot_reco" ADD CONSTRAINT "mot_reco_compte_id_compte_id_fk" FOREIGN KEY ("compte_id") REFERENCES "public"."compte"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reaction_reco" ADD CONSTRAINT "reaction_reco_reco_id_reco_id_fk" FOREIGN KEY ("reco_id") REFERENCES "public"."reco"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reaction_reco" ADD CONSTRAINT "reaction_reco_compte_id_compte_id_fk" FOREIGN KEY ("compte_id") REFERENCES "public"."compte"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reco" ADD CONSTRAINT "reco_auteur_id_compte_id_fk" FOREIGN KEY ("auteur_id") REFERENCES "public"."compte"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reco" ADD CONSTRAINT "reco_oeuvre_id_oeuvre_id_fk" FOREIGN KEY ("oeuvre_id") REFERENCES "public"."oeuvre"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reco" ADD CONSTRAINT "reco_photo_id_fichier_id_fk" FOREIGN KEY ("photo_id") REFERENCES "public"."fichier"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reglage_recos" ADD CONSTRAINT "reglage_recos_compte_id_compte_id_fk" FOREIGN KEY ("compte_id") REFERENCES "public"."compte"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "mot_reco_reco" ON "mot_reco" USING btree ("reco_id","cree_le");--> statement-breakpoint
CREATE INDEX "reaction_reco_compte" ON "reaction_reco" USING btree ("compte_id");--> statement-breakpoint
CREATE INDEX "reaction_reco_tomates" ON "reaction_reco" USING btree ("reco_id") WHERE "reaction_reco"."valeur" = 'nul' and "reaction_reco"."recue_le" is null;--> statement-breakpoint
CREATE INDEX "reco_fil" ON "reco" USING btree ("cree_le") WHERE "reco"."retiree_le" is null;--> statement-breakpoint
CREATE INDEX "reco_auteur" ON "reco" USING btree ("auteur_id");