# Recos : se conseiller des choses entre nous

Demande du PO du 23/12/2026 : un fil où l'on se conseille des films, des séries, des livres, de la musique, des vêtements, des restos, et où l'on voit ce que chacun regarde et aime en ce moment. Maquette à manipuler, avis du PO attendu ; rien n'est construit.

## L'idée
Une reco est une scène : l'objet (affiche, boîte de jeu, livre, disque, photo) posé sur un fond à sa couleur, et la figurine de celui qui conseille, qui dit sa phrase. Le rouge ne sert qu'à « Recommander ».

| Écran | Ce qu'on y fait |
|---|---|
| Le fil | « Ça me tente » garde dans sa liste ; « Je connais » demande « J'ai aimé » ou « Nul », pose un tampon, et la figurine réagit |
| En ce moment (les têtes en haut) | ce que chacun regarde, écoute, lit, joue ; sur le sien, on change en deux touchers |
| Recommander | une seule recherche pour tout, puis on écrit dans la bulle de sa figurine, pour tout le monde ou pour une personne |
| Un resto, un vêtement | une photo, un nom, une précision : aucun service externe |
| Ma liste | tout ce qu'on a gardé, et un tirage au sort |

## Si le PO valide
- Films, séries, animés, musique, livres et jeux passent par la recherche déjà en place (`src/server/catalogue/`), aujourd'hui liée aux questions des Jungles : il faut une entrée sans question.
- À ajouter en base : la reco, l'avis, la liste, « en ce moment ». Photos par l'envoi déjà en place.
- L'extrait musical (`/api/catalogue/extrait`) pourra faire tourner le disque.
- À décider avec le PO : cinquième entrée du menu, page visible sans compte ou non.

## Refaire la maquette
`python3 maquette/construire.py /mnt/project-files/recos/images <dossier de sortie>` (Pillow et numpy). Les affiches et les photos ne sont pas dans le dépôt : elles sont dans les fichiers du projet.
Photos de démonstration (Flickr, CC BY 2.0, recadrées) : Elizabeth M (pizza), Dale Cruse (burger), Paul Sableman (sushis), Shinji (baskets), beatrice contardi (veste).
