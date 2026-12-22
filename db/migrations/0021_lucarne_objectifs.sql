CREATE TABLE "progres_lucarne" (
	"compte_id" uuid PRIMARY KEY NOT NULL,
	"tetes" integer DEFAULT 0 NOT NULL,
	"propres" integer DEFAULT 0 NOT NULL,
	"victoires" integer DEFAULT 0 NOT NULL,
	"duels" integer DEFAULT 0 NOT NULL,
	"noel" integer DEFAULT 0 NOT NULL,
	"change_le" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "progres_lucarne_positif" CHECK ("progres_lucarne"."tetes" >= 0 and "progres_lucarne"."propres" >= 0 and "progres_lucarne"."victoires" >= 0 and "progres_lucarne"."duels" >= 0 and "progres_lucarne"."noel" >= 0)
);
--> statement-breakpoint
ALTER TABLE "progres_lucarne" ADD CONSTRAINT "progres_lucarne_compte_id_compte_id_fk" FOREIGN KEY ("compte_id") REFERENCES "public"."compte"("id") ON DELETE cascade ON UPDATE no action;