# Recos : se conseiller des choses entre nous

Demande du PO du 23/12/2026 : un fil où l'on se conseille des films, des séries, des livres, de la musique, des vêtements, des restos, et où l'on voit ce que chacun regarde et aime en ce moment. Maquette à manipuler, avis du PO attendu ; rien n'est construit.

## L'idée
L'œuvre est la vedette. Celui qui conseille n'est qu'une petite tête à côté de sa phrase. Réagir se fait en un toucher avec trois vrais objets : un cœur (« J'aime »), une tomate (« Nul », elle s'écrase sur l'affiche), un marque-page (« Je note », garde dans sa liste). Le même toucher annule.

Trois présentations à comparer, en haut de la maquette :

| Présentation | Ce qu'on voit |
|---|---|
| 1. Un lieu par reco | une seule reco à la fois, en plein écran, posée dans un lieu en 3D selon son genre : cinéma, salon (séries et animés), disques, bibliothèque, arcade, resto, cabine d'essayage. On glisse pour passer à la suivante |
| 2. Le mur | des affiches collées sur un mur de briques, la phrase sur un autocollant |
| 3. Le vidéoclub | les œuvres rangées sur des étagères, la phrase sur la fiche du rayon |

Dans la 2 et la 3, toucher une œuvre ouvre son lieu en 3D. « En ce moment », « Ma liste » (tirage au sort) et « Recommander » sont communs.

Avis du PO déjà donnés, le 23/12 : première version, « les figurines prennent toute la place » et trop de clics ; deuxième version (cartes blanches avec boutons), « la présentation est horrible ».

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
