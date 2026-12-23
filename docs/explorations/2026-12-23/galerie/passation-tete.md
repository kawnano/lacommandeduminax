# Note de passation, grande session du 23/12/2026

Pour reprendre sans rien avoir suivi. Tenue par le fil de la galerie. Rien de ces prototypes n'est sur le site, ni en préproduction, ni fusionné : le PO valide d'abord.

## Par où commencer
1. La galerie : https://claude.ai/artifact/Dehn5hgMdM9c7WUjQugeGN (privée). Une fiche par chantier, le prototype à essayer, les questions.
2. Les réponses du PO sont dans la base de cette page, collection `choix` : les lire avant de lui reposer une question.
3. L'avis de la revue par chantier : `avis.json`. Le bilan : `bilan.json`.
4. Mettre la galerie à jour : `node assembler.mjs`, puis remettre en ligne le dossier produit, toujours sur la même page. Cette note se refait avec `node passation.mjs` (début et fin : `passation-tete.md` et `passation-pied.md`).

## Les corrections (site actuel)
Ce ne sont pas des nouveautés : elles attendent une fusion par le chef de projet, vérifications au vert. Cet ordre remplace les consignes plus anciennes des fiches (« 202 avant 197 » est déjà réglé dans la 210).
| Ordre | PR | Contenu |
|---|---|---|
| 1 | #210 | Tout l'audit technique, déjà accordé avec les salons : remplace #197, #201, #202, #203, #204 et #209. Deux migrations |
| 2 | #212 | Vérifications des parties et des envois |
| 3 | #206 | Jeux solo : écrans coupés, pauses, fins de partie |
| 4 | #207 | Tierlist : rien ne se perd |
| 5 | #208 | Récap, atelier, accueil, contrat à toutes les tailles |

## Les prototypes
Chaque branche `claude/explo-…` porte son code sous `docs/explorations/2026-12-23/<dossier>/`, avec son mode d'emploi. Les PR sont des brouillons à ne pas fusionner telles quelles : on en reprend le code dans une tâche.
