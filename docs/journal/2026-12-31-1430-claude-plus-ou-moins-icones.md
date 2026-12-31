# 31/12, 14 h 30 · Claude · Plus ou moins : des icônes et des drapeaux gardés par le téléphone

**Pourquoi** : une vérification de `main` a échoué au hasard des cartes tirées et a bloqué une installation en préproduction. Les icônes et les drapeaux de Plus ou moins étaient les seules images du site sans empreinte dans leur adresse.

**Fait** : ils passent par `imageSite` (`src/components/plus-ou-moins/dessins.ts`), et un test regarde maintenant tous les dessins, plus seulement ceux tirés au sort.
