# La course du rat avec de la hauteur (maquette, 22/12)

Proposition au PO, qui trouve la course « trop linéaire » et cite les toits de bus : la rue gagne un deuxième étage.

- **Les bus garés** se suivent en file dans un couloir, une rampe de chantier devant le premier. On monte par la rampe, on court sur les toits (toit à 1,8), on saute d'un bus à l'autre (trous de 3), on retombe dans la rue au bout. Un bus sans rampe est un mur : on passe à côté, ou on saute dessus avec les ressorts.
- **Les ressorts** (bonus, 10 s) : le saut monte à 2,85 au lieu de 1,27, assez pour monter sur un bus d'un bond.
- **Les billets sur les toits** valent double : la hauteur rapporte.
- La caméra monte avec le rat quand il est sur les toits.
- Le reste vient du jeu : rue 3D, obstacles au sol, rat articulé. Pas de contrôleur dans la maquette.

Fichiers : `maquette.ts` (le jeu, bus, rampe et ressorts compris), `page.html`, `construire.mjs` (rend `dist/`, non versionné, publié tel quel). `?auto` : le rat court tout seul (pour filmer).
