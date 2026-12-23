# Recos : se conseiller des choses entre nous

Demande du PO du 23/12/2026 : un fil où l'on se conseille des films, des séries, des livres, de la musique, des vêtements, des restos, et où l'on voit ce que chacun regarde et aime en ce moment. Maquette à manipuler, avis du PO attendu ; rien n'est construit.

## L'idée
L'œuvre est la vedette. Celui qui conseille n'est qu'une petite tête à côté de sa phrase. Réagir se fait en un toucher avec trois vrais objets : un cœur (« J'aime »), une tomate (« Nul », elle s'écrase sur l'affiche), un marque-page (« Je note », garde dans sa liste). Le même toucher annule.

Un fil classique, dans le style du site (« Le comptoir ») :

| Endroit | Ce qu'on voit |
|---|---|
| Le fil | une reco par carte, en forme de ticket : l'œuvre en grand, puis qui la conseille, sa phrase dans une bulle jaune, le titre, les trois réactions avec leur nombre, les deux derniers commentaires et le champ pour écrire. Les phrases toutes prêtes n'apparaissent que quand on touche le champ |
| En haut | « Recommander », le seul bouton rouge, puis le tri par genre |
| En ce moment | une colonne à droite sur grand écran ; ailleurs, une rangée de têtes avec la petite affiche |
| Ma liste | les affiches gardées, « J'aime » ou « Nul » une fois vues, tirage au sort |

Toucher une œuvre l'ouvre en grand dans un lieu en 3D selon son genre (cinéma, salon, disques, bibliothèque, arcade, resto, cabine d'essayage).

Avis du PO déjà donnés, le 23/12 : première version, « les figurines prennent toute la place » et trop de clics ; deuxième version (grille de cartes chargées, fonds flous), « la présentation est horrible » ; troisième (trois présentations en 3D plein écran), « on peut pas faire un truc un peu plus classique avec notre DA ? ». Le fil actuel répond à cette dernière demande.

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
