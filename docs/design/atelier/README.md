# L'atelier de la figurine · proposition du 18/12/2026

Demande du PO (18/12, étape 2 de la roadmap) : pouvoir créer sa figurine et la modifier (accessoires, barbe, lunettes, couleur de peau). Maquette seulement, en attente de son feu vert.

Ouvrir `maquette.html` (avec le dossier `polices/` à côté). Copie en ligne : https://claude.ai/artifact/76Xy6xgNzoBfjkWvCz4RMn

## L'idée
- **La figurine change à l'instant** : elle est dessinée en direct par la carte graphique du téléphone, avec le même modèle que les figurines de la bande (`docs/design/comptoir/figurines/modele.glsl`). Plus d'attente de plusieurs minutes. Rendu validé par le PO (18/12, « tout le reste est super niveau rendering »).
- On part de la **figurine neutre, encore à peindre** (la base grise) : on la peint et on l'habille.
- Elle reste dans la **vitrine** du profil (mur clair, comptoir, plaque avec le pseudo). Elle tourne au doigt, fait un petit saut quand on change une forme, et **la vitrine s'approche de la partie qu'on change** (la tête pour les cheveux, le buste pour l'écharpe, les jambes pour les baskets).
- Chaque forme est une tuile qui montre **sa propre figurine avec cette option**, dans ses couleurs du moment. Chaque couleur est un pot de peinture. Outils : **Au hasard** (dé) et **Défaire**. Après l'enregistrement, la tête de l'en-tête change tout de suite.

## v2 (18/12 soir) : deux dispositions à comparer
Le PO : « l'écharpe est bizarre », « la sélection et les étapes […] niveau disposition je suis pas sûr ». L'écharpe est refaite (enroulée sur les épaules, deux pans rayés). Les onglets de la v1 sont remplacés par deux dispositions, à basculer en haut de la maquette :
- **A · Pas à pas** : huit étapes (Peau, Cheveux, Visage, Sur la tête, Au cou, Haut, Bas, Silhouette), une à la fois, « 3 sur 8 » et des points pour sauter à une étape ; Retour et Suivant, puis Enregistrer à la dernière.
- **B · Toucher la figurine** : des étiquettes posées sur la figurine (Tête, Visage, Au cou, Haut, Bas, Baskets ; Silhouette dans les outils). On touche une étiquette ou directement la partie du corps : la vitrine s'approche et ses choix s'ouvrent dessous. Annuler et Enregistrer restent en bas.

## Ce qu'on peut changer (v1, listes fermées)
| Partie | Choix |
|---|---|
| Peau | 8 teintes |
| Cheveux | Aucun, Ras, Courts, Bouclés, Longs, Chignon ; 9 couleurs (aussi pour la barbe) |
| Visage | Barbe : Aucune, Moustache, Courte, Longue · Lunettes : Aucune, Rondes, Carrées, Soleil |
| Sur la tête | Rien, Casquette, Bonnet, Bandeau (14 couleurs) |
| Au cou | Rien, Chaîne, Écharpe (14 couleurs) |
| Haut, Bas | T-shirt ou Sweat à capuche ; couleur du haut, du pantalon, des baskets (14 couleurs) |
| Silhouette | Taille : Petit, Moyen, Grand · Carrure : Mince, Normale, Costaud |

## Construction prévue (après le feu vert)
- `compte.apparence` (JSON validé par une liste fermée côté serveur), comme prévu dans `docs/architecture/avatar-figurine.md`.
- L'éditeur dessine en direct (ce moteur, mis au propre en TypeScript). À l'enregistrement, le téléphone dessine aussi le portrait standard (128/256/512) ; le serveur le vérifie, le réduit et le range comme un fichier, avec une version dans l'adresse.
- `portraitFigurine` / `imageFigurine` prennent la version d'apparence : les écrans ne changent pas. La vitrine du profil dessine la figurine personnalisée en direct.
- Les figurines de la bande restent telles quelles. Sans 3D sur l'appareil : le portrait.
- Rien ne touche au vote des Jungles.

## Choix du PO (18/12, 21 h 17)
- « Je préfère le pas à pas » : disposition A gardée, la bascule est retirée de la maquette.
- « La silhouette je la mets au début » : Silhouette devient la 1re étape.
- « La couleur de la barbe et les cheveux peut-être différente » : la barbe (et la moustache) a sa propre couleur ; les sourcils suivent les cheveux.

## Les têtes rapides de la Tierlist (22/12)
`tetes-rapides.mjs` tire de la tête de l'atelier les morceaux des figurines créées dans une tierlist (`public/bande/visages/rapides/`). Si la tête ou les cheveux de l'atelier changent, il faut le relancer.
