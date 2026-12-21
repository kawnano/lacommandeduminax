# Accueil en cercle sans commandes

Suite de la PR 94 sur la même branche. Le PO demande à voir la nouvelle disposition en préproduction et autorise la fusion après vérification.

- `Carrousel.tsx` et `CarteJeu.tsx` conservent la rotation, le flou et les gestes. Tout voir est à gauche du premier jeu, puis Inviter.
- `accueil.css` et `periodes.css` recentrent le cercle et réorganisent les étapes et le suivi des réponses.
- Tests de navigation et de partage adaptés. En local sur Chromium, 18 tests réussis, un réservé au téléphone. Rendu contrôlé à 390 × 664 et 1280 × 720. Ajustement supplémentaire pour les écrans étroits.
