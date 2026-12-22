# 19/12 02h00 · Claude · La lucarne construite sur le site

Fait : le foot à grosses têtes validé par le PO (« Oui, tel quel ») est sur le site, page `/jeux/lucarne`, plein écran, sans compte.
- Solo : tournoi de 8 matchs (progrès sur l'appareil), match rapide, pause, fin ; classement du meilleur tournoi pour les comptes (table `score_lucarne`, migration 0020) ; chaque match noté dans l'historique.
- Duel en direct par les salons (`src/server/salons/lucarne/`) : le serveur fait tourner le match avec les mêmes règles que le solo (`src/lib/lucarne/regles.ts`) et envoie 30 images par seconde ; l'écran dessine entre deux images avec 70 ms de retard et n'envoie que ses touches (appuis comptés, un appui très court n'est pas perdu). Abandon si on quitte ou si on ne revient pas en 15 s.
- Musique `lucarne` portée dans `musique.ts` (clavier cuivre, basse slap, claps, tambour). Carte « La lucarne » dans Jeux.
- Les figurines 3D : 2 chargées d'abord, les autres 4 s plus tard ou dès qu'on les choisit (page rapide en 4G lente).
- Vérifié à 390x664 (téléphone) et 1280x720, duel essayé à deux navigateurs.

Fichiers : `src/lib/lucarne/`, `src/components/lucarne/`, `src/styles/lucarne.css`, `src/server/lucarne/`, `src/server/salons/lucarne/`, `src/app/api/lucarne/`, `src/app/(plein-ecran)/jeux/lucarne/`, `src/app/(site)/jouer/[code]/page.tsx`, `db/schema/lucarne.ts`, `db/migrations/0020_lucarne.sql`, `src/components/son/`, `src/components/jeux/`, tests (`tests/unitaires/lucarne.test.ts`, `tests/unitaires/back/lucarne.test.ts`, `tests/navigateur/lucarne.spec.ts`), délai du test de vitesse des pages publiques porté à 150 s (une page de plus).

Pour reprendre : essayer le duel entre deux téléphones en préproduction (ressenti du retard). Le test navigateur « un match rapide va jusqu'au bout » dure environ 1 min 30.
