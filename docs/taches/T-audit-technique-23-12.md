# T-audit-technique-23-12 · Performances, fiabilité et qualité technique

- **Responsable** : Claude (audit technique du 23/12)
- **Statut** : fini, fusionné le 23/12 (PR 210, 212, puis 214 avec les corrections des écrans)
- **Branche réunie** : `claude/technique-ensemble`

## Les PR
| PR | Sujet |
|---|---|
| 201 | Serveur et base de données |
| 204 | Protections (à la suite de la 201) |
| 203 | Mémoire et reprise de la 3D |
| 202 | Salons et reconnexions |
| 209 | Images et polices gardées |

Les PR 202, 203 et 209 touchent des fichiers communs, et la 202 touche ceux de la PR 197 (écrans des salons). La branche réunie contient les six, déjà accordées : la fusionner seule évite de refaire ce travail.

## Règles qui en sortent
- Un salon suit son flux avec `useFlux` et montre `<Coupure />` (`src/components/jeux/connexion.tsx`) ; côté serveur, `ouvrirFlux` (`src/server/salons/flux.ts`).
- Une scène 3D quittée rend sa toile avec `rendreToile` (`src/components/jeux/toile-rendue.ts`). Rendre une toile déclenche `webglcontextlost` : ne pas le prendre pour une panne.
- Une image dessinée par le serveur passe par la file de `src/server/dessin.ts`.
- Une image ou un modèle de `public/` écrit dans un composant passe par `imageSite()` (`src/lib/images.ts`), ou `imageBande()` pour `/bande/`.

## Reste à faire
- Dessiner les images dans un fil séparé du serveur.
- Construire les façades 3D par petits morceaux, et préparer les programmes de la carte graphique sans bloquer (la première scène fige un téléphone moyen environ 0,7 s).
- Une panne de l'écran d'un salon n'offre pas de bouton pour sortir.
- Les salons ouverts se perdent à chaque mise à jour du site.
