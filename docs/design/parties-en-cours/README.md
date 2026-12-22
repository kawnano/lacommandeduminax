# Parties en cours

*Validé par le PO le 22/12/2026 (« Oui, visibles par défaut », `docs/decisions/validees/2026-12-22-parties-en-cours.md`), construit le même jour (PR 122).*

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

## Qui voit quoi (validé)
- Les membres connectés seulement. Le site est ouvert : un visiteur ne voit pas qui joue.
- Réglage du salon « Sur l'accueil : Visible / Cachée », sur Visible par défaut. Cachée : on entre avec le code ou le lien, comme aujourd'hui.
- À brancher par « Qui est en ligne » : qui a coupé « Visible en ligne » n'a pas sa tête sur l'affiche ; une partie où tout le monde est caché n'est pas annoncée.

## Dans le code
Une seule source, `GET /api/presence`, en mémoire (rien en base), partagée avec « Qui est en ligne » (types : `src/lib/presence.ts`) :

`{ enLigne: [{ id, nom, figurine, jeu }], parties: [{ code, jeu, etat, ou, places, joueurs: [{ id, nom, figurine }], peutRejoindre }], defis }`

- Serveur : `src/server/presence/` (qui est là), `src/server/salons/parties.ts` (chaque moteur déclare ses salons avec `declarerParties`, comme ses codes). Un nouveau jeu en salon fait pareil, et son affiche se dessine dans `CartePartie.tsx`.
- Page : un seul lecteur pour tous (`src/components/site/presence.ts`, toutes les 20 s) ; règles d'affichage dans `src/components/jeux/parties.ts`, affiche `CartePartie.tsx`, styles `src/styles/parties.css`.
- Les jeux plein écran n'ont pas d'en-tête : leur mise en page (`src/app/(plein-ecran)/layout.tsx`) garde le membre en ligne.
- Le réglage du salon : `SurAccueil` (`src/components/jeux/salon.tsx`), `/api/salons/[code]/accueil`, réservé à l'hôte.
- Délai au pire : 20 s entre l'ouverture d'un salon et l'affiche chez les autres.
- Sources de la maquette : `/mnt/project-files/parties-en-cours/` (`build.py`, `src/`) ; captures : `/mnt/project-files/captures/parties-en-cours/`.
