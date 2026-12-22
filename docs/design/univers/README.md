# Un univers pour le Nain et la Tierlist (22/12/2026)

**Construits sur le site le 22/12**, après l'accord du PO sur la quatrième maquette (`docs/decisions/validees/2026-12-22-univers-construits.md`). Les règles des deux jeux ne changent pas. Les maquettes restent ici pour mémoire ; ce qui suit les décrit, et la fin dit ce que le site a de plus.

| Jeu | Univers | Maquette jouable |
|---|---|---|
| Le nain et les 5 questions | La mine | https://claude.ai/artifact/2TNjfwM7Mkx86z7gTEJzsg |
| Tierlist | L'ardoise du site, en volume | https://claude.ai/artifact/R5yGbLhi1y275Ap3f6iGgU |

**Quatrième version.** v1 trop chargée, v2 « pas mal mais on peut mieux faire », v3 « un peu mieux » pour la Tierlist en global et « un tout petit peu plus » pour le fond de la mine (`docs/decisions/validees/2026-12-22-univers-sobres.md` et `2026-12-22-univers-v3.md`). Règle : un thème, peu d'objets, chacun s'explique tout seul ; la question ou le classement se lit d'abord.

## La mine du Nain
- Une galerie vue en coupe : en haut le tunnel (étais, lanternes), où les deux joueurs et le Nain se tiennent en entier, pioche en main ; dessous la roche, avec la question en grand et quatre dalles encastrées. Au fond du tunnel, la paroi taillée à la pioche, quelques gemmes prises dedans, et un couloir étayé qui s'enfonce derrière le Nain. La roche de devant est à peine veinée : le texte passe avant.
- Le temps est une mèche qui brûle jusqu'au bâton de dynamite, avec les secondes à côté.
- Répondre : la dalle s'enfonce, cernée de jaune, et ton joueur donne un coup de pioche à ses pieds. Rien ne se pose sur la dalle. À la fin, la bonne dalle éclate et montre sa gemme, les autres s'éteignent. Une erreur : un caillou sur la tête.
- Entre deux questions, tout le monde marche jusqu'à la galerie suivante, d'une autre couleur. Plus de wagonnets, plus de descente.
- Règles du site : 5 questions, 15 secondes, de 1 000 à 500 points, la dernière compte double. L'adversaire est joué par l'ordinateur.

## La Tierlist
- Les couleurs du site : mur clair, ardoise sombre au cadre de bois, lignes S A B C D, rouge pour agir, Bungee pour les titres. L'habillage vient du volume : cadre d'onglet au bois veiné, tablette avec craies et éponge, jour d'une fenêtre sur le mur, têtes en 3D.
- Un seul tableau du début à la fin. À l'accueil, l'ardoise est nue et porte le menu ; « Classer » y pose les cinq plaques de couleur, une par une.
- Chaque ligne a sa plaque et sa teinte ; elle s'allume de sa couleur quand on y pose une carte.
- La carte en main est en grand, la tête entière. Les suivantes attendent sur le haut du cadre (cachées « À l'aveugle »), avec le Contrôleur qui commente. La tête qu'on pose réagit à sa note. « Annuler » passe l'éponge.
- À la fin, les lignes s'allument de D à S, les têtes sautent, et S a ses confettis.
- « Comparer » : les neuf têtes sur le cadre ; on en tape une, elle passe devant et le tableau affiche son classement, avec ta note en pastille là où vous n'êtes pas d'accord.
- « Partager » : l'image du tableau, avec le sujet en titre.
- Deux sujets dans la maquette, un avec les membres et un avec des mots. Les classements des autres sont inventés.

## Sur le site
| | Tierlist | La mine du Nain |
|---|---|---|
| Écrans | `src/components/tierlist/` | `src/components/nain/` |
| Scène en volume | `salle/` (`useSalle.ts` lit la page, `scene.ts`, `decor.ts`) | `mine/` (`useMine.ts`, `scene.ts`, `galerie.ts`, `roche.ts`) |
| Sons | `sons.ts` | `sons.ts` |
| Feuille | `src/styles/tierlist-jeu.css` | `src/styles/nain.css` |

- Le moteur commun est `src/components/jeux/de-face/`. La page dessine tout à plat ; quand la scène est prête (`data-troisd`), elle prend le relais aux mêmes places. Sans carte graphique, le jeu se joue à plat. `?tierlist3d` et `?nain3d` forcent la 3D (captures).
- Têtes entières : des modèles de tête seule, plus de coupure au cou.
- Grand écran : la Tierlist montre la salle de classe (parquet, pupitre, pendule à l'heure, fenêtre, le Contrôleur debout) ; la mine s'élargit et montre ses filons.
- Téléphone couché : dans la mine, les quatre dalles passent sur une ligne ; dans la Tierlist, la carte est à gauche et l'ardoise à droite. Rien ne défile.
- Tierlist : « Modifier les cartes » reste en haut à chaque étape, pour ajouter des éléments. Le Contrôleur est l'hôte de toutes les tierlists.
- La mine : du salon à la fin, chaque joueur a sa couleur (nom et manche de la pioche). Bruitages : bois, pierre et marimba, courts, de 5 à 14 dB sous les effets qu'ils remplacent, sans bruit continu pour la mèche.

## À confirmer par le PO
1. Les nouveaux bruitages de la mine.
2. Le Contrôleur comme hôte de la Tierlist.

## Comment les maquettes sont faites
- `commun/` : `moteur.js` (3D sans bibliothèque, repris des Neuf vies ; la caméra décalée fait tomber les vrais boutons de la page pile sur les objets 3D), `ui.js` (horloge, sons fabriqués, feuilles), `ui.css`, `visages.mjs`.
- `mine/`, `classe/` : la page, la scène (`scene.js`) et la partie (`jeu.js`).
- Assembler : `node docs/design/univers/construire.mjs [dossier]`, puis ouvrir `<dossier>/mine/index.html` et `<dossier>/classe/index.html`. Avec `?test`, le temps n'avance que par `__mine.avance(ms)` ou `__classe.avance(ms)`.
- Les visages viennent de la PR 124 (expressions), sans aucune expression à langue tirée.
- Polices : Grenze Gotisch (`mine/polices/`) et Bungee (`classe/polices/`), licence SIL Open Font 1.1, servies par nous.

## Vérifié sur les maquettes
390 × 664, 390 × 844, 360 × 600, 1280 × 720 et 1440 × 900 : rien ne déborde, on ne fait jamais défiler. Tierlist : taper, glisser, reprendre une carte, annuler, passer, corriger après la fin, comparer, aveugle, clavier. Mouvements réduits : essayé sur les deux.
**Pas vérifié**, sur le site non plus : la fluidité et le son sur un vrai téléphone (pas de carte graphique ni de haut-parleur dans le cloud). La Tierlist dessine environ 340 000 triangles, 620 000 quand on compare (les neuf têtes deux fois) dans la maquette ; l'image s'allège seule si l'appareil peine.
