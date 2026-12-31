# 31/12, 14 h · Claude (dev-back et dev-front) · Recos : les bandes-annonces

**Fait** : un clap sur l'affiche et « Bande-annonce » à côté de « Regarder », pour les films, séries, animés et jeux. La vidéo se lit sur le site (lecteur YouTube sans cookie, chargé au toucher).

**D'où elle vient** : TMDB (films, séries), AniList (animés), sinon une recherche YouTube, une seule fois par œuvre. YouTube dit ensuite si elle peut se lire chez nous. Sans résultat, on revient voir 15 jours plus tard.

**Fichiers** : `src/server/recos/annonces.ts`, `src/server/catalogue/` (sources et quota), `src/components/recos/Annonce.tsx`, `src/styles/recos.css`, `db/migrations/0039_recos_annonce.sql` (trois colonnes ajoutées à `oeuvre`), `docs/design/recos/clap.py`.

**À savoir** : le quota YouTube se compte maintenant en unités (une recherche 100, une lecture 1). Les recos déjà publiées se complètent par six à chaque lecture du fil. Les vidéos de Steam ne servent pas : leur format ne se lit pas partout.
