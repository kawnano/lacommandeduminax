# L'habillage des Jungles, construit

- **Fait** : affiche (accueil et page The Jungles), carte 2025, questions, vote, nommés, mes réponses et écran de fin. Feuille `src/styles/jungles-soir.css`, `decors.ts`, `SceneAffiche.tsx`, images dans `public/bande/jungles/`, Œ ajouté à `bungee.woff2`.
- **Corrigé au passage** : la page des nommés presque vide sur ordinateur.
- **Vérifié en simulation** : les 41 questions à 320, 375, 390 et 1280 de large et les 19 du vote à 390 et 1440, sans débordement ; accueil et The Jungles de 320 à 3840, téléphone couché, tablettes, mode sombre, écran de fin. Pas essayé sur un vrai téléphone.
- **Tests** : `accueil.spec.ts` suit la scène à la place de la figurine 3D ; `decors-jungles.test.ts` vérifie qu'un thème garde son décor à toutes les étapes.
- **Pour reprendre** : refaire les scènes quand la PR 124 (nouvelles tenues) est fusionnée ; retirer les styles `.perso`, `.phrase`, `.edition-roi` une fois la PR 137 fusionnée (elle touche `accueil.css`).
