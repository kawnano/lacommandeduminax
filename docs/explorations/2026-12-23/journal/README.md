# Le journal du Minax (équipe 1, 23/12/2026)

Un journal illustré qui s'écrit tout seul à partir des parties, des tierlists et des contrats du site. Exploration : rien n'est branché sur le site, tous les amis de la maquette sont inventés.

Maquette à manipuler (privée) : https://claude.ai/artifact/HKmPbKHhLZGLRsNMVMCeay

## Ce qu'on y fait
- **Sur l'Accueil**, le journal du jour dépasse derrière le menu (téléphone) ou derrière la commande du jour (ordinateur), avec le nombre de nouvelles. On le touche, il se déplie. Un jour sans histoire, il n'est pas là. (Les images de l'Accueil sont des captures du vrai site, avec un compte inventé.)
- **La une** : le fait le plus fort du jour, en photo, avec les figurines et les réactions déjà posées. Le surligneur jaune montre ce qui est nouveau depuis la dernière visite.
- **Cinq pages** à tourner au doigt, au clavier ou au bouton : Sports, Records, La Bourse (le cours des tierlists), Faits divers et petites annonces, Météo (présentée par la personne qui a le plus beau temps) et rivalités. Deux pages côte à côte sur ordinateur, une seule au téléphone.
- **Un article** se découpe et s'ouvre en grand : on y réagit avec la tête de sa figurine (8 expressions), les personnes citées ont un droit de réponse et peuvent le faire retirer.
- **La fiche d'un membre** : face-à-face avec soi, météo, Bourse, records tenus, articles.
- **Le kiosque** : les six derniers numéros. Celui du dimanche raconte la semaine, avec un podium.
- **Essayer** (hors produit) : lire en tant que quelqu'un d'autre, provoquer une édition spéciale, changer d'histoire, jour sans partie, nom du journal.

## Comment c'est fait
| Dossier | Rôle |
|---|---|
| `moteur/` | TypeScript pur, sans dépendance. `faits.ts` repère 17 sortes d'événements, `redaction.ts` en fait des articles, `edition.ts` met en page. Mêmes données, même journal pour tous. Une histoire n'est racontée qu'une fois par numéro, et chacun paraît deux fois au plus dans les articles (trois quand il s'est passé peu de choses). 5 à 30 ms par numéro. |
| `serveur/` | `lire.ts` lit la base du site telle qu'elle est (aucune migration) ; `essai.ts` remplit une base locale d'amis inventés, la relit et vérifie que le journal est le même. Une dizaine de millisecondes. |
| `accueil-du-site/` | Le script des captures de l'Accueil. |
| `maquette/` | L'écran de lecture. `node maquette/construire.mjs <dossier>` fabrique la version publiée. |
| `decors/`, `photos/` | Les scripts Blender (atelier des affiches) : onze décors, cinq objets de météo, neuf poses et huit têtes par figurine. |
| `images/` | Leur résultat, réutilisable ailleurs sur le site. |
| `tests/` | `npx vitest run --root docs/explorations/2026-12-23/journal` et `node tests/maquette.mjs <dossier>`. |

Aucune intelligence artificielle n'écrit les textes en direct : ce sont des phrases préparées, avec les vrais chiffres. Aucun service externe.

## Confidentialité
Le journal n'utilise que ce que les autres voient déjà : résultats, records, tierlists. Jamais une heure, un temps passé, un nombre de parties, une dernière connexion, un vote ou la mission d'un contrat. On ne se moque pas deux fois de la même personne dans un numéro. Un réglage « ne pas paraître » efface la personne de partout, y compris des parties des autres. Les tests vérifient ces règles sur 40 histoires.

## Ce qui manque pour le construire
- Deux petites tables : `journal_reaction` (article, membre, tête, réponse) et `journal_retrait` ; un réglage « paraître dans le journal » par compte. Les numéros se recalculent, rien d'autre à stocker.
- Un champ `remontee` dans le résultat des matchs de La lucarne et du Nain, pour les retournements de situation.
- Une dizaine de phrases par sorte d'événement avant l'ouverture : il y en a trois à cinq, qu'on finirait par reconnaître en un mois.
- Un essai sur iPhone : le navigateur Safari n'est pas disponible ici.
