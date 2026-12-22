CREATE TABLE "classement_importe" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tierlist_id" uuid NOT NULL,
	"nom" text NOT NULL,
	"figurine" text,
	"places" jsonb NOT NULL,
	"fait_le" timestamp with time zone NOT NULL,
	CONSTRAINT "classement_importe_nom_longueur" CHECK (char_length("classement_importe"."nom") between 1 and 40)
);
--> statement-breakpoint
ALTER TABLE "tierlist" ADD COLUMN "origine" text;--> statement-breakpoint
ALTER TABLE "tierlist" ADD COLUMN "reservee" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "classement_importe" ADD CONSTRAINT "classement_importe_tierlist_id_tierlist_id_fk" FOREIGN KEY ("tierlist_id") REFERENCES "public"."tierlist"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "classement_importe_unique" ON "classement_importe" USING btree ("tierlist_id");--> statement-breakpoint
ALTER TABLE "tierlist" ADD CONSTRAINT "tierlist_origine_unique" UNIQUE("origine");