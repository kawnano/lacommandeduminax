# Tierlist : créer une figurine en quelques touches

- **Date** : 22/12/2026, 21 h 57 (Paris)
- **Qui décide** : le PO
- **Ses mots** : « pour la tierlist : oui on peut créer une figurine rapide (ça doit être ultra simplifié) ou utiliser les autres modèles possibles »

## Ce qui est fait
1. Dans « Quelqu'un d'autre », la première case (« + ») ouvre la création ; les onze figurines restent à côté.
2. Un seul écran, tout au toucher : peau, huit coupes, couleur des cheveux, et lunettes, barbe, moustache ou cils. Un dé tire une tête au hasard.
3. La même tête partout : cartes, ardoise en volume (avec ses expressions) et image partagée.

## Choix de Claude, à confirmer
La tête seulement, pas de corps ni de vêtements : une tierlist ne montre que des têtes. L'atelier complet reste celui du profil.

## Comment
Les choix tiennent dans le nom de la figurine (`rapide.` et cinq chiffres) : aucune image envoyée, aucune colonne de plus dans la base. Les listes de `src/lib/figurine-rapide.ts` ne s'allongent que par la fin. Les morceaux 3D viennent de l'atelier (`docs/design/atelier/tetes-rapides.mjs`) ; notre serveur dessine le portrait.
