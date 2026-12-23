# Le photomaton

Un studio photo en 3D : on place les figurines, leur pose, leur visage, leur tenue, le décor, la lumière et le cadrage, puis on garde une vraie image. Prototype du 23/12/2026, avec des données inventées. Rien n'est branché sur le site, rien n'est envoyé nulle part.

## Trois façons de s'en servir
- **Studio** : on compose soi-même. Glisser une figurine la déplace, glisser le décor tourne autour, pincer ou faire rouler la molette rapproche.
- **Cabine** : quatre poses d'affilée, une bande à garder.
- **Souvenirs** : les photos qui se composent seules, après une partie, sur le podium et aux Jungles. « Une autre » change les poses et le cadrage.

L'image s'enregistre sur l'appareil. Pour Discord, le studio prépare l'image et le texte ; la personne les colle elle-même.

## Les dossiers
| Dossier | Contenu |
|---|---|
| `studio/` | La page : `interface.ts` (les écrans), `scene.ts` (l'état d'une photo), `corps.ts` et `poses.ts` (les os et les poses), `bazar.ts` (chapeaux, compagnons), `souvenirs.ts` (les compositions), `moteur.ts` (l'image), `tirage.ts` (l'export) |
| `decors/` | Treize décors en 3D, éclairés d'avance (`FORMAT.md`) |
| `figurines/` | Les dix figurines sans bras, leurs bras à part, six mains, seize objets. Tirés des modèles du site par `sculptures.mjs`, calculés par `cuire.mjs` |

## Refaire la page
```
node studio/construire.mjs                 # écrit studio/page/, à ouvrir derrière un petit serveur
npx tsc -p studio                          # les types
node studio/outils/regarder.mjs essai telephone "attendre 9000;voir a"
CHEMIN_CHROMIUM=... node figurines/cuire.mjs bras-ours ours   # refaire un modèle
```
Une seule source hors de ce dossier et de `public/` : les objets et les compagnons du Bazar (branche `claude/explo-bazar`), que `studio/outils/sources.mjs` cherche dans le dossier voisin puis dans les fichiers de la session.

## Comment ça marche
- **Les poses** : chaque figurine a ses mesures d'épaule et de bras (`squelette.json`). Une pose donne une direction, ou un endroit à toucher (la joue, la hanche, l'épaule du voisin) ; le coude se place seul. Elles vont donc aux dix figurines, du Nain au Gorille.
- **Les bras sont à part** : plier un bras soudé tirait le manteau avec lui. Le corps ne bouge plus, le bras se plie seul, et le même modèle sert à gauche et à droite.
- **L'image** : en mouvement, une image simple. Dès qu'on lâche, elle s'affine : ombres douces, flou de l'arrière-plan. À l'export, 96 passes, jusqu'à 3840 x 2160.

## Pour le mettre sur le site
Complexité moyenne. Tout se passe dans le navigateur, sans bibliothèque ajoutée ni service externe.
1. Brancher les vrais résultats : l'historique des parties et les gagnants des Jungles existent déjà en base.
2. Limiter les tenues et les compagnons à ce que chacun possède.
3. Charger les modèles à la demande (déjà le cas) et vérifier la vitesse sur un vrai téléphone.

## Pas encore vérifié
Safari et un vrai téléphone. Les essais ont été faits dans Chromium, sans carte graphique.
