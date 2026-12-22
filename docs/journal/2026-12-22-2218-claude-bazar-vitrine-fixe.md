# Le Bazar : la vitrine ne bouge plus

Retour du PO, captures à l'appui : la fiche de gauche changeait de place et de largeur en passant de « Tout » à « Compagnons ».

Deux causes, mesurées à 1470 x 832 avec la barre de défilement visible :
- **8 px de haut** : la vitrine se collait à 24 px du haut alors qu'elle est posée à 16 px. Elle descendait dès que l'étal était plus long qu'elle. Elle se colle maintenant à 16 px.
- **5 px de large** : la barre de défilement prenait sa place sur « Tout » et la rendait sur un seul rayon. Sa place est maintenant toujours gardée sur cette page.

Vérifié sur sept tailles d'écran, de 1100 x 700 à 2560 x 1440 : même place sur les trois rayons et avec chacun des neuf objets. Le profil, regardé de la même façon, ne bougeait pas.

Fichiers : `src/styles/progression.css`, `tests/navigateur/progression.spec.ts` (un test de plus).
