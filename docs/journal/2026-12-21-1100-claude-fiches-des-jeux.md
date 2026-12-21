# 21/12, 11 h · Claude · Fiche visuelle de chaque jeu, relais vers Codex

**Fait** : chaque jeu a sa fiche dans « Comment jouer » : le but en une image et une ligne, 3 ou 4 étapes dessinées avec quelques mots, à combien on joue (demande du PO du 21/12). Une pastille « La fiche du jeu » l'ouvre depuis l'accueil des jeux en salon. Le relais vers Codex est écrit : `AGENTS.md` (section « Relais »), `docs/etat.md` (« Reprendre sur Codex »), décision `docs/decisions/validees/2026-12-21-relais-codex.md`.

**Fichiers** : `src/components/jeux/fiche.tsx`, `src/components/jeux/fiches.tsx`, `src/components/jeux/accueil.tsx`, `src/components/jeux/aide.tsx` (`Gestes clavierSeulement`), les « Comment jouer » des 8 jeux, `src/styles/jeux.css` (classes `jf-`), `src/styles/etage.css` (anciennes règles visuelles retirées), tests des jeux.

**Pour reprendre** : `docs/taches/T-accueil-carrousel-fiches.md`, section 3. Retours du PO attendus sur la préproduction.
