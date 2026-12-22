---
responsable: claude (dev-front)
statut: en cours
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

## Lot 2, beauté, petits défauts des jeux, sons et confort
À faire.
