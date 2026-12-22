ALTER TABLE "compte" ADD COLUMN "visible_en_ligne" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "compte" ADD COLUMN "vu_le" timestamp with time zone;--> statement-breakpoint
-- Départ de « Dernière connexion » avec ce qu'on sait déjà : la dernière session ouverte, ou le dernier jour (avant aujourd'hui) où du temps a été passé sur le site.
UPDATE "compte" SET "vu_le" = "vu"."le" FROM (
  SELECT "compte_id", max("le") AS "le" FROM (
    SELECT "compte_id", "cree_le" AS "le" FROM "session"
    UNION ALL
    SELECT "compte_id", ("jour" + time '12:00') AT TIME ZONE 'Europe/Paris' FROM "temps_passe" WHERE "jour" < (now() AT TIME ZONE 'Europe/Paris')::date
  ) AS "traces" GROUP BY "compte_id"
) AS "vu" WHERE "vu"."compte_id" = "compte"."id";
