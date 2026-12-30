ALTER TABLE "reco" DROP CONSTRAINT "reco_phrase_longueur";--> statement-breakpoint
ALTER TABLE "reco" ADD COLUMN "plus" text[] DEFAULT '{}' NOT NULL;--> statement-breakpoint
ALTER TABLE "reco" ADD COLUMN "moins" text[] DEFAULT '{}' NOT NULL;--> statement-breakpoint
ALTER TABLE "reco" ADD CONSTRAINT "reco_points_longueur" CHECK (cardinality("reco"."plus") <= 6 and cardinality("reco"."moins") <= 6 and char_length(array_to_string("reco"."plus" || "reco"."moins", '')) <= 1200);--> statement-breakpoint
ALTER TABLE "reco" ADD CONSTRAINT "reco_phrase_longueur" CHECK (char_length("reco"."phrase") <= 1500);