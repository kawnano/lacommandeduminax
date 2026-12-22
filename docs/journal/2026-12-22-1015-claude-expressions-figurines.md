# Des expressions pour toutes les figurines : le moteur et la page à essayer

Fait : les 18 figurines 3D (tenue normale et de Noël) jouent 41 expressions en direct, clignent des yeux, regardent, parlent. Les modèles `public/bande/` ne changent pas : le visage est retiré au chargement et redessiné par la carte graphique. Test unitaire sur chaque modèle.

À savoir pour reprendre :
- Rien n'est branché dans le site : sans les nouveaux paramètres, `tetes3d.ts` se comporte comme avant.
- Vérifié sur images rendues en session cloud (sans carte graphique), de face, de côté et pendant les passages. Pas mesuré sur un vrai téléphone.
- `figurines3d.ts` et la course du rat appartiennent à d'autres fils : s'accorder avant d'y brancher les visages.
- Mode d'emploi : `docs/design/expressions/LISEZMOI.md`. Tâche : `T-expressions-figurines`.
