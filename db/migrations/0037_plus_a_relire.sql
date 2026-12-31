-- Plus ou moins : la réserve va chercher bien plus de cartes par artiste, et l'année de fin des séries.
-- Les cartes déjà lues restent jouables, mais seront relues au prochain passage.
UPDATE "carte_plus" SET "maj_le" = LEAST("maj_le", now() - interval '31 days') WHERE "paquet" IN ('artistes', 'series');
