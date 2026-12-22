# Les expressions des figurines

Le PO, 22/12 : « que toutes les figurines aient des expressions faciales, toutes les expressions possibles, pour les interactions, tous les jeux et tout le site ».

Les 18 figurines jouent les mêmes 41 expressions, en direct, et on peut en inventer d'autres. Elles clignent des yeux, regardent quelque part, parlent, tremblent, rient. Au repos, elles gardent leur visage d'origine.

## Comment ça marche
La première version dessinait le visage par-dessus la figurine. Le PO l'a refusée le 22/12 : « ça se voit que ce n'est pas la figurine modélisée ». Le visage est maintenant modelé dedans.

1. **La même sculpture, sans son visage.** `nus.mjs` recalcule chaque figurine depuis son `.glsl` sans ses yeux, ses sourcils, sa bouche ni ses dents : la peau est entière dessous, et ses points sont serrés sur le visage. Résultat dans `public/bande/visages/`, avec et sans bonnet. `au-repos.mjs` en tire les modèles de `public/bande/corps/`, avec le visage neutre.
2. **La peau se plie.** Les joues montent, la mâchoire descend, le front suit les sourcils, une paupière fermée reste ronde.
3. **Les traits sont de vrais volumes** du même maillage : la bouche s'ouvre dans la peau, avec sa lèvre, ses dents et sa langue ; les paupières glissent sur l'œil. Même lumière et même matière que le reste. Au repos, la figurine est celle de la sculpture.

| Fichier | Rôle |
|---|---|
| `src/lib/expressions.ts` | Les expressions et ce qui les fait vivre (`creerJeu`). Sans navigateur : le serveur peut envoyer un nom d'expression. |
| `src/lib/visages.ts` | La place des yeux, des sourcils et de la bouche de chaque figurine, et ses particularités. |
| `src/components/figurines/visage3d.ts` | Le modelage : reçoit un modèle et une expression, rend les points. Des nombres seulement, donc utilisable par n'importe quel moteur. |
| `docs/design/expressions/nus-tetes.mjs` | Les têtes seules (`public/bande/visages/tetes/`), sans le corps ni la coupure au cou : Tierlist. |
| `docs/design/expressions/nus.mjs` | Le calcul des modèles sans visage (1 à 5 minutes par figurine, 20 à 30 pour le Nain et le Randonneur). |

## S'en servir
```ts
const scene = creerScene(toile, cadre, creerVisage3d);           // src/components/site/tetes3d.ts
const nain = await scene.charger("/bande/visages/nain.corps", signal, VISAGES.nain);
const jeu = creerJeu({ graine: 1, calme: mouvementsReduits });

jeu.jouer("victoire", t);                    // y reste
jeu.jouer("surpris", t, { duree: 800 });     // puis revient
jeu.jouer({ bouche: 0.1, joues: 1 }, t);     // une expression inventée sur place
jeu.parler(1500, t);
jeu.regarder(-1, 0.3);                       // de -1 à 1 : la balle, l'adversaire, le doigt

// à chaque image
scene.effacer(largeur, hauteur);
const traits = jeu.traits(VISAGES.nain, t);
const { ecrase, tourne } = jeu.secousse(t);
scene.dessiner(nain, angle + tourne, 1 + ecrase, traits);
```
Deux joueurs qui donnent la même `graine` et le même temps voient les mêmes clignements.

### Dans un jeu
Les quatre moteurs de jeu (`figurines3d.ts`, `figurines-perspective.ts`, `ville3d/moteur.ts`, `plein-jour/figurines.ts`) savent le faire, avec `src/components/figurines/visage-jeu.ts` :
```ts
const nain = await rendu.charger(adresseVisage("nain", habit), signal, preparerVisage("nain", calme));
rendu.dessiner({ modele: nain, ..., humeur: { nom: "rire", t } });   // t en millisecondes ; `parle: true` pendant une réplique
```
Le visage passe tout seul d'une humeur à l'autre, et se redessine moins souvent si l'appareil est lent. Sans carte graphique, le jeu charge la figurine au visage fixe, plus légère (`?visages` dans l'adresse les garde, pour une capture). Une fonction par jeu dit l'humeur d'après l'état du joueur (`humeur` dans `src/components/lucarne/scene.ts`).

### Les figurines créées dans l'atelier
`creerMoteur(toile, { vivant: true })` (`src/components/atelier/moteur.ts`) sculpte le visage dans la formule de la tête : `src/components/atelier/visage.ts`. `visageDe(reglages)` place les traits, `caler` garde la bouche sous le nez et la moustache, `moteur.visage(traits)` les envoie, `dessinerVisage` ne redessine que le visage. Sans `vivant`, le moteur est celui d'avant : les tuiles de l'atelier et le portrait enregistré ne changent pas. Exemple : `FigurinePerso.tsx`.

### Dans un autre moteur
`creerVisage3d(modele, VISAGES.nain)` rend un modèle au format des `.corps` et une fonction `modeler(traits)`. Elle met les points à jour et dit à partir duquel les renvoyer à la carte graphique (jusqu'à `mobiles`), ou -1 si rien n'a bougé. Il reste une ligne à ajouter au dessin : effacer les points dont la dernière case de `reste` est négative (l'intérieur de la bouche).

## Ajouter
- **Une expression** : une ligne dans `EXPRESSIONS`. Partir de zéro, ou recopier la plus proche.
- **Une figurine** : une entrée dans `VISAGES`, avec les nombres de `yeux`, `sourcils` et `sourire` de son `.glsl` ; ses pièces à retirer dans `TRAITS` de `nus.mjs`, puis `node nus.mjs <id>` et `NOEL=1 node nus.mjs <id>`. Le test `tests/unitaires/expressions.test.ts` échoue tant qu'un modèle n'a pas son visage.

## La page à essayer
`node docs/design/expressions/construire.mjs [sortie.html]` assemble `page.src.html`, le moteur du site et les modèles en un seul fichier (environ 2 Mo, pas gardé dans le dépôt).

## Pas encore fait
- La course du rat : on y voit les figurines de dos, elles gardent leur visage sculpté.
- La vitesse n'a pas été mesurée sur un vrai téléphone. Sur le serveur de calcul : 0,3 ms par image au repos, environ 6 ms pendant une expression.
