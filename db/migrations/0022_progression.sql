CREATE TABLE "gain" (
	"compte_id" uuid NOT NULL,
	"cle" text NOT NULL,
	"xp" integer DEFAULT 0 NOT NULL,
	"minax" integer DEFAULT 0 NOT NULL,
	"cree_le" timestamp with time zone DEFAULT now() NOT NULL,
	"vu_le" timestamp with time zone,
	CONSTRAINT "gain_compte_id_cle_pk" PRIMARY KEY("compte_id","cle"),
	CONSTRAINT "gain_cle_format" CHECK ("gain"."cle" ~ '^[a-z0-9:-]{1,60}$'),
	CONSTRAINT "gain_xp_positive" CHECK ("gain"."xp" >= 0)
);
--> statement-breakpoint
CREATE TABLE "progression" (
	"compte_id" uuid PRIMARY KEY NOT NULL,
	"xp" integer DEFAULT 0 NOT NULL,
	"minax" integer DEFAULT 0 NOT NULL,
	"change_le" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "progression_positive" CHECK ("progression"."xp" >= 0 and "progression"."minax" >= 0)
);
--> statement-breakpoint
ALTER TABLE "gain" ADD CONSTRAINT "gain_compte_id_compte_id_fk" FOREIGN KEY ("compte_id") REFERENCES "public"."compte"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "progression" ADD CONSTRAINT "progression_compte_id_compte_id_fk" FOREIGN KEY ("compte_id") REFERENCES "public"."compte"("id") ON DELETE cascade ON UPDATE no action;