# La file : son univers

Construit le 22/12 sur /jouer/file, d'après la maquette jouable. Les règles restent celles de `README.md` et de `src/lib/file.ts`.

**Le grand huit d'un parc, au coucher du soleil.** La file, c'est le train arrêté dans la descente : le 1 dans le wagon de tête, en bas, le 100 tout en haut.

| Dans le jeu | Au parc |
|---|---|
| Le ticket secret | caché, on le touche pour le voir ; le palet d'un jeu de force monte à son numéro |
| La réponse | une planche à côté de son wagon |
| Se ranger | on saute dans le wagon d'à côté (deux flèches, ou glisser) |
| L'appel | les tickets se retournent un par un, du 1 vers le 100 |
| Le verdict | tampon « Nul », puis le train part : les nuls sont éjectés dans la boucle, avec des ballons |
| La patience (sonnettes) | les boulons du manège : un nul, un boulon qui tombe |
| « Service parfait » | « Tour parfait » : un boulon revient |
| « Comptoir fermé », « Service terminé » | « Manège fermé », « Terminus » |
| La fin | la photo souvenir, prise pour de vrai dans la descente |

- Maquette jouable : https://claude.ai/artifact/QLgwiowPSmYJ3t6uaPWyHT, sources dans `maquette/`.
- Voir en local : `python3 docs/design/modeles/plein-jour/construire.py la-file`, puis ouvrir `maquette/sortie/index.html`. Avec `?test`, `window.__jeu.avance(secondes)` déroule la partie sans attendre.
- À confirmer par le PO en jouant : les boulons à la place des sonnettes, les nouveaux mots, la musique ensuite.

## Sur le site
| Fichier | Ce qu'il fait |
|---|---|
| `src/components/jeux/plein-jour/` | Le moteur commun « plein jour » : lumière, ombres, panneaux écrits, figurines du site posées sur un support qui bouge |
| `src/components/file/grandhuit/voie.ts` | Le tracé : la descente, la boucle, le retour |
| `src/components/file/grandhuit/horloge.ts` | Le déroulé de l'appel, calé sur l'heure du serveur : tous les écrans voient la même chose |
| `modeles.ts`, `scene.ts` | Le parc, les wagons, les planches, le jeu de force, les cadrages, la photo |
| `partie.ts`, `demo.ts` | La scène suit une vraie partie ; la manche qui se joue seule à l'accueil |
| `src/components/file/GrandHuit.tsx` | Le branchement à l'écran ; la 3D n'est téléchargée qu'en partie |

- **Sans 3D** (pas de carte graphique, ou appareil trop lent) : la même partie à plat, aux mêmes couleurs. L'image s'allège d'abord toute seule.
- **Mouvements réduits** : le train reste à quai, les nuls sont marqués sans descente.
- **`?file3d`** dans l'adresse force la 3D sans carte graphique (captures et tests).
- Les figurines sont les modèles communs (`public/bande/corps/`), sans copie : quand ils changent, le jeu suit.
- **Reconnaître chaque joueur** (`docs/design/reconnaitre-les-joueurs/`) : sa couleur derrière sa tête et au bord de sa planche, son étiquette au-dessus de son ticket (trois lettres au téléphone, le pseudo sur un grand écran, « Toi » pour soi). Le tout saute avec lui d'un wagon à l'autre.
- **Sobre mais habillé** (le PO, 22/12) : ni chapiteaux, ni guirlandes, ni contrôleur, contrairement à la maquette ; la grande roue et les arbres sont d'un seul ton, au loin. Tous les wagons ont la même couleur : dans le train, une couleur est celle d'un joueur.
