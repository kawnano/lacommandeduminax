# Les figurines de l'atelier ont aussi leurs expressions

- Fait : `src/components/atelier/visage.ts` sculpte les 41 expressions dans la figurine de l'atelier (vraie bouche creusée, dents, langue, paupières, larmes), à partir des mêmes réglages que les autres (`src/lib/expressions.ts`). `FigurinePerso.tsx` réagit comme les autres figurines du profil : une tête à chaque toucher, le regard suit le doigt, elle cligne des yeux, bâille, a le tournis.
- Le moteur des tuiles et du portrait enregistré est inchangé : c'est un second programme (`vivant`).
- Vitesse : tant que la figurine ne tourne pas, seul le visage est redessiné (la moitié du coût d'une image entière) ; sur un appareil lent, moins souvent (`rythme3d`). Mesuré sans carte graphique seulement, à sentir sur un vrai téléphone.
- Regardé de près avec moustache, barbe courte et longue, lunettes, cils, lèvres, sourcils fins, toutes les peaux, de face et de côté.
- Pour reprendre : la bouche est un contour de 28 points calculé par `contour` ; tout le reste de la bouche (lèvres, creux, barbe) s'en déduit.
