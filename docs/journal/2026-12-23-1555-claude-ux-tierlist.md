# Tierlist : défauts d'interface corrigés

- **Qui** : Claude (dev-front, tests navigateur)
- **Fait** :
  - Rien ne se perd : un classement quitté ou rechargé se reprend (« Reprendre, 4 sur 9 ») ; une carte passée revient à la fin, et une carte laissée de côté attend sur le cadre, à poser ; une tierlist faite sans compte est retrouvée après l'inscription (« Enregistrer ma tierlist »).
  - Rien de couvert : « Enregistrer » (feuille des cartes), l'ardoise en créant (couché, 320 px), le titre et les boutons de fin à 320 px, le chiffre des statistiques.
  - Rien de coupé : sept cartes sur un rang à 1366 px, titre long couché, noms entiers en comparant, mots des cartes à 11 px au moins (à plat et en volume).
  - Clavier : la feuille des cartes est une vraie fenêtre (Échap, focus rendu) ; les flèches changent la façon de jouer.
  - Statistiques : plus de trou dans la dernière rangée sur ordinateur.
- **Fichiers** : `src/components/tierlist/` (nouveaux : `memoire.ts`, `fleches.ts`), `src/styles/tierlist*.css`, `tests/navigateur/ux-tierlist.spec.ts`.
- **À savoir** : l'appareil garde deux choses par tierlist, `tierlist:<id>` (finie, effacée une fois dans le compte) et `tierlist:commencee:<id>` (en cours, effacée à la fin). Si le compte a déjà un classement, celui de l'appareil n'est pas proposé.
- **Reste** : les grands vides de « Toutes les tierlists » quand un rayon n'a qu'une tierlist (choix visuel, à proposer au PO).
