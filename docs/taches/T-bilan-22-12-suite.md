---
responsable: claude (dev-front)
statut: terminé
dépend de: T-bilan-22-12-defauts
branche: claude/project-thread-ex76tp
---
# La suite du bilan du 22/12 : textes, boutons et détails

Décision : `docs/decisions/validees/2026-12-22-suite-du-bilan.md`. Hors de cette tâche : les fils d'univers (La balance, La file, Le nain, la Tierlist), « reconnaître les joueurs », les questions des Jungles, la cérémonie.

## Lot 1, textes et boutons mal compris (fait)
- Connexion : le bouton dit ce que l'appareil demande (« Entrer avec Face ID »), un seul nom partout (« Se connecter »), « Déjà pris » pendant qu'on écrit son pseudo, un bouton de retour quand le lien de mot de passe est incomplet.
- Salons : le même écran quand il n'y a plus rien au bout du code (`SalonFerme.tsx`), avec la raison ; « En attente de … » au lieu de « … lance » ; « Comment jouer » partout.
- Le contrat : pastille rouge sur Jeux quand on attend une réponse ou un vote, « Rendre le contrat » une fois, de vrais boutons de vote avec le compte à part, une phrase quand la pile est vide.
- Gagnants : ouvre sur les trophées, un seul gros bouton.
- Profil : la roue des réglages en haut de toutes les pages au téléphone, les figurines dès l'ouverture de « Ma tenue », « Trop courtes » quand un jeu a un record mais aucune partie comptée.
- Jeux : « Record » seulement s'il est battu, « la barre vide » sous 20 kg, la même phrase quand un score n'est pas gardé.
- Une page en français quand quelque chose casse (`error.tsx`, `global-error.tsx`).

## Lot 2, beauté, petits défauts des jeux, sons et confort (fait)
- Accueil : une vraie disposition pour la tablette couchée (affiche à gauche, ticket et jeux à droite), étapes lisibles au téléphone (12 px), pastille de niveau qui ne cache plus le visage.
- The Jungles : « Cérémonie » dans la carte au téléphone ; un visiteur voit une carte basse avec le roi en grand.
- Gagnants : la coupe du menu et un grand nom pour le premier, une petite fanfare à l'arrivée. Récap : la carte voisine s'efface au lieu d'être coupée.
- Bazar : confettis, saut de la figurine et son de caisse à l'achat ; compagnons et auras en deux rayons ; le solde une seule fois. Souvenirs : le récap 2025.
- Partout : la même taille de titre de page (`.titre-page`), neige plus discrète en sombre, « tierlist » et les apostrophes écrites d'une seule façon.
- La lucarne : invitation à tourner le téléphone, boutons sur une ligne une fois couché (le but de droite se voit), choix de la figurine avec un retour et un bouton visible couché, jauges à leur place. La course du rat : le couloir du milieu est libre 5 s et le contrôleur recule plus tôt. Les neuf vies : titre et retour séparés couché, « Les plus hautes montées » en bouton. Dernier étage : la police du jeu sur son affiche.
- Sons : `niveau`, `caisse`, `gagnants` (`src/components/son/effets.ts`).
- Confort : étapes de l'atelier plus larges, « Au hasard » et « Monuments » ne touchent plus le bord.

## Reste ouvert
- Les 49 questions communes à Dernier étage et au Nain : à voir avec le fil du Nain (contenu).
- Les grands vides sur ordinateur (Classements, Les éditions, Toutes les tierlists, Écrire un contrat) : fil « Adapter le site à toutes les tailles d'écran ».
- Le bonnet de Noël absent des figurines en pied : il faudrait calculer leurs images de saison.
- Le passage du jeu à la page du site dans Le contrat ; les démos écrites en petit au téléphone.
