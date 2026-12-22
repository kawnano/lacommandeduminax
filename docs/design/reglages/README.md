# Réglages : le son et l'apparence au même endroit

Proposition du 18/12/2026, validée par le PO le 18/12 à 15 h 33 (« Oui, construire ») et construite (PR 54).

Maquette cliquable (téléphone avec et sans compte, jeu en plein écran, ordinateur, avant/après du haut) : artifact « Réglages son et apparence », https://claude.ai/artifact/95fYrRkPXjzAWkyzhMweYq

## Le problème
Aujourd'hui le son se règle par un bouton « Son » en haut, l'apparence par une lune en haut (sans compte) ou au fond du profil (avec un compte). Deux endroits, et pas les mêmes selon qu'on a un compte.

## La proposition
- **Un seul bouton rond « Réglages »** (icône curseurs), toujours au même endroit : en haut à droite, juste avant la figurine du compte, ou avant « Connexion ». Il remplace le bouton Son et la lune.
- **Dans les jeux en plein écran** (Course du rat, Balance, Tierlist, La file) : le même bouton, sous le bouton Pause (ou dans le coin si le jeu n'a pas de Pause). Ouvrir les réglages met la partie en pause.
- **Tout coupé** : un petit rond noir avec un haut-parleur barré s'ajoute sur le bouton, pour voir d'un coup d'œil que le son est coupé.
- **Une feuille « Réglages »**, la même partout : en bas au téléphone, un panneau qui tombe sous le bouton sur ordinateur.
  - Son : Musique et Effets, chacun un interrupteur et un curseur de volume (le réglage actuel, `ReglageSon`).
  - Apparence : trois vignettes dessinées (Automatique moitié clair moitié sombre, Clair, Sombre) au lieu de trois pastilles de texte. La vignette choisie a un contour épais et une coche.
  - Tout s'applique tout de suite et reste sur l'appareil, avec ou sans compte (comme aujourd'hui : `minax:son` et le cookie `apparence`).
- **Profil** : la section « Apparence » devient une ligne « Son et apparence » qui ouvre la même feuille (à faire par le fil du profil).

## Pour construire (après le feu vert)
- Nouveau composant `src/components/site/BoutonReglages.tsx` qui regroupe `ReglageSon` et une nouvelle version de `ChoixApparence` en vignettes ; il remplace `BoutonSon` et `BoutonApparence` dans `EnTete.tsx` et dans les jeux (`tierlist/Jeu.tsx`, `file/commun.tsx`, `balance/Salon.tsx`, `course-du-rat/CourseDuRat.tsx`).
- L'icône `reglages` existe déjà dans `Icone.tsx`.
- Tests à adapter : `tests/navigateur/son.spec.ts` (bouton dans un jeu plein écran), tests du mode sombre.

## Dans une partie (22/12)
Le bouton reste visible pendant la partie, à côté de la pause. Dans les jeux au clavier, la feuille ajoute les touches, à droite du son et de l'apparence sur ordinateur : une ligne par action, deux touches dessinées, on touche la case puis on appuie sur la nouvelle touche (`docs/decisions/validees/2026-12-22-reglages-en-jeu-et-touches.md`).
