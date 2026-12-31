---
responsable: claude (dev-back)
statut: prête à fusionner le 31/12, après la mise en production de la Version 241
dépend de: rien
branche: claude/project-thread-md3vvy
---
# Plus de questions dans les quiz (Dernier étage, Le nain et les 5 questions)

Demande du PO, 30/12 : « plus de question dans les quizz », « des fois ça tourne en rond ».

Fini quand : les deux jeux piochent dans une grande réserve variée, et une question déjà vue ne revient pas tant qu'il en reste d'autres.

## Avant
121 questions dans Dernier étage, 83 chez le nain, dont 49 communes. Le nain tirait au hasard sans rien retenir ; Dernier étage ne retenait que le temps d'un salon.

## Fait
- **Une seule réserve** pour les deux jeux : `src/server/salons/questions/`, un fichier par thème (12 thèmes), 768 questions en trois niveaux (259 faciles, 330 moyennes, 179 difficiles).
- **Tirage** (`tirage.ts`) : d'abord ce que personne dans le salon n'a vu, le thème tiré avant la question, jamais deux fois de suite le même thème. Tout est vu : les plus anciennes d'abord.
- **Mémoire** (`vues.ts`, `base.ts`) : par compte, en base (table `question_vue`, migration 0038) ; un visiteur sans compte est reconnu par son appareil jusqu'au redémarrage du site.
- **Le nain** : la difficulté monte (deux faciles, deux moyennes, une difficile qui compte double), cinq thèmes différents.

## Ajouter une question
Une ligne dans le fichier du thème : niveau, question (80 caractères au plus), bonne réponse, trois mauvaises (30 au plus), article de Wikipédia qui la confirme. Une seule bonne réponse possible, et encore vraie dans un an : pas de record qui change souvent. Les caractères hors alphabet latin courant (macrons japonais) sont absents de nos polices : écrire « Tanjiro ». `quiz.test.ts` vérifie la forme.
