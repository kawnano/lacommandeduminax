# Le journal du Minax (équipe 1, 23/12/2026)

Un journal illustré qui s'écrit tout seul à partir des parties, des tierlists et des contrats du site. Exploration : rien n'est branché sur le site, tous les amis de la maquette sont inventés.

Maquette à manipuler (privée) : https://claude.ai/artifact/HKmPbKHhLZGLRsNMVMCeay

## Ce qu'on y fait
- **Sur l'Accueil**, le journal du jour dépasse derrière le menu (téléphone) ou derrière la commande du jour (ordinateur), avec le nombre de nouvelles. On le touche, il se déplie. Un jour calme, il est là sans le nombre. (Les images de l'Accueil sont des captures du vrai site, avec un compte inventé.)
- **La une** : le fait le plus fort du jour, en photo, avec les figurines et les réactions déjà posées. Le surligneur jaune montre ce qui est nouveau depuis la dernière visite.
- **Cinq pages** à tourner au doigt, au clavier ou au bouton : Sports, Records, La Bourse (le cours des tierlists), Faits divers et petites annonces, Météo (présentée par la personne qui a le plus beau temps) et rivalités. Deux pages côte à côte sur ordinateur, une seule au téléphone.
- **Un article** se découpe et s'ouvre en grand : on y réagit avec la tête de sa figurine (8 expressions), les personnes citées ont un droit de réponse et peuvent le faire retirer.
- **La fiche d'un membre** : face-à-face avec soi, météo, Bourse, records tenus, articles.
- **Le kiosque** : les six derniers numéros. Celui du dimanche raconte la semaine, avec un podium.
- **Essayer** (hors produit) : lire en tant que quelqu'un d'autre, provoquer une édition spéciale, changer d'histoire, un jour avec une seule partie, cinq jours sans partie, le tout premier numéro, nom du journal.

## Comment c'est fait
| Dossier | Rôle |
|---|---|
| `moteur/` | TypeScript pur, sans dépendance. `faits.ts` repère 16 sortes d'événements, `redaction.ts` et `phrases.ts` en font des articles, `edition.ts` met en page et se souvient des numéros parus. Mêmes données, même journal pour tous. Une histoire n'est racontée qu'une fois par numéro, et chacun paraît deux fois au plus dans les articles (trois quand il s'est passé peu de choses). Moins de 10 ms par numéro. |
| `serveur/` | `lire.ts` lit la base du site telle qu'elle est (aucune migration) ; `essai.ts` remplit une base locale d'amis inventés, la relit et vérifie que le journal est le même. Une dizaine de millisecondes. |
| `accueil-du-site/` | Le script des captures de l'Accueil. |
| `maquette/` | L'écran de lecture. `node maquette/construire.mjs <dossier>` fabrique la version publiée. |
| `decors/`, `photos/` | Les scripts Blender (atelier des affiches) : onze décors, cinq objets de météo, neuf poses et huit têtes par figurine. |
| `images/` | Leur résultat, réutilisable ailleurs sur le site. |
| `tests/` | `npx vitest run --root docs/explorations/2026-12-23/journal` et `node tests/maquette.mjs <dossier>`. |

Aucune intelligence artificielle n'écrit les textes en direct : ce sont des phrases préparées, avec les vrais chiffres. Aucun service externe.

## Durer
Le journal retient ce qu'il a publié : les histoires racontées et les tournures employées (`Souvenir`, une ligne par numéro).
- **Une histoire ne paraît qu'une fois.** Une série ou une rivalité ne revient que si elle a vraiment avancé. Un record repris entre-temps n'est plus annoncé.
- **640 morceaux de texte** (175 gros titres, 165 titres, 161 textes, 139 légendes), tirés séparément, le plus ancien d'abord. La une évite aussi la personne et le genre d'histoire de la veille.
- Simulé sur soixante jours, trois groupes d'amis, trois rythmes (`tests/moteur.test.ts`) :

| On joue… | Un texte revient après (médiane) | Au plus tôt | À la une, au plus tôt |
|---|---|---|---|
| tous les jours | 17 jours | 7 jours | 16 jours |
| de temps en temps | 13 jours | 6 jours | 10 jours |
| presque jamais | 28 jours | 14 jours | 18 jours |

Avant cette passe : 5 jours, et la même série de défaites à la une tous les deux ou trois jours.

**Les jours calmes.** Une seule partie : elle fait la une, comme un grand match. Aucune : un grand moment d'il y a plusieurs semaines, un record qui tient toujours, un duel à égalité. Rien à dire du tout, comme le premier jour : la rédaction se moque d'elle-même. Le journal ne dit jamais que quelqu'un n'est pas venu (un test l'interdit). Une page sans rien à dire n'est pas imprimée.

## Chaque rubrique sur la vraie base
Vérifié en lisant `db/schema/` et l'endroit où chaque jeu note sa partie (`noterPartie`), puis essayé sur une base locale (`serveur/essai.ts`).

| Rubrique | D'où elle vient | État |
|---|---|---|
| Records, scores, records qui tiennent, avis de recherche | `partie_joueur.score`, `partie.resultat.points` (La lucarne), `score_course`, `score_plus`, `score_neuf_vies`, `score_lucarne` | Prêt. Les tables de scores sont indispensables : un record peut être plus vieux que l'historique des parties. |
| Séries, fins de série, bêtes noires, rivalités, exploits, météo, face-à-face | `partie_joueur.rang` et `gagnant` : La lucarne, Le nain, La balance, Le poids lourd | Prêt. Seulement entre comptes. Une partie quittée en route (`abandon`, `interrompue`) ne compte pas. |
| Raclées | score des deux joueurs, duels de La lucarne | Prêt |
| Retournements de situation | `resultat.remontee` | **Manque** |
| La Bourse, krachs, envolées, modestie | `classement_tierlist`, `carte_tierlist` (genre « bande »), `tierlist.lignes` | Prêt, avec la même règle de lettres que les statistiques du site. Les anciennes tierlists réservées aux connectés sont laissées de côté. |
| Contrats | `contrat`, état « rempli » | Prêt. Déjà publics sur le site. |
| Semaine, souvenirs, duels à égalité, annonces, nécrologie | calculés à partir du reste | Prêt |
| Niveau et titre sur la fiche | `progression.xp` | Prêt |

### Ce qui manque
1. `remontee` dans le résultat de La lucarne et du Nain : le plus gros retard du gagnant. Les deux moteurs le connaissent, ils ne le notent pas.
2. `journal_numero` : un numéro par jour, avec ses histoires et ses tournures. C'est la mémoire, et un numéro paru ne change plus.
3. `journal_social` : réactions, réponses et retraits.
4. Deux champs par compte : « paraître dans le journal », et le dernier numéro ouvert. La base ne garde que « vu à l'instant » (`compte.vu_le`), qui change dès qu'on arrive : impossible d'en tirer « depuis ta dernière visite ».
5. Les poses de la figurine neutre (« base ») et de celles faites dans l'atelier : elles n'ont que leur portrait.
6. La date d'origine d'un classement de tierlist : `maj_le` change quand on le modifie, l'événement est alors daté du jour de la modification.
7. Pas encore racontés, alors que la base a déjà de quoi le faire : Dernier étage (étage atteint, gain), La file (manches parfaites), Le bal masqué (camp gagnant), La tour du Roi gobelin (tours, couronnes).

## Confidentialité
Le journal n'utilise que ce que les autres voient déjà : résultats, records, tierlists. Jamais une heure, un temps passé, un nombre de parties, une dernière connexion, un vote ou la mission d'un contrat. On ne se moque pas deux fois de la même personne dans un numéro. Un réglage « ne pas paraître » efface la personne de partout, y compris des parties des autres. Les tests vérifient ces règles sur 40 histoires.

Deux règles ajoutées en lisant le code :
- **Un contrat raté n'est jamais raconté.** Le site cache son tueur, même à sa cible ; une première version du journal aurait donné son nom.
- **Qui a éteint « Visible en ligne » ne paraît pas** : le journal aurait dit le jour où cette personne est venue.

## Avant l'ouverture
Les sept points ci-dessus, et un essai sur iPhone : le navigateur Safari n'est pas disponible ici.
