# Tierlist : voir d'abord celle de son ami

- Fait : une étape « voir » dans `Jeu.tsx` (écran `Voir.tsx`), choisie par le serveur (`dAbord` dans `PageTierlistDTO`, règle `aVoirDAbord`).
- L'adresse : `?de=<compte>` ouvre sur ce classement ; sans compte, `?p=<code>` le porte. Une fois la tierlist finie, l'adresse de la page devient celle du lien.
- `?jouer=1` (après une création) ne compte plus dès qu'un ami a un classement à montrer.
- Tests : `tierlist.spec.ts`, `ux-tierlist.spec.ts`, `tests/unitaires/back/tierlist.test.ts`, `tierlist-discord.test.ts`.
- À savoir : aucune migration. Un code `?p=` d'une autre longueur que les cartes est ignoré ; une carte remplacée par une autre à nombre égal le fausse, comme pour l'image partagée.
- Reste : « Réagir », à trancher par le PO.
