# Les questions des Jungles : un écran par thème

Maquette jouable du 22/12/2026, en attente de l'avis du PO : https://claude.ai/artifact/EVfzupnegNBbtqENcsdyX3 (Téléphone et Ordinateur). Rien n'est construit sur le site.

## Le problème
Pendant les propositions, 41 questions font 41 écrans. Répondre à tout demande environ 75 touchers (choisir, puis « Suivant », puis attendre la cloche, à chaque fois), et passer un thème qui ne nous concerne pas demande un « Passer » par question.

## La proposition
Aucune question n'est retirée, aucune donnée ne change.

1. **Un écran par thème, 9 au lieu de 41.** L'assiette porte tout le thème : une case par question, avec son icône. Elle remplace les segments et le « 2 / 8 ».
2. **Un toucher par réponse.** L'affiche vole dans sa case et la question suivante arrive toute seule. Pour tout remplir : 50 touchers (41 réponses, 9 passages de thème), comptés en jouant la maquette de bout en bout.
3. **Un thème se passe d'un toucher.** Le bouton de droite porte toujours le nom du thème suivant. Il devient rouge quand l'assiette est servie.
4. **Tout tient à l'écran.** Le mur choisit la taille des affiches selon la place ; les idées qui ne rentrent pas sont derrière « Autre », avec la recherche. Défilement seulement dans les résultats de recherche.
5. **Tes choix reviennent.** « Œuvre de l'année » propose d'abord ce que tu as déjà choisi en série, anime, film, jeu et album.
6. **La cloche tombe une fois par thème**, plus à chaque question. L'assiette servie montre toutes les réponses du thème.
7. **À la fin, tout sur un écran** : 9 rangées, une case par question. « Compléter » ramène aux cases vides.

### Les questions à trois choix
Le premier choix suffit et fait avancer. Pour en mettre deux ou trois, on retouche la case : le mur revient et ne part plus avant le troisième (ou « Suivant »). La figurine le dit une fois, trois points sous la case le rappellent.
À surveiller : si chacun s'arrête au premier choix, il y aura moins de propositions différentes par catégorie, donc parfois moins de 8 nommés. Le PO choisit entre cette version et l'avance seulement avec « Suivant » sur ces 19 questions (environ 69 touchers).

## Ce qui ne bouge pas
La figurine par thème et ses bulles, la piste des thèmes, « Anonyme » et « Secret », « 3 fois » sur ce que les autres ont proposé, les boutons au même endroit d'une question à l'autre (vérifié sur les 41), la reprise là où on en était.

## Option à part, non dessinée
Retirer ou fusionner des questions. Pas recommandé : l'édition 2026 est ouverte avec de vraies réponses, et le PO a choisi chaque question.

## Pour construire
- Fichiers : `src/components/jungles/Questionnaire.tsx`, `champs/ChoixCandidats.tsx`, `Animateur.tsx`, `Recap.tsx`, `src/styles/jungles.css`. Aucun changement du contrat `src/lib/types.ts` ni de la base : « passé » reste dans l'écran, comme aujourd'hui.
- Garder `?q=<code>` et le bouton retour du téléphone question par question, l'extrait musical sur les pochettes, l'étiquette « L'an dernier » (à poser sous le titre sur ordinateur) et la source du catalogue sous les résultats.
- Le vote garde son podium : il n'est pas dans cette maquette, le même principe peut suivre.
- Pendant le vol de l'affiche (0,4 s), les touchers sont ignorés, pour ne pas répondre à la question suivante sans le vouloir. En mouvements réduits : pas de vol, pas d'attente.
- Précharger les idées de tout le thème à son ouverture, sinon l'enchaînement attend le serveur.
- La fin garde « Voir mes cartes » en bouton principal ; la maquette met « Recommencer » à la place.
- Mode sombre : les réglages des awards existent déjà, à vérifier à la construction.

## La maquette
`maquette/` : une source (`gabarit.html`, `style.css`, `logique.js`) et deux planches. `python3 construire.py <dossier>` lit les questions dans `db/editions/2026-the-jungles.json`. Les couvertures colorées remplacent les vraies affiches ; les « 3 fois », « 2 fois » et les cinq réponses du départ sont des exemples.

Vérifiée dans la visionneuse : les 36 questions restantes à 360 x 640, 390 x 844, 1280 x 660 et 1440 x 840, les 41 depuis zéro à 390 x 664 ; deuxième et troisième choix, retrait, refus du quatrième, recherche, passer, revenir, compléter. Pas essayée sur un vrai iPhone.
