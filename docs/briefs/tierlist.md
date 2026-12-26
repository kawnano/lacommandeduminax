# Brief · Tierlist

- **Statut** : en construction pour la préprod (le PO, 17/12 10h45 : « on peut ajouter le jeu des tierlists en preprod ») ; décisions `docs/decisions/validees/2026-12-17-tierlist.md` et `2026-12-17-tierlist-en-preprod.md`
- **Product Owner** : le PO
- **Objectif de date** : préprod le 17/12
- **Concept et maquette** : `docs/idees/2026-12-17-tierlists.md`, `docs/design/tierlists/` (look validé le 17/12)

## L'idée en une phrase
N'importe qui crée une tierlist sur n'importe quoi (la bande, des sons, des animes, des jeux, de la food), la classe de S à D, partage l'image sur Discord, et voit comment la bande a classé la même.

## Pour qui
La bande et n'importe qui, avec ou sans compte, surtout sur téléphone. Seul, c'est déjà un jeu complet : créer, classer, partager l'image. À plusieurs, la comparaison s'ajoute.

## Parcours principal
1. **Accueil** : un ticket « Tierlist » dans « Au comptoir ».
2. **Les tierlists** : la tierlist du jour en grand, puis par rayon (la bande, musique, animes, jeux, food, les tiennes), et « Créer une tierlist ».
3. **Créer** : un titre, ce qu'on classe (la bande, catalogue d'œuvres, ses photos, des mots), les cartes, les lignes (S à D, ou Validé à Jamais), publier. On enchaîne directement sur son propre classement.
4. **Classer** : une carte à la fois en grand, toucher une ligne pour la poser ; annuler, passer. Mode « à l'aveugle » au choix.
5. **La tierlist d'un ami** (26/12) : l'ouvrir montre d'abord son classement ; on y réagit (cœur, tomate, un mot), puis on fait la sienne, on la reprend ou on compare.
6. **Ta tierlist** : ajuster (toucher une carte puis une ligne), partager l'image, envoyer le lien.
7. **La bande** : moyenne, plus gros débat, jumeau, opposé, qui s'est mis en S, la tierlist de chaque ami avec vos écarts.
8. **Une page par tierlist** (adresse partageable) et ses tierlists dans le profil.

## Version 1 : doit absolument y être
- Création libre par tout le monde, sur tous les sujets, sans validation, **même sans compte** (décision du 17/12) : on joue, on crée, on récupère l'image. Le compte sert à garder ses tierlists sur une page, à être compté et comparé.
- Une tierlist créée sans compte : protégée contre les abus (limite par appareil, admin qui retire).
- Classement une carte à la fois, sans glisser-déposer obligatoire ; ajustement à la fin.
- Image partageable fabriquée par notre serveur (comme l'image du palmarès) et lien de la tierlist.
- Comparaison : moyenne, plus gros débat, jumeau, opposé, tierlist d'un ami.
- Tierlists signées ; on peut se classer soi-même.
- L'admin peut retirer une tierlist hors sujet.
- Le look ardoise validé, aucun emoji, mobile d'abord.

## Plus tard : ne pas faire maintenant
- Mode « à l'aveugle » (si la V1 est déjà lourde), tierlist du jour automatique.
- « Devine la tierlist de », verdict en direct sur Discord, refaire un an après, une phrase pour se défendre.

## Contraintes
- Images : catalogue déjà branché (Deezer, AniList, Steam, Open Library) et envoi de photos existant. Aucun nouveau service externe. Films et séries sans affiche tant que TMDB n'est pas branché.
- Têtes de la bande : `public/bande/tetes/`.
- Les classements sont des données à nous, dans notre base.

## Critères de réussite
- Créer une tierlist de 8 cartes, la classer et partager l'image prend moins de 2 minutes sur téléphone.
- L'image s'ouvre bien dans Discord, lisible sur téléphone.
- Une tierlist faite par 2 personnes ou plus affiche la comparaison.
- Vérifié à 390 px, mouvements coupés en mode réduit.

## Questions ouvertes
- Nombre de cartes maximum par tierlist (proposé : 30).
