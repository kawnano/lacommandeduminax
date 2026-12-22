# 19/12 00 h 45 · Claude · Noël : vitesse sur téléphone

Le test de vitesse (budgets.spec.ts, téléphone moyen simulé) dépassait 2,5 s sur /contrat (2,8 s) et parfois /jungles. Deux causes, toutes deux liées au décor :

- **La scène du bas** n'apparaissait qu'une fois le code de la page chargé (PlacerScene) : le sol enneigé devenait le « plus grand élément » à 2,5 s. Le placement (src/components/site/place-scene.ts) tourne maintenant dès la lecture de la page, par un petit script posé juste après la scène ; PlacerScene.tsx ne fait plus que le relancer après une navigation.
- **La grande tête du parrain** du Contrat changeait pour sa version avec bonnet une fois React prêt : la page « finissait » à 2,4 s. Le serveur la choisit maintenant directement (habitDuJour() dans periode.ts, paramètre habit de portraitFigurine()). HabitsDeSaison.tsx change les autres portraits dès que React les a pris en main (plus d'attente de la fin du chargement), et rend aussi ceux choisis par le serveur si le décor est coupé.

Mesures locales (build de production) : /contrat 0,9 à 1,2 s, /jungles 0,8 s.

Essayé puis abandonné : poser le portrait de saison par la feuille de style dès la lecture de la page (content: url) ; React remet l'adresse à l'hydratation et l'image arrive quand même tard.

À savoir : une personne qui a coupé le décor voit, sur le Contrat, la tête avec bonnet le temps que la page se charge.
