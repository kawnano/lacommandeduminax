# Affiches des jeux, carrousel de l'accueil et page Jeux

*Proposition du 19/12/2026 (designer), validée par le PO le 19/12 (« c'est très bien ») et construite le jour même.*

Maquette (téléphone 390 x 664 et ordinateur 1280 x 720) : canvas Claude `278bb036-b5fc-495b-994c-2e2afe8c2d72` (https://claude.ai/artifact/5tEJsYLo2hdgNWVik1Z3qj).

## La demande du PO (19/12)
Revoir le carrousel de l'accueil et la page des jeux pour que les affiches donnent plus envie ; un carrousel qui défile tout seul, avec plus de place pour voir ; dans Jeux, distinguer clairement les jeux qu'on joue seul et ceux où il faut des amis.

## La proposition
1. **Une affiche par jeu** (format 3:4, remplace la carte `carte-jeu`), dans l'univers du jeu : figurines entières en grand, décor dessiné en CSS/SVG, titre dans la police du jeu (Bungee, Limelight pour Dernier étage). En haut à gauche, une pastille : icône une personne (« Seul », « Seul ou à 2 ») ou deux personnes (« 2 joueurs », « 2 à 12 », « Jusqu'à 8 », « Plusieurs jours ») ; à droite, « En direct » pour les jeux en salon. En bas : nom, accroche d'une ligne, état jaune quand quelque chose attend (« Ta mission · 2 j »).
2. **Accueil** : l'affiche des Jungles devient compacte au téléphone (titre, étapes sur une ligne, action rouge) pour donner aux affiches de jeux deux fois plus de place (196 x 261 au lieu de 140 x 148). Le carrousel avance seul toutes les 3,2 s, en boucle, s'arrête au toucher ou au survol et repart 2,5 s après ; rien ne bouge avec « mouvements réduits ». Points d'avancement à côté du titre « Jeux ». Ordinateur : Jungles à gauche, affiches 360 x 480 à droite avec flèches. Toujours sans défilement à 390 x 664 et 1280 x 720.
3. **Jeux** (version du 19/12, 10 h 35, après deux avis du PO) : une barre en haut avec le champ « Code d'une partie » (bouton « Rejoindre » dans le champ) et le bouton « Classements » (une coupe seule au téléphone) ; puis UNE seule grille de tous les jeux (2 colonnes au téléphone, 4 sur ordinateur), sans séparation par catégorie. La pastille des joueurs, pleine et plus grosse, suffit à dire seul ou à plusieurs. Dernier étage : « 1 à 8 » (le solo est permis).

## Avis du PO (19/12, 10 h 29)
Affiches : « top rien à dire c'est cool ». Pastille du nombre de joueurs : « top ». Titres des catégories : n'aime pas. Code de la partie : doit rester extrêmement facile d'accès. Classements : la liste des jeux reste la liste des jeux, classements accessibles facilement à côté.

## Deuxième avis du PO (19/12, 10 h 35)
« J'aime pas la séparation entre les jeux » : une seule liste. Info des joueurs sur l'affiche un peu plus visible. Code de partie et classements à mieux placer.

## Feu vert et construction (19/12)
Le PO : « c'est très bien ». Construit tel que la maquette du deuxième avis :
- `src/components/jeux/CarteJeu.tsx` (affiche et décor de chaque jeu), `cartes.ts` (pastille `joueurs`, `seul`, `direct`), `Carrousel.tsx` (avance seul toutes les 3,2 s, s'arrête au toucher, au survol, au clavier ou quand on fait glisser, repart 4 s après ; immobile avec « mouvements réduits », hors de l'écran ou onglet caché ; flèches sur ordinateur) ;
- `src/app/(site)/jeux/page.tsx` (barre : champ du code avec « Rejoindre » dedans, bouton Classements ; une seule grille) et la nouvelle page `/jeux/classements` (La course du rat, La lucarne : les 10 premiers et ma ligne) ;
- styles dans `src/styles/accueil.css` : tout se règle en largeur d'affiche (`cqi`). Au téléphone, l'accueil cache la consigne datée et l'avancement (ils restent sur la page The Jungles) pour tenir à 390 x 664 ; sur ordinateur, l'affiche des Jungles passe en colonne à gauche.
- Écarts : affiches de l'accueil en 188 x 251 au téléphone (au lieu de 196 x 261) et 336 x 448 sur ordinateur, pour que la bulle de la figurine et le menu du bas tiennent ; la carte « Tous les jeux » disparaît (« Tout voir » suffit) ; la carte Inviter reste au bout du carrousel.

## Toutes les affiches au niveau du Bal masqué (22/12)
Le PO : « je trouve l'affiche du bal masqué exceptionnelle et je voudrais remettre au niveau les autres affiches de jeu ». Les onze autres sont refaites en vraies scènes 3D, avec les nouvelles tenues et les expressions des figurines : le détail et la méthode sont dans `atelier/LISEZMOI.md`. La structure ne change pas (pastille, titre, une ligne, état). Les affiches « Rejoindre » reprennent les mêmes décors, vides, avec les têtes de ceux qui jouent.
