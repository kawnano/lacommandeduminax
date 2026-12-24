CREATE TABLE "jeu_favori" (
	"compte_id" uuid NOT NULL,
	"jeu" text NOT NULL,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "jeu_favori_compte_id_jeu_pk" PRIMARY KEY("compte_id","jeu"),
	CONSTRAINT "jeu_favori_format" CHECK ("jeu_favori"."jeu" ~ '^[a-z0-9-]{1,30}$')
);
--> statement-breakpoint
ALTER TABLE "jeu_favori" ADD CONSTRAINT "jeu_favori_compte_id_compte_id_fk" FOREIGN KEY ("compte_id") REFERENCES "public"."compte"("id") ON DELETE cascade ON UPDATE no action;