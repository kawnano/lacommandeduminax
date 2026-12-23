# De nouvelles phrases pour les figurines

- Qui : Claude (dev-front)
- Tâche : `docs/taches/T-front-phrases-figurines.md`

## Fait
- L'Ours, le Roi du mercato et le Parrain parlent sur l'affiche de l'accueil.
- « Touche pas à mon Hakimi ! » : tout le monde répond, une seconde après, dans une grosse bulle jaune.
- La pointe des bulles ne mord plus sur les lettres, et l'ombre du titre ne tombe plus dessus.

## Fichiers
`src/components/accueil/` (`phrases.json`, `SceneAffiche.tsx`), `src/components/jungles/Animateur.tsx`, `src/styles/jungles-soir.css`, `tests/navigateur/accueil.spec.ts`.

## À savoir
- Ajouter une phrase : une ligne dans `phrases.json` ; `reponse` (facultatif) fait répondre tout le monde.
- Une figurine qui parle pour la première fois a besoin de sa place dans `jungles-soir.css` (`--x`, `--y` : le haut de sa tête dans l'image), pour les quatre formes de la scène. Restent sans place : le Nain, le Randonneur, le Gorille, le Dealer.
- Une phrase avec `reponse` n'est pas reprise par l'animateur des questions des Jungles, où la figurine est seule.
