# Lancer la production depuis l'iPhone du PO

Demande du PO du 29/12 : « Je voudrais avoir ma tour de contrôle sur mon iPhone », puis « Aussi lancer les mises en prod ».

Contredit `docs/decisions/validees/2026-12-16-depot-prive-production-depuis-le-mac.md` et `AGENTS.md` (la production part uniquement du Mac du PO). Le principe est demandé par le PO ; la protection ci-dessous reste à valider par lui. Rien n'est construit ni ouvert sur le serveur avant son accord, et la règle d'`AGENTS.md` ne change qu'à ce moment-là. Dans tous les cas, seul le PO lance.

## Proposition
Une page à part, `tour.lacommandeduminax.com`, ajoutée à l'écran d'accueil. Elle tourne à côté du site : si le site tombe, elle répond encore et permet de revenir en arrière.

- **Relier l'iPhone** : seulement depuis la Tour du Mac (clé et phrase secrète du PO), par un code à usage unique valable 5 minutes.
- **Regarder** : iPhone relié. **Lancer** : Face ID à chaque fois.
- **Ce qui peut partir** : une version qui a déjà marché en préproduction, comme depuis le Mac. Ni code envoyé, ni secret lu, ni donnée supprimée.
- **iPhone perdu** : retiré depuis le Mac.

## Ce que ça change
- Aujourd'hui, il faut le Mac et la phrase secrète. Demain, l'iPhone suffit aussi. Le code de l'iPhone peut remplacer Face ID (règle d'Apple) : qui a l'iPhone et son code peut lancer une version déjà testée, ou revenir en arrière.
- La clé d'accès est synchronisée par le compte Apple du PO : ce compte doit garder sa double authentification.
- Une page de plus est ouverte sur Internet.

## Écarté
- Une page dans l'admin du site : elle tomberait avec lui, et une faille du site toucherait la production.
- Une vraie app iPhone : compte développeur Apple payant.
- La clé du Mac copiée sur l'iPhone : elle ne doit exister que sur le Mac.
