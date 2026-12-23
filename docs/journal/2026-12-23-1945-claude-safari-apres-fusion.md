# Safari après la fusion des corrections

- Accueil, petit téléphone : la bulle touchait le titre d'un pixel (iPhone dans Safari) ; la scène descend de quelques pixels (`jungles-soir.css`).
- `iphone.spec.ts` : derrière l'accueil d'un jeu (`/contrat` sans contrat en cours), le menu est caché exprès depuis la PR 208. Le test le vérifie au lieu de l'attendre visible.
- `ux-salons.spec.ts` : le test du Nain à deux appareils a 90 s ; le Safari des tests, sans carte graphique, en met de 20 à 30.

« Safari sur main » s'affiche vert même quand un de ses tests échoue : lire le nombre d'échecs dans le journal de chaque morceau.
