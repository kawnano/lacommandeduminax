---
responsable: claude (dev-front)
statut: en relecture (fusion après le lancement de la version 231)
dépend de: T-tierlist
branche: claude/project-thread-49ox1e
---
# Tierlist : voir d'abord celle de son ami, puis réagir

Fichiers : `src/lib/tierlist.ts`, `src/server/tierlist/`, `src/components/tierlist/Jeu.tsx`, `Voir.tsx`, `Partage.tsx`, `src/app/(site)/tierlist/`, `src/styles/tierlist-jeu.css`, tests Tierlist. Réagir : `Reagir.tsx`, `useEchanges.ts`, `src/server/tierlist/reactions.ts`, `db/schema/tierlist.ts` (migration 0036), `src/styles/tierlist-reagir.css`.

Fini quand : par le lien, Discord, la liste et les statistiques, la tierlist d'un ami s'ouvre sur son classement ; la faire, la reprendre ou comparer vient ensuite ; tout tient sans défiler de 320 px à l'ordinateur. Avec un compte, on y met un cœur, une tomate ou un mot, et l'ami les retrouve sur la sienne. Décisions : `docs/decisions/validees/2026-12-26-tierlist-voir-dabord.md` et `2026-12-26-tierlist-reagir.md`.
