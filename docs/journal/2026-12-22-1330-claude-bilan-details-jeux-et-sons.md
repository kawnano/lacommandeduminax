# 22/12 13h30 · Claude · Bilan : détails, petits défauts des jeux et sons

Deuxième lot de la suite du bilan (`docs/taches/T-bilan-22-12-suite.md`, liste complète).

**Fichiers** : `src/styles/` (accueil, progression, navigation, palmares, cartes, lucarne, neuf-vies, atelier, contrat, plus-ou-moins, periodes, composants), `src/components/bazar/Bazar.tsx`, `progression/Confettis.tsx` (sorti de `Recompenses.tsx`), `son/effets.ts`, `son/SonArrivee.tsx`, `palmares/`, `profil/Souvenirs.tsx`, `lucarne/Lucarne.tsx`, `course-du-rat/moteur.ts`, `neuf-vies/NeufVies.tsx`.

**À savoir**
- Les règles de l'accueil « ordinateur » commencent maintenant à 68,75rem, comme le menu de gauche ; entre 58rem et 68,74rem en écran bas, c'est la disposition « tablette couchée » (`progression.css`).
- Le test de vitesse (`budgets.spec.ts`) avait 150 s pour toutes les pages : la page des neuf vies l'a fait dépasser et a bloqué la préproduction du 22/12 midi. Le temps suit maintenant le nombre de pages.
- Vérifié : 69 tests navigateur en local, captures à 360, 390, 768, 844 couché, 1024 et 1440.
