# Nouveaux mini-jeux (équipe 3, 23/12/2026)

Quatre prototypes jouables et vingt idées classées. Rien ici ne touche au code du site. À ne pas fusionner avant la validation du PO.

| Dossier | Ce que c'est |
|---|---|
| `perdre-la-boule/` | Mini-golf dans une pâtisserie, la balle est la tête de la figurine. Neuf gâteaux, seul contre le par ou à quatre en même temps |
| `pas-un-geste/` | Un musée la nuit. Voleur qui se fige en statue, ou gardien qui cherche qui a bougé. Cinq nuits |
| `le-magot/` | Pirates : partager, voler ou surveiller, après avoir parlé. 4 à 9 autour du coffre |
| `allo-la-tour/` | Coopération : le pilote voit l'orage, la tour a le carnet. Seul, ou à deux téléphones avec le même numéro de vol, sans réseau. Cinq nuits et une nuit blanche |
| `concepts/` | Le mur des vingt idées, et le script des petites images 3D |
| `CONCEPTS.md` | Les vingt idées, leurs notes, ce qui manque au catalogue, les sources |
| `EN-LIGNE.md` | Ce qu'il faut pour jouer aux quatre jeux à distance : serveur, triche, coupures, nombre de joueurs, temps |
| `socle/` | La base commune : moteur 3D, figurines, lampes, sons, construction |

Chaque jeu a son `REGLES.md`.

## Lancer
```sh
node docs/explorations/2026-12-23/jeux/socle/construire.mjs perdre-la-boule   # → /tmp/explo/perdre-la-boule
python3 -m http.server 8101 -d /tmp/explo
```
`#essai` à la fin de l'adresse arrête le temps et expose `window.__jeu` (avancer, dessiner, lancer une manche). L'accueil y reste noir tant qu'on ne dessine pas : c'est voulu.

Équilibre : `npx tsx <jeu>/simuler.ts`. Affiches : `affiche/*.py` avec l'atelier `docs/design/affiches-jeux/atelier/`.

## Vérifié
- Parties entières par script, au téléphone et sur ordinateur, sans erreur, avec de vrais gestes.
- Rendu à 320, 390, 844 x 390 et 1280 px, sans défilement ni débordement ; mouvements réduits.
- Équilibre simulé (chiffres dans les `REGLES.md`). ESLint et TypeScript sans défaut.

## Pas vérifié
- Un vrai téléphone : fluidité, confort du pouce.
- Les bruitages et musiques, à écouter. Les musiques sont coupées au départ.
- Le magot et Pas un geste à plusieurs, entre vraies personnes : les adversaires sont joués par l'ordinateur.
- Allô la tour à deux vraies personnes : le jeu est dans la conversation, un script ne peut pas en juger.

## Limites connues
- Le magot : 6 à 14 secondes entre deux choix si on ne touche rien ; à neuf, un coffre sur trois coule.
- Pas un geste : la quatrième nuit, le voleur a presque toujours intérêt à partir avec deux œuvres.

## Construire sur le site
| Jeu | Effort | Ce qu'il faut |
|---|---|---|
| Perdre la boule | moyen | Page, score par gâteau et classement, puis salon. La physique est une fonction pure : le serveur peut la refaire |
| Pas un geste (seul) | moyen | Page et classement. À plusieurs, le salon doit envoyer les positions en continu, comme La lucarne |
| Allô la tour | faible à moyen | Page et score par nuit. En salon : un numéro de vol, les réponses, les frayeurs ; chaque joueur de la tour reçoit une page du carnet |
| Le magot | faible à moyen | Salon obligatoire, mais un choix par manche suffit : même modèle que La balance |

Règles et écran sont dans des fichiers séparés (`partie.ts` ou `regles.ts`, puis `scene.ts`). Les ajouts au moteur (têtes seules, lampes, marbre) sont dans `socle/`, à ranger dans l'inventaire des modèles communs au moment de construire. Aucune bibliothèque ni service externe. Deux polices ajoutées pour des titres : Cherry Bomb One et Righteous (licence libre OFL), servies par nous.
