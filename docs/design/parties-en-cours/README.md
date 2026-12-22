# Parties en cours

*Proposition du 22/12/2026 (designer). Rien n'est construit : le PO doit d'abord valider la maquette.*

Maquette jouable (téléphone 390 x 664, ordinateur 1280 x 720) : canvas Claude `98a4871a-89de-472f-81d1-149cb4b6d99f` (https://claude.ai/artifact/KrEwB1bpS32t35GHbtgKmQ).

## La demande du PO (22/12)
« Une affiche dans le carrousel qui apparaît quand des amis jouent, avec leurs têtes et la possibilité de rejoindre. »

## La règle
**On peut entrer : une affiche à part. On ne peut pas : les têtes se posent sur l'affiche normale du jeu.** Une affiche entourée d'or se rejoint donc toujours.

| Cas | Ce qu'on voit | Pourquoi |
|---|---|---|
| Salon ouvert, pas encore lancé | Affiche à part, « On attend », Rejoindre | tous les jeux en salon |
| La balance, La file, Dernier étage déjà lancés, avec une place | Affiche à part, « Manche 3 », « Étage 6 », Rejoindre | leurs moteurs acceptent déjà une arrivée en cours (`rejoindre`) |
| Le nain ou La lucarne déjà lancés | Affiche normale, deux têtes, « En duel » | le moteur refuse (`MAUVAISE_PHASE`) |
| Salon plein | Affiche normale, têtes, « Complet » | 12, 12, 8, 2 et 2 places |
| Jeu seul (La course du rat, Plus ou moins, La lucarne seul) | Affiche normale, une tête, « Y joue » | pas de salon |
| Duel du nain qui attend un ami défié | Rien | la place est réservée |
| Personne ne joue | Rien : le carrousel d'aujourd'hui | |

## L'affiche
- Même format que les autres (`carte-jeu`), dans le décor du jeu, liseré or. Les joueurs y sont chez eux : dans la cabine de Dernier étage, sur le cadran de La balance, derrière leur ticket dans La file, face à face au Nain et à La lucarne.
- Toujours une place vide en pointillés avec un « + », comme les places libres du salon. En touchant l'affiche, ta tête y tombe, puis le salon s'ouvre (`/jouer/<code>`, où un membre entre sans autre écran).
- En haut : les places (« 3/8 ») et où ils en sont. En bas : le nom, les joueurs, « Rejoindre » en or (le rouge reste à The Jungles).
- Au plus 5 têtes, plus la place vide ; au-delà, la dernière tête devient « +3 ». Sous 170 px de large, les noms et le point clignotant disparaissent.
- Seulement des portraits (`portraitFigurine`), jamais les images en pied : les figurines de l'atelier n'en ont pas.

## Dans le carrousel
- À l'arrivée sur l'accueil, la partie est au milieu, devant tout le reste (même « à toi »). Plusieurs parties se suivent, 3 au plus ; celle qui a le plus de monde d'abord.
- Elle reste 6 s au milieu (3,2 s pour un jeu).
- Si elle s'ouvre pendant qu'on regarde l'accueil, l'affiche tombe à droite et le carrousel tourne vers elle, sauf si on est en train de le toucher.
- Si elle se ferme ou se remplit : l'affiche part quand elle n'est plus au milieu ; au milieu, « Rejoindre » devient « Complet » ou « Terminée ».
- Aucune ligne de plus sur l'accueil : il tient toujours sans défiler. Mêmes affiches en tête de la grille Jeux.

## Qui voit quoi (proposé, à confirmer par le PO)
- Les membres connectés seulement. Le site est ouvert : un visiteur ne voit pas qui joue.
- Réglage du salon « Sur l'accueil : Visible / Cachée », sur Visible par défaut. Cachée : on entre avec le code ou le lien, comme aujourd'hui.
- Qui a coupé « Visible en ligne » (docs du fil « Qui est en ligne ») n'a pas sa tête sur l'affiche ; une partie où tout le monde est caché n'est pas annoncée.

## Pour construire
Source commune avec « Qui est en ligne », convenue entre les deux fils : `GET /api/presence` (déjà appelée toutes les 20 s, en mémoire, rien en base), un seul lecteur côté page, réponse :

`{ enLigne: [{ id, nom, figurine, jeu }], parties: [{ code, jeu, etat: "salon" | "enCours", places, joueurs: [{ nom, figurine }], peutRejoindre }], defis }`

- `parties` : chaque moteur de `src/server/salons/` déclare ses salons comme il déclare déjà ses codes (`declarerCodes`, `codes.ts`). Pas de nouveau salon, pas de nouvelle mécanique. `peutRejoindre` est calculé par le serveur. Il manque à cette réponse où en est la partie (« Étage 6 ») : ajouter un champ `ou`.
- `enLigne[].jeu` donne les jeux seuls. Le signal doit partir de la mise en page racine : les jeux plein écran n'ont pas d'en-tête.
- Page : `Carrousel.tsx` garde sa mécanique ; il faut lui passer une liste qui change sans que l'affiche du milieu saute. Affiche dans `CarteJeu.tsx`, styles dans `accueil.css`.
- Délai au pire : 20 s entre l'ouverture d'un salon et l'affiche chez les autres.
- Sources de la maquette : `/mnt/project-files/parties-en-cours/` (`build.py`, `src/`) ; captures : `/mnt/project-files/captures/parties-en-cours/`.
