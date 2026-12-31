---
responsable: claude (dev-front et dev-back)
statut: fini
dépend de:
branche: claude/project-thread-d25lx1
pr: 219
---
# Recos : se conseiller des choses entre nous
Fichiers : `docs/design/recos/` (la maquette V17 est la spécification), `src/app/(site)/recos/`, `src/app/(site)/confidentialite/`, `src/app/api/recos/`, `src/components/recos/`, `src/server/recos/`, `src/lib/recos.ts`, `db/schema/recos.ts`, `public/recos/`
Fini quand : la page est en préproduction, comme la maquette, et le PO l'a vue.

Fait le 24/12 : la page, l'ajout (œuvres, restos, bons plans, playlists), les réactions et les mots, la liste et le dé, « en ce moment », Regarder et Écouter, l'import YouTube Music, la tomate reçue à la visite suivante, la page « Tes données ».

Fait l'après-midi : réglages Google et adresse de contact en préproduction, premier vrai import réussi (une playlist privée créée chez le PO). Deux défauts trouvés et corrigés : voir le journal du 24/12 à 17 h.

Fait le 30/12 : un avis plus long, avec « les plus » et « les moins » (`docs/decisions/validees/2026-12-30-recos-avis-plus-longs.md`).

Fait le 31/12 : la bande-annonce des films, séries, animés et jeux, lue sur le site (PR 243, `docs/decisions/validees/2026-12-31-recos-bandes-annonces.md`).
Et « Jouer · Steam » sur les jeux (`docs/decisions/validees/2026-12-31-recos-steam.md`).

Reste :
- en production depuis la Version 233, clés de l'import posées le 30/12 (`docs/livraison/2026-12-26-recos-et-jeux.md`) ; un premier import sur le vrai site, par le PO ;
- un essai sur un vrai téléphone ;
- plus tard : adresses proposées, import dans Spotify et Apple Music.
