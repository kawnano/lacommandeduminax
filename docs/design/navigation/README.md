# Accueil et navigation : Accueil, The Jungles, Jeux

*Proposition du 18/12/2026 (designer), validée par le PO le 18/12 (« parfait j'aime beaucoup ce nouveau layout plus propre et plus simple »). Construite : PR 37. Décision : `docs/decisions/validees/2026-12-18-accueil-navigation.md`.*

**Suite proposée le 21/12** (menu illustré à quatre entrées, commande du jour sur l’accueil, Bazar, une organisation par appareil) : `progression.md`, organisation validée le 21/12.

Maquette cliquable (téléphone 390 x 664 et ordinateur 1280 x 720, clair et sombre) : canvas Claude `32e58c10-e967-4b7f-8ffb-1cf76f7993df` (https://claude.ai/artifact/7HXXkKCBYEfRjuhWg5HJ5t).

## Pourquoi
Le PO trouve l'accueil et le menu trop compliqués. Chaque jeu a ajouté un widget de forme différente et un onglet : l'accueil se recompose à chaque combinaison (règles `:has()` de `accueil.css` selon la présence du contrat, de La balance…) et le menu grandit à chaque jeu.

## La proposition
1. **Trois onglets** : Accueil, The Jungles, Jeux (nom de l'onglet choisi par le PO, 18/12). Le contrat et la Tierlist quittent le menu. Admin passe dans le profil (menu de l'avatar). Sur la page d'un jeu, l'onglet Jeux reste allumé.
2. **Accueil** : l'événement à l'affiche (aujourd'hui les Jungles) avec une seule action rouge, puis le carrousel « Jeux » et « Tout voir ». « Revoir 2025 » quitte l'affiche et va dans la page The Jungles.
3. **Une carte de jeu unique** : même format sur l'accueil (petite) et dans Jeux (grande) : illustration, nom en Bungee, état (« Ta mission · 3 j », « Créer un salon », « Bientôt »). Chaque jeu garde sa matière (contrat noir, Tierlist ardoise, La balance blanche, La file en pointillés tant qu'elle n'existe pas). Les jeux où l'on a quelque chose à faire passent en premier (point jaune). Pas de bouton rouge dans les cartes : le rouge reste à l'affiche.
4. **Écran Jeux** : un champ « Code d'une partie » unique pour rejoindre n'importe quel salon en direct (La balance, La file…), puis la grille de toutes les cartes.

5. **Page The Jungles** (demande du PO, 18/12) : une carte par édition. 2026 en cours, en grand (étape, avancement, action rouge, mène aux thèmes et aux questions) ; 2025 terminée, à côté ou dessous, avec « Les gagnants » (palmarès actuel) et « Le récap ». Le récap lui-même est repensé dans un autre chantier : ici seulement l'entrée. Quand 2026 sera terminée, sa carte prend la forme de celle de 2025.

## Pour la suite
- Un nouveau jeu = une entrée de plus dans une liste (carte + lien) : ni l'accueil ni le menu ne changent.
- Un futur événement prend la place de l'affiche sur l'accueil ; un autre type d'événement aurait sa propre page, construite de la même façon (une carte par édition).
- Tient sans défiler sur iPhone (390 x 664 utiles) et sur ordinateur 1280 x 720.

## Où c'est dans le code
- Menu : `src/components/site/LiensNavigation.tsx` (mêmes 3 onglets pour tous, visiteurs compris) ; Admin : bouton dans `src/app/(site)/profil/page.tsx`.
- Les jeux : `src/components/jeux/cartes.ts` (la liste, l'état, l'ordre) et `CarteJeu.tsx` (le dessin de chaque jeu, la rangée de l'accueil). **Un nouveau jeu = une entrée dans `cartesJeux` et son dessin dans `Dessin`.**
- Accueil : `src/app/(site)/page.tsx` ; Jeux : `src/app/(site)/jeux/page.tsx` ; The Jungles : `src/app/(site)/jungles/page.tsx` (`?q=` ouvre les questions, `?q=nommes` les nommés).
- Styles : `src/styles/accueil.css` (classes `carte-jeu`, `cj-…`, `rangee-jeux`, `grille-jeux`, `editions`, `carte-edition`).
- Toute nouvelle carte doit garder l'accueil sans défilement à 390 x 664 et 1280 x 720 (test « membre : l'accueil = l'affiche des Jungles et la rangée des jeux »).
