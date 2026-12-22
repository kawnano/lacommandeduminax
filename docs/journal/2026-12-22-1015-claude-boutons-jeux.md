# Boutons dans le style du menu, morceau 3 : les jeux

Fait : les boutons propres aux jeux prennent le relief du menu, chaque jeu garde sa matière.
- `lucarne.css` : boutons blanc et jaune en relief (bord dessous, s'enfoncent), boutons de verre et ronds avec relief, « Changer » discret. `.lu-bouton:disabled` et `.lu-touche` inchangés (demande du fil foot).
- `course-du-rat.css` : ronds, pause, « Meilleurs magots » et réglages en cartes posées (CSS seulement : `CourseDuRat.tsx` est pris par la PR 106).
- `balance.css`, `jeux.css`, `etage.css` : ronds des salons et des jeux en cartes posées (velours dans Dernier étage).
- La manette 3D (`Jouet`) sur « Créer un salon » (La balance, La file, Le nain) et « Ouvrir une cabine » ; masquée pendant l'attente du serveur. `NomJouet` accepte `inviter`.
