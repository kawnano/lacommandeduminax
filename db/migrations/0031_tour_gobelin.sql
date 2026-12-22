CREATE TABLE "tour_gobelin" (
	"compte_id" uuid PRIMARY KEY NOT NULL,
	"etat" jsonb NOT NULL,
	"couronnes" integer DEFAULT 0 NOT NULL,
	"vie" double precision DEFAULT 0 NOT NULL,
	"tours" integer DEFAULT 0 NOT NULL,
	"maj_le" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tour_gobelin_positif" CHECK ("tour_gobelin"."couronnes" >= 0 and "tour_gobelin"."vie" >= 0 and "tour_gobelin"."tours" >= 0)
);
--> statement-breakpoint
ALTER TABLE "tour_gobelin" ADD CONSTRAINT "tour_gobelin_compte_id_compte_id_fk" FOREIGN KEY ("compte_id") REFERENCES "public"."compte"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "tour_gobelin_classement" ON "tour_gobelin" USING btree ("couronnes","vie");