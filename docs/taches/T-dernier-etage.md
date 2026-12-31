---
responsable: claude (dev-back, dev-front, testeur)
statut: fini, en préproduction, musique comprise
dépend de: docs/design/quiz-paliers/README.md (maquette, « go le jeu à l'air top » du PO le 18/12)
branche: claude/project-thread-gbhyx3
---
# Dernier étage (quiz à paliers joué ensemble, en direct)

Fichiers : `src/lib/etage.ts` (types, gains, temps, décision du groupe), `src/server/salons/etage/` (moteur en mémoire, service ; questions dans `src/server/salons/questions/` depuis le 30/12), `src/app/api/etage/` (ouvrir, gestes, flux SSE), `src/components/etage/` (accueil, salon, partie, fin, sons), `src/app/(site)/jouer/etage/page.tsx`, `src/styles/etage.css` (classes `de-`), polices `public/polices/limelight.woff2` et `big-shoulders-800.woff2`. Touchés : `/jouer/[code]/page.tsx` (un code de cabine mène au jeu), `jouer/layout.tsx` (feuille de style), carte « etage » dans `src/components/jeux/cartes.ts`, `CarteJeu.tsx` et `accueil.css`, `src/server/activite/service.ts` (« etage » dans l'historique des parties), `src/components/son/` (une page peut imposer le silence : `useAmbiance(null)`). Tests : `tests/unitaires/back/etage.test.ts`, `tests/navigateur/etage.spec.ts`, `cartes-jeux.test.ts`, `/jouer/etage` ajouté aux pages publiques (`tests/navigateur/aide.ts`).

Fini quand : une montée se joue à plusieurs appareils par le lien, sans compte, avec vote, jokers, chute ou sortie, et fin ; sans défilement à 390 x 664, 360 x 600 et 1280 x 720 ; tests verts.

## Comment ça marche
- Même principe que La balance et le nain : salon en mémoire du serveur, codes partagés (`declarerCodes("etage")`), vues poussées par SSE, jeton d'appareil. 8 places.
- Les votes des autres restent cachés jusqu'au verrou (on voit seulement qui a voté) ; la bonne réponse ne part vers les écrans qu'à la révélation ; l'énoncé n'arrive qu'à l'ouverture des portes. Le vote se ferme 0,9 s après que tous ceux qui sont là ont voté (on peut encore changer d'avis), ou à la fin du temps.
- Capitaine : chacun son tour, parmi ceux qui sont là ; il tranche les égalités et joue les jokers.
- L'historique note chaque montée (gain, étage, questions, unanimités, jokers), jamais les questions.

## Reste
- La musique du jeu : partition « etage » validée par le PO le 18/12 et branchée (`useAmbiance("etage")`).
