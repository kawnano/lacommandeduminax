# Les secrets du site

Exploration de l'équipe 10 (23/12). Rien n'est branché sur le site.

- `idees.json` : 61 idées en 12 familles (geste, effet), dont 35 lignes à essayer dans la maquette.
- `index.html` et `application.html` : la maquette (cadre ordinateur ou téléphone, clair ou sombre, heure choisie, liste des secrets).
- `src/` : le code des secrets, un fichier par endroit (`loge` = profil, `accueil`, `jeux`, `bazar`, `dessous` = le sous-sol, `dates`, `bouc`, `rideau`). `quand.ts` décide de ce qui part tout seul : une fois par jour au plus. `maquette.ts` relie chaque geste à son secret.
- `tests/` : les tests de `quand.ts` (`npx vitest run --config docs/explorations/2026-12-23/secrets/tests/vitest.config.mts`).
- `BRANCHEMENT.md` : où brancher les six premiers secrets sur le site, et ce qu'ils coûtent en vitesse.
- `images/` : les décors et objets, calculés par `atelier/` (Blender). `REPERES.md` donne les positions utiles.
- `pages/` et `site.css` : les vraies pages du site, capturées avec des données simulées (`capturer.mjs`).

## Voir la maquette

`python3 construire.py /tmp/secrets`, puis servir ce dossier. Sans carte graphique, ouvrir `application.html?visages`.

## Les règles suivies

- Un secret ne part jamais d'un appui utile : appui long, geste répété, attente, ou endroit sans fonction.
- Un seul à la fois. Échap ou un changement de page le coupe, et la page revient exactement comme avant.
- Rien ne se charge avant le geste. Aucun gain de Minax ni d'XP.
- Avec « mouvements réduits », pas de tremblement ni de clignotement, et rien ne part tout seul. Pour tout le monde, jamais plus de trois éclairs par seconde.

## Pour l'intégrer

Le moteur est celui du bouton inutile (`src/components/bouton-inutile/scene.ts`). `src/scene.ts` y ajoute les compagnons en 3D, la teinte et l'arrêt propre : ces ajouts sont à reverser dans l'original, sans copie. Les compagnons en 3D viennent de l'équipe des loges.
