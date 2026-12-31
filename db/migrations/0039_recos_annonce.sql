ALTER TABLE "oeuvre" ADD COLUMN "annonce" text;--> statement-breakpoint
ALTER TABLE "oeuvre" ADD COLUMN "annonce_ici" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "oeuvre" ADD COLUMN "annonce_cherchee_le" timestamp with time zone;