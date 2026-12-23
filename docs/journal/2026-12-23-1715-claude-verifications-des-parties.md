# Vérifications des parties et des envois

Suite de l'audit technique (PR 210), à fusionner après elle.

- La tour du Roi gobelin : la sauvegarde est comparée à ce que les règles du jeu permettent depuis sa sortie (`src/lib/tour-gobelin/plausible.ts`). La limite se calcule depuis les règles : changer un prix ou un métier la change aussi. Si le jeu devient plus généreux (nouvelle pépite, nouveau multiplicateur), relire `AU_MIEUX`.
- Les neuf vies et La lucarne : la page porte un billet, l'heure où le serveur l'a donnée, signée (`src/server/billet.ts`). La fin de partie le renvoie. On peut jouer des heures, se connecter en pleine partie, et le site peut redémarrer entre-temps. Les anciennes durées maximales (2 h et 15 min) refusaient de vraies parties très longues : elles passent à 12 h et 1 h.
- La lucarne : la durée d'un match tient compte des arrêts après chaque but.
- Atelier : un portrait trop lourd est expliqué au lieu d'une erreur, et l'envoi a une limite par heure.
- Temps passé : un compte ne cumule pas plus de temps qu'il ne s'en écoule, même sur deux appareils.
- Tests : `tests/unitaires/parties-plausibles.test.ts` joue de très longues et de très bonnes parties (dix jours de tour sans dormir, une demi-heure de montée, les matchs les plus serrés et les plus larges) et vérifie qu'aucune n'est refusée.
- `balance.spec.ts` : la limite du test en 3D passe de 90 à 150 s, il la frôlait sur les machines lentes de GitHub.

Piège : un test navigateur qui avance l'horloge d'un coup joue plus vite que le serveur ne voit passer le temps. Voir `neuf-vies.spec.ts`, « avec un compte ».
