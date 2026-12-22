---
responsable: claude (dev-front, testeur)
statut: terminée (en attente du retour du PO)
dépend de: docs/decisions/validees/2026-12-22-reglages-en-jeu-et-touches.md
branche: claude/project-thread-80x55q
---
# Régler sans quitter la partie

- [x] Les réglages à côté de la pause dans La lucarne (match et duel), et dans la fenêtre Pause de La course du rat.
- [x] La course du rat : la feuille ouverte pendant la course ne recevait aucun appui (elle héritait du haut de l'écran, qui laisse passer les appuis). Corrigé.
- [x] Changer les touches : `src/components/jeux/touches.ts` (touches de départ, lecture, échange, garde sur l'appareil) et `ReglageTouches.tsx` (les cases), montrés par `BoutonReglages clavier="…"`.
- [x] « Comment jouer » et les indices de première partie montrent les touches choisies.
- [x] Tests : `tests/unitaires/touches.test.ts`, `tests/navigateur/touches.spec.ts`.

Un nouveau jeu au clavier : ses actions dans `ACTIONS` (touches.ts), `actionAppuyee("jeu", e)` dans son écouteur, `clavier="jeu"` sur son bouton Réglages.
