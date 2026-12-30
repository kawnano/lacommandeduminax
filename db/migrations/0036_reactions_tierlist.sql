CREATE TYPE "public"."reaction_tierlist_valeur" AS ENUM('aime', 'nul');--> statement-breakpoint
CREATE TABLE "mot_tierlist" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tierlist_id" uuid NOT NULL,
	"cible_id" uuid,
	"compte_id" uuid NOT NULL,
	"texte" text NOT NULL,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "mot_tierlist_longueur" CHECK (char_length("mot_tierlist"."texte") between 1 and 120)
);
--> statement-breakpoint
CREATE TABLE "reaction_tierlist" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tierlist_id" uuid NOT NULL,
	"cible_id" uuid,
	"compte_id" uuid NOT NULL,
	"valeur" "reaction_tierlist_valeur" NOT NULL,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "reaction_tierlist_unique" UNIQUE NULLS NOT DISTINCT("tierlist_id","cible_id","compte_id")
);
--> statement-breakpoint
ALTER TABLE "mot_tierlist" ADD CONSTRAINT "mot_tierlist_tierlist_id_tierlist_id_fk" FOREIGN KEY ("tierlist_id") REFERENCES "public"."tierlist"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mot_tierlist" ADD CONSTRAINT "mot_tierlist_cible_id_compte_id_fk" FOREIGN KEY ("cible_id") REFERENCES "public"."compte"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "mot_tierlist" ADD CONSTRAINT "mot_tierlist_compte_id_compte_id_fk" FOREIGN KEY ("compte_id") REFERENCES "public"."compte"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reaction_tierlist" ADD CONSTRAINT "reaction_tierlist_tierlist_id_tierlist_id_fk" FOREIGN KEY ("tierlist_id") REFERENCES "public"."tierlist"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reaction_tierlist" ADD CONSTRAINT "reaction_tierlist_cible_id_compte_id_fk" FOREIGN KEY ("cible_id") REFERENCES "public"."compte"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reaction_tierlist" ADD CONSTRAINT "reaction_tierlist_compte_id_compte_id_fk" FOREIGN KEY ("compte_id") REFERENCES "public"."compte"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "mot_tierlist_tierlist" ON "mot_tierlist" USING btree ("tierlist_id","cree_le");--> statement-breakpoint
CREATE INDEX "mot_tierlist_cible" ON "mot_tierlist" USING btree ("cible_id");--> statement-breakpoint
CREATE INDEX "mot_tierlist_compte" ON "mot_tierlist" USING btree ("compte_id");--> statement-breakpoint
CREATE INDEX "reaction_tierlist_cible" ON "reaction_tierlist" USING btree ("cible_id");--> statement-breakpoint
CREATE INDEX "reaction_tierlist_compte" ON "reaction_tierlist" USING btree ("compte_id");