# L'avatar : une figurine, jamais une photo

Décision du PO du 17/12 (`docs/decisions/validees/2026-12-17-avatar-figurine.md`).

## Aujourd'hui
- Chaque compte a une figurine qu'il choisit lui-même, à l'inscription puis dans son profil (`compte.figurine` : id de `bande.json`, une figurine spéciale, une figurine perso, ou `base`, la figurine neutre). Plusieurs comptes peuvent avoir la même (le PO, 17/12). Pour un compte qui n'a jamais choisi, elle est devinée d'après le pseudo (rôle ou prénom de `BANDE_PRENOMS`), sinon c'est `base`. Règle unique : `figurineDuCompte` dans `src/lib/figurines.ts`.
- Le contrat : `MembreDTO.figurine` (`src/lib/types.ts`). Les écrans ne reçoivent jamais d'adresse d'image pour une personne : ils la demandent à `portraitFigurine` / `imageFigurine`, toujours le même portrait standard (`public/bande/portraits/<id>-128|256|512.webp`, fait par `docs/design/comptoir/figurines/portraits.mjs`).
- Affichage : `Avatar` (rond, la tête peut dépasser par le haut) et `PortraitFigurine` (en grand, sur son disque), `src/components/ui/Avatar.tsx`. Le serveur lit les colonnes avec `colonnesFigurine` / `avecFigurine` (`src/server/figurine.ts`).
- Choisir : `choisirFigurine` (action du compte connecté), grille `ChoixFigurine` à l'inscription (enregistrée juste après la création du compte) et dans la feuille « Ta figurine » du profil.
- Anciennes photos de profil : `compte.photo_id` n'est plus lu ; il est vidé quand le compte choisit une figurine. Les fichiers ne sont pas effacés.

## L'atelier : créer et modifier sa figurine (18/12, PR 67)
Maquette choisie par le PO (pas à pas, `docs/design/atelier/`, `docs/decisions/validees/2026-12-18-atelier-figurine.md`).
- **Rendu en direct** : la figurine est dessinée par la carte graphique du téléphone à chaque choix (raymarching du modèle `modele.glsl`, réglages en uniforms), `src/components/atelier/moteur.ts`. Rien n'est calculé à l'avance : c'est instantané, là où une figurine de la bande se calcule en minutes.
- **Les choix** : listes fermées de `src/lib/atelier.ts` (formes et pots de couleur), validées par `schemaApparence` (strict). Empreinte FNV-1a de 8 caractères = version.
- **Enregistrer** : le navigateur dessine aussi le portrait (même méthode que `portraits.mjs` : tête seule, de trois quarts, carré de 78 %, 512 px, fond transparent) et l'envoie avec l'apparence (`enregistrerFigurine`, `src/server/actions/comptes.ts`). Le serveur vérifie le portrait (PNG 512², coins transparents, 1,5 Mo au plus), le réduit en WebP 512/256/128 et range tout dans la table `figurine_perso` (migration 0019), puis le compte la porte : `compte.figurine = perso.<compte>.<version>`.
- **Partout** : `portraitFigurine` renvoie pour cet id `/api/figurines/<compte>/<version>-<taille>.webp` (public, gardé un an car l'adresse change avec la version). Avatars, Tierlist, course du rat, cartes à télécharger suivent sans changement d'écran. Là où il faut une image en pied de la bande (animateur, podium, danse), c'est la figurine de base (`figurineDeLaBande`). Dans la vitrine du profil, la figurine perso est dessinée en 3D par le même moteur (`FigurinePerso.tsx`).
- **Profil** : bouton « Créer ma figurine » / « Modifier ma figurine » dans la vitrine, page `/profil/figurine`. La figurine perso est aussi dans la rangée « Changer de figurine ».
- Sans 3D sur l'appareil, l'atelier le dit et renvoie au profil.

## Les figurines spéciales (19/12)
Le PO veut des figurines féminines toutes faites, à prendre comme celles des membres. Ce sont des personnages hors des membres, appelés seulement par leur surnom (jamais un prénom).
- **Liste** : `SPECIALES` dans `src/lib/bande.ts` (aujourd'hui `fee`, « L'IA » (le PO, 21/12 : « on devra appeler l'IA »), la petite IA du Randonneur, aussi à gagner dans La lucarne), surnom dans `SURNOMS`. `A_CHOISIR` (`src/lib/figurines.ts`) = base, membres, spéciales : c'est la liste des écrans de choix (inscription `SceneFigurine` et `ChoixFigurine`, vitrine du profil, salons sans compte). `estFigurine` et `figurineActuelle` les acceptent, donc `choisirFigurine`, `figurineDuCompte`, la Tierlist et les classements aussi.
- **Ce qu'elles ne sont pas** : des membres. `FIGURINES` (`bande.json`) reste la liste des membres : logo, Tierlist des membres, indices « un membre », animateurs, danse, podium. Là où il faut une image en pied d'un membre, une spéciale n'apparaît pas (comme une figurine perso, l'écran garde ses propres figurines).
- **Images** : les mêmes que pour un membre (portraits, corps 3D, entière, tour, têtes, versions de Noël), faites par les scripts de `docs/design/comptoir/figurines/` (voir son LISEZMOI, « Les figurines spéciales »). Un test vérifie qu'elles existent toutes.
