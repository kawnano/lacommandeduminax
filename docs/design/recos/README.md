# Recos : se conseiller des choses entre nous

Demande du PO du 23/12/2026 : un fil où l'on se conseille des films, des séries, des livres, de la musique, des vêtements, des restos, et où l'on voit ce que chacun regarde et aime en ce moment. Maquette à manipuler, avis du PO attendu ; rien n'est construit.

## L'idée
L'œuvre est la vedette. Celui qui conseille n'est qu'une petite tête à côté de sa phrase. Réagir se fait en un toucher avec trois vrais objets : un cœur (« J'aime »), une tomate (« Nul », elle s'écrase sur l'affiche), un marque-page (« Je note », garde dans sa liste). Le même toucher annule.

Une seule page. Le menu du haut, ce sont les thèmes : Tout, Films, Séries, Musique, Livres, Jeux, Restos, Habits, un objet en 3D chacun. Toucher un thème filtre toute la page et lui donne son décor.

De haut en bas, partout pareil :
1. le menu des thèmes, et « Ma liste » à côté (un marque-page qui ouvre les affiches gardées, avec un dé qui choisit) ;
2. « En ce moment » : de grandes affiches, la tête de chacun dans le coin. La première, « Et toi ? », sert à conseiller ;
3. une reco en grand, posée dans son lieu en 3D, puis trois en compact ;
4. « Et aussi » : toutes les autres, en affiches collées. Dans « Tout », après quelques rangées, le reste est un tas à fouiller.

| Thème | Son décor |
|---|---|
| Films | le cinéma : rideau rouge, enseigne à ampoules |
| Séries | le salon : papier peint violet, enseigne orange comme la télé |
| Musique | les disques : sillons bleu nuit, néon rose |
| Livres | la biblio : bois, dos de livre relié |
| Jeux | l'arcade : grille au néon, fronton jaune |
| Restos | le resto : briques orange, auvent rayé |
| Habits | la cabine : rayures roses, miroir à ampoules |

Les murs et les enseignes sont dessinés en CSS (`app.css`), sauf les briques.

### Ne rien laisser tomber dans l'oubli
- Une reco ne disparaît jamais : elle reste dans son thème.
- La dernière des quatre du haut est une ancienne, « Ressortie ». Dans un thème, c'est celle que le moins de gens ont essayée.
- Réagir à une ancienne la remet en circulation pour les autres.

### Ne pas noyer celui qui revient
- En haut, quatre recos au plus, même après douze jours : celle qui m'est adressée, la plus aimée, celle qui divise, une ancienne.
- Aucun compteur de choses manquées, aucune marque « non lu ».

### Des gestes, pas des boutons
Réagir, c'est prendre un objet (cœur, tomate, marque-page). Conseiller, c'est prendre l'affiche « Et toi ? » ou remplir une place vide parmi les affiches. Écrire, c'est une ligne en pointillés. Tirer au sort, c'est un dé. Chaque geste garde une zone d'au moins 44 px et fonctionne au clavier.

Avis du PO déjà donnés, le 23/12 : première version, « les figurines prennent toute la place » et trop de clics ; deuxième (grille de cartes chargées), « la présentation est horrible » ; troisième (trois présentations en 3D plein écran), « un truc un peu plus classique avec notre DA » ; quatrième (fil classique), « je veux ça mais avec un mélange avec le mur et les endroits par thème, je veux que les boutons se ressentent pas comme des boutons », que les recos « ne tombent pas dans l'oubli » et que ceux qui ont raté des choses ne se sentent pas débordés. Cinquième : « c'est très bien », avec un tri dans les trois vues et toujours pas de boutons qui se voient. Sixième : ce tri. Septième, la version actuelle : le mélange avec l'exploration de Codex (grandes affiches « En ce moment », recos suivantes en compact, « Tout » au début des genres, réactions plus petites), à la suite de « vasy je veux voir ça » (24/12). Avis : « j'aime toujours pas, la séparation du fil et du mur je la comprends pas vraiment ». Huitième, la version actuelle : une seule page, les thèmes en menu, la liste derrière son marque-page.

## Les décors
`decors/decors.py` (Blender en Python, avec l'atelier des affiches de jeux) : `python3 decors.py <nom> fini`, deux à quatre minutes par image en session cloud. Chaque lieu garde un cadre vide vu de face ; sa place exacte est écrite à côté de l'image, et la page y pose l'affiche. Images et places : fichiers du projet, `recos/decors`. Les objets des réactions : `maquette/images/jouets.py`.

## Si le PO valide
- Films, séries, animés, musique, livres et jeux passent par la recherche déjà en place (`src/server/catalogue/`), aujourd'hui liée aux questions des Jungles : il faut une entrée sans question.
- À ajouter en base : la reco, la réaction, le commentaire, la liste, « en ce moment ». Photos par l'envoi déjà en place.
- L'extrait musical (`/api/catalogue/extrait`) pourra faire tourner le disque.
- À décider avec le PO : cinquième entrée du menu, page visible sans compte ou non.

## Refaire la maquette
`python3 maquette/construire.py /mnt/project-files/recos/images <dossier de sortie>` (Pillow). Les affiches et les photos ne sont pas dans le dépôt : elles sont dans les fichiers du projet.
Photos de démonstration (Flickr, CC BY 2.0, recadrées) : Elizabeth M (pizza), Dale Cruse (burger), Paul Sableman (sushis), Shinji (baskets), beatrice contardi (veste).
