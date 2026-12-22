# Qui est en ligne

*22/12/2026 (designer). Maquette à valider par le PO, rien n'est construit.*

Maquette : https://claude.ai/artifact/9HY7cHZoTSnhDySGNfzgzu. Sources : `maquette/generer.py`.

Demande du PO (22/12) : « Qui est en ligne ? Un petit point vert sur les figurines des personnes connectées. »

## Ce qu'on voit
- **Ordinateur** : les têtes des personnes en ligne dans la colonne de gauche, dans le vide au-dessus de sa propre carte. Quelqu'un arrive, sa tête saute dans la colonne. Toucher une tête dit ce que la personne fait.
- **Téléphone** : l'accueil est plein au pixel près, donc rien n'est ajouté. Le bouton Inviter du haut devient la tête d'une personne en ligne, avec le point (une personne) ou leur nombre (plusieurs). Il ouvre la liste ; Inviter est en bas de cette liste. Personne en ligne : le bouton Inviter d'aujourd'hui.
- **Une action par personne** : « Rejoindre » si sa partie accepte encore quelqu'un, « Défier » (le duel du nain, qui existe déjà) si la personne ne joue pas, rien si elle joue seule ou si la partie est pleine.
- **Où va le point** : seulement là où une tête représente un compte. Pas sur les affiches, ni sur les personnages, ni sur les réponses des Jungles.
- **Le point** : `#1fa34a` en clair, `#3ddc73` en sombre, environ 28 % de la tête, 11 px au moins, cerné de la couleur du fond. Jamais seul : la liste s'appelle « En ligne » et le bouton a son nom pour les lecteurs d'écran.

## Qui voit quoi (choix par défaut, à confirmer par le PO)
- Membres connectés seulement. Un visiteur ne voit rien.
- Seulement maintenant : jamais « vu il y a 2 h », aucun historique montré.
- Réglage « Visible en ligne », allumé par défaut. Éteint, on disparaît des têtes et des parties, et on ne voit plus les autres : personne ne regarde sans être vu.

## La source, commune avec « Parties en cours »
Une seule route, `GET /api/presence` (toutes les 20 s, en mémoire, rien en base), un seul lecteur côté page :
`{ enLigne: [{ id, nom, figurine, jeu }], parties: [{ code, jeu, etat, places, joueurs, peutRejoindre }], defis }`.
- `enLigne` = vu il y a moins d'une minute, comme aujourd'hui (`src/server/salons/nain/presence.ts`, à sortir du dossier du nain).
- `parties` et `peutRejoindre` viennent des moteurs des salons (fil « Parties en cours »). Le jeu seul est annoncé par la page ouverte.
- Le signal part aujourd'hui de l'en-tête (`src/components/site/Defis.tsx`) : en plein écran (La course du rat, La lucarne, Plus ou moins), on disparaît au bout d'une minute. À déplacer dans la mise en page racine.
- « Visible en ligne » est une colonne du compte (une migration).
