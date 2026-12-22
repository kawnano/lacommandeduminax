# La lucarne : les sept personnages à gagner sur le site

Claude (designer, dev-back, dev-front), 19/12 vers 12 h 30, heure de Paris. Fil « Construire le foot à grosses têtes ».

## Fait
- Sept personnages à gagner (le PO : « des personnages débloquables avec des objectifs », le Père Noël « que pendant un temps court », « les modèles sont top ») : le Rat, le Contrôleur, le Troll, le Livreur, l'Arbitre, la Figurine d'or (secrète), le Père Noël. Pouvoirs et objectifs : `docs/design/lucarne/README.md`. Décision : `docs/decisions/validees/2026-12-19-lucarne-personnages-a-gagner.md`.
- Modèles : `docs/design/comptoir/figurines/{rat,controleur,troll,livreur,arbitre,dore,pere-noel}.glsl` (pas dans `bande.json` : ce ne sont pas des membres), corps 3D et portraits dans `public/bande/`, versions de Noël (bonnets ajoutés à `noel.mjs`) sauf pour le Père Noël.
- Règles : `src/lib/lucarne/regles.ts` (7 figurines, 7 pouvoirs, la Figurine d'or copie celui de l'adversaire, buts de la tête comptés), `src/lib/lucarne/objectifs.ts` (objectifs, fêtes à l'heure de Paris, compteurs).
- Compteurs : table `progres_lucarne` (migration 0021) pour les comptes, `localStorage["lucarne"].compteurs` sinon (`src/components/lucarne/progres.ts`). `finirMatchLucarne` compte chaque match (pas sous 20 s) ; le serveur du duel compte un duel gagné (`noterDuelGagne`), pas un abandon ni contre soi-même.
- Écrans : ronds en ombre avec cadenas, fiche avec l'objectif et sa barre, bouton « Verrouillé », figurine en ombre dans la vitrine, fin de match « Nouveau personnage » ou l'objectif le plus proche. Duel : seulement les personnages gagnés.
- Le portrait du Père Noël n'a pas de version de saison : `sansHabit()` (`src/lib/figurines.ts`) et `HabitsDeSaison.tsx` le laissent tel quel.
- Maquette mise à jour avec les mêmes personnages (bouton « Maquette : tout débloquer »).

## Fichiers touchés
`src/lib/lucarne/{regles,objectifs,duel}.ts`, `src/components/lucarne/{Lucarne,DuelLucarne,commun,moteur,scene,rendu3d,sons,progres}.ts(x)`, `src/server/lucarne/{service,actions,lecture}.ts`, `src/server/salons/lucarne/moteur.ts`, `db/schema/lucarne.ts`, `db/migrations/0021_lucarne_objectifs.sql`, pages `src/app/(plein-ecran)/jeux/lucarne/`, `src/lib/figurines.ts`, `src/components/site/HabitsDeSaison.tsx`, `src/styles/lucarne.css`, tests `tests/unitaires/lucarne.test.ts`, `tests/unitaires/back/lucarne.test.ts`, `tests/navigateur/lucarne.spec.ts`, docs `docs/design/lucarne/`, `docs/taches/T-lucarne.md`.

## Pour reprendre
- Les tournois gagnés avant cette version comptent déjà pour l'Arbitre (coupes de `score_lucarne`) ; les autres compteurs partent de zéro.
- Sans compte, les compteurs de l'appareil ne passent pas sur le compte quand on se connecte.
- Reste à faire dans ce fil : l'écran d'entrée de La lucarne avec le kit commun des jeux (fil « Donner envie dès l'accueil des jeux »).
