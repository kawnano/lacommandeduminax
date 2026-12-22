# Les questions des Jungles : répondre plus vite

**Écarté par le PO le 22/12/2026 (« Aucune des deux ») : ne rien construire. L'écran validé le 17/12 reste tel quel.**

Maquettes jouables du 22/12/2026 : https://claude.ai/artifact/EVfzupnegNBbtqENcsdyX3 (pistes A et B, téléphone et ordinateur). Rien n'est construit sur le site.

## Le problème
Pendant les propositions, tout remplir demande environ 75 touchers (choisir, puis « Suivant », puis la cloche, 41 fois ; estimé d'après le code).

## Première version, écartée
Un écran par thème, avec une case par question sur l'assiette. Le PO, 22/12 : « je suis pas sûr, je n'aime pas la présentation ». Trop de cases vides, un écran qui ressemble à un formulaire.

## Ce que les deux pistes ont en commun
Aucune question retirée, aucune donnée changée.
- **Un toucher par réponse** : l'affiche vole à sa place et la question suivante arrive seule. 41 touchers pour tout remplir, comptés en jouant.
- **Les questions à trois choix** : après un choix, « Suivant » se remplit pendant 1,7 seconde. Toucher une autre affiche l'ajoute et relance l'attente ; toucher « Suivant » part tout de suite ; au troisième, ça part seul.
- **On ne force jamais** : revenir sur une réponse, en retirer une ou ouvrir la recherche arrête le passage automatique.
- **Reprise** à la première question sans réponse après celle qu'on vient de remplir.
- **Le mur tient à l'écran** : la taille des affiches s'adapte ; ce qui ne rentre pas est derrière « Autre », avec la recherche.
- « Œuvre de l'année » propose d'abord ce qu'on a déjà choisi.
- À la fin, les 41 réponses sur un écran, et « Compléter » ramène aux trous.
- Mouvements réduits : ni vol ni passage automatique sur les questions à trois choix, on touche « Suivant ».

## Piste A : l'écran validé, qui avance tout seul
La présentation validée le 17/12 (« c'est très bien ») ne change pas : titre, mur, figurine entière, assiette, boutons au même endroit. La cloche ne tombe plus qu'à la fin d'un thème. Seule différence visible : la recherche passe dans la tuile « Autre ».

## Piste B : la figurine pose la question
La figurine est au centre, la question est dans sa bulle, les idées sont des cartes en main. La carte jouée se pose à ses pieds, la bulle réagit, puis pose la question suivante. Plus de personnalité, mais des affiches un peu plus petites sur ordinateur et une présentation à refaire (le vote devra suivre).

## Recommandation donnée au PO, non retenue
La B pour le plaisir de jouer, la A si le PO préfère ne pas toucher à un écran qu'il aime. L'enchaînement est le même dans les deux.

## Option à part, non dessinée
Retirer ou fusionner des questions. Pas recommandé : l'édition 2026 est ouverte avec de vraies réponses, et le PO a choisi chaque question.

## Pour construire
- A : `Questionnaire.tsx` (passage automatique, cloche en fin de thème), `champs/ChoixCandidats.tsx`, `src/styles/jungles.css`.
- B : les mêmes, plus `Animateur.tsx` (la question dans la bulle) et une nouvelle mise en page. Fenêtre très basse sur ordinateur : la bulle passe à côté de la figurine.
- Contrat `src/lib/types.ts` et base inchangés. « Passé » reste dans l'écran.
- Garder `?q=<code>` et le bouton retour du téléphone, l'extrait musical sur les pochettes, « L'an dernier » et la source du catalogue.
- Pendant le vol (0,4 s), les touchers sont ignorés. Précharger les idées de la question suivante.
- La fin garde « Voir mes cartes » ; la maquette met « Recommencer » à la place.
- Mode sombre à vérifier à la construction.

## La maquette
`maquette/` : `piste-a.html` et `piste-b.html` partagent `choix.html`, `fin.html`, `style.css` et `logique.js`. `python3 construire.py <dossier>` lit les questions dans `db/editions/2026-the-jungles.json`. Les couvertures colorées remplacent les vraies affiches ; les « 3 fois », « 2 fois » et les cinq réponses du départ sont des exemples.

Vérifiée dans la visionneuse : les 41 questions jouées depuis zéro dans chaque piste à 390 x 844, 360 x 640, 1440 et 1280 de large ; choix multiples, limite de trois, retrait, recherche, passer, revenir, fin, compléter, mouvements réduits. Pas essayée sur un vrai iPhone.
