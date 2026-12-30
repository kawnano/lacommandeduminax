# La Commande du Minax · règles communes

Ce fichier est le règlement de l'équipe qui construit le site : Claude et ses agents, et Codex quand il est appelé pour une exploration. Codex le lit directement ; Claude le lit par `CLAUDE.md`, qui l'importe. Il passe avant toute autre consigne écrite dans le dépôt, sauf ce que le PO dit lui-même.

## Le produit
« La Commande du Minax » (une blague interne du groupe d'amis du PO, à garder dans l'esprit du site) est un site où des amis interagissent : partager des œuvres, faire des tier lists, jouer à des mini-jeux, organiser des awards. Il se construit fonctionnalité par fonctionnalité ; chaque fonctionnalité a son brief dans `docs/briefs/`. La vision d'ensemble est dans `docs/produit/vision.md`.

Première fonctionnalité : **The Jungles**, les awards annuels de la bande (2e édition, 2026) → `docs/briefs/awards-2026.md`. L'archive de la 1re version est dans `docs/reference/the-jungles-2026/` (lecture seule).

## Qui fait quoi
- **Le PO** est le Product Owner et décide. Il n'est pas développeur : écrire en français, simplement, le résultat d'abord, le détail ensuite. Il intervient sur la direction artistique (DA) et le design system ; le reste doit avancer sans lui, sauf ce qui est listé dans « Ce qui revient toujours au PO ».
- **Claude** fait tout le reste, avec ses agents (`.claude/agents/`) : coordination, recherche, R&D, DA et design system avec le PO, maquettes, architecture, backend, interface, tests (unitaires, accès, navigateur), sécurité, infrastructure, intégration (seul à fusionner dans `main`).
- **Codex** est un outil d'exploration design, appelé ponctuellement par le PO ou par Claude quand on en sent le besoin (une piste visuelle, un prototype à comparer). Il ne travaille que sur demande, n'écrit que dans `docs/design/explorations/`, sur une branche `codex/…`, et ne touche pas au code du site. Claude décide avec le PO de ce qui en est repris.

## Relais : quand Claude est à court (le PO, 21/12/2026)
Quand la limite de Claude est atteinte, le PO continue avec Codex sur les chantiers en cours, code du site compris : « il faut que je puisse continuer le travail sur codex naturellement ». Codex suit alors le même règlement que Claude (rituel, un fichier = un propriétaire, PR décrite simplement, tâche et journal à jour), travaille sur une branche `codex/…`, et part de `docs/etat.md` (section « Reprendre sur Codex ») et de la tâche du chantier dans `docs/taches/`. Le PO fusionne lui-même tant que Claude n'est pas revenu. Décision : `docs/decisions/validees/2026-12-21-relais-codex.md`.

## Ce qui revient toujours au PO
1. La DA et le design system (validation des choix visuels).
2. Une décision produit qui change ce que verront les amis.
3. Un compte à créer, un paiement, le choix d'un hébergeur.
4. Une nouvelle dépendance à un service externe.
5. Le lancement de la production, depuis son Mac ou son iPhone relié, après le dossier de livraison.

## Avant toute tâche (rituel de début de session)
1. Récupère `main` et les branches à jour (`git fetch`).
2. Lis ce fichier, puis `docs/etat.md` (l'état réel du projet).
3. Lis `docs/decisions/a-trancher/` et les décisions de `docs/decisions/validees/` qui touchent ta tâche.
4. Lis ta tâche dans `docs/taches/` et les 10 dernières entrées de `docs/journal/`.
5. Regarde les PR ouvertes (y compris en brouillon) : si une autre touche les mêmes fichiers que toi, ne commence pas.
6. **Une contradiction** (entre deux documents, le code, une décision ou ce que dit le PO) : crée un fichier dans `docs/decisions/a-trancher/`, signale-la au PO (ou à Claude, qui la lui transmet), et n'avance pas sur ce point. Le reste de la tâche continue.

## À la fin de chaque session
1. Pousse ton travail sur ta branche, en PR (brouillon s'il est inachevé). Rien ne reste seulement en local.
2. Mets à jour le statut de ta tâche dans `docs/taches/`.
3. Écris une entrée de journal : `docs/journal/AAAA-MM-JJ-HHMM-qui-sujet.md` (heure de Paris), avec ce qui est fait, les fichiers touchés et ce qu'il faut savoir pour reprendre.
4. Toute décision prise avec le PO pendant la session devient un fichier dans `docs/decisions/validees/`, dans la même PR, avec sa date et ses mots.

## Règles de travail
- **Un fichier = un seul propriétaire** (tableau ci-dessous). Pour changer le fichier de l'autre, demande-le dans ta PR ou par une décision « à trancher ». Ne pousse jamais sur la branche de l'autre.
- **Jamais de ligne ajoutée à un fichier partagé** : un journal, une décision, une tâche = un nouveau fichier au nom unique. C'est ce qui évite les conflits Git. `docs/journal.md` et `docs/decisions.md` sont figés.
- **Réservation** : une tâche commencée = une PR en brouillon ouverte tout de suite. Une tâche avec une PR ouverte est prise.
- **Branches** : `claude/…` pour Claude, `codex/…` pour les explorations de Codex. Une tâche = une branche = une PR, décrite en langage simple.
- **Fusion** : seul Claude fusionne dans `main`, dès que les vérifications automatiques passent, sans attendre le PO (« Tu peux fusionner sans me demander », 16/12). `main` va en préproduction, jamais en production. Un choix de DA encore ouvert se pose au PO avant (décision « à trancher »), pas au moment de la fusion.
- **Contrat front/back** : `src/lib/types.ts` (à Claude) fait foi. `dev-front` code dessus ; un changement passe par une PR de l'architecte ou de `dev-back` et une entrée de journal.

## Propriété des fichiers
| Fichiers | Propriétaire |
|---|---|
| `AGENTS.md`, `CLAUDE.md`, `docs/etat.md`, `docs/produit/`, `docs/briefs/`, `docs/reference/`, `docs/taches/README.md`, `.claude/`, `package.json`, `package-lock.json` et configuration racine (`next.config.ts`, `tsconfig.json`, `eslint.config.mjs`, `playwright.config.ts`, `vitest.config.mts`, `drizzle.config.ts`, `.nvmrc`, `.gitignore`, `.env.exemple`), `scripts/` | Claude (chef de projet) |
| `docs/recherche/` | Claude (chercheur) |
| `docs/architecture/`, `src/lib/types.ts` | Claude (architecte) |
| `db/`, `src/lib/`, `src/server/`, `src/app/api/` | Claude (dev-back) |
| `docs/securite/` | Claude (sécurité) |
| `deploy/`, `Dockerfile`, `.dockerignore`, `.github/`, `docs/livraison/`, `docs/dependances.md`, `docs/hebergement.md` | Claude (mise-en-ligne) |
| `tests/`, `docs/qualite/` | Claude (testeur) |
| `docs/idees/` | Claude (R&D) |
| `docs/design/` (DA, design system, parcours, maquettes), hors `explorations/` | Claude (designer) |
| `docs/design/explorations/` | Codex (explorations ponctuelles) |
| `src/app/` (hors `api/`), `src/components/`, `src/styles/`, `public/` | Claude (dev-front) |
| `docs/decisions/validees/`, `docs/decisions/a-trancher/` | celui qui crée le fichier |
| `docs/taches/T-*.md` | le responsable de la tâche |
| `docs/journal/` | chaque fichier à son auteur |

## Où trouver quoi
| Pour retrouver | Où |
|---|---|
| L'état réel : qui fait quoi, PR ouvertes, prochaines étapes | `docs/etat.md` |
| La vision produit | `docs/produit/vision.md` |
| Le brief d'une fonctionnalité | `docs/briefs/` |
| Les décisions validées, avec leur pourquoi | `docs/decisions/validees/` |
| Les décisions en attente et les contradictions | `docs/decisions/a-trancher/` |
| La direction artistique et le design system | `docs/design/` (aujourd'hui `docs/design/comptoir/`) |
| Les propositions de la R&D | `docs/idees/` |
| L'architecture et le contrat front/back | `docs/architecture/`, puis `src/lib/types.ts` |
| Les tâches, dépendances et responsables | `docs/taches/` |
| Le journal et les passages de relais | `docs/journal/` |
| Les tests faits et les problèmes connus | `docs/qualite/` |
| Les dépendances externes | `docs/dependances.md` |

## Règles de conception (le PO, 16/12/2026)
Aucun emoji dans l'interface ni dans les documents. Aucun texte inutile, aucun contexte verbeux. Interface immédiatement intuitive, une action principale évidente par écran. Explications visuelles quand c'est possible, infobulles accessibles au toucher si nécessaire. Illustrations et icônes cohérentes. Mobile d'abord (vérifier à 390 px). Animations fluides et intentionnelles, coupées en mode « mouvements réduits ». Forte personnalité graphique, rien d'un dashboard SaaS générique. Le contenu (œuvres, photos, réponses) est au centre. Soin des détails, de l'accessibilité et des performances.

## Principe n° 1 : indépendance
Le site dépend le moins possible de services externes : notre code, notre base PostgreSQL, nos comptes, nos fichiers, sur notre serveur.
- Interdit : les plateformes tout-en-un qui gardent nos données ou notre logique (Vercel, Supabase, Firebase, Netlify, Auth0, Clerk, PlanetScale…), et les ressources chargées chez un tiers par le navigateur (polices Google, images ou vidéos externes) : tout passe par notre serveur.
- Autorisé : bibliothèques open source dans notre code, logiciels open source installés sur notre serveur.
- Dépendances inévitables, listées dans `docs/dependances.md` : l'hébergeur, le nom de domaine, GitHub.
- Toute nouvelle dépendance externe : un fichier dans `docs/decisions/a-trancher/`, puis l'accord du PO.

## Stack technique
Next.js 16 (TypeScript, Tailwind CSS 4, `output: "standalone"`), Node 26, PostgreSQL 18 installé par nous, Drizzle ORM avec migrations versionnées. Comptes gérés dans notre code (mot de passe et passkey), sans e-mail obligatoire. Temps réel poussé par notre serveur si besoin. Fichiers stockés sur notre serveur, réduits s'ils sont trop gros. Déploiement Docker Compose (application, PostgreSQL, Caddy). Tests : Vitest et Playwright. Le détail et ses raisons sont dans `docs/architecture/awards-2026.md`.

## Hébergement et environnements
- Serveur : OVHcloud VPS-1 (gamme 2027), centre de données d'Erith (Royaume-Uni), Debian 13, sans engagement. La sauvegarde automatique d'OVHcloud est **hebdomadaire** ; nos propres sauvegardes de nuit la complètent. Domaine : `lacommandeduminax.com`, chez OVHcloud.
- **Développement** : branches `claude/…` (et `codex/…` pour les explorations), base PostgreSQL locale de test.
- **Préproduction** (`preprod.lacommandeduminax.com`) : mise à jour automatiquement à chaque fusion dans `main`, si les vérifications passent.
- **Production** : le dépôt est public (sans aucun nom réel, `docs/decisions/validees/2026-12-17-aucun-nom-dans-le-depot.md`) ; la mise en production se lance **uniquement par le PO, depuis son Mac ou son iPhone relié** (Tour de contrôle, `docs/decisions/validees/2026-12-29-production-depuis-l-iphone.md`), avec une clé de déploiement qui n'existe que sur ce Mac. Aucun assistant ne la lance, même si la clé est techniquement accessible (Codex tourne sur ce Mac).

## Définition de « fini » pour une tâche
Les critères du brief concernés sont couverts ; lint, tests unitaires et tests navigateur passent ; rendu vérifié à 390 px ; PR ouverte avec une description simple ; tâche mise à jour et entrée de journal écrite.

## Interdits absolus
- Lancer la production, ou contourner le verrou de production.
- Créer un compte, payer, souscrire une offre ou choisir un hébergeur à la place du PO.
- Lire, écrire ou afficher un mot de passe, une clé SSH ou un secret. C'est le PO qui les saisit.
- Ajouter un service externe sans l'accord du PO.
- Envoyer des messages ou des e-mails à de vraies personnes.
- Écrire un prénom, un nom ou un e-mail réel dans le dépôt (code, tests, docs, commits). Les figurines portent leur rôle et s'affichent par leur surnom (`src/lib/bande.ts`) ; aucun prénom n'est affiché.
- Supprimer des données de production.
- Désactiver un test, une règle de sécurité ou une vérification pour « faire passer ».

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
