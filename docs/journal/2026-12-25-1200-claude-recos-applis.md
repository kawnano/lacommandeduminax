# Recos : Stremio dans son appli, et « Mes applis » (25/12)

- **Question du PO** : les boutons ouvrent-ils les applis installées ? Spotify, YouTube Music et Google Maps oui, par leurs adresses normales (déclarées par leurs applis). Apple Music : à confirmer pour les liens de recherche. Stremio non : on ouvrait toujours sa version web.
- **Fait** : au premier « Regarder », on choisit l'appli (`stremio:///`) ou le navigateur, retenu par appareil (`src/components/recos/stremio.ts`). Sur iPhone, navigateur sans question. Un message prévient si l'appli ne s'est pas ouverte.
- **Fait** : « Mes applis », dans Ma liste : le service de musique, Stremio, et la déconnexion de YouTube. Avant, le changement n'était possible que depuis une de ses propres recos.
- **Vérifié** : test navigateur ajouté, écrans à 390 px et sur ordinateur. Pas essayé avec une vraie appli Stremio ni un vrai téléphone.
