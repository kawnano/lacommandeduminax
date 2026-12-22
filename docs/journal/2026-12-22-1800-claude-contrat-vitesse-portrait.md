# Contrat plus rapide au téléphone

La préproduction s'est arrêtée sur la vitesse de `/contrat` : 2,55 à 2,62 s pour 2,5 permises, depuis que le Parrain a sa grande image (PR 155).

- Le portrait du Parrain, contenu principal de la page, était chargé après le reste : `fetchPriority="high"`. En local, de 2,25 s à 1,5 s.
- Toutes les pages téléchargeaient d'avance le Randonneur de la page introuvable (67 Ko) : son image et celle de la page d'erreur sont en `loading="lazy"`.
- Test « parti en plein combat » du Poids lourd : il échouait environ une fois sur vingt, quand un adversaire portait le joueur au moment où le test le sortait du ring. Il attend maintenant qu'il soit posé (450 essais sans échec).
