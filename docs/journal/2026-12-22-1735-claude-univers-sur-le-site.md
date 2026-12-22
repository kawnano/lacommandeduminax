# Tierlist et mine du Nain construites sur le site

- **Qui** : Claude (designer, dev-front), PR 138
- **Fait** : les deux univers des maquettes sur le site, avec les corrections du PO (`docs/decisions/validees/2026-12-22-univers-construits.md`). Moteur commun « vu de face » (`src/components/jeux/de-face/`), têtes seules (`public/bande/visages/tetes/`), salle de classe sur grand écran, bruitages de la mine refaits.
- **Fichiers** : `src/components/tierlist/`, `src/components/nain/`, `src/styles/tierlist-jeu.css`, `src/styles/nain.css`, `tests/unitaires/tierlist-ardoise.test.ts`, `tests/unitaires/nain-sons.test.ts`.
- **À savoir** : la scène lit la place des éléments de la page ; déplacer un bouton dans la feuille de style suffit, elle suit. En mode développement, React lance les effets deux fois : un membre peut entrer en double dans son salon du nain ; pas sur la version compilée. `public/jeux/nain/tour.webp` ne sert plus à l'écran.
- **Reste** : l'avis du PO, la fluidité et le son sur un vrai téléphone.
- **Aussi** : la page du Contrat dépassait la limite de vitesse (2,6 s pour 2,5 s, sur `main` aussi) depuis les images nettes. Le Parrain se charge maintenant en premier (`fetchPriority="high"` dans `DemoContrat.tsx`) : 1,5 s mesurées en local.
