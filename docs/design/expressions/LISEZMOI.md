# Les expressions des figurines

Le PO, 22/12 : « que toutes les figurines aient des expressions faciales, toutes les expressions possibles, pour les interactions, tous les jeux et tout le site ».

Les 18 figurines jouent les mêmes 41 expressions, en direct, et on peut en inventer d'autres. Elles clignent des yeux, regardent quelque part, parlent, tremblent, rient. Au repos, elles gardent leur visage d'origine.

## Comment ça marche
Les modèles (`public/bande/corps/`) ne changent pas. Au chargement, on retire du modèle ses yeux, ses sourcils et sa bouche, on remet de la peau à leur place, puis le visage est sculpté par la carte graphique à chaque image, avec la même matière et la même lumière. Les versions de Noël marchent sans rien ajouter.

| Fichier | Rôle |
|---|---|
| `src/lib/expressions.ts` | Les expressions et ce qui les fait vivre (`creerJeu`). Sans navigateur : le serveur peut envoyer un nom d'expression. |
| `src/lib/visages.ts` | La place des yeux, des sourcils et de la bouche de chaque figurine, et ses particularités. |
| `src/components/figurines/visage3d.ts` | Le dessin. |

## S'en servir
```ts
const scene = creerScene(toile, cadre, creerVisage3d);           // src/components/site/tetes3d.ts
const nain = await scene.charger(adresseCorps("nain"), signal, VISAGES.nain);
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

## Ajouter
- **Une expression** : une ligne dans `EXPRESSIONS`. Partir de zéro, ou recopier la plus proche.
- **Une figurine** : une entrée dans `VISAGES`, avec les nombres de `yeux`, `sourcils` et `sourire` de son `.glsl`. Le test `tests/unitaires/expressions.test.ts` échoue tant qu'un modèle n'a pas son visage.

## La page à essayer
`node docs/design/expressions/construire.mjs [sortie.html]` assemble `page.src.html`, le moteur du site et les modèles en un seul fichier (environ 2 Mo, pas gardé dans le dépôt).

## Pas encore fait
- Les écrans du site et les jeux ne jouent pas encore les expressions : à brancher après l'avis du PO (accueil, profil, La lucarne, course du rat, puis les autres).
- Les figurines créées dans l'atelier ont leur propre moteur (`src/components/atelier/moteur.ts`) : le visage y est à porter.
- La vitesse n'a pas été mesurée sur un vrai téléphone.
