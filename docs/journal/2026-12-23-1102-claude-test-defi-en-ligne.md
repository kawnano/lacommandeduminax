# Test « qui est en ligne » : le défi attendu trop tôt

- Qui : Claude (testeur)
- Tâche : `docs/taches/T-front-phrases-figurines.md` (la mise en préproduction de cette PR a été bloquée par ce test)

## Fait
Le test rechargeait la page de l'ami sans attendre que celui qui le défie soit entré dans le salon. Sur une machine lente, le défi n'existait pas encore, et la page ne relit que 20 secondes plus tard : le test échouait. Il attend maintenant l'entrée dans le salon. Rien ne change sur le site.

Vérifié en retardant l'entrée de 2 secondes : l'ancien test échoue avec la même erreur que sur GitHub, le nouveau passe.

## Fichiers
`tests/navigateur/en-ligne.spec.ts`.
