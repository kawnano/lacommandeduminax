# Expressions : le visage est maintenant modelé dans la figurine

Le PO a refusé la première version : « les expressions sont horribles surtout le sourire, ça se voit que ce n'est pas la figurine modélisée ». Le visage était dessiné par-dessus le modèle.

Fait :
- `docs/design/expressions/nus.mjs` recalcule les 18 figurines (et leur version de Noël) depuis leurs sculptures, sans yeux, sourcils, bouche ni dents : `public/bande/visages/`.
- `src/components/figurines/visage3d.ts` réécrit : la peau se plie, la bouche s'ouvre dedans, les traits sont de vrais volumes du même maillage. Plus aucun dessin à part dans la carte graphique.
- `tetes3d.ts` : une case du format des `.corps`, jusqu'ici vide, efface la peau à l'intérieur de la bouche. Sans visage, rien ne change.

À savoir pour reprendre :
- Rien n'est branché dans le site.
- Garder des lèvres fines : épaisses, elles font caricature.
- Pas mesuré sur un vrai téléphone. Une expression demande environ 6 ms de calcul par image sur le serveur, 0,3 ms au repos.
- Mode d'emploi : `docs/design/expressions/LISEZMOI.md`. Tâche : `T-expressions-figurines`.
