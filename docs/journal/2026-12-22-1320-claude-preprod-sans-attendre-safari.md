# Préproduction : la suivante n'attend plus Safari

**Fait** : Safari (iPhone) sur main sort de `preprod.yml` et passe dans sa propre vérification, `safari.yml` (à chaque
fusion dans main, un passage à la fois). Avant, la mise en préproduction gardait son tour tant que Safari tournait
(jusqu'à 15 min de plus), et la fusion suivante attendait. Aucune vérification retirée ; la production n'est pas touchée.

**À savoir** : les exécutions « annulées » de Préproduction sont des versions en attente remplacées par une plus récente
qui les contient (`cancel-in-progress: false` : une installation en cours n'est jamais annulée). Le résultat Safari d'un
commit se lit maintenant dans « Safari sur main ».

**Fichiers** : `.github/workflows/{preprod,safari,verifier}.yml`.
