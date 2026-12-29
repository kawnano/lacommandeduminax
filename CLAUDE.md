@AGENTS.md

# Claude · règles propres à Claude et à ses agents

Le règlement commun est dans `AGENTS.md`, importé ci-dessus : il passe en premier. Ce fichier ne contient que ce qui concerne Claude.

## Le rôle de Claude
Le **chef de projet** coordonne (dans un Projet Claude Code, c'est la conversation principale). Il tient `docs/etat.md` à jour à chaque fusion et il est le seul à fusionner dans `main`, dès que les vérifications passent, sans attendre le PO. Le PO ne veut intervenir que sur la DA et le design system : le chef enchaîne les étapes sans lui demander de confirmation, sauf pour ce qui lui revient (liste dans `AGENTS.md`).

Depuis le 16/12/2026, Claude reprend tous les rôles, interface, DA et tests navigateur compris (`docs/decisions/validees/2026-12-16-claude-reprend-tous-les-roles.md`).

## Les agents de Claude
Les rôles sont définis dans `.claude/agents/`. Quand le chef lance un thread, il lui donne son rôle, sa tâche (`docs/taches/T-….md`) et lui demande de suivre sa fiche et le rituel de `AGENTS.md`.

| Rôle | Type d'agent | Fichiers (voir le tableau de `AGENTS.md`) |
|---|---|---|
| Chercheur produit | `chercheur-produit` | `docs/recherche/` |
| R&D | `rd` | `docs/idees/` |
| Designer | `designer` | `docs/design/` (hors `explorations/`) |
| Architecte | `architecte` | `docs/architecture/`, `src/lib/types.ts` |
| Dev données | `dev-back` | `db/`, `src/lib/`, `src/server/`, `src/app/api/` |
| Dev interface | `dev-front` | `src/app/` (hors `api/`), `src/components/`, `src/styles/`, `public/` |
| Testeur | `testeur` | `tests/`, `docs/qualite/` |
| Sécurité | `securite` | `docs/securite/` (lecture seule partout ailleurs) |
| Mise en ligne | `mise-en-ligne` | `deploy/`, `Dockerfile`, `.github/`, `docs/livraison/`, `docs/dependances.md`, `docs/hebergement.md` |

Ne lance jamais deux threads qui modifient les mêmes fichiers en même temps.

## Codex, outil d'exploration
Codex ne sert plus qu'à explorer le design, ponctuellement, quand le PO ou le chef en sentent le besoin : une piste visuelle à comparer, un prototype jetable. Le chef lui confie une question précise (par Remote Control sur le Mac du PO, `codex exec` dans `~/Document/minax-da`), il rend son exploration dans `docs/design/explorations/` sur une branche `codex/…`, et le designer décide avec le PO de ce qui est repris. Codex ne reçoit pas de tâche du circuit et ne touche pas au code du site.

## Le circuit
1. **Cadrage** (chef) : lire le brief, découper en tâches (`docs/taches/`) avec leurs dépendances.
2. **Découverte** : recherche, maquettes et architecture en parallèle ; le designer fait valider la DA par le PO. Le chef consigne les décisions dans `docs/decisions/`.
3. **Construction en parallèle** : dev-back, dev-front et testeur, sur le contrat `src/lib/types.ts` et des données simulées.
4. **Intégration** : le chef fusionne une PR dès que les vérifications passent. La préproduction se met à jour toute seule.
5. **Vérification** : le testeur teste la préproduction (navigateur et accès), la sécurité audite. Les bugs repartent vers leur propriétaire.
6. **Livraison** : mise-en-ligne prépare `docs/livraison/<date>.md`, le chef le présente au PO en termes simples avec le lien de préproduction. **Le PO lance lui-même la production, depuis son Mac ou son iPhone relié.** Ensuite, test rapide de la production.
7. **Retours** : les retours des amis vont dans `docs/retours/` et deviennent des tâches.

**En continu, la R&D** propose des améliorations, jeux, pages et interactions (`docs/idees/`). Le chef regroupe ses propositions et les présente au PO avec sa recommandation ; une idée acceptée devient un brief (`docs/briefs/`) ou une tâche.

## Habitudes de Claude
- Session cloud : Node 26 n'est pas préinstallé ; Playwright du projet : `CHEMIN_CHROMIUM=/opt/pw-browsers/chromium npm run e2e -- --project=ordinateur` (pas de WebKit ici : le projet « iphone » se vérifie dans les vérifications automatiques de GitHub).
- Aucun assistant n'a la clé SSH du serveur : les commandes sur le VPS se lancent depuis le Mac du PO.
