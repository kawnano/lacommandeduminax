# Jouer à distance entre amis : ce qu'il faut

Étude faite le 23/12 dans le code des salons (`src/server/salons/`). Le site a déjà deux sortes de salons, et nos jeux entrent dans l'une ou l'autre.

| Modèle | Comment ça marche | Jeux du site | Taille côté serveur |
|---|---|---|---|
| **À tours** | Le serveur garde les choix secrets, compte le temps, envoie à chacun sa vue quand quelque chose change | La balance, Le bal masqué, La file | 600 à 800 lignes |
| **En direct** | Le serveur fait tourner la partie 60 fois par seconde et envoie 30 images par seconde ; les écrans n'envoient que des gestes | La lucarne, Le poids lourd | 550 à 600 lignes |

Déjà réglé pour tous, à reprendre tel quel : code du salon, lien d'invitation, compte ou visiteur, couleur par joueur, retour à sa place après une coupure (4 s de grâce), l'hôte qui passe la main après 20 s, l'ordinateur qui remplace un absent (Le poids lourd), parties en cours, historique et statistiques. Limite connue, la même partout : un redémarrage du site ferme les salons.

## Résumé

| Jeu | Joueurs | Modèle | Difficulté | Temps estimé (Claude) | Risque principal |
|---|---|---|---|---|---|
| **Le magot** | 2 à 9, l'ordinateur complète jusqu'à 4 | à tours | moyenne | environ 2 h | L'équilibre entre vraies personnes, jamais essayé |
| **Allô la tour** | 2 à 4 : un pilote, une à trois personnes à la tour | à tours | faible | 1 h 30 à 2 h | Aucun côté technique : il faut d'abord savoir si se parler amuse |
| **Perdre la boule** | 2 à 4 | en direct | moyenne | 2 à 3 h | La sensation du tir avec le retard du réseau |
| **Pas un geste** | 3 à 6, un gardien | à tours | forte | 4 h et une maquette avant | Les règles à plusieurs n'existent pas encore |

Repère : La lucarne, duel à distance compris, a pris environ deux heures le 19/12. Ces temps comptent les tests, pas les allers-retours de validation.

## Le magot
- **Ce que fait le serveur** : ouvrir le coffre, laisser parler (20 s), recevoir les choix secrets (15 s), résoudre, faire la nuit et la lumière. `regles.ts` est déjà sans écran et sert tel quel.
- **À refaire** : `partie.ts` mélange le déroulé et l'image (il attend la fin des animations). Le serveur doit donner l'heure de chaque étape et l'écran s'y caler. C'est le gros du travail.
- **Triche** : rien d'utile ne doit partir avant la lumière. Un choix ne quitte pas le serveur ; il dit seulement « a choisi ».
- **Le visage qui trahit** change de sens entre amis. Aujourd'hui la parole vient avant le choix, et c'est l'ordinateur qui décide des deux. Pour une vraie personne, il faut faire choisir d'abord en secret, parler ensuite, puis tirer au sort si son visage la trahit. À essayer : est-ce drôle ou injuste d'être trahi par sa figurine ?
- **Coupure** : à la fin du temps, l'ordinateur parle et choisit à sa place. Une partie va toujours au bout.
- **Nombre** : à neuf, un coffre sur trois coule. Entre amis, conseiller 5 ou 6.

## Allô la tour
- **Déjà jouable à distance sans rien construire** : le même numéro de vol donne le même vol sur deux appareils. Il suffit d'être au téléphone.
- **Ce que le salon ajoute** : plus de numéro à taper, la tour voit l'avancement et les frayeurs, on échange les rôles à chaque vol, un score par équipe.
- **Ce que fait le serveur** : garder le numéro, recevoir les gestes du pilote, compter. `regles.ts` est sans écran et sert tel quel. Le pilote peut continuer à calculer chez lui : rien ne presse au dixième de seconde.
- **Triche** : le pilote ne reçoit jamais le carnet, la tour ne reçoit jamais le ciel. Un curieux pourrait refaire le carnet à partir du numéro ; en salon, le numéro ne quitte donc pas le serveur.
- **Coupure** : le vol se met en pause, et reprend au même endroit.
- **Nombre** : à trois ou quatre, chacun à la tour garde une page du carnet. À plus de quatre, tout le monde parle en même temps.

## Perdre la boule
- **Ce que fait le serveur** : la physique (`physique.ts`, sans écran). Mesuré ici à quatre têtes : 1,2 ms de calcul par seconde de jeu, et 144 octets par image. C'est négligeable, même avec trente salons.
- **Le retard** : l'écran montre le tir tout de suite en le calculant lui-même, puis se recale sur le serveur. Sans ça, la tête partirait un dixième de seconde après le doigt.
- **Triche** : l'écran n'envoie qu'une direction, une force et un saut, bornés par le serveur. Personne ne peut inventer un score en salon. Quelqu'un de très motivé pourrait faire viser un programme ; entre amis, ce n'est pas un sujet.
- **Le classement en solo** : ne pas compter sur le serveur pour rejouer les coups. Un iPhone et le serveur peuvent arrondir différemment, et après trois rebonds la tête n'est plus au même endroit (non mesuré). Faire comme La course du rat : garder le record envoyé par l'écran, avec des bornes de bon sens.
- **À ajouter** : une limite de temps par gâteau (45 s), sinon un seul distrait bloque les trois autres.
- **Coupure** : l'ordinateur finit le gâteau à sa place, comme au Poids lourd.
- **Nombre** : quatre au maximum. Le départ et les gâteaux sont dessinés pour quatre têtes.

## Pas un geste
Le plus prometteur à plusieurs, et le plus long. En solo, voleur et gardien sont deux jeux différents. À plusieurs, il faut les réunir.
- **Version conseillée, à tours** : un gardien, des voleurs parmi des statues. Dans le noir (5 s), chaque voleur choisit où aller. À la lumière, le gardien cherche ce qui a changé et siffle. On change de gardien à chaque nuit. Le mode gardien actuel sert de base.
- **Version en direct, à éviter d'abord** : voleurs qui marchent vraiment pendant que le gardien éclaire. Il faut envoyer à chacun une vue différente (le gardien ne doit pas recevoir ce qui est hors de sa lampe). Compter le double.
- **Triche** : le gardien reçoit forcément la place des statues, donc un programme verrait tout de suite laquelle a bougé. On ne peut pas l'empêcher, seulement ne jamais envoyer qui est voleur.
- **Coupure** : un voleur parti devient une vraie statue. Un gardien parti est remplacé par l'ordinateur jusqu'au lever du jour.
- **Nombre** : à moins de trois, il n'y a pas de foule où se cacher ; l'ordinateur complète avec de vraies statues.

## Conseil
Perdre la boule d'abord en solo avec classement, puis le salon à quatre juste après : c'est celui dont l'intérêt à plusieurs est le plus sûr. Le magot ensuite, essayé un soir à cinq ou six avant de régler l'équilibre. Allô la tour s'essaie dès ce soir à deux, au téléphone : si ça rit, son salon est le moins cher des quatre. Pas un geste en solo, et une maquette de la version à plusieurs avant de décider.
