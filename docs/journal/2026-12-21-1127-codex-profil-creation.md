# Deux accès illustrés sur le profil

Les deux règles de taille de `.pf-creer` s’appliquaient ensemble. Dans `Vitrine.tsx`, l’atelier garde son emplacement même en mode sélection. Dans `MesTierlists.tsx`, la première carte montre les rangs et les portraits. Les dimensions sont indépendantes dans `profil.css`. Un peu moins d’espace dans le logo sur les petits écrans évite un débordement du portrait en haut de page.

Le test ajouté dans `profil.spec.ts` vérifie les libellés, les dimensions pendant le choix et les deux destinations. Contrôle visuel WebKit avec et sans décor de Noël.
