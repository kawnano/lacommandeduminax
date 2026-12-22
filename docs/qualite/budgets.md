# Budgets de poids et de vitesse

*Tenu par le testeur. Vitesse vérifiée à chaque pull request par `tests/navigateur/budgets.spec.ts` (Chromium) et `tests/navigateur/iphone.spec.ts` (iPhone en WebKit et ordinateur).*

## Ce qui bloque une PR : la vitesse ressentie sur téléphone
Décision du 17/12/2026 (`docs/decisions/validees/2026-12-17-vitesse-plutot-que-poids.md`) : le plafond de poids en Ko ne bloque plus, la vitesse ressentie le remplace. Tout est simulé automatiquement à chaque PR, sans téléphone ni action du PO.

Première visite, rien en cache, écran de 390 px (la page et l'écran du téléphone simulé : sinon Chromium se croit sur un écran d'ordinateur et télécharge aussi ses images), téléphone moyen simulé : processeur 4 fois plus lent, 4G lente (1,6 Mb/s, 150 ms d'aller-retour). Chaque page publique et connectée est mesurée deux fois ; on garde la meilleure mesure (les machines de GitHub sont partagées).

| | Plafond | Mesuré le 17/12 en CI |
|---|---|---|
| Contenu principal affiché (LCP) | 2,5 s | 0,6 à 1,1 s |
| La page ne saute pas (CLS) | 0,1 | 0 |
| Réagit vite au toucher (temps de blocage, TBT) | 300 ms | 80 à 250 ms |

Le temps de blocage est compté jusqu'à la fin du chargement : la page doit être prête à répondre quand elle s'affiche. Ensuite, le logo et la figurine 3D de l'accueil se dessinent en continu ; le navigateur de test les dessine sans carte graphique, ce qui gonfle la mesure bien au-delà d'un vrai téléphone. Ce blocage d'après est imprimé pour information (17/12 en local : environ 200 ms sur les pages, 500 à 600 ms sur l'accueil avec la figurine).

**Une page mesurée est seule** (22/12/2026). Le test des pages connectées laissait ouvert l'onglet où il avait créé son compte : la figurine 3D de l'accueil y tournait sans carte graphique et prenait le processeur des pages mesurées. Sur 25 passages de GitHub, toutes les pages connectées bloquaient 20 à 240 ms de plus que les pages publiques, jusqu'à dépasser 300 ms sur les machines lentes. Rejoué en local, sur 2 processeurs : accueil public 94 et 108 ms, connecté avec l'onglet ouvert 177 et 237 ms, sans lui 112 et 99 ms. L'onglet est maintenant vidé avant de mesurer ; le plafond n'a pas changé.

Les seuils sont réglés par Claude, qui prévient le PO quand il les change.

## Poids (information seulement)
Le poids transféré de chaque page est imprimé dans le rapport (`[poids]`, avec les plus gros fichiers) et signalé au-delà de 300 Ko, sans bloquer. Il compte aussi des choses qu'on ne voit pas tout de suite (préchargement des pages suivantes, logo 3D) : c'est pour ça qu'il ne sert plus de règle. Le 17/12 : 285 à 340 Ko selon les pages, jusqu'à 400 Ko pour l'accueil avec la figurine 3D (chargée après l'affichage).

En local (session cloud), les mesures sont plus lentes et plus lourdes qu'en CI : s'y fier seulement pour comparer avant/après.

## Confort sur iPhone (vérifié sur chaque page publique et connectée)
- Boutons, liens et champs d'au moins 44 × 44 px.
- Texte des champs d'au moins 16 px (sinon Safari zoome toute la page à la saisie).
- Zoom permis.
- Au téléphone, le menu du bas touche le bas de l'écran et ne cache jamais la fin de la page.
- Aucun défilement de côté, aucun emoji.
- Mouvements réduits : rien ne tourne en boucle.

## Contrastes des réglages (`docs/design/comptoir/`)
Texte principal 14:1, texte doux 5,6:1 sur le fond (4,9:1 sur `--creux`), blanc sur le rouge d'action 5,6:1 : tout passe. Limite : `--trait` (icônes, bordures) fait 3,1:1 sur le fond mais 2,7:1 sur `--creux` ; à ne pas employer sur `--creux` pour une icône qui porte du sens.

## Lancer les mesures
`CHEMIN_CHROMIUM=/opt/pw-browsers/chromium npm run e2e -- --project=ordinateur tests/navigateur/budgets.spec.ts` : chaque page imprime son poids, ses plus gros fichiers et sa vitesse.
