# Le bouton inutile, sur le site

- **Fait** : le bouton et ses douze surprises, portés de la maquette vers le site (PR 123), après l'accord du PO.
- **Fichiers** : `src/components/bouton-inutile/`, `src/styles/bouton-inutile.css`, `public/menu/bouton-*.webp`, une insertion dans `src/components/site/EnTete.tsx` et un import dans `src/app/globals.css`, tests unitaires et navigateur.
- **Vérifié** : les surprises jouées sur le site (390 x 844 et ordinateur, clair et sombre, accueil, Jeux, profil), jusqu'au bout ou coupées en route : la page revient à l'identique. Colonne sans défilement dès 600 px de haut, avec et sans compte.
- **À savoir** : sans carte graphique, chaque surprise se réduit à une phrase du bouton. Pas encore vérifié sur un vrai téléphone : fluidité et volume.
