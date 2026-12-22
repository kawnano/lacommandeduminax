# Le bal masqué : cartons illustrés

Demande du PO (`docs/decisions/validees/2026-12-22-bal-masque-catalogues.md`).

- 92 paires illustrées et le réglage « Thème », seul et en salon.
- Serveur : `cartons.ts` (paires, phrases, indices), `images.ts` (image cherchée dans AniList, TMDB ou Deezer), route `/api/bal-masque/carton/[id]`, `chercherFiches` dans le catalogue.
- Contrat : `Paire.genre`, `Paire.cartes`, `ReglagesBal.theme`, `PartieBalVue.genre` et `carte`, `fin.carte` et `carteIntrus`.
- Écran : carton illustré, rappel en haut à gauche qu'on rouvre ou cache, les deux images à la fin ; phrase de TMDB dans « Comment jouer ».
- Tests : règles, salon (rien ne nomme le carton de l'autre), images, navigateur.

À savoir : les catalogues sont coupés pendant les tests ; les 73 images d'AniList et de Deezer ont été contrôlées une à une, quatre corrigées. Celles de TMDB (films, séries) demandent la clé du serveur : à contrôler en préproduction, à `/api/bal-masque/carton/<id>`.
