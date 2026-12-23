# Le visage du Nain

Le PO, 23/12 : « le sourire et la tête du nain est horrible en fait sur toutes les vidéos et affiches de jeux ». La PR 177 n'avait corrigé que ses proportions ; c'est la figurine elle-même qui est refaite (`docs/design/comptoir/figurines/nain.glsl`).

- **Fossettes** : deux traits bruns posés sur les joues faisaient des cicatrices, et restaient en place quand le visage bougeait. Elles sont creusées dans la peau, sans couleur ajoutée, et se creusent un peu plus quand il sourit (`fossettes` dans `src/lib/visages.ts`).
- **Sourire** : un boudin fin aux bouts ronds (`boutsRonds`), au lieu d'un arc coupé net. Bouche ouverte, la lèvre est plus fine (`levre`).
- **Peau** : l'ombre de barbe est presque effacée, les joues sont roses, les yeux un peu plus grands.
- **Expressions** : dans la mine et sur La balance, « clin » remplace « malicieux », qui le faisait grimacer. Sur les affiches : « sourire » (Le nain), « clin » (La balance), « fourire » (La file).

Recalculés : modèles 3D et tête seule, Noël compris, logo, portraits, images entières, tour, aperçu des liens, et les affiches du Nain, de La balance, de Dernier étage, de La file et de la Tierlist. Les autres figurines ne changent pas : les trois réglages n'existent que pour lui.

À retenir :
- Une fossette se fait par le creux seul. Le calcul de la lumière rougit déjà le fond : une teinte en plus fait un bouton ou une cicatrice.
- Juger un visage de très près dans les trois rendus : la sculpture, le jeu et l'affiche. Un même creux est discret dans le jeu et trop marqué sur l'affiche.
- `images-site.mjs` accepte `BRUTS=dossier` : un calcul interrompu reprend où il en était.
