CREATE TABLE "score_lucarne" (
	"compte_id" uuid PRIMARY KEY NOT NULL,
	"points" integer NOT NULL,
	"tour" integer NOT NULL,
	"figurine" text NOT NULL,
	"coupes" integer DEFAULT 0 NOT NULL,
	"fait_le" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "score_lucarne_positif" CHECK ("score_lucarne"."points" >= 0 and "score_lucarne"."tour" >= 0 and "score_lucarne"."tour" <= 7 and "score_lucarne"."coupes" >= 0)
);
--> statement-breakpoint
ALTER TABLE "score_lucarne" ADD CONSTRAINT "score_lucarne_compte_id_compte_id_fk" FOREIGN KEY ("compte_id") REFERENCES "public"."compte"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "score_lucarne_points" ON "score_lucarne" USING btree ("points");