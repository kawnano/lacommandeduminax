---
responsable: claude (dev-front)
statut: fusionnée, avis du PO attendu
dépend de: docs/taches/T-accueil-jeux.md, docs/taches/T-tenues-figurines.md
branche: claude/project-thread-35pr6a
---
# Des démos nettes, avec les figurines actuelles

Le PO, 22/12 : « certaines vidéos d'explications sont un peu flou ou utilisent des modèles anciens il faut corriger tout cela ».

## Le constat, jeu par jeu (téléphone et ordinateur)
| Jeu | Avant | Fait |
|---|---|---|
| Le nain et les 5 questions | dessin à plat, têtes floues | la vraie mine en 3D joue un duel de cinq questions |
| Dernier étage | boutons et têtes minuscules | cinq figurines en 3D dans la cabine, qui lèvent leur lettre |
| Le contrat | collage à plat | le Parrain à son bureau et le Gobelin, en 3D |
| Tierlist | ardoise à plat, têtes floues | la vraie ardoise en volume se remplit toute seule |
| Plus ou moins | Gorille un peu flou sur ordinateur | image deux fois plus fine |
| La balance, La file | déjà en 3D | têtes nettes quand l'appareil n'a pas de 3D |
| Bal masqué, Poids lourd, Neuf vies, Lucarne, Course du rat | le vrai jeu joue la démo, modèles à jour | petites têtes nettes ; course du rat : dessins de la fiche nets, Contrôleur de face |
| Fiches « Comment jouer » | têtes de 128 px agrandies | têtes nettes |

## Règles
- Une démo montre le vrai jeu ou les vraies figurines 3D (`DemoScene`), avec une version à plat pour les appareils sans 3D.
- Un portrait se pose avec `portraitNet(id, 128 | 256)`, jamais avec une seule image de 128 px.
- Captures : `?nain3d`, `?etage3d`, `?contrat3d`, `?tierlist3d`, `?balance3d`, `?file3d` forcent la 3D sans carte graphique.
