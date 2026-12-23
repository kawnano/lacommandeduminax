# Recos : se conseiller des choses entre nous

Demande du PO du 23/12/2026 : un fil où l'on se conseille des films, des séries, des livres, de la musique, des vêtements, des restos, et où l'on voit ce que chacun regarde et aime en ce moment. Maquette à manipuler, avis du PO attendu ; rien n'est construit.

## L'idée
L'œuvre est la vedette : elle remplit la carte, sur un fond tiré de ses propres couleurs. Celui qui conseille n'est qu'une petite tête à côté de sa phrase. Tout se fait sur la carte, en un toucher. Le rouge ne sert qu'à « Recommander ».

| Écran | Ce qu'on y fait |
|---|---|
| Le fil | « J'aime », « Nul », « Je note » (garde dans sa liste) : un toucher, le même l'enlève ; trois mots tout prêts et un champ toujours visible pour commenter |
| En ce moment (la rangée d'affiches en haut) | ce que chacun regarde, écoute, lit, joue, en grand, avec « Je note » |
| Recommander | une seule recherche pour tout, puis sa phrase, pour tout le monde ou pour une personne |
| Un resto, un vêtement | une photo, un nom, une précision : aucun service externe |
| Ma liste | tout ce qu'on a gardé, « J'aime » ou « Nul » sous chaque affiche, et un tirage au sort |

Première version refusée par le PO le 23/12 : « les figurines prennent toute la place », et il fallait plusieurs clics pour réagir ou commenter.

## Si le PO valide
- Films, séries, animés, musique, livres et jeux passent par la recherche déjà en place (`src/server/catalogue/`), aujourd'hui liée aux questions des Jungles : il faut une entrée sans question.
- À ajouter en base : la reco, la réaction, le commentaire, la liste, « en ce moment ». Photos par l'envoi déjà en place.
- L'extrait musical (`/api/catalogue/extrait`) pourra faire tourner le disque.
- À décider avec le PO : cinquième entrée du menu, page visible sans compte ou non.

## Refaire la maquette
`python3 maquette/construire.py /mnt/project-files/recos/images <dossier de sortie>` (Pillow). Les affiches et les photos ne sont pas dans le dépôt : elles sont dans les fichiers du projet.
Photos de démonstration (Flickr, CC BY 2.0, recadrées) : Elizabeth M (pizza), Dale Cruse (burger), Paul Sableman (sushis), Shinji (baskets), beatrice contardi (veste).
