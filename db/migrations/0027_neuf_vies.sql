CREATE TABLE "score_neuf_vies" (
	"compte_id" uuid PRIMARY KEY NOT NULL,
	"hauteur" integer NOT NULL,
	"sardines" integer NOT NULL,
	"duree" integer NOT NULL,
	"fait_le" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "score_neuf_vies_positif" CHECK ("score_neuf_vies"."hauteur" >= 0 and "score_neuf_vies"."sardines" >= 0 and "score_neuf_vies"."duree" >= 0)
);
--> statement-breakpoint
ALTER TABLE "score_neuf_vies" ADD CONSTRAINT "score_neuf_vies_compte_id_compte_id_fk" FOREIGN KEY ("compte_id") REFERENCES "public"."compte"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "score_neuf_vies_hauteur" ON "score_neuf_vies" USING btree ("hauteur");