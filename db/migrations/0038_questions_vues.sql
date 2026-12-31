CREATE TABLE "question_vue" (
	"compte_id" uuid NOT NULL,
	"question" text NOT NULL,
	"vue_le" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "question_vue_compte_id_question_pk" PRIMARY KEY("compte_id","question"),
	CONSTRAINT "question_vue_format" CHECK ("question_vue"."question" ~ '^[A-Za-z0-9_-]{12}$')
);
--> statement-breakpoint
ALTER TABLE "question_vue" ADD CONSTRAINT "question_vue_compte_id_compte_id_fk" FOREIGN KEY ("compte_id") REFERENCES "public"."compte"("id") ON DELETE cascade ON UPDATE no action;