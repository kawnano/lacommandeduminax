# La balance au poste, et les deux univers allégés

- **La balance** se joue au poste de police, en 3D, avec le cadran et l'aiguille du jeu ; à plat sans 3D. Règles et salons inchangés. Fichiers : `src/components/balance/poste/`, `Poste.tsx`, `Salon.tsx`, `Cadran.tsx`, `src/styles/poste.css`.
- **Couleur et étiquette de chaque joueur** (règle commune) dans La balance : `src/server/salons/moteur.ts`, `src/lib/balance.ts`, les écrans et la scène.
- **Décor allégé** dans La file et La balance, à la demande du PO (« sobre mais habillé »).
- **Moteur commun** : `src/components/jeux/plein-jour/` accueille la toile, la troupe, les pièces et la démo, qui étaient dans La file.
- La PR 137 contient maintenant les deux jeux. Elle attend le oui du PO sur les images et le signal du chef de projet.
- Reste : la musique, l'essai sur un vrai téléphone.
