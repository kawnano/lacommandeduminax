# Le bouton inutile

Demande du PO (22/12) : « un bouton mystérieux qui déclenche une interaction aléatoire sur le site ». Proposition à valider, rien sur le site.

Maquette : https://claude.ai/artifact/5G4ZDTYL8RAhZtk3upLwxn (privée). Pour la refaire : `python3 maquette/construire.py <dossier>`, puis servir ce dossier.

## Le bouton
Un gros bouton violet en 3D, calculé avec le moteur des figurines (`maquette/modele/faire.mjs`, puis `finir.py`), dans le style des jouets du menu. Violet, parce que le rouge reste l'action principale et l'or le choix en cours. Aucun texte. Il s'agite de temps en temps.
- Ordinateur : dans la colonne, entre le menu et la carte du compte.
- Téléphone : posé sur le bord du menu, au milieu ; sur un écran court, à droite.

## Les surprises
| Surprise | Ce qui se passe | À jouer |
|---|---|---|
| L'atterrissage | Le Gorille tombe du ciel, l'affiche se décroche, il s'excuse et la remet droite | |
| Habiboo | Le Chat surgit de tous les bords, puis en géant | |
| Le casse | Le Rat vole les Minax du solde, le Contrôleur le poursuit, la pièce revient | |
| La fuite | Le bouton a des yeux et des pattes, il esquive quatre fois puis se rend | oui |
| Zéro gravité | Toute la page flotte, on la pousse du doigt, puis tout retombe | oui |
| La tour | Le Roi gobelin pose sa question ; « Non » : il empile les icônes du menu | oui |
| La multiplication | Le bouton se dédouble jusqu'à remplir l'écran ; un appui les fait tous éclater | oui |
| La panne | Noir complet, une lampe suit le doigt : trouver Le Dealer parmi les yeux | oui |
| La piste de danse | Boule à facettes, les neuf figurines dansent dix secondes | |
| La saisie | Le Parrain confisque le bouton, l'essaie, et le renvoie | |
| Rien | Rien. | |
| La figurine d'or | 1 chance sur 100 : tout devient doré | |

## Règles
- La page revient exactement comme avant, même si on coupe la surprise au milieu (nouvel appui ou Échap). Rien ne s'ouvre, rien n'est gagné ni perdu.
- Jamais deux fois la même avant de les avoir toutes vues.
- « Mouvements réduits » : une figurine et sa phrase, sans animation.
- Dans la maquette seulement, la figurine d'or arrive à la fin du premier tour.

## Pour la suite, si le PO valide
Figurines : `src/components/jeux/figurines3d.ts`, sans nouveau modèle. Tout peut se charger au premier appui : aucun poids en plus à l'ouverture. La musique de la piste de danse est à faire écouter au PO avant le site (règle du son).
