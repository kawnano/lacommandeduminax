# La lucarne · foot à grosses têtes (maquette)

Jeu de foot en un contre un, vu de côté, avec nos figurines 3D à grosse tête et un pouvoir chacune. Genre arcade « foot à grosses têtes » ; nom, terrain, pouvoirs, musique et sons sont à nous. Maquette jouable seulement : rien n'est sur le site avant le feu vert du PO.

- Maquette en ligne (privée, à partager depuis sa page) : artifact `716a9307-a3fa-4158-94dd-bb0ec21e5c53`.
- Musique : partition `lucarne` sur la planche d'écoute (artifact `6c9e6f81-2a38-4336-81aa-44edd4aa2df3`), à écouter par le PO avant le site.
- Ouvrir en local : `python3 construire-modeles.py` (produit `maquette/modeles.js`), puis servir `maquette/` (`python3 -m http.server`) et ouvrir `index.html`. `?test` expose `window.__lucarne` pour les essais automatiques ; `essai.html` montre les figurines dans leurs poses.

## Le match
- 60 secondes, le plus de buts gagne ; égalité = but en or. Terrain de 18 unités, buts de 3,3 de haut, plafond invisible.
- Commandes : clavier ← → bouger, ↑ sauter, Espace frapper, Entrée pouvoir. Téléphone : deux flèches à gauche, Pouvoir, Frappe et Saut à droite. Jouable debout (la caméra suit le ballon) et couché.
- La jauge de pouvoir monte avec le temps (30 s), les frappes et les têtes. Pleine, on lance le pouvoir.
- Un tir à pouvoir part tout de suite si le ballon est proche, sinon il s'arme pour la prochaine frappe (6 s).

## Les pouvoirs
| Figurine | Pouvoir | Effet |
|---|---|---|
| Le Nain | La galerie | Le ballon file sous terre et ressort devant le but. |
| Le Roi gobelin | La tour | Une tour de pierre garde le but 6 s (« Est-ce que tu as une tour ? »). |
| Le Chat | Le chat bondit | Le chat saute sur la tête de l'adversaire : sonné 3 s (« Habiboo ! »). |
| Le Parrain | La valise | Une valise de billets attire l'adversaire loin de son but. |
| Le Randonneur | La fée | La fée frappe à sa place, en pleine lucarne ; une tête peut la contrer. |
| Le Roi du mercato | Le transfert | Il prend la place de l'adversaire et file plus vite 3 s. |
| Le Gorille | Le séisme | Coup au sol : l'adversaire est sonné et le ballon s'envole. |
| L'Ours | Le grizzli | Il devient géant 6 s. |
| Le Dealer | Le bonneteau | Trois ballons partent, un seul est le vrai. |

## Les personnages à gagner (19/12)
Demandés par le PO (« des personnages débloquables avec des objectifs », puis le Père Noël « débloquable que pendant un temps court »), modèles validés (« les modèles sont top »). Ce ne sont pas des membres : ils portent leur rôle et ne sont pas dans `bande.json`. Modèles : `docs/design/comptoir/figurines/<id>.glsl`, version de Noël par `noel.mjs` (le Père Noël porte déjà son bonnet, il n'a pas de version de saison).

| Personnage | Pouvoir | Effet | Objectif |
|---|---|---|---|
| Le Rat | Le sprint | Deux fois plus vite 3 s, le ballon collé au pied. | 5 buts de la tête |
| Le Contrôleur | L'amende | L'adversaire figé 2 s, sa jauge vidée. | 3 matchs gagnés sans encaisser |
| L'IA | Le bug | L'adversaire a les commandes à l'envers 4 s. | 5 matchs gagnés |
| Le Troll | Les gros bras | Un bras sort du sol et bouche le but 4 s. | 10 matchs gagnés |
| La Livreuse | La commande | Un colis tombe sur l'adversaire : sonné 2 s. | Un duel gagné contre un ami |
| L'Arbitre | Carton rouge | L'adversaire sort du terrain 3 s. | Gagner le tournoi |
| La Figurine d'or (secrète) | Le trophée | Copie le pouvoir de l'adversaire. | Les 6 autres gagnés |
| Le Père Noël | La neige | L'adversaire glisse sur la glace 5 s. | 3 matchs gagnés pendant les fêtes (1er déc. - 2 janv., heure de Paris), gardé ensuite |

- Un objectif atteint donne le personnage pour de bon. Les compteurs sont sur le compte (table `progres_lucarne`, coupes de `score_lucarne`), sinon sur l'appareil. Un match de moins de 20 s ne compte pas.
- Choix : les personnages pas encore gagnés sont en ombre avec un cadenas ; la fiche montre l'objectif et la progression. Le Père Noël n'apparaît que pendant les fêtes tant qu'on ne l'a pas. Fin de match : « Nouveau personnage », sinon l'objectif le plus proche.
- Duel : seulement les personnages gagnés. Règles et objectifs : `src/lib/lucarne/regles.ts`, `src/lib/lucarne/objectifs.ts`.

## L'accueil (19/12, modèle commun des jeux)
Comme les autres jeux (`docs/design/accueil-jeux/README.md`) : deux figurines jouent derrière l'accueil et la démo dit ce qui se passe (« But ! », « Saute, fais une tête », « Frappe », « Jauge pleine : pouvoir ») ; les commandes sont derrière le « ? » (« Comment jouer ») et dans Pause, plus en bas de l'écran pendant le match ; à la première partie, « Frappe », « Saute, fais une tête » et « Pouvoir » s'affichent une fois sur l'appareil, juste quand ils servent.

## Solo, tournoi et classement
- Tournoi de 8 matchs contre les autres figurines, de plus en plus fortes (niveau 0,12 à 1). Points par victoire : 100 + 40 par tour + 25 par but d'écart. Progrès gardés sur l'appareil (`lucarne:progres`).
- L'ordinateur (`creerIA`) : vitesse, frappe, réflexes et absences dépendent du niveau ; il défend sur les tirs, se replace quand le ballon est derrière lui et utilise son pouvoir au bon moment. Simulé sur 80 matchs : 24 % de victoires au niveau 0,1 contre un niveau moyen, 59 % au niveau 1, environ 4 buts par match.
- Classement de la maquette = exemple. Sur le site : meilleur tournoi de chacun, parties enregistrées dans l'historique (`docs/taches/T-activite.md`).
- Duel en direct : écran d'exemple dans la maquette. Sur le site, il passe par les salons (`src/server/salons/lucarne/`).
- Construit sur le site le 19/12 (`docs/taches/T-lucarne.md`) : les règles de `jeu.js` sont dans `src/lib/lucarne/regles.ts`, partagées par le solo et le serveur du duel.

## Son
- Musique `lucarne` : funk de tribune à 112, cuivres brefs, basse slappée, claps et grand tambour de supporters. Moteur du site (`src/components/son/musique.ts`) avec deux timbres et deux pistes en plus (clavier `cuivre`, basse `slap`, `claps`, `tambour`), validée par le PO et ajoutée au moteur le 19/12. Volume mesuré hors ligne : -43 dB RMS, sous les musiques du site (-41 dB).
- Effets synthétisés (frappe, tête, poteau, sifflet, but, un son par pouvoir), aucun fichier son.

## Fichiers
`maquette/index.html` (écrans, commandes), `ui.js` (boucle, caméra, écrans, entrées), `jeu.js` (règles, physique, pouvoirs, ordinateur), `rendu3d.js` (figurines en WebGL : grosse tête, jambes qui pivotent, regard), `reglages-figurines.js` (proportions par figurine), `decor.js` (stade de quartier la nuit), `son.js` (musique et effets).
