---
responsable: claude (dev-front)
statut: en cours (moteur et page à essayer prêts, avis du PO attendu)
dépend de: rien
branche: claude/project-thread-ylq3o3
pr: à venir
---
# Des expressions pour toutes les figurines

Le PO, 22/12 : « que toutes les figurines aient des expressions faciales, toutes les expressions possibles, pour les interactions, tous les jeux et tout le site ».

Fichiers : `src/lib/expressions.ts`, `src/lib/visages.ts`, `src/components/figurines/`, `src/components/site/tetes3d.ts`, `docs/design/expressions/`, `tests/unitaires/expressions.test.ts`. Mode d'emploi : `docs/design/expressions/LISEZMOI.md`.

1. Le moteur, les 18 figurines, les 41 expressions, la page à essayer : fait.
2. L'avis du PO sur le rendu.
3. Brancher l'accueil (la figurine parle vraiment) et le profil.
4. Brancher les jeux, chacun avec le fil qui le possède (`figurines3d.ts` : La lucarne ; `figurines-articulees.ts` : la course du rat ; puis les autres).
5. Les figurines créées dans l'atelier (`src/components/atelier/moteur.ts`).

Fini quand : toute figurine 3D du site, celles de l'atelier comprises, réagit avec son visage ; fluide sur un téléphone ; rien ne bouge en mouvements réduits.
