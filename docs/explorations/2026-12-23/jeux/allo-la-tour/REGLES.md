# Allô la tour · le jeu à deux où chacun ne voit que la moitié

**En une phrase** : l'un pilote en plein orage, l'autre est dans la tour avec le carnet ; ils ne voient jamais la même chose, il faut se parler.

**Son univers** : un petit aéroport des années soixante, une nuit de tempête. Un avion rouge, des enseignes au néon qui pendent dans le ciel, un tableau de bord en émail et en laiton, un carnet qui a vécu.

**Ce qui manque au catalogue** : un vrai jeu d'entraide. La file fait jouer ensemble, mais tout le monde voit la même chose. Ici, la partie se passe dans la conversation : « un canard », « avec un chapeau ou avec des bottes ? ».

## Les règles
- **Le pilote** voit l'orage. Quatre sortes d'ennuis arrivent : une enseigne au néon (il faut le bon cap), un passager qui se retourne (il faut le bon objet), un moteur qui fume (il faut la bonne réparation), et à la fin les trois pistes.
- **La tour** a le carnet : la carte des douze enseignes, ce que veut chaque humeur, le tableau des pannes, les consignes du soir.
- Les enseignes vont **deux par deux, presque pareilles** : deux canards, deux théières, deux fantômes. Mal décrire, c'est se tromper.
- Trois frayeurs, et l'avion finit dans une meule de foin.
- **La piste** : le carnet dit la couleur. Puis on touche au bon moment pour poser l'avion comme une plume.
- Les passagers donnent une note sur 20.

## Cinq nuits, puis une nuit blanche
| Nuit | Ce qui s'ajoute |
|---|---|
| 1 | Huit enseignes, les humeurs, la couleur de la piste |
| 2 | Les pannes (couleur de la fumée et voyant) et une consigne qui change la lecture du carnet : « Gauche veut dire droite » |
| 3 | Douze enseignes, et un passager qui veut toujours la même chose |
| 4 | Deux consignes, et deux ennuis à la fois |
| 5 | Plus d'ennuis, moins de temps |
| Nuit blanche | Sans fin, de plus en plus vite. Score : le nombre d'ennuis réglés |

## Seul ou à deux
- **Seul** : le carnet est sur tes genoux. L'ouvrir cache le ciel : on mémorise, on referme, on agit. C'est un autre jeu, plus nerveux.
- **À deux, chacun son téléphone, sans réseau** : le pilote lit son numéro de vol à voix haute, la tour le tape. Le même numéro donne le même vol. Cela marche dans la même pièce comme au téléphone ou sur Discord. À la fin, les deux écrans proposent les deux mêmes vols suivants : on touche le même, rien à retaper.
- **Personne n'explique rien** : la première fois, le pilote lit « Décris l'enseigne à la tour » ; en haut de chaque page du carnet, la tour lit la question à poser.

## Ce qui a été vérifié
- **Le carnet dit toujours vrai** : sur 600 vols (6 200 ennuis), une tour qui ne lit que le carnet et un pilote qui ne dit que ce qu'il voit trouvent la bonne réponse à chaque fois.
- **Difficulté simulée** (`simuler.ts`, 100 vols par nuit, joueur moyen : six secondes par réponse, une erreur sur huit) : de 0,7 frayeur la nuit 1 à 1,6 la nuit 5, où 8 vols sur cent finissent dans le foin ; environ 21 ennuis réglés en nuit blanche. Ne rien faire perd toujours.
- Un vol dure trois quarts de minute à une minute et demie. Une fois le cap donné, l'avion met les gaz : on n'attend plus.

## Ce qu'il reste à juger
- Le plaisir de se parler : il faut deux vraies personnes. C'est le point le plus important et le seul qu'un script ne dit pas.
- Les couleurs de piste (rouge, verte, bleue) : à doubler d'un signe pour qui distingue mal le rouge du vert.
- À trois ou quatre : la tour pourrait se partager les pages du carnet. Prévu dans la forme, pas essayé.

## Pour l'intégrer
Règles pures dans `regles.ts` (un numéro de vol suffit à tout recréer), écran à part. Avec les salons du site : un joueur pilote, les autres reçoivent chacun une page. Le serveur n'a qu'à garder le numéro, les réponses et les frayeurs : c'est **le plus simple des quatre à jouer à distance**.
