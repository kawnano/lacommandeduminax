# 30/12, 21 h 45 · Claude (dev-back) · Plus de questions dans les quiz

**Fait** : 620 nouvelles questions, 768 en tout sur 12 thèmes, communes à Dernier étage et au nain ; les questions déjà vues ne reviennent qu'une fois la réserve épuisée. Détail : `docs/taches/T-questions-des-quiz.md`.

**Vérification** : les 768 réponses, anciennes comprises, ont été confrontées à Wikipédia, et l'article qui confirme est noté sur la ligne. Six n'en ont pas : cinq calculs, et le cheval blanc d'Henri IV, dont la réponse est dans la question. Deux questions retirées faute de confirmation (le losange des Sims, l'écran de mort de Dark Souls). Reformulées : le drapeau du Népal (la Suisse, au drapeau carré, prêtait à confusion) et l'ancienne « journée la plus longue », ambiguë entre Mercure et Vénus. Sept doublons entre les deux jeux retirés.

**Fichiers** : `src/server/salons/questions/` (nouveau), moteurs et services `etage/` et `nain/`, `db/schema/quiz.ts`, migration `0037_questions_vues`, tests `quiz.test.ts`, `questions-de-test.ts`.

**À savoir** : si une autre branche ajoute aussi une migration 0037, régénérer celle-ci après fusion (`npm run db:generate`). Les 768 questions tiennent à l'écran dans les deux jeux à 360, 390 et 1280 px. Ne pas fusionner avant le lancement de la Version 241.
