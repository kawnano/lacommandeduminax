# 30/12, 21 h 45 · Claude (dev-back) · Plus de questions dans les quiz

**Fait** : 622 nouvelles questions, 770 en tout sur 12 thèmes, communes à Dernier étage et au nain ; les questions déjà vues ne reviennent qu'une fois la réserve épuisée. Détail : `docs/taches/T-questions-des-quiz.md`.

**Vérification** : chaque nouvelle question a été confrontée à un article de Wikipédia et le passage relu, sauf une vingtaine où l'article ne le dit pas clairement ou n'existe pas (calcul, expressions, détails de films ou de jeux comme « 7 ans » dans Interstellar), écrites de mémoire. Les 148 anciennes gardées ont été relues ; une était fausse (« la journée la plus longue » : Mercure et non Vénus si l'on compte de midi à midi), reformulée ; sept doublons entre les deux jeux retirés.

**Fichiers** : `src/server/salons/questions/` (nouveau), moteurs et services `etage/` et `nain/`, `db/schema/quiz.ts`, migration `0037_questions_vues`, tests `quiz.test.ts`, `questions-de-test.ts`.

**À savoir** : si une autre branche ajoute aussi une migration 0037, régénérer celle-ci après fusion (`npm run db:generate`). Les 770 questions tiennent à l'écran dans les deux jeux à 360, 390 et 1280 px. Ne pas fusionner avant le lancement de la Version 241.
