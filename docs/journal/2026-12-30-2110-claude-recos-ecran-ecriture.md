# 30/12, soir · Claude (dev-front) · Recos : l'écran où on écrit sur un film

**Fait** : essayé en préproduction (Version 239), l'écran d'une œuvre trouvée dans le catalogue collait aux bords, et l'affiche portait un cadre jaune. Le cadre venait de la classe `.affiche` de l'accueil, chargée partout : la forme s'appelle maintenant `poster`. Les deux défauts dataient d'avant les avis longs.

**Fichiers** : `src/styles/recos.css`, `src/components/recos/morceaux.tsx`.

**À savoir** : les tests coupent les catalogues, cet écran n'est donc vu qu'en préproduction.
