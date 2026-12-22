# Le site à toutes les tailles d'écran

Fait :
- une règle pour les grands écrans (`docs/design/grands-ecrans/README.md`), appliquée à l'accueil, The Jungles, Jeux, Bazar, profil, éditions, gagnants, contrat, tierlists, connexion, aux accueils des jeux, aux salons et aux parties ;
- le carrousel de l'accueil peut montrer cinq affiches (`--vus`, `--loin`) ; trois sur un écran normal, comme avant ;
- la barre du Gorille ne se tord plus en 4K (elle était limitée à 960 px, moins que l'écart entre ses poings) ;
- petits écrans : étapes des Jungles, bouton « Passer » et champ du code coupés à 320 et 360 px, titre des Jungles sur le numéro 1 en 1024 px ;
- `tests/navigateur/grands-ecrans.spec.ts`.

À savoir : les feuilles des jeux passent devant les calques, leur règle grand écran est donc à la fin de chacune. Qui redessine l'univers d'un jeu reprend ce bloc avec le reste.

Rendu validé par le PO le 22/12 (`docs/decisions/validees/2026-12-22-grands-ecrans-montrer-plus.md`).
