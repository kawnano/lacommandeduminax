# 31/12, 18 h 50 · Claude (designer, dev-front) · Recos : la petite télé

**Fait** : le clap des bandes-annonces devient une petite télé en 3D, sur l'affiche, à côté de « Bande-annonce » et quand YouTube refuse la lecture sur le site.

**Fichiers** : `src/components/recos/Annonce.tsx` (`Tele`), `Affiche.tsx`, `src/styles/recos.css`, `public/recos/ecran.webp`, `docs/design/recos/ecran.py`.

**À savoir** : l'écran est un trou dans l'image, sa place est dans `.tele>i` ; relancer `ecran.py` l'affiche. Au téléphone, `.r-visuel` ne coupe plus en bas (`clip-path`) pour laisser dépasser la télé, et passe au-dessus des réactions.
