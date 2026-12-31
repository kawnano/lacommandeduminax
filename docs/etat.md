# État du projet

*Tenu par Claude (chef de projet), mis à jour à chaque fusion. Dernière mise à jour : 30/12/2026, 7 h 35 (heure de Paris).*

## En bref
**22/12 : nouvelle navigation, en construction par étapes** (`docs/taches/T-navigation-progression.md`, maquette et raisons dans `docs/design/navigation/`). Étape 1 faite : menu illustré (colonne à gauche sur ordinateur, au pouce sur téléphone), accueil et The Jungles. Étape 2 faite : la commande du jour (trois défis, XP, niveaux et Minax comptés par le serveur, tables `progression` et `gain`). Étape 3 faite : le Bazar (cinq compagnons, quatre auras ; lunettes et poses plus tard). Étape 4 faite : un visiteur garde ses XP en créant son compte. Étape 5 faite : le profil devient une loge (la figurine, le nom, trois portes : Ma tenue, Exploits, Souvenirs) ; connexion, admin et déconnexion passent dans les Réglages. Reste à regarder l'ensemble en préproduction. Jusqu'à la préproduction seulement.

**21/12 : reprendre sur Codex.** La limite de Claude approche ; le PO continue avec Codex (`docs/decisions/validees/2026-12-21-relais-codex.md`). Voir la section « Reprendre sur Codex » plus bas.

**17/12 : nouveau dépôt public, sans aucun nom réel** : `kawnano/lacommandeduminax` (`docs/decisions/validees/2026-12-17-aucun-nom-dans-le-depot.md`). Le compte GitHub du PO s'appelle désormais `kawnano`. L'ancien dépôt, avec tout l'historique et les anciennes PR, est `kawnano/lacommandeduminax-archive` (privé). Ne jamais pousser depuis une copie de l'ancien : recloner, puis reprendre son travail en patch. Les figurines s'affichent par leur surnom (`src/lib/bande.ts`, le PO, 18/12) ; le réglage `BANDE_PRENOMS` du serveur ne sert plus qu'à reconnaître un pseudo. La vitesse ressentie sur téléphone est refaite ici (#2). Fusion dans `main` : garder des commits signés `Claude`, car une fusion « squash » par l'API prend le nom affiché du compte du PO.

Backend V1 fini, serveur et préproduction en service, tous les écrans habillés avec « Le comptoir », les awards avec le jaune et la cloche. Sécurité : feu vert pour la production, en ligne depuis le 17/12 (voir « Infrastructure »). Le logo animé est revenu, allégé (#39).

Préproduction : https://preprod.lacommandeduminax.com (mise à jour à chaque fusion dans `main`).

## Dans `main`
| Quoi | Où |
|---|---|
| Recos : se conseiller films, sons, playlists, restos et bons plans ; Regarder, Écouter, import YouTube Music (#219, #223, #224), validé le 26/12 ; avis plus longs avec les plus et les moins depuis le 30/12 ; bandes-annonces lues sur le site le 31/12 (#243) | `src/app/(site)/recos/`, `src/components/recos/`, `src/server/recos/`, `docs/taches/T-recos.md` |
| Jeux rangés : familles, favoris et derniers joués, sur une seule grille (#222) | `src/components/jeux/Rangements.tsx`, `src/server/jeux-ranges/`, `docs/design/jeux-ranges/` |
| Le bouton inutile : un appui, une surprise au hasard parmi douze (#123) | `src/components/bouton-inutile/`, `docs/design/bouton-inutile/` |
| Socle Next.js 16.5 (T0) | `package.json`, `src/`, `tests/` |
| Vérifications automatiques, Dockerfile, préproduction automatique | `.github/workflows/`, `Dockerfile`, `deploy/` |
| Recherche produit (v2, alignée sur The Jungles) | `docs/recherche/awards-2026.md` |
| Architecture (v2) et cadrage (en partie remplacé) | `docs/architecture/awards-2026.md`, `docs/cadrage/awards-2026.md` |
| Contrat front/back par phases et données simulées (B0), base commune et accès (B1), `/api/sante` (B6) | `src/lib/types.ts`, `src/server/`, `db/`, guide : `docs/architecture/contrat-et-simulation.md` |
| Comptes (B2) : inscription ouverte, mot de passe, passkeys, sessions, réinitialisation par lien, relus par la sécurité | `src/server/auth/`, `src/app/api/auth/`, `docs/securite/2026-12-16-comptes.md` |
| Éditions (B3) : 2026 et l'archive 2025 en fichiers, import automatique | `db/editions/`, `db/importer.ts` |
| Phases (B4) : propositions, nominations, vote secret, cérémonie, palmarès | `src/server/reponses/`, `src/server/chiffrement.ts` |
| Photos et vidéos (B7) : envoi, réduction sur notre serveur, lecture réservée aux membres | `src/server/fichiers/`, `src/app/api/fichiers/` |
| Catalogue d'œuvres (B5) : recherche avec affiches par notre serveur (Deezer, AniList, Steam, Open Library ; TMDB prêt, éteint) | `src/server/catalogue/`, `src/app/api/catalogue/` |
| Ambiance des awards : le jaune et la cloche, dans les questions, le vote et la cérémonie (#38) | `src/components/awards/`, `src/styles/awards.css`, `src/styles/ceremonie.css` |
| Tests d'accès et de secret, limites des envois, IPv6 réglé (#31) | `tests/unitaires/acces/`, `src/server/fichiers/limites.ts`, `deploy/`, `docs/securite/2026-12-16-avant-production.md` |
| Vitesse ressentie sur téléphone moyen en 4G lente, vérifiée sur toutes les pages (le poids est seulement affiché depuis le 17/12), tests de confort iPhone (#37) | `tests/navigateur/budgets.spec.ts`, `tests/navigateur/iphone.spec.ts`, `docs/qualite/` |
| Dossier de la première mise en production (#35) | `docs/livraison/2026-12-16-premiere-production.md`, `deploy/MISE-EN-PRODUCTION.md` |
| Premier lot d'idées de la R&D (#34) | `docs/idees/` |
| Image du palmarès à télécharger (B8), encore en style neutre | `src/server/palmares/`, `src/app/api/editions/[id]/palmares/image/` |
| Design system « Le comptoir » (réglages, composants, polices, figurines) | `docs/design/comptoir/` |
| Interface et usage (17/12, PR 60, 63, 65 et suivante) : piste des thèmes lisible, figurine qui danse à chaque chargement, figurine de la bande en photo de profil (`compte.figurine`, migration 0007), nommés et palmarès un thème par écran, vote sur l'assiette, éditions passées en affiches, participation en anneaux | `docs/taches/T-front-interface-usage.md`, `src/components/jungles/Piste.tsx`, `src/components/ui/Danse.tsx` |
| Tous les écrans, habillés avec « Le comptoir » : accueil, connexion et inscription (passkey, mot de passe en secours), profil, propositions et vote (une question par écran), récap, nommés, palmarès et historique, admin, diaporama 16:9 | `src/app/`, `src/components/`, `src/styles/`, `public/polices/` |
| YouTube dans « Culture & internet » (17/12) : vidéos et chaînes à proposer, liens collés reconnus ; éteint tant que `YOUTUBE_CLE` n'est pas sur le serveur | `src/server/catalogue/sources/youtube.ts`, `docs/taches/T-catalogue-youtube.md` |
| Récap perso « Mon année » façon Wrapped (#64) : story plein écran, image à télécharger, « Mes récaps » dans le profil, copie privée des réponses secrètes à la fin du vote | `src/components/recap/`, `src/app/recap/`, `src/server/reponses/recap.ts`, `docs/design/recap/` |
| Récap v2 (#81) : sommaire, un chapitre et une carte par thème, carte de l'année, musique par chapitre ; avant la cérémonie seulement ses choix, après la bande, les gagnants et le jumeau de goûts | `src/components/recap/`, `src/server/recap/image.tsx`, `docs/design/recap/v2/` |
| Récap de la bande (2025 et chaque édition publiée) : story par thème avec les affiches, cartes à télécharger, depuis l'historique | `src/components/recap/bande.ts`, `src/app/recap/bande/`, `db/importer.ts` |
| Le contrat (17/12, PR 21) : pile du parrain écrite en secret, une cible et une mission quand on veut, preuve, aveu ou vote de la bande, contrats remplis tout seuls sur la Tierlist, widget d'accueil, onglet « Contrat », tampon « Eu » ; choix par défaut à confirmer par le PO | `src/server/contrat/`, `src/app/(site)/contrat/`, `docs/taches/T-contrat.md` |
| La balance (18/12, PR 31) : salons en temps réel sur notre serveur (flux SSE, sans service externe), jeu de cadran à deux bouts, 219 cartes, cartes perso, réglages et minuteurs dans le salon, sans compte ; widget d'accueil | `src/server/salons/`, `src/components/balance/`, `src/app/(site)/jouer/`, `docs/taches/T-la-balance.md` |
| La course du rat (18/12, PR 47) : jeu solo sans fin en plein écran, le rat fuit le contrôleur des impôts dans une rue de ville (figurines animées rendues avec le moteur 3D), record sur l'appareil sans compte, classement des comptes (table `score_course`, migration 0017). 22/12 : tout le jeu en vraie 3D quand l'appareil a une carte graphique (rue PR 106, jeu PR 121) : rat et contrôleur articulés, obstacles en variantes, couloirs plus larges, contrôleur juste derrière le rat au départ, aux faux pas et à la fin ; modèles communs dans `src/components/jeux/decor3d/` et `figurines-articulees.ts`. 22/12 soir (PR 154) : égouts (plaque ouverte rare, obstacles louches, jet d'eau), bus et rampe, bonus aimant / cote x2 / pot-de-vin, en 3D seulement ; avis du PO en jouant attendu | `src/components/course-du-rat/`, `src/server/course-du-rat/`, `docs/taches/T-course-du-rat.md` |
| L'atelier de la figurine (18/12, PR 67) : créer et modifier sa figurine pas à pas (silhouette, peau, cheveux, visage, tête, cou, haut, bas), dessinée en direct par le téléphone ; portrait vérifié par le serveur, rangé en base (table `figurine_perso`, migration 0019) et servi partout | `src/components/atelier/`, `src/lib/atelier.ts`, `src/server/figurine-perso.ts`, `docs/architecture/avatar-figurine.md` |
| Dernier étage (18/12, PR 70) : quiz à paliers joué ensemble en direct, cabine d'ascenseur Art déco, 15 étages, vote à la majorité, capitaine, étages de sécurité, jokers Confiance, Palier et Service, « Descendre avec le gain », sans compte ; sur les salons de La balance ; musique de thé dansant validée par le PO | `src/server/salons/etage/`, `src/components/etage/`, `docs/design/quiz-paliers/`, `docs/taches/T-dernier-etage.md` |
| La lucarne (19/12, PR 73) : foot à grosses têtes en un contre un avec les figurines 3D et leurs 9 pouvoirs, stade de quartier la nuit ; solo (tournoi de 8 matchs, match rapide), classement du meilleur tournoi (table `score_lucarne`, migration 0020), duel en direct par les salons (le serveur fait tourner le match) ; funk de tribune validé par le PO | `src/lib/lucarne/`, `src/components/lucarne/`, `src/server/salons/lucarne/`, `docs/design/lucarne/`, `docs/taches/T-lucarne.md` |
| Plus ou moins (22/12, PR 108 ; 31/12, PR 240) : jeu solo de comparaison avec le Gorille, on touche la carte qui répond à la question ; partie classique ou un des huit thèmes ; 5 032 cartes écrites, dont 3 751 avec une photo libre de Wikimedia Commons ; réserve de cartes remplie en fond depuis TMDB, Deezer et Steam (table `carte_plus`), comptée par `/api/plus-ou-moins/cartes`, classement de la barre la plus lourde (table `score_plus`, migration 0025) ; sans musique tant que le PO n'en a pas écouté | `src/lib/plus-ou-moins.ts`, `src/server/plus-ou-moins/`, `src/components/plus-ou-moins/`, `docs/design/plus-ou-moins/`, `docs/taches/T-plus-ou-moins.md` |
| Le poids lourd (22/12, PR 116) : mêlée à neuf sur un ring de catch en 3D, le dernier debout gagne ; seul contre l'ordinateur sans compte, ou à distance par un salon (le serveur fait tourner le combat, l'ordinateur prend les places vides) | `src/lib/poids-lourd/`, `src/server/salons/poids-lourd/`, `src/components/poids-lourd/`, `docs/taches/T-poids-lourd.md` |
| Le bal masqué (22/12, PR 127) : un mot secret et un intrus, dans une salle de bal en 3D ; deux tours d'indices, puis un vote ou un tour de plus ; seul contre l'ordinateur sans compte, ou à distance à neuf par un salon (les mots restent sur le serveur) ; sans musique tant que le PO ne l'a pas écoutée | `src/lib/bal-masque/`, `src/server/salons/bal-masque/`, `src/components/bal-masque/`, `docs/taches/T-bal-masque.md` |
| Les neuf vies (22/12, PR 117) : platformer vertical du Chat dans une vieille ville la nuit, en vraie 3D ; parcours sans fin, la brume monte, trois vies ; classement de la plus haute montée (table `score_neuf_vies`, migration 0027), records des autres en guirlandes | `src/lib/neuf-vies/`, `src/components/neuf-vies/`, `src/components/jeux/ville3d/`, `docs/design/neuf-vies/`, `docs/taches/T-neuf-vies.md` |
| La tour du Roi gobelin (22/12, PR 71) : jeu idle solo, la mine du Roi en 3D ; piocher, recruter dix métiers (trois après des tours neuves), améliorations, pépite, gains d'absence ; tour neuve et couronnes, décrets ; contenu en listes de données pour ajouter sans fin ; partie gardée sur l'appareil et sur le compte (table `tour_gobelin`, migration 0031), classement des couronnes | `src/lib/tour-gobelin/`, `src/server/tour-gobelin/`, `src/components/tour-gobelin/`, `docs/design/tour-gobelin/`, `docs/taches/T-tour-gobelin.md` |
| Accueil des jeux (19/12, PR 75 et suivante) : kit commun (« ? » et Comment jouer, gestes selon l'appareil, indices de première partie, accueil avec démo qui joue seule, Qui es-tu ? / salon / fin communs, démo à droite sur ordinateur) ; appliqué à La course du rat, La file et Dernier étage ; La balance, Le nain, Le contrat, la Tierlist et La lucarne en cours dans leurs fils | `src/components/jeux/`, `src/styles/jeux.css`, `docs/design/accueil-jeux/`, `docs/taches/T-accueil-jeux.md` |
| Accueil en cercle (21/12, PR 92) : les jeux tournent sans fin, un seul au milieu, voisins flous ; l'affiche des Jungles en vedette | `src/components/jeux/Carrousel.tsx`, `src/styles/accueil.css`, `docs/taches/T-accueil-carrousel-fiches.md` |
| Statistiques personnelles (22/12, PR 120) : dans la porte « Exploits » du profil, la figurine monte sur un chiffre en relief ; parties, victoires, records et temps passé, le détail par jeu dessous, visibles par soi seul | `src/lib/statistiques.ts`, `src/server/progression/statistiques.ts`, `src/components/profil/Exploits.tsx`, `docs/design/statistiques/`, `docs/taches/T-statistiques.md` |
| Fiche de chaque jeu (21/12) : le but et 3 ou 4 étapes en vignettes dans « Comment jouer », pastille « La fiche du jeu » sur l'accueil des jeux | `src/components/jeux/fiche.tsx`, `src/components/jeux/fiches.tsx`, `docs/taches/T-accueil-carrousel-fiches.md` |
| Parties en cours (22/12, PR 122) : l'affiche d'une partie d'amis dans le carrousel et dans Jeux, avec leurs têtes et « Rejoindre » ; visible par défaut, l'hôte peut la cacher ; membres connectés seulement | `src/server/salons/parties.ts`, `src/server/presence/`, `src/components/jeux/CartePartie.tsx`, `docs/design/parties-en-cours/` |
| Affiches des jeux en 3D (22/12, PR 176 à 178 ; visage du Nain refait partout le 23/12, PR 181 et 183, validé) : les treize au niveau du Bal masqué (validées par le PO le 23/12), chacune dans l'univers de son jeu ; décors vides pour « Rejoindre » | `docs/design/affiches-jeux/atelier/` (les scènes), `public/jeux/affiches/`, `src/components/jeux/Scene.tsx`, `src/styles/affiches-jeux.css` |
| Qui est en ligne (22/12, PR 119) : le bouton des amis (point vert ou nombre) ouvre la liste, avec Rejoindre, Défier, la dernière connexion et Inviter ; réglage « Visible en ligne » ; au téléphone, logo seul et Minax avec la figurine dans une pastille | `src/components/site/AmisEnLigne.tsx`, `src/server/en-ligne.ts`, `docs/taches/T-en-ligne.md` |
| Audit technique et corrections des écrans (23/12, PR 210 à 218) : serveur et base plus rapides, salons qui se reconnectent, mémoire de la 3D rendue, images gardées, limites et vérification des parties ; jeux solo, Tierlist et tailles d'écran corrigés ; bulle de l'accueil ; « Créer un salon » toujours utilisable après un retour ; démo 3D en pause dès qu'on part | `docs/taches/T-audit-technique-23-12.md`, `src/components/jeux/connexion.tsx`, `src/components/jeux/useDepart.ts`, `src/components/jeux/plein-jour/depart.ts`, `src/server/salons/flux.ts`, `src/server/dessin.ts` |

**Backend V1 : fini** (B0 à B8).

## Infrastructure
- VPS-1 OVHcloud à Erith (Royaume-Uni), Debian 13, connexion par la clé du PO seulement. Domaine `lacommandeduminax.com` ; DNS `@`, `www`, `preprod` vers le serveur.
- **Serveur et préproduction en service** : Docker Compose (application, PostgreSQL, Caddy), mise à jour automatique à chaque fusion dans `main`.
- Sécurisation du VPS (`T-infra-securiser-vps`) : **terminée**.
- Sauvegarde de nuit : installée, restauration retestée en local (#31). Copie hors serveur : chaque jour sur le Mac du PO, 14 jours gardés (`deploy/sauvegarde/COPIE-SUR-LE-MAC.md`, #41) ; **le PO lance une fois `installer-copie-mac.sh`**.
- **Production en service** depuis le 17/12. Version 258 (`ad560d5a`) en ligne depuis le 31/12 au soir : Plus ou moins refait, bandes-annonces dans Recos, 768 questions de quiz (`docs/livraison/2026-12-31-version-258.md`). Avant elle, la Version 241 (`cd2bb769`), et la Version 235 (`ce2201ba`) en ligne depuis le 30/12 : le même site que la Version 233 (`1bf52b55` : Recos, jeux rangés, Nouvel An, `docs/livraison/2026-12-26-recos-et-jeux.md`), lancée pour essayer la Tour de l'iPhone. Clés de l'import YouTube Music posées par le PO le même jour. Avant elles, la Version 225 (`11dffa50`). Elle part du Mac ou de l'iPhone du PO, par le PO, avec la Tour de contrôle (`deploy/MISE-EN-PRODUCTION.md`).
- Tour de contrôle (22/12) : app du Mac du PO (sonnette dans le Dock) avec les versions en ligne et en préproduction (« Version N », N = rang dans main), ce qui partira, la mise en ligne et le retour en arrière, les stats d'usage, l'état du serveur (mesures toutes les 5 minutes) et l'historique. Installée par `deploy/mac/installer-tour.sh` ; serveur : `deploy/tableau/` (clé `minax-tableau` en lecture seule). Même script et même clé de production que dans Terminal.
- Tour de contrôle sur l'iPhone du PO (en service depuis le 30/12) : page à part `tour.lacommandeduminax.com`, Face ID à chaque lancement, reliée depuis le Mac (`deploy/tour/`, `docs/taches/T-tour-iphone.md`). La production part donc du Mac du PO ou de son iPhone, toujours par lui.

## Reprendre sur Codex
1. Lire `AGENTS.md` (section « Relais »), ce fichier, puis la tâche du chantier dans `docs/taches/` (la plus récente : `T-accueil-carrousel-fiches.md`, qui explique le carrousel et les fiches fichier par fichier).
2. En local : Node 26 (`.nvmrc`), PostgreSQL. Variables comme dans `.github/workflows/verifier.yml` : `DATABASE_URL`, `ORIGINE_SITE=http://localhost:3000`, `RP_ID=localhost`, `DOSSIER_FICHIERS`, `NOM_ENVIRONNEMENT=test`, `CLE_REPONSES` (au moins 32 caractères), `CATALOGUE_EXTERNE=non`. Puis `npm ci`, `npm run db:migrate`, `npm run db:importer`, `npm run dev`. Ouvrir http://localhost:3000 (pas 127.0.0.1 : les salons refusent).
3. Avant une PR : `npm run lint`, `npm run typecheck`, `npm test`, et les tests navigateur touchés (`npx playwright test tests/navigateur/<fichier> --project=ordinateur`, qui construit le site et prépare la base). Vérifier le rendu à 390 px : l'accueil tient sans défiler au téléphone (390 x 664).
4. Une PR par tâche sur une branche `codex/…`, décrite simplement ; tâche et journal (`docs/journal/`) à jour. Aucun prénom, aucun emoji, jamais « la bande » dans les textes visibles.
5. Ouvert au 21/12 : retours du PO sur l'accueil en cercle et les fiches (préproduction) ; PR #90 (figurine IA) et #71 (maquette de la tour, en pause) ne sont pas à fusionner sans lui.

## Qui fait quoi maintenant
| Qui | Quoi | Tâche |
|---|---|---|
| Le PO | essayer la préproduction, donner son avis sur les prototypes, lancer la production quand une version est prête | `deploy/MISE-EN-PRODUCTION.md` |
| Codex | explorations design ponctuelles, sur demande seulement | `docs/design/explorations/` |
| Claude | tous les rôles, interface et tests navigateur compris ; test renforcé de l'accueil (`T-tests-accueil`) ; TMDB dès que le PO a son compte ; idées de la R&D dans `docs/idees/` | `docs/taches/` |

Depuis le 16/12 au soir, Claude reprend tous les rôles (designer et dev-front relancés) et un agent R&D rejoint l'équipe : `validees/2026-12-16-claude-reprend-tous-les-roles.md`.

## PR et branches
- Fusionnées le 16/12 : #5, #2, #7 (qui contient #3, #4 et #1), #8, #9, #11, #12, #13, #14 (installation de Docker), #15 (photos et vidéos), #16 (préproduction marquée réussie), #17 (écrans en version neutre), #18 (image du palmarès), #19 (design system « Le comptoir »), #20 (écrans habillés avec le comptoir), #21 à #26, #27 (8 nommés, retrait d'une proposition hors sujet), #28 (corrections après le test d'une édition complète), #29 (palmarès replié, infobulle des égalités), #30 (logo animé, retiré par #36 car il bloquait Safari), #31 (sécurité avant production), #33 (Claude reprend tous les rôles), #34 (R&D), #35 (dossier de livraison), #36, #37 (tests iPhone et poids), #38 (awards : jaune et cloche), #39 (logo allégé), #41 (copie de la sauvegarde sur le Mac). Fermées sans fusion : #6 (design v1 avec emojis, dépassé), #32 (pistes d'ambiance, reprises dans #38).
- Fusionnées le 23/12 au soir, dans cet ordre : #210 (contient #197, #201 à #204 et #209), #212, #214 (contient #206, #207 et #208), #215, #216, #217, #218. Les PR 197, 201 à 204, 206 à 209 sont donc closes.
- Prototypes du 23/12, en brouillon, à ne pas fusionner sans l'avis du PO : #193 à #196, #198 à #200, #205, #211, #213.
- `codex/reprise-site` : copie de travail de Codex (au commit du socle). Ne pas la modifier ni la supprimer.

## Décisions
- Validées : `docs/decisions/validees/` (38 fichiers au 16/12, dont les règles des phases : 8 nommés), dont **la DA « Le comptoir »** pour le site général, **le jaune et la cloche** pour les awards (`2026-12-16-awards-la-cloche.md`) et **les figurines 3D** de la bande (style validé sur Nain et Chat).
- À trancher : `docs/decisions/a-trancher/` (12 fichiers).

## Reste ouvert
| Sujet | Où | En attendant |
|---|---|---|
| Place des figurines dans le site | `validees/2026-12-16-figurines-3d.md` | l'initiale remplace la tête |
| Vidéos et chaînes YouTube | `validees/2026-12-17-youtube.md` | clé d'API gratuite à créer par le PO, puis `YOUTUBE_CLE` sur le serveur |
| Films et séries sans affiche (TMDB) | `validees/2026-12-16-sources-du-catalogue.md` | compte TMDB gratuit à créer par le PO, puis `TMDB_JETON` sur le serveur |
| Amis en 4G/5G (IPv6) | `docs/securite/2026-12-16-avant-production.md` | réglé dans #31, ne s'applique qu'au premier lancement de la production : vérifier juste après |
| Vidéos dans les « moments » | `a-trancher/2026-12-16-videos-dans-moment.md` | acceptées par défaut (100 Mo, réduites à 720p, 60 s) |
| Instructions du Projet Claude (réglages) | réglages du Projet | elles parlent encore d'« approbation dans GitHub » ; la version à jour est `docs/instructions-projet.md` |

Corrigées le 16/12 : pays du serveur (Erith), sauvegarde OVHcloud hebdomadaire, emojis des documents et de l'accueil, brief réécrit sur The Jungles, règle de production, groupes (pas en V1), nom (The Jungles), images Docker par SSH.

## Test d'une édition complète (16/12)
Joué en local sur une vraie base (8 comptes, toutes les étapes, téléphone et ordinateur) : tout le parcours marche. Corrections dans #28 et #29. Méthode : `docs/taches/T-test-edition-complete.md`.

## Prochaines étapes
1. Le PO : donner son avis sur les prototypes du 23/12 ; envoyer les anciennes tierlists depuis sa page Admin, si ce n'est pas déjà fait.
2. Claude : test renforcé de l'accueil ; image du palmarès aux couleurs du comptoir.
3. Claude : passe de finition (animations, transitions, figurines) ; idées de la R&D à présenter au PO.
4. Le PO, quand il le souhaite : place des figurines, compte TMDB, règles des phases encore ouvertes.
