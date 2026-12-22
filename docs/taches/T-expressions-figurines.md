---
responsable: claude (dev-front)
statut: fait (à sentir sur un vrai téléphone)
dépend de: rien
branche: claude/project-thread-ylq3o3
pr: 124, puis celle des figurines de l'atelier
---
# Des expressions pour toutes les figurines

Le PO, 22/12 : « que toutes les figurines aient des expressions faciales, toutes les expressions possibles, pour les interactions, tous les jeux et tout le site ».

Fichiers : `src/lib/expressions.ts`, `src/lib/visages.ts`, `src/components/figurines/`, `src/components/site/tetes3d.ts`, `docs/design/expressions/`, `tests/unitaires/expressions.test.ts`. Mode d'emploi : `docs/design/expressions/LISEZMOI.md`.

1. Le moteur, les 18 figurines, les 41 expressions, la page à essayer : fait. Refusé par le PO le 22/12 (« ça se voit que ce n'est pas la figurine modélisée », surtout le sourire).
2. Le visage modelé dans la figurine, depuis les sculptures : fait. Le PO, 22/12 : « les expressions sont bien bien meilleures et semblent plus naturelles », sauf la langue, refaite depuis.
3. Brancher le profil : fait (`src/components/figurines/vivante.ts`). L'accueil aussi l'a eu, puis la scène de The Jungles (PR 135) y a remplacé la figurine animée.
4. Brancher les jeux : fait pour La lucarne, Le poids lourd, Le bal masqué, Les neuf vies, La file, La balance et le bouton inutile (`src/components/figurines/visage-jeu.ts`). La course du rat reste sans : on y voit les figurines de dos.
5. Les figurines créées dans l'atelier : fait sur le profil (`src/components/atelier/visage.ts`), avec toutes les coiffures, barbes, lunettes et lèvres.

Fini quand : toute figurine 3D du site, celles de l'atelier comprises, réagit avec son visage ; fluide sur un téléphone ; rien ne bouge en mouvements réduits.
