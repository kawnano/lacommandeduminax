# Recos : se conseiller des choses entre nous

Demande du PO du 23/12/2026 : un fil où l'on se conseille des films, des séries, des livres, de la musique, des vêtements, des restos, et où l'on voit ce que chacun regarde et aime en ce moment. Maquette à manipuler, avis du PO attendu ; rien n'est construit.

## L'idée
L'œuvre est la vedette. Celui qui conseille n'est qu'une petite tête à côté de sa phrase. Réagir se fait en un toucher avec trois vrais objets : un cœur (« J'aime »), une tomate (« Nul », elle s'écrase sur l'affiche), un marque-page (« Je note », garde dans sa liste). Le même toucher annule.

Une page, trois vues écrites en grand :

| Vue | Ce qu'on voit |
|---|---|
| Le fil | quatre recos au plus. La première en grand, posée dans son lieu en 3D (cinéma, salon, disques, bibliothèque, arcade, resto, cabine), avec qui la conseille, sa phrase dans la bulle jaune, les réactions et les mots. Les trois suivantes en compact : l'affiche à gauche, le reste à droite, les mots derrière une petite bulle. Puis « C'est tout » et la porte de chaque lieu |
| Le mur | tout ce qui a été conseillé, sans date limite : un pan de briques par lieu, la pièce ouverte dedans, les affiches collées autour. Au-delà de six, le reste est un tas à fouiller |
| Ma liste | les affiches gardées, « J'aime » ou « Nul » une fois vues, un dé qui choisit |

« En ce moment » : une rangée de grandes affiches en haut du fil, la tête de chacun dans le coin. La première, « Et toi ? », sert à conseiller. Sur téléphone, la première reco se voit dès l'ouverture.

### Trier, partout pareil
Sous le titre, « Tout » puis sept objets en 3D, un par genre (pop-corn, télé, disque, livre, manette, burger, t-shirt), les mêmes dans les trois vues. On en prend un : il se soulève dans sa lumière, les autres s'éteignent, et le choix reste quand on change de vue. On le repose, ou on prend « Tout », pour tout revoir. Trié, le fil garde quatre recos au plus, le mur ne montre que ce lieu, en entier.

### Ne rien laisser tomber dans l'oubli
- Une reco ne disparaît jamais : elle passe du fil au mur.
- Dans chaque lieu, la place d'honneur va à la reco qui a reçu le moins de réponses.
- La dernière carte du fil est une ancienne, « Ressortie du mur ».
- Réagir à une ancienne la remet en circulation pour les autres.

### Ne pas noyer celui qui revient
- Le fil ne dépasse jamais quatre recos, même après douze jours : celle qui m'est adressée, la plus aimée, celle qui divise, une ancienne. On peut en demander deux de plus, puis le fil s'arrête.
- Aucun compteur de choses manquées, aucune marque « non lu ».

### Des gestes, pas des boutons
Réagir, c'est prendre un objet (cœur, tomate, marque-page). Conseiller, c'est prendre l'affiche « Et toi ? » ou remplir une place vide sur le mur. Écrire, c'est une ligne en pointillés. Tirer au sort, c'est un dé. Chaque geste garde une zone d'au moins 44 px et fonctionne au clavier.

Avis du PO déjà donnés, le 23/12 : première version, « les figurines prennent toute la place » et trop de clics ; deuxième (grille de cartes chargées), « la présentation est horrible » ; troisième (trois présentations en 3D plein écran), « un truc un peu plus classique avec notre DA » ; quatrième (fil classique), « je veux ça mais avec un mélange avec le mur et les endroits par thème, je veux que les boutons se ressentent pas comme des boutons », que les recos « ne tombent pas dans l'oubli » et que ceux qui ont raté des choses ne se sentent pas débordés. Cinquième : « c'est très bien », avec un tri dans les trois vues et toujours pas de boutons qui se voient. Sixième : ce tri. Septième, la version actuelle : le mélange avec l'exploration de Codex (grandes affiches « En ce moment », recos suivantes en compact, « Tout » au début des genres, réactions plus petites), à la suite de « vasy je veux voir ça » (24/12). Le mur et la liste n'ont pas bougé.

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
