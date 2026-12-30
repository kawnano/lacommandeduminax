# Lancer la production depuis l'iPhone du PO

Demande du PO du 29/12 : « Je voudrais avoir ma tour de contrôle sur mon iPhone », puis « Aussi lancer les mises en prod ».
Le même jour, à la question « Construire la Tour iPhone, avec Face ID à chaque lancement ? », il choisit « Oui, avec le lancement ». La conséquence affichée était : « Ton iPhone suffit pour lancer. Quelqu'un qui a ton iPhone et son code pourrait aussi lancer une version déjà testée. »

Remplace, sur ce seul point, `2026-12-16-depot-prive-production-depuis-le-mac.md` : la production part du Mac du PO **ou de son iPhone relié**. Toujours par le PO : aucun assistant ne lance, ni ne relie un appareil.

## Ce qui est décidé
Une page à part, `tour.lacommandeduminax.com`, à côté du site : s'il tombe, elle répond encore et permet de revenir en arrière.

- **Relier l'iPhone** : seulement depuis la Tour du Mac (clé et phrase secrète du PO), par un code à usage unique valable 5 minutes.
- **Regarder** : iPhone relié, Face ID une fois par semaine. **Lancer** : Face ID à chaque fois.
- **Ce qui peut partir** : la version saine en préproduction, si elle est bien dans `main` avec la même configuration, ou la précédente en production.
- **iPhone perdu** : retiré depuis le Mac.

## Les limites, connues
- Le code de l'iPhone peut remplacer Face ID (règle d'Apple).
- La clé d'accès suit le compte Apple du PO : il doit garder sa double authentification.
- Une page de plus est ouverte sur Internet. Si quelqu'un en prenait le contrôle au moment où un iPhone se relie, il pourrait relier le sien ; le Mac affiche aussitôt chaque appareil relié.
- Le contenu des images envoyées par GitHub n'est pas signé, comme depuis le Mac : une clé de préproduction volée permettrait d'envoyer un site piégé sous un vrai titre de `main`. S'il était lancé, il lirait la base et les secrets de production.

## Écarté
- Une page dans l'admin du site : elle tomberait avec lui, et une faille du site toucherait la production.
- Une vraie app iPhone : compte développeur Apple payant.
- La clé du Mac copiée sur l'iPhone : elle ne doit exister que sur le Mac.
