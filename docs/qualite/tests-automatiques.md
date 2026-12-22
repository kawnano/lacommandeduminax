# Tests automatiques : ce qui est couvert et comment les lancer

*Tenu par le testeur. Mis à jour le 18/12/2026.*

Chaque pull request rejoue tous les parcours ci-dessous dans un vrai navigateur, sur une base PostgreSQL neuve. Un parcours cassé bloque la fusion et la préproduction.

## Ce qui est couvert
| Parcours | Fichier (`tests/navigateur/`) |
|---|---|
| Visiteur sans compte : pages réservées qui invitent à se connecter, données refusées, réinitialisation (lien incomplet, faux, mots de passe différents) | `visiteur.spec.ts` |
| Inscription et connexion par mot de passe, pseudo pris, mauvais mot de passe, saisie avant la fin du chargement (PR 44), retour à la page demandée (PR 79) | `compte.spec.ts` |
| Profil : figurine, vraie photo réduite par le serveur, fichier refusé, retirer, nom affiché (déjà pris), mot de passe | `profil.spec.ts` |
| Accueil visiteur et membre, logo, une seule action rouge | `accueil.spec.ts` |
| Parties en cours : l'affiche arrive chez les amis, on entre en un toucher, partie cachée, duel lancé | `parties.spec.ts` |
| Qui est en ligne : deux membres se voient, défier, rejoindre sa partie, « Visible en ligne » éteint puis rallumé, Inviter au bas de la liste | `en-ligne.spec.ts`, `partage.spec.ts` |
| Propositions : piste des thèmes, adresse et retour arrière, note qui avance seule, mot, choix multiples, idées de l'équipe, 3 choix au plus, retirer, recherche dans les catalogues (simulés), titre libre, YouTube (vidéos et chaînes), cloche, mouvements réduits, écran Merci, Mes réponses, avancement sur l'accueil | `propositions.spec.ts` |
| Extraits musicaux : bouton lecture sur les idées (PR 72), barre de lecture, couper, son coupé en changeant de question | `propositions.spec.ts` |
| Saisie avant la fin du chargement dans les questions (PR 48) | `questionnaire.spec.ts` |
| Réseau : envoi raté pendant une mise à jour réessayé (PR 68), deux échecs = « Le site vient d'être mis à jour » + Recharger, hors connexion, idées qui ne chargent pas + Recharger | `reseau.spec.ts` |
| Pages cachées gardées par Next : menu du bas, en-tête et fond identiques après les questions et le récap (PR 70 et 71) | `navigation.spec.ts` |
| Récap « Mon année » : ouverture, lecture jusqu'à la carte, image, fermeture, chacun le sien | `recap.spec.ts`, `navigation.spec.ts` |
| Récaps en cartes : règles de tout paquet (secret, édition une seule fois, vocabulaire, avant/après) en tests unitaires ; fin des nominations, paquet (pieds, en-têtes, secret, clavier, mouvements réduits, partage, export), routes d'export ; après la cérémonie, carte face cachée puis retournée (`docs/taches/T-tests-recap-cartes.md`) | `recap-cartes.spec.ts`, `edition/edition-complete.spec.ts`, `tests/unitaires/cartes-regles.test.ts` |
| Éditions passées : palmarès 2025 un thème par écran, image PNG, diaporama (suivante, précédente, clavier, son, adresse d'une diapo, quitter) | `historique.spec.ts` |
| Admin : réservé, étapes, dates affichées sur l'accueil, lien de cérémonie, participation, retrait d'une proposition hors sujet, lien de récupération (utilisé une seule fois), organisateur, désactiver et réactiver | `admin.spec.ts` |
| Édition complète, 1 admin et 3 amis : propositions, nommés, rouvrir les propositions, vote (podium, modifiable, secret, extraits, 390 px), Merci du vote, cérémonie (résultats cachés aux amis, diaporama, « Voir la vidéo » YouTube sans contacter YouTube avant le clic), palmarès publié, image, 2026 dans l'historique, récap après le vote | `edition/edition-complete.spec.ts` |
| Son : rien avant un geste, musique qui démarre, réglage qui la coupe pour de bon et reste gardé, volume qui la rallume, bouton dans un jeu plein écran | `son.spec.ts` |
| Confort iPhone : cibles de 44 px, pas de zoom forcé, pas d'emoji, pas de défilement de côté, menu du bas, mouvements réduits | `iphone.spec.ts` |
| Vitesse ressentie sur téléphone (bloquante) et poids (information) de chaque page | `budgets.spec.ts` (voir `budgets.md`) |

Vérifié le 17/12 : ces tests échouent bien si l'on remet les bugs des PR 68, 70/71 et 72.

## Pas encore couvert
- Passkeys (Face ID, Touch ID) : le navigateur des tests n'en a pas ; couvertes par les tests unitaires du serveur.
- Envoi d'une photo ou vidéo dans les questions « moment » (testé par les tests unitaires des fichiers).

## Comment ça tourne sur GitHub
Tout en parallèle, environ 2 min 30 :
- lint et types, tests unitaires, image Docker ;
- suite principale sur ordinateur (Chromium), coupée en 3 morceaux joués en même temps ;
- édition complète, d'un bloc, sur sa propre base ;
- Safari (iPhone), en 3 morceaux, seulement sur `main` (vérification « Safari sur main », `safari.yml`, à part de la préproduction pour ne pas la retarder), qui signale sans bloquer et doit être vert avant la production. Ce contrôle est fait par Claude sur la version livrée avant de la donner au PO : ni `deploy/production.sh` ni la Tour de contrôle ne lisent les résultats de GitHub. Pas sur chaque PR : les minutes de GitHub Actions sont comptées (2 000 par mois pour un dépôt privé, épuisées le 17/12).

Deux fichiers tournent dans le job de l'édition complète, après elle, chacun seul sur la machine (19/12) : les mesures de vitesse (`budgets.spec.ts`), qu'un test lancé à côté faussait, puis l'atelier de la figurine (`atelier.spec.ts`), dont les dessins sans carte graphique occupent tout le processeur.

La suite principale part d'une base où un projet « preparation » a importé les éditions, créé un administrateur et ouvert les propositions de 2026 (`preparation.setup.ts`). L'édition complète fait passer toutes les étapes : elle a besoin de sa propre base.

Les catalogues d'œuvres sont coupés (`CATALOGUE_EXTERNE=non`) : la recherche et les extraits musicaux sont simulés dans le navigateur (`simulerCatalogue`, `simulerExtraits` dans `aide.ts`).

## Lancer en local
Base PostgreSQL neuve, migrations faites, `.env.local` chargé dans le terminal (le serveur autonome ne le lit pas) :
```sh
npm run build
npm run e2e -- --project=ordinateur                 # suite principale (base minax_test neuve)
DATABASE_URL=…/minax_cycle SUITE=edition npm run e2e # édition complète, sur une autre base neuve
```
Relancer la suite principale sur une base où l'édition a dépassé les propositions échoue avec un message clair : repartir d'une base neuve.
