---
responsable: claude (dev front)
statut: fait, en PR
dépend de: T-front-accueil-figurine
branche: claude/project-thread-s3nj2l
---
# Accueil : de nouvelles phrases pour les figurines

Demande du PO (23/12) : `docs/decisions/validees/2026-12-23-nouvelles-phrases-des-figurines.md`.

Fichiers : `src/components/accueil/phrases.json`, `src/components/accueil/SceneAffiche.tsx`, `src/components/jungles/Animateur.tsx`, `src/styles/jungles-soir.css`, `tests/navigateur/accueil.spec.ts`.

Fini quand :
- l'Ours, le Roi du mercato et le Parrain disent leurs phrases sur l'affiche, un toucher passe à la suivante ;
- à la phrase qui a une `reponse`, tout le monde répond dans une grosse bulle ;
- chaque bulle tient dans l'affiche et ne couvre pas le titre, sur téléphone, tablette et ordinateur.
