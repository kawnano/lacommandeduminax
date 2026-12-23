# 23/12 · Ouvrir un salon : plus rapide, et possible à nouveau après un retour

- **Bouton grisé au retour** : après avoir ouvert un salon puis fait retour, « Créer un salon » (Le nain, La balance, La file) et « Ouvrir une cabine » (Dernier étage) restaient grisés jusqu'au rechargement. Next garde la page quittée avec son état : `useDepart` (`src/components/jeux/useDepart.ts`) le remet à zéro en partant.
- **Démo en pause dès l'appui** : la démo en 3D de l'accueil s'arrête sur son image pendant qu'on part (`plein-jour/depart.ts`, lu par `toile.ts`), et repart si le serveur refuse. Relevé dans Safari sur GitHub, sans carte graphique : appui reçu, réponse du serveur en 35 ms, puis 2,5 à 6 s avant l'écran suivant, à 5 images par seconde. C'est ce qui faisait échouer `parties.spec.ts` (« un duel lancé ne se rejoint pas »), et non un appui perdu comme écrit dans le journal de 20 h 45.
- Tests ajoutés : la pause et la reprise (`nain.spec.ts`), le retour sur les quatre jeux (`navigation.spec.ts`).

Pour la suite : un nouvel accueil de jeu qui ouvre un salon passe par `useDepart`.
