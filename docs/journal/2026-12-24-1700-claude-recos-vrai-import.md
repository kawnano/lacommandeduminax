# Recos : premier vrai import YouTube Music (24/12)

- **Fait** : projet Google présenté et ouvert à tous (sans validation, sans logo), client « Site » créé avec les deux adresses de retour, secrets posés en préproduction par le PO. `contact@` du domaine : redirection gratuite chez OVHcloud, affichée sur « Tes données ».
- **Essai réel** : connexion Google, puis copie d'une playlist de 17 titres. YouTube en montre 15 dans la copie.
- **Corrigé** : pendant la copie, l'écran disait « L'import s'est arrêté » alors qu'elle continuait. Next charge `importer.ts` deux fois (actions et API) : l'avancement est maintenant sur `globalThis`, avec un test qui recharge le fichier.
- **Corrigé** : « Déconnecter mon compte YouTube » n'était visible que pour ceux qui avaient déjà conseillé quelque chose. Il est aussi dans Ma liste, et « Tes données » le dit.
- **Aussi** : l'avertissement de Google montre directement « Accéder à lacommandeduminax.com », le texte le dit ; le bas du fil laisse la place au bouton plus.
- **À savoir** : l'écran d'avertissement de Google montre à tout le monde l'adresse e-mail du compte propriétaire du projet.
- **Reste** : les trois secrets en production à la prochaine livraison ; un essai sur un vrai téléphone.
