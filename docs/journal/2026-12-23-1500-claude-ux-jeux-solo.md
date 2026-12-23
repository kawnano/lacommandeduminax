# Jeux en solo : écrans coupés, pauses et messages de fin

- Par : Claude (dev interface et testeur). Branche `claude/ux-jeux-solo`.
- Demande : corriger l'audit des jeux en solo du 23/12, et la partie des salons de La lucarne, du Poids lourd et du Bal masqué.

## Fait
- **Rien de coupé.** À 320 px : La lucarne (accueil, choix, match), Le bal masqué (choix, réglages, « Comment jouer »), les sujets de Plus ou moins. Couché : la fin de La course du rat, le duel de La lucarne en deux colonnes, les réglages du salon du Bal, les titres de fin.
- **Réglages.** Feuille dans l'ordre depuis l'accueil de La lucarne et des Neuf vies ; bouton visible en plein combat (Le poids lourd) et en pleine partie (Le bal masqué).
- **Pauses.** La lucarne s'arrête quand on quitte l'application. Le serveur mène le Bal, même seul : le menu dit « Le bal continue » au lieu de « Pause ».
- **Fins justes.** La course classe sur le record et l'écrit ; Les neuf vies n'annoncent plus quelqu'un déjà dépassé ; la flèche de Plus ou moins montre le résultat. À la fin d'un combat à plusieurs, le classement et la revanche d'abord, le reste derrière « Le salon ».
- **Lisible et facile à toucher.** Figurines d'au moins 44 px, noms sur fond presque plein, boutons rouges à 4,7 de contraste, silhouettes à gagner visibles.
- Sur un appareil sans carte graphique, la caméra du Bal restait sur l'écran d'avant : la figurine choisie se voit maintenant.
- Mouvements réduits : la démo de La course et celle de La lucarne ne bougent plus.

## Pour reprendre
- Tests : `tests/navigateur/ux-jeux-solo.spec.ts` (8 tests, tous en échec sur l'ancien code). Deux textes changés dans `lucarne.spec.ts` (« En attente de… »).
- **Le record gardé sur l'appareil n'est pas repris à l'inscription.** L'envoyer depuis le navigateur noterait la partie une deuxième fois (et ses XP). La reprise se fait dans `src/server/progression/visiteur.ts` : pour chaque jeu, prendre la meilleure des parties reprises et appeler `enregistrer` du service du jeu. En attendant, la phrase de fin parle des « prochains » magots et records.

## Ajout de 16 h : le résultat fait sans compte suit l'inscription
`src/server/progression/visiteur.ts` : à la création du compte, la meilleure partie de l'appareil entre au classement de La course du rat, Les neuf vies, Plus ou moins et du tournoi de La lucarne. La partie n'est pas notée une deuxième fois, donc pas de double XP. Test dans `tests/unitaires/back/progression.test.ts`. Se connecter à un compte qui existe déjà ne reprend rien : à trancher par le PO.
