# Tierlist : un bouton pour l'envoyer sur Discord

- **Date** : 22/12/2026, 22 h 03 (Paris)
- **Qui décide** : le PO
- **Ses mots** : « je veux que les tierlists soient super simple à partager sur discord en un bouton sur notre chanel dédié »

## Ce qui est fait
1. À la fin d'une tierlist, « Envoyer sur Discord » poste l'image, qui l'a faite, le titre et le lien pour la faire à son tour.
2. L'envoi part de notre serveur vers un webhook du salon, créé par le PO. Son adresse est un secret du serveur (`DISCORD_TIERLIST`) ; elle n'est ni dans le dépôt, ni envoyée au navigateur, ni écrite dans les journaux.
3. Sans ce secret, le bouton n'est pas montré.

## Choix de Claude, à confirmer
- Il faut un compte pour envoyer (le salon ne doit pas pouvoir être inondé par un inconnu), et dix envois par heure au plus.
- Le message ne peut notifier personne (« @everyone » écrit dans un titre reste du texte).
