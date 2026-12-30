# Aperçu des liens et bouton Inviter

Maquette du 18/12 (canvas « Aperçu du lien et bouton Inviter », artifact `9b5bb383-4b75-4a3d-84c1-43e231597107`).

## L'aperçu d'un lien collé (Discord, WhatsApp, iMessage…)
- Une image 1200 × 630 en JPEG, faite par notre serveur (`src/server/apercu/rendu.tsx`), sans service externe.
- Trois images :
  - **le site** (toutes les pages sans image à elles) : le nom en Bungee, les neuf figurines sur le comptoir, un tampon rouge qui dit l'étape des Jungles (« The Jungles II · c'est ouvert », « on vote », « les gagnants »…) ;
  - **The Jungles** (`/jungles`) : depuis le 30/12, la grande soirée du site (`../jungles-habillage/README.md`) : théâtre en 3D, neuf figurines, coupe, titre en ampoules, année et tampon « II ». L'affiche jaune et le gobelin du 18/12 ne servent plus (le PO, 30/12 : « l'ancienne image dégueu »). Le titre et la coupe sont au milieu : l'image reste lisible recadrée en carré ;
  - **une partie** (`/jouer/<code>`) : fond nuit, le nom du jeu, « Rejoins ma partie », le code en grand.
- Les tierlists gardent leur image actuelle.
- Rien de privé dans l'image : ni réponses, ni pseudos.
- Les figurines sont des images fixes de `src/server/apercu/images/` (ombre comprise), tirées de `docs/design/comptoir/images/`. Si une figurine change, refaire ces images. `jungles.webp` est `scene-courte` (rendu de 1400 px) ramenée à 1200 de large et recadrée à partir de 85 px du haut.

## Inviter
- **Carte Inviter dans le carrousel des jeux** de l'accueil, au format des jeux, juste avant « Tous les jeux » (`src/components/partage/CarteInviter.tsx`, passée par `RangeeJeux avant=`). Plus de bloc sous les jeux : l'accueil doit tenir dans l'écran, au téléphone (390 x 664) comme sur ordinateur (le PO, 18/12 : le bloc du bas faisait défiler, « ça le fait pas »).
- **Icône dans le haut du site**, juste avant Réglages, pour tout le monde, visiteurs compris (`BoutonInviter.tsx`).
- Au téléphone : la feuille de partage du téléphone (`navigator.share`), avec les applis de chacun.
- Sur ordinateur (ou si le téléphone refuse) : une fenêtre avec l'aperçu que verront les amis, le lien à copier (bouton rouge, l'action de la fenêtre) et un code à scanner (bibliothèque `uqr`, dessiné par notre serveur).

## Adresse du site dans les balises
Les balises d'aperçu demandent une adresse complète. Elle est lue dans `ORIGINE_SITE` au moment où la page est construite ; la construction de l'image Docker n'a pas ce réglage, donc les balises pointent vers `https://lacommandeduminax.com` (la préproduction montre les images de la production). La carte et l'icône Inviter, elles, lisent l'adresse au lancement : en préproduction, elles partagent l'adresse de la préproduction.

## Une messagerie qui garde l'ancienne image
WhatsApp garde un moment l'aperçu d'une adresse déjà collée. Changer le fichier `opengraph-image.tsx` d'une page change l'adresse de son image ; pour l'adresse de la page, coller `/jungles?2026` au lieu de `/jungles` : même page, aperçu lu à neuf.
