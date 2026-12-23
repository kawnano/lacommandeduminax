# La grande soirée

Exploration du 23/12/2026 (équipe 6). Rien n'est branché sur le site : tout vit dans ce dossier.

Tout le monde devant la télé, chacun son téléphone comme manette. L'IA présente. Sept épreuves courtes, tirées au sort, s'enchaînent toutes seules, le classement est une colonne qui monte sous chaque figurine, et la soirée finit par des trophées, un podium et une photo de groupe.

- **La maquette** (se joue seule, joueurs fictifs) : https://claude.ai/artifact/Wi1fbb2ZnP1RdF8ikFxXeE
- **Captures** : `captures/`

## Essayer avec de vrais téléphones

Depuis la racine du dépôt, après `npm install` :

```
node docs/explorations/2026-12-23/soiree/lancer.mjs
```

La commande affiche deux adresses. Le grand écran s'ouvre sur l'ordinateur relié à la télé, les téléphones du même Wi-Fi visent le code QR. `--fictifs 4` ajoute quatre joueurs fictifs, `--port` change le port. Rien ne sort du Wi-Fi et rien n'est gardé après l'arrêt.

## Le déroulé

| Moment | Ce qui se passe | Durée |
|---|---|---|
| Salon | Code à quatre lettres et QR. L'hôte choisit 3, 4 ou 6 épreuves, au hasard ou au vote, avec ou sans équipes et surprises. | libre |
| Tirage | Les affiches défilent, ou chacun vote. | 5 s |
| Règle | Une phrase, et le geste à faire sur le téléphone. Part dès que tout le monde est prêt. | 12 s au plus |
| Épreuve | Voir ci-dessous. | 50 s à 2 min |
| Bilan | Les colonnes montent. Chacun lance des tomates et des fleurs depuis son téléphone, elles s'écrasent sur la télé et sur le téléphone visé. | 7 s |
| Surprise | Contrôle des impôts, Le dernier décide, Rideau, L'alliance, Tête mise à prix, Erreur de vestiaire. | 7 s |
| Cérémonie | Trophées tirés de ce qui s'est vraiment passé, troisième, deuxième, premier. | moins de 30 s |
| Photo | Chacun choisit sa pose, la photo part sur tous les téléphones avec le classement. | 13 s |

Quatre épreuves durent environ 7 minutes. La finale compte double.

| Épreuve | D'où elle vient |
|---|---|
| La balance | Le jeu du site, en deux manches |
| Le poids lourd | La mêlée et le ring du site, tels quels |
| Quiz express | Nouveau : la vitesse compte |
| Un, deux, trois, contrôle | Nouveau : on tient pour avancer, on lâche quand le contrôleur se retourne. Une fois passé, on siffle pour qu'il se retourne sur les autres |
| Qui de nous | Nouveau : voter comme les autres |
| Le coffre | Nouveau : le butin monte, on sort quand on veut, qui reste quand l'alarme sonne repart sans rien. Trois manches |
| Le magot | Le jeu du même nom (`docs/explorations/2026-12-23/jeux/le-magot/`), repris à plusieurs. Trois coffres : partager ou voler, puis promettre |

### Le magot, en détail

Le choix est secret, sur le téléphone. La promesse se lit à la télé, où la caméra passe d'une figurine à l'autre. **On ne joue pas soi-même la comédie : c'est sa figurine qui craque**, avec le tic de son personnage (elle siffle, elle rougit, elle regarde ailleurs), de six à neuf fois sur dix selon qui ment ; un honnête a parfois le même tic, une fois sur huit. Chacun pointe quelqu'un du doigt, la nuit tombe, et la lumière revient sur ceux qui ont la main dans le coffre. La télé repasse alors la tête du menteur.

- Un seul voleur que personne n'a désigné prend tout. À plusieurs, ils se battent et les honnêtes ramassent.
- Un doigt juste rapporte 10 pièces, un doigt faux les coûte. Si tout le monde partage et que personne n'accuse, le coffre double.
- Deuxième coffre : un perroquet se pose sur un menteur, ou bien personne n'a le droit de parler. Troisième : le gros coffre.
- La bourse la plus légère saute de la planche, la plus lourde prend le chapeau.

Règles dans `src/magot/regles.ts`, bateau dans `src/magot/scene.ts`. Les modèles du bateau, l'affiche et les tics viennent du jeu solo ; ses fichiers n'ont pas été touchés. Simulé sur des milliers de parties : lire les tics gagne un peu plus souvent, voler à chaque coup ou accuser au hasard ne paie pas.

**Meilleur que notre moins bonne épreuve ?** Oui. La moins bonne est Quiz express : on y répond chacun dans son coin, et rien ne s'y passe entre les gens. Au magot, on s'accuse. Réserves : c'est la règle la plus longue des sept, et à dix ou douze les promesses passent vite (moins d'une seconde chacune). Ce jugement vient de parties avec des joueurs fictifs : un jeu de menteurs ne se juge vraiment qu'entre amis.

## D'une soirée à l'autre

La soirée se souvient de ce qui est déjà sorti : questions, cartes, répliques de L'IA, surprises et ordre des épreuves. Elle repioche ce qui est sorti il y a le plus longtemps. Cinq soirées de suite (`tests/passe2.test.ts`) : aucune question en double, une seule phrase redite sur 188, jamais les mêmes surprises deux fois de suite, ni la même épreuve d'ouverture. La maquette garde cette mémoire dans le navigateur ; sur le site, ce serait une ligne par groupe en base.

## Synchronisation

Le serveur décide de tout, les écrans montrent. Chaque appareil garde un flux ouvert (SSE) et envoie ses gestes par des requêtes courtes : c'est déjà le principe des salons du site, sans service externe.

- **Le téléphone ne reçoit que ce qui le regarde.** La cible de La balance et les votes en cours ne partent jamais vers la télé avant la révélation ; l'heure de l'alarme du coffre reste sur le serveur.
- **Le grand écran a un léger retard voulu** (80 ms) pendant la course, pour glisser entre deux images au lieu de sauter.
- **Le retard de la télé ne pénalise personne.** Certaines télés affichent avec un dixième de seconde de retard ou plus hors mode jeu. Les réponses du quiz arrivent donc aussi sur le téléphone, et la course laisse un quart de seconde de grâce après le « Stop ».
- **Les gestes d'un même téléphone partent dans l'ordre.** « Lâcher » n'arrive jamais avant « tenir ».

Mesuré sur une soirée de six épreuves, huit téléphones simulés, serveur et téléphones sur la même machine (`tests/charge.ts`) :

| | |
|---|---|
| Aller-retour d'un geste | 1,7 ms au milieu, 5 ms pour les 1 % les plus lents |
| Gestes refusés | 0 sur 1 902 |
| Débit vers la télé | 7,5 Ko par seconde en moyenne |
| Débit vers un téléphone | 2,3 Ko par seconde en moyenne |
| Flux cassés exprès pendant la partie | 52, soirée terminée normalement |

Ces délais ne comptent pas le réseau : en vrai, il faut ajouter le Wi-Fi, ou l'aller-retour jusqu'au serveur du site.

## Déconnexions

Vérifié avec une télé et quatre téléphones dans de vrais navigateurs, chacun derrière un relais qu'on coupe (`tests/appareils.mjs`, 13 situations sur 13).

| Situation | Ce qui se passe |
|---|---|
| Trou d'une demi-seconde | Rien ne se voit |
| Plus de 4 secondes | La figurine s'endort, la soirée n'attend pas. Le téléphone affiche « Connexion perdue ». |
| Il revient | Même place, mêmes points, en 2 secondes |
| Le Wi-Fi meurt sans prévenir | Le serveur bat toutes les 2,5 s : sans nouvelles, le téléphone rouvre son flux au bout de 7 s, ou dès qu'un geste reste sans réponse |
| Page rechargée, téléphone en veille | Reconnu par le cookie de l'appareil |
| La télé se coupe | Tout se met en pause, et reprend à son retour |
| L'hôte disparaît 20 secondes | Un autre joueur prend la régie |
| Un retardataire | Il entre tout de suite, regarde l'épreuve en cours et joue la suivante |

## La télé

**Conseil : un ordinateur relié en HDMI.** Le navigateur d'une télé est souvent vieux et lent.

- LG publie [la version du navigateur par année](https://webostv.developer.lge.com/develop/specifications/web-api-and-web-engine) : Chromium 120 en 2025, 108 en 2024, 87 en 2022, 68 en 2020.
- Samsung aussi [publie la sienne](https://developer.samsung.com/smarttv/develop/specifications/web-engine-specifications.html) : Chromium 120 en 2025, 108 en 2024, 94 en 2023, 76 en 2021. Le WebGL y est annoncé ; WebGL 2, dont notre 3D a besoin, n'est pas précisé.

Sans 3D, ou si l'image traîne, l'écran passe tout seul à des images rendues d'avance par notre moteur 3D (`src/plat.ts`, `fichiers/plat/`) : mêmes places, mêmes sauts, même caméra, 1,7 Mo chargés seulement dans ce cas. Seul Le poids lourd a encore besoin de WebGL 2 : à retirer du tirage sur une télé qui ne l'a pas. Aucun essai n'a été fait sur une vraie télé.

## Passer sur le site

1. **Un moteur `src/server/salons/soiree/`** : `src/moteur.ts` et `src/epreuves.ts` d'ici, avec les codes, les places et les parties en cours communs (`codes.ts`, `parties.ts`, `joueur.ts`).
2. **Un flux « écran »** à côté du flux « joueur », ouvert par le créateur de la soirée. C'est la seule vraie nouveauté : aujourd'hui, un salon n'a pas de spectateur.
3. **Deux pages** : `/soiree/ecran` (`Ecran.tsx`) et `/soiree/CODE` (`Manette.tsx`).
4. **Les autres jeux du site ensuite.** Comme chaque salon reconnaît l'appareil par le même cookie, une soirée peut asseoir tout le monde dans un salon existant (Le bal masqué, Dernier étage) et reprendre la main à la fin, à partir du classement déjà enregistré.

À savoir : les salons vivent en mémoire, donc une mise à jour du site pendant une soirée l'arrête. Sur le site (HTTPS), on pourra demander aux téléphones de rester allumés ; en local, le navigateur le refuse.

## Les fichiers

| | |
|---|---|
| `src/moteur.ts`, `src/epreuves.ts`, `src/textes.ts` | La soirée, sans écran ni réseau |
| `src/plateau.ts`, `src/modeles.ts`, `src/Ring.tsx` | La 3D (moteur « plein jour » et ring du site) |
| `src/mise.ts` | Qui se tient où, à quelle hauteur, avec quelle tête |
| `src/plat.ts`, `fichiers/plat/` | La même scène en images, sans carte graphique |
| `src/Ecran.tsx`, `src/Manette.tsx`, `src/styles.css` | La télé et le téléphone |
| `src/demo.tsx` | La maquette publiée |
| `src/serveur.ts`, `src/tele.tsx`, `src/telephone.tsx`, `src/lien.ts`, `src/qr.ts` | La version à plusieurs appareils |
| `construire.mjs`, `lancer.mjs`, `fabriquer.mjs` | Assembler, lancer, refaire les affiches, les têtes et le plateau en images (`fabriquer.mjs plat`) |
| `tests/` | Moteur, soirées qui se suivent, n'importe quoi envoyé par un téléphone, charge, coupures |

Tests du moteur : `npx vitest run --config docs/explorations/2026-12-23/soiree/tests/vitest.config.mts`

Pour des captures en 3D sans carte graphique, ajouter `?soiree3d&visages` à l'adresse.

## Reste à faire

- Essayer sur une vraie télé et de vrais téléphones, sons compris.
- Écrire plus de questions de quiz avant une vraie utilisation.
- Au poids lourd, regarder si la prise en main est assez rapide pour quelqu'un qui n'y a jamais joué.
- Si une figurine n'arrive pas à se charger sur la télé, sa place reste vide jusqu'à la fin : réessayer dans `src/components/jeux/plein-jour/troupe.ts` (partagé avec les autres jeux, donc pas touché ici).
