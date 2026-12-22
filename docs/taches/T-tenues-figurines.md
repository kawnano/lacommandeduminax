---
responsable: claude (designer)
statut: en cours (18 tenues redessinées, validées par le PO le 22/12, remplacées partout le 22/12, fusion attendue)
dépend de: rien
branche: claude/project-thread-ylq3o3
pr: 124
---
# Refaire les tenues des figurines

Le PO, 22/12 : « certaines tenues sont horribles, notamment le gorille, le roi du mercato, le troll et la livreuse, mais je veux une passe complète pour que ce soit bien mieux que ça ».

Fichiers : `docs/design/comptoir/figurines/`, puis `public/bande/`. Méthode : « Les tenues » dans `docs/design/comptoir/figurines/LISEZMOI.md`.

Le PO, 22/12 à 12 h 14 : « on est d'accord que c'est ces modèles qui vont être utilisés PARTOUT, mais VRAIMENT PARTOUT ? Sinon la modélisation est presque parfaite. » Deux retouches demandées et faites : le cou de l'Arbitre, la texture de l'Ours (peluche lisse).

## Tous les endroits où une figurine apparaît
Une case se coche quand l'image ou le modèle vient de la nouvelle sculpture.

| Endroit | Fichiers | Outil |
|---|---|---|
| Accueil (figurine qui parle), profil, La lucarne, Le poids lourd | `public/bande/corps/`, Noël compris | `expressions/nus.mjs` puis `expressions/au-repos.mjs` |
| Logo qui tourne | `public/bande/*.tete` | `figurines/cuire.mjs` (têtes changées : Chat, Coureur, Gorille, Ours) |
| Avatars, Tierlist, classements, salons, cartes | `public/bande/portraits/` | `figurines/portraits.mjs` (têtes changées : les mêmes, plus la Livreuse et le Rat) |
| Inscription, Bazar, affiches des jeux, Jungles, progression, profil sans 3D | `public/bande/entiere/`, `tours/` | `figurines/images-site.mjs` |
| Animateur des Jungles, podiums de La balance et de La file | `public/bande/animateur/` | `figurines/images-site.mjs` |
| Vignettes et chargements | `public/bande/figurines/`, `tetes/`, `danse/` | `figurines/images-site.mjs` |
| Le nain et les 5 questions | `public/jeux/nain/` | `figurines/composer.mjs` |
| Aperçu des liens, carte Inviter | `src/server/apercu/images/`, `public/partage/potes.webp` | `figurines/composer.mjs` |
| Plus ou moins (trois poses, affiche) | `public/jeux/plus-ou-moins/` | `plus-ou-moins/maquette/modeles/rendre.mjs`, `figurines/composer.mjs` |
| La course du rat, en 3D et en images | `public/jeux/course-du-rat/` | `course-du-rat/figurines/cuire.mjs`, `poses.mjs` |
| Décor de Noël | `public/decor/noel/pere-noel.webp` | `decor-noel/decor.mjs` |
| Atelier (figurine à soi) | `src/components/atelier/moteur.ts` | baskets, tee-shirt, sweat et revers refaits |
| Les neuf vies (affiche et jeu) | `public/jeux/neuf-vies/ville.webp` | `neuf-vies/affiche.mjs` |

L'icône de l'onglet et l'icône Inviter montrent une tête seule qui n'a pas changé (Nain, figurine de base).

L'affiche du Bal masqué (PR 127) sera refaite par son fil, après la fusion de cette PR : le prévenir.

## Fini quand
Plus aucun écran du site ne montre une ancienne tenue.
