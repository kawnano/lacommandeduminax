CREATE TABLE "carte_plus" (
	"id" text PRIMARY KEY NOT NULL,
	"paquet" text NOT NULL,
	"nom" text NOT NULL,
	"sous" text,
	"image" text,
	"valeurs" jsonb NOT NULL,
	"notoriete" integer NOT NULL,
	"maj_le" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "score_plus" (
	"compte_id" uuid PRIMARY KEY NOT NULL,
	"kilos" integer NOT NULL,
	"bonnes" integer NOT NULL,
	"sujet" text NOT NULL,
	"fait_le" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "score_plus_positif" CHECK ("score_plus"."kilos" >= 0 and "score_plus"."bonnes" >= 0)
);
--> statement-breakpoint
ALTER TABLE "score_plus" ADD CONSTRAINT "score_plus_compte_id_compte_id_fk" FOREIGN KEY ("compte_id") REFERENCES "public"."compte"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "carte_plus_paquet" ON "carte_plus" USING btree ("paquet","notoriete");--> statement-breakpoint
CREATE INDEX "score_plus_kilos" ON "score_plus" USING btree ("kilos");