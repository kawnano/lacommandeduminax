# Qui est en ligne

*22/12/2026 (designer). Maquette à valider par le PO, rien n'est construit.*

Maquette : https://claude.ai/artifact/9HY7cHZoTSnhDySGNfzgzu. Sources : `maquette/generer.py`.

Demande du PO (22/12) : « Qui est en ligne ? Un petit point vert sur les figurines des personnes connectées. »

## Le retour du PO sur la 1re version (22/12)
« si on peut mettre dernière connexion pour le reste ok mais je n'aime pas le placement sur desktop je trouve que ça rajoute trop d'info d'un coup. même chose avec le téléphone, l'idée est bonne mais l'info de l'argent est décalé de ton person et la ligne du dessus est ultra remplie. est-ce qu'on ne devrait pas enlever le nom du site sur téléphone et garder que le logo pour moins d'infos ? »

La 1re version ajoutait une rangée de têtes dans la colonne de l'ordinateur : abandonnée.

## Ce qu'on voit (2e version, à valider)
- **Un seul bouton, le même partout** : le bouton Inviter devient la tête d'une personne en ligne, avec le point (une personne) ou leur nombre (plusieurs). Rien d'autre ne s'ajoute à l'écran. Personne en ligne : l'image d'aujourd'hui. Il ouvre la liste ; Inviter est en bas de la liste.
- **Ordinateur** : le bouton reste à sa place dans la carte du compte, la liste s'ouvre à côté de la colonne, comme les Réglages.
- **Téléphone** : le logo seul, sans le nom du site ; les Minax et sa tête forment une seule pastille (les Minax mènent au Bazar, la tête au profil) ; la liste monte du bas.
- **La liste** : d'abord les personnes en ligne, puis « Dernière connexion » (« il y a 20 min », « il y a 3 h », « hier »), sans point et en plus petit.
- **Une action par personne** : « Rejoindre » si sa partie accepte encore quelqu'un, « Défier » (le duel du nain, qui existe déjà) si la personne ne joue pas, rien si elle joue seule ou si la partie est pleine.
- **Où va le point** : seulement là où une tête représente un compte. Pas sur les affiches, ni sur les personnages, ni sur les réponses des Jungles.
- **Le point** : `#1fa34a` en clair, `#3ddc73` en sombre, environ 28 % de la tête, 11 px au moins, cerné de la couleur du fond. Jamais seul : la liste s'appelle « En ligne » et le bouton a son nom pour les lecteurs d'écran.

## Qui voit quoi (choix par défaut, à confirmer par le PO)
- Membres connectés seulement. Un visiteur ne voit rien.
- La dernière connexion se voit aussi (demande du PO), les plus récentes d'abord.
- Réglage « Visible en ligne », allumé par défaut. Éteint, on disparaît de la liste (dernière connexion comprise) et des parties, et on ne voit plus les autres : personne ne regarde sans être vu.

## La source, commune avec « Parties en cours »
Une seule route, `GET /api/presence` (toutes les 20 s, en mémoire), un seul lecteur côté page :
`{ enLigne: [{ id, nom, figurine, jeu }], parties: [{ code, jeu, etat, places, joueurs, peutRejoindre }], defis }`.
- `enLigne` = vu il y a moins d'une minute, comme aujourd'hui (`src/server/salons/nain/presence.ts`, à sortir du dossier du nain).
- `parties` et `peutRejoindre` viennent des moteurs des salons (fil « Parties en cours »). Le jeu seul est annoncé par la page ouverte.
- Le signal part aujourd'hui de l'en-tête (`src/components/site/Defis.tsx`) : en plein écran (La course du rat, La lucarne, Plus ou moins), on disparaît au bout d'une minute. À déplacer dans la mise en page racine.
- « Visible en ligne » et la dernière connexion sont deux colonnes du compte (une migration). La dernière connexion s'écrit une fois par minute au plus, avec le temps passé (`src/server/activite/`) ; `temps_passe` ne garde que le jour, pas l'heure.
- Le fil « Parties en cours » construit la base commune (`src/server/presence.ts`, lecteur partagé, signal depuis la racine). Attendre sa fusion.
