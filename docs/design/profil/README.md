# Page de profil · proposition du 18/12/2026

Demande du PO (18/12) : une page de profil plus belle, mieux organisée, plus accueillante, centrée sur sa figurine et non sur une image. Validée par le PO le 18/12 (« Oui, tel quel ») et construite dans la foulée (PR 58).

Ouvrir `maquette.html` (autonome, hors ligne). Barre du haut : téléphone ou ordinateur, clair ou sombre, membre, tampon « Eu » du contrat, admin.

## L'idée : la vitrine
- **La figurine entière, en 3D, posée sur le comptoir** (le moteur du site, `src/components/site/tetes3d.ts`, celui de l'accueil). Elle arrive en faisant un tour sur elle-même, respire à peine, tourne au doigt (glisser) et saute quand on la touche. Mouvements réduits : immobile, de trois quarts.
- Une **plaque** sous ses pieds porte son surnom (« LE ROI GOBELIN »), en Bungee comme les affiches.
- **Le nom en grand**, en Bungee, le pseudo de connexion dessous en petit (`@momo`). C'est le seul grand titre de l'écran.
- Le **tampon « Eu »** du contrat se pose sur la vitrine quand on s'est fait avoir.
- **Changer de figurine se fait dans la vitrine** : « Changer de figurine » fait apparaître des flèches, une rangée de têtes et « 5 sur 10 ». On glisse ou on touche une tête, la figurine tombe sur le comptoir ; « Prendre » (seul bouton rouge) ou « Annuler ». Plus de grille de têtes dans une feuille.
- Le crayon rond à côté ouvre la feuille « Mon nom ».

## Dessous
1. **Mes récaps** : une petite affiche jaune par édition (« THE JUNGLES », l'année sur son étiquette, la figurine du compte qui dépasse). L'édition en cours attend en pointillés, « Après la cérémonie ».
2. **Mes Tierlists** : les ardoises que j'ai créées, puis « Créer ». Nouveau : demande une lecture « mes Tierlists » côté serveur (le reste existe déjà).
3. **Mon compte**, regroupé dans une seule carte : Connexion (passkeys et mot de passe, dans une feuille), Réglages (son et apparence, conçu dans un autre fil : la ligne y mène), Admin (pour qui y a droit), Se déconnecter.

Ordinateur : la vitrine reste à gauche, collée en haut ; le reste défile à droite.

## Construction (18/12)
- Les 10 personnages entiers sont dans `public/bande/corps/` (calculés avec `docs/design/expressions/nus.mjs` puis `au-repos.mjs`, 55 à 90 Ko chacun). Un test unitaire vérifie qu'aucune figurine ne manque.
- Sans 3D sur l'appareil : le portrait de la figurine.
- Une seule toile 3D sur la page (le logo du haut en a déjà une : vérifier la tenue sur iPhone).
- La ligne « Réglages » ouvre la même feuille que le bouton du haut (`FeuilleReglages`, src/components/site/Reglages.tsx).
- L'inscription (autre fil) montre la figurine en images (`SceneFigurine.tsx`) ; le profil la dessine en 3D.

## Refaire la maquette
`python3 construire.py [dossier des corps calculés]` (voir l'en-tête du script pour le moteur 3D empaqueté).
