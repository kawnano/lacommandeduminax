---
responsable: claude (designer, dev-front, dev-back)
statut: construit, en préproduction après fusion
dépend de: demande du PO le 18/12 (« je veux head soccer à notre sauce »), feu vert du 19/12
branche: claude/project-thread-9xpww1
---
# La lucarne (foot à grosses têtes)

Maquette et règles : `docs/design/lucarne/`. Feu vert du PO le 19/12 : `docs/decisions/validees/2026-12-19-lucarne.md`.

## Sur le site
- Page `/jeux/lucarne` (plein écran, sans compte) : accueil, choix de la figurine, tournoi de 8 matchs, match rapide, pause, fin, classement, duel. Carte « La lucarne » dans Jeux.
- Règles partagées entre le solo et le serveur : `src/lib/lucarne/` (`regles.ts`, `tournoi.ts`, `duel.ts`).
- Écran : `src/components/lucarne/` (scène 3 toiles, rendu 3D des figurines, décor, sons, moteur, écrans React), `src/styles/lucarne.css` (classes `lu-`).
- Classement du meilleur tournoi : table `score_lucarne` (migration 0020), `src/server/lucarne/`. Chaque match solo va dans l'historique des parties (jeu `lucarne`).
- Duel en direct par les salons : `src/server/salons/lucarne/`, `src/app/api/lucarne/`, page `/jeux/lucarne/CODE` (le lien `/jouer/CODE` y mène). Le serveur fait tourner le match, l'écran n'envoie que ses touches.
- Musique `lucarne` dans `src/components/son/musique.ts` (validée par le PO).
- Sept personnages à gagner avec un objectif (19/12, `docs/decisions/validees/2026-12-19-lucarne-personnages-a-gagner.md`) : `src/lib/lucarne/objectifs.ts`, compteurs du compte dans `progres_lucarne` (migration 0021), sinon sur l'appareil (`src/components/lucarne/progres.ts`). Un duel gagné compte côté serveur.

## Fini quand
Un match se joue au téléphone (390 px) et à l'ordinateur sans défilement ; tournoi, classement et duel marchent ; tests unitaires (`tests/unitaires/lucarne.test.ts`, `tests/unitaires/back/lucarne.test.ts`) et navigateur (`tests/navigateur/lucarne.spec.ts`) passent. Fait le 19/12.

## À surveiller
- Le duel suit le serveur avec un léger retard (aller-retour réseau + 70 ms) : à essayer entre deux téléphones en préproduction.
- Un redémarrage du site ferme les duels en cours, comme les autres salons.
