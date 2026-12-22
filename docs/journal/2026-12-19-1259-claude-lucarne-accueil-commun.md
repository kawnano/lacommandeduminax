# La lucarne : l'accueil sur le modèle commun des jeux

Claude (dev-front), 19/12 vers 13 h, heure de Paris. Fil « Construire le foot à grosses têtes », à la demande du fil « Donner envie dès l'accueil des jeux » (kit `src/components/jeux/`, décision `docs/decisions/validees/2026-12-19-accueil-des-jeux.md`).

## Fait
- Accueil : la démo qui joue derrière dit ce qui se passe (`LegendeDemo`, événements du moteur en mode menu, une légende au plus toutes les 2,5 s sauf les buts).
- « ? » dans le coin (accueil et salon du duel) : « Comment jouer » avec les commandes du kit (`Gestes`, touches à l'ordinateur, boutons au doigt), une phrase, et « Jouer le tournoi » depuis l'accueil. « Comment jouer » aussi dans Pause.
- Plus d'aide clavier en bas du match (solo et duel) : `AideClavier` supprimée.
- Première partie : `Indice` « Frappe », « Saute, fais une tête », « Pouvoir », une fois par appareil (`minax:indices`, clés `lucarne:…`), quand le moment arrive (moteur : `surIndice`).

## Fichiers
`src/components/lucarne/{Lucarne,DuelLucarne,commun,moteur}.ts(x)`, `src/styles/lucarne.css`, `tests/navigateur/lucarne.spec.ts`, `docs/design/lucarne/README.md`. Captures : `/mnt/project-files/captures/lucarne/accueil-site/`.

## Pour reprendre
La vignette verrouillée dans `EcranQui` (`src/components/jeux/salon.tsx`) n'a pas été faite : le duel de La lucarne a son propre écran « Rejoindre », qui ne montre déjà que les personnages gagnés.
