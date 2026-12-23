# 23/12/2026, 13 h 03 · Claude (dev-front et testeur) · Les salons, après l'audit

Branche `claude/ux-salons`. La balance, La file, Le nain et Dernier étage seulement.

## Fait
- **À l'écran** : Dernier étage et La file tiennent en entier, couché et à 320 px ; les salons aussi. À 320 px, la fin de La file défile de quelques pixels ; ses réglages défilent, à 320 px et couché (rien n'est coupé en largeur).
- **Culs-de-sac** : salon complet, code faux (écran sans jeu, avec le champ pour corriger), adversaire parti (« Inviter » à la fin du Nain).
- **La balance** : quitter est dit au serveur, un joueur coupé ne fait plus attendre (`src/server/salons/moteur.ts`), même rang et même marche à égalité, indice écrit en grand au téléphone.
- **Partout** : « ? » dès « Qui es-tu ? », question avant de quitter une partie en cours, « Ne plus attendre » écrit, « En attente de … », flèches dans les choix, réglages à la fin dans Le nain et Dernier étage.
- Tests : `tests/navigateur/ux-salons.spec.ts`, onze cas, tous en échec sur l'ancien code.

## À savoir pour reprendre
- `src/components/jeux/salon.tsx` donne `BoutonQuitter` et `flechesChoix` ; `SalonFerme` prend une `raison` (`fini`, `complet`, `inconnu`).
- En partie, La balance et La file n'ont pas le « ? » : la place manque en haut au téléphone.
- L'erreur de code reste sur une page à part : la dire sous le champ demande une route du serveur.
- Au PO : le code du Nain en lettres gothiques, l'icône et la destination de « Quitter ».
