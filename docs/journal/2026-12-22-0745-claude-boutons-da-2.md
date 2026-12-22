# 22/12, 7 h 45 · Claude (designer, dev-front) · Boutons dans la DA, deuxième passage

Le PO (22/12) : « il y a encore quelques boutons qui n'ont pas la bonne DA, par exemple le paramétrage in-game, l'invitation ; il faut que tous les boutons soient dans la DA ». PR #107, tâche `T-da-boutons-partout`.

## Fait
- Relevé de l'allure de chaque élément cliquable sur 23 pages (forme, fond, police, graisse), à 390 et 1280 px, avec et sans compte, plus les feuilles de réglages en jeu et l'invitation.
- Inviter : illustration en relief `public/menu/inviter.webp` (tête de la figurine de base, pastille rouge « + »), au lieu de l'icône au trait posée à côté de la roue des réglages en relief. `src/components/partage/BoutonInviter.tsx`.
- Fermer une feuille : même rond plein partout (`composants.css`, `.feuille>header>.rond:last-child`).
- La lucarne (`lucarne.css`, accord du fil du foot) : boutons en pilules, graisse du site, « Changer » en pilule discrète, rond du bas rond.
- Atelier : « Retour » désactivé n'a plus l'air d'un simple texte (`atelier.css`).
- README du comptoir : `.bouton.sombre`, le Fermer commun, la règle des icônes et des matières de jeu.

## Pour reprendre
La branche de la PR 53 (`claude/project-thread-sab17o`) est fusionnée : ce passage est sur `claude/boutons-da-179792114531376`. Les boutons maison des jeux restants (choix, jokers, membres) sont des cases, conformes à la règle.
