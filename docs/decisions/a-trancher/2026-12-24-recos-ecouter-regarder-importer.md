# Recos : écouter, regarder, importer une playlist

Demande du PO du 24/12. Vérifié ce jour dans les documentations officielles.

Tranché le 24/12 par le PO : « ajoutons au moins YouTube Music ». Construits : Regarder, Écouter, le partage de playlists par lien, et l'import dans YouTube Music. Restent ouverts : l'import dans Spotify et Apple Music, et les adresses proposées toutes seules.

## Sans compte ni paiement
- **Regarder dans Stremio** : un lien ouvre la fiche exacte, à partir du numéro IMDb. Il faut ce numéro pour chaque œuvre (TMDB le donne, déjà accepté). Stremio ne dit pas si le film est disponible : cela dépend des extensions de chacun. Sur iPhone, pas d'application dans l'App Store aujourd'hui : on ouvre la version web.
- **Écouter** : ouvrir la recherche de l'album dans Spotify, YouTube Music ou Apple Music.
- **Partager une playlist** : coller son lien. Le nom et la pochette se lisent sans compte chez Spotify (oEmbed).

## Avec un nouveau service externe
| Service | Album exact | Importer une playlist | Limite |
|---|---|---|---|
| Spotify | API, gratuite | possible | Le propriétaire doit avoir Premium, et 5 autres personnes au plus. Au-delà : entreprise enregistrée. |
| YouTube Music | pas d'API officielle propre, celle de YouTube | possible | 100 personnes au plus sans validation de Google, environ 200 titres par jour pour tout le monde, 100 recherches par jour. |
| Apple Music | recherche publique, sans clé | possible, en un seul appel | Compte développeur Apple payant, 99 $ par an. |

- D'un service à l'autre, il faut retrouver chaque titre : certains manqueront. Le règlement de Spotify n'autorise ce transfert que pour les playlists de la personne elle-même.
- Chacun devra connecter son compte une fois avant son premier import.
- Odesli (song.link), qui faisait la correspondance entre services, a fermé son accès public le 31 juillet 2026.
- Repli sans compte : les trois services ont leur propre outil d'import, mais il demande plusieurs étapes.

## Adresses
Proposer de vraies adresses demande une carte. Conseil : les données libres d'OpenStreetMap installées sur notre serveur, pour rester indépendants. Taille et mémoire nécessaires à vérifier.

## Conseil
Commencer par « Écouter », « Regarder » et le partage de playlists. Ajouter l'import ensuite, service par service, selon ce que les amis utilisent.

Sources : developer.spotify.com (access tiers, policy, changelog de décembre 2026), developers.google.com/youtube (quota), support.google.com/cloud/answer/15549945, developer.apple.com/documentation/applemusicapi, performance-partners.apple.com/search-api, documentation des liens de Stremio (stremio-addon-sdk).
