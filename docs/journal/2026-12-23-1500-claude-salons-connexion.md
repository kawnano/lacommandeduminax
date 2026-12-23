# 23/12 15h00 · Claude (dev-back) · Salons : coupures, retours, charge

## Fait
- **Un seul flux pour les sept jeux** (`src/server/salons/flux.ts`, côté écran `src/components/jeux/flux.ts` et `connexion.tsx`).
  Le serveur demande toutes les 6 s si l'écran est là ; l'écran répond par `POST /api/flux`. Salon fermé ou place quittée
  ailleurs : l'écran l'apprend.
- **Connexion perdue** : un message court s'affiche, l'écran revient seul. Une erreur passagère du serveur n'affiche plus
  « La partie est finie ».
- **Un absent ne bloque plus** : place prise sans écran et hôte absent, 20 s ; La balance n'attend plus un devin parti.
- **Mise à jour du site** : le serveur s'arrête en une à deux secondes même avec des parties ouvertes (il attendait d'être tué à
  10 s). Les parties en cours sont toujours perdues, les joueurs lisent « Le salon a fermé. ».
- **Neuf amis sur le même wifi** : La balance et La file ne refusent plus de gestes (54 % et 39 % refusés avant).
- La lucarne et Le poids lourd : plus de touche coincée après un envoi perdu, plus de match sans issue.

## Vérifié
Vérification du style et des types, 761 tests unitaires, tests navigateur des jeux touchés sous Chromium. Safari n'est pas essayé ici.

## Fichiers
`src/server/salons/`, `src/app/api/*/flux/`, `src/app/api/flux/`, `src/components/` (les sept jeux et `jeux/`),
`src/lib/lucarne/duel.ts`, `src/styles/jeux.css`, `tests/unitaires/back/salons-*.test.ts`, `tests/unitaires/flux-ecran.test.ts`,
`tests/navigateur/salons-connexion.spec.ts`. `tests/unitaires/back/lucarne.test.ts` : deux touches portent maintenant un numéro.

## Pour reprendre
Un nouveau jeu : `ouvrirFlux` côté serveur, `useFlux` et `<Coupure />` côté écran, et les mêmes veilles d'absent dans son moteur.
