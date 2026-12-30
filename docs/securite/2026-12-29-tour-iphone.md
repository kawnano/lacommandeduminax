# Audit de la Tour de contrôle sur l'iPhone (29/12)

Commit relu : `b55e87a`, branche `claude/project-thread-fvwv51`.

## Verdict : feu orange

**Je n'ai trouvé aucun moyen, pour un inconnu sur Internet, de lancer une mise en production ou de lire le tableau.** Face ID, défis, sessions et choix des versions tiennent.

Ne pas ouvrir `tour.<domaine>` tant que les six problèmes importants (I1 à I6) ne sont pas corrigés, et que l'accord du PO n'est pas consigné (voir « Condition »). Aucun problème bloquant pour le site lui-même.

## Comment j'ai vérifié
- **Testé** : garde et page lancés dans un dossier temporaire, avec un faux déployeur ; `minax-deployer` lancé avec un faux Docker. Les 13 tests existants passent.
- **Lu seulement** : tout ce qui dépend de systemd, de Caddy, du vrai serveur, du Mac et d'un vrai iPhone. Rien n'a été essayé à travers Caddy.

## Problèmes importants

### I1. La page peut commander Caddy, donc tout le site
- **Où** : `deploy/tour/minax-tour-page.service` lignes 31 à 33 ; `deploy/Caddyfile` lignes 6 à 12 (aucun réglage `admin`) ; `deploy/compose.yml` (Caddy en `network_mode: host`).
- **Attaque** : Caddy a par défaut une commande d'administration sans mot de passe sur `localhost:2019`. La page a droit à tout `localhost`. Une faille dans `page.py` suffirait donc à changer la configuration de Caddy : détourner le site des amis, lire mots de passe et sessions. L'utilisateur « sans aucun droit » en aurait beaucoup.
- **Vérifié** : lu seulement. Je n'ai pas trouvé de faille permettant de prendre `page.py`.
- **Correction (mise-en-ligne)** : ouvrir le port 3002 par une unité `minax-tour-page.socket` et mettre `PrivateNetwork=true` sur la page. Elle garde la prise du garde et perd tout le réseau. Vérifier ensuite que la page ne joint plus 2019, 3000 ni 3001.

### I2. Une soixantaine de connexions lentes coupent la Tour
- **Où** : `deploy/tour/page.py` lignes 67, 110 et 139 ; `TasksMax=64` dans `minax-tour-page.service` ligne 12.
- **Attaque** : un inconnu annonce 16 000 octets et les envoie un par un. Le délai de 15 s repart à chaque octet. Les 64 places sont prises et le PO ne peut plus entrer ni revenir en arrière.
- **Vérifié** : testé sur la page seule, limitée à 64 tâches. 70 connexions lentes : tout visiteur refusé pendant les 33 s de l'essai, retour à la normale à leur fermeture. Derrière Caddy, l'effet exact reste à mesurer.
- **Correction (mise-en-ligne)** : durée totale maximale par requête (5 s) dans `page.py` ; `request_buffers 16KB` dans `tour.caddy` ; `timeouts { read_body 10s }` dans le Caddyfile, en tenant compte des envois de photos ; peu de connexions par adresse.

### I3. Redémarrer le garde pendant une mise en ligne peut empêcher le retour automatique
- **Où** : `deploy/tour/minax-tour-garde.service` lignes 13 et 20 ; `deploy/tour/preparer-tour.sh` ligne 55 ; `ecrire_valeur` dans `deploy/serveur/minax-deployer` ligne 58.
- **Scénario** : avec `PrivateTmp=true`, systemd efface le dossier temporaire à l'arrêt du service. La mise en ligne continue (`KillMode=process`), mais son prochain `mktemp` échoue et le script s'arrête. Si la nouvelle version est malade, l'ancienne ne revient pas. Relancer l'installation de la Tour pendant une mise en ligne suffit.
- **Vérifié** : conséquence testée (dossier effacé en cours de route : la version malade reste en place ; sans effacement, l'ancienne revient). L'effacement par systemd est lu, pas testé.
- **Correction (mise-en-ligne)** : dans `minax-tour-lancer`, mettre `TMPDIR` dans un dossier de `etat/tour/` ; dans `preparer-tour.sh`, prendre le verrou `etat/verrou` avant de toucher au déployeur, aux services et au Caddyfile.

### I4. La clé de préproduction choisit ce que le PO lit avant de confirmer
- **Où** : `deploy/serveur/minax-deployer` lignes 160 à 166 ; `garde.py` lignes 266 à 282 et 369 à 375.
- **Attaque** : quelqu'un vole la clé de préproduction (secret GitHub). Il envoie une version piégée avec un faux `versions.txt` : « Version 233, Correction des ballons ». Le PO confirme avec Face ID. Le `compose.yml` et le `Caddyfile` de cette version sont alors appliqués, ce qui donne le contrôle du serveur. Ce chemin existait déjà depuis le Mac, mais les titres y viennent de la copie du projet : une version étrangère à `main` n'y a ni titre ni numéro.
- **Vérifié** : testé avec un faux Docker. Version inventée, titre crédible, `compose.yml` et adresse `tour.` du paquet appliqués. Un `versions.txt` en lien symbolique est bien ignoré.
- **Correction (mise-en-ligne, dev-back)** : avant `defi-lancer`, le garde vérifie auprès de GitHub (dépendance déjà autorisée) que la version est dans `main`, et prend les titres là. Il refuse sinon. Ce contrôle ne prouve pas le contenu de l'image : pour cela, signer le paquet, ou refuser qu'une version change `compose.yml` et `Caddyfile` sans passer par le Mac.

### I5. N'importe qui peut empêcher le PO d'entrer
- **Où** : `deploy/tour/garde.py` lignes 136, 137, 150 et 383.
- **Attaque** : la réserve garde 5 000 défis d'entrée et efface les plus anciens. Un inconnu en demande plus de 5 000 pendant que le PO regarde Face ID : le sien disparaît (« Trop tard, recommence »). Une session déjà ouverte n'est pas touchée.
- **Vérifié** : testé en direct sur la page. 5 120 demandes en 5,5 s, puis une vraie signature refusée.
- **Correction (mise-en-ligne)** : ne plus stocker les défis non utilisés. Donner un défi daté et authentifié par une clé secrète du garde, et ne retenir que ceux déjà utilisés. Ajouter une limite par adresse.

### I6. Un site malade peut bloquer la Tour, au moment où il faut revenir en arrière
- **Où** : `deploy/tour/garde.py` lignes 346 à 355 et 375.
- **Scénario** : le délai de 6 s repart à chaque octet reçu. Un site qui répond au compte-gouttes, préproduction comprise, retient tout le tableau. La page abandonne à 75 s : ni versions, ni bouton. Le garde suit aussi les redirections : un site piraté peut lui faire visiter une adresse locale du serveur (lecture seule, réponse non transmise).
- **Vérifié** : testé. Tableau rendu en 64 s avec deux sites lents ; redirection suivie jusqu'à un autre port local.
- **Correction (mise-en-ligne)** : mesurer les deux sites en parallèle avec une durée totale de 6 s, refuser les redirections, et rendre versions et `possibles` même si une mesure échoue.

## Problèmes mineurs

| N° | Où | Problème | Vérifié | Correction (mise-en-ligne) |
|---|---|---|---|---|
| M1 | `garde.py` lignes 301 et 306 | La fin est lue dans le texte du déroulé. Une image de migration qui écrit `FIN 0` fait croire au succès et permet un second lancement ; le verrou du déployeur évite deux mises en service simultanées. | Testé | Écrire le code de fin dans un fichier à part. |
| M2 | `garde.py` lignes 388 à 440 | Une page piratée voit passer le code de liaison et peut relier sa propre clé, puis lancer sans le PO, mais seulement les deux versions permises. Elle peut aussi montrer « Entrer » et faire signer un lancement. Le commentaire « elle ne décide de rien » est trop optimiste. | Testé (vol du code, en parlant à la prise) | I1 réduit le risque. Afficher sur le Mac chaque appareil relié avec son heure, dès la liaison. Limite à écrire dans la décision. |
| M3 | `preparer-tour.sh` lignes 61 à 74 | Coupé entre l'ajout au Caddyfile et le rechargement, il ne recharge jamais Caddy à la relance (`tour.` est déjà là). Un `tour.caddy` modifié n'est pas repris non plus. | Lu | Préparer le Caddyfile à côté, le valider, le remplacer, et toujours recharger. |
| M4 | `minax-deployer` lignes 229 et 238 | L'envoi d'un paquet garde le verrou : un envoi bloqué fait attendre un retour en arrière jusqu'à 10 min, puis le fait échouer. Existait avant la Tour. | Testé (attente) | Recevoir le paquet avant de prendre le verrou. |
| M5 | `minax-tour-garde.service` | Aucune limite de mémoire ni de tâches, et `lancement.log` est relu en entier à chaque suivi. | Lu | Limiter les connexions dans le garde et ne lire que la fin du fichier. Un `MemoryMax` compterait aussi la mise en ligne. |
| M6 | `garde.py` ligne 53, `minax-tableau` lignes 104 à 106 | La session dure 30 jours et montre pseudos et temps passé des cinq plus actifs, sans nouveau Face ID. Un iPhone déverrouillé suffit. Le retrait de l'iPhone ne demande pas Face ID non plus. | Lu | Session de 7 jours, ou Face ID à l'ouverture ; n'envoyer que les champs affichés. |
| M7 | `minax-deployer` ligne 121, `tour.js` ligne 325 | En cas d'échec, 40 lignes du journal du site arrivent sur l'iPhone, et « Copier pour Claude » copie tout le déroulé. Une donnée personnelle peut s'y trouver. | Lu | Garder ces lignes sur le serveur, montrer seulement l'étape et l'erreur. |
| M8 | `tour.js` ligne 87 | Un titre rempli d'espaces fige la page : 2,4 s pour 80 000 espaces, et le temps quadruple environ quand la longueur double. Il faut la clé de préproduction. | Testé (Node) | Couper chaque titre à 200 caractères avant de le traiter. |
| M9 | `garde.py` ligne 448 | Certains textes (accents en grand nombre, caractère invalide) donnent une erreur 500 et une ligne de journal. Sans conséquence. | Testé | Répondre 400. |

## Condition : l'accord du PO
`docs/decisions/a-trancher/2026-12-29-production-depuis-l-iphone.md` est toujours à trancher et dit que rien n'est ouvert avant son accord. `AGENTS.md` dit encore que la production part uniquement du Mac. Le chef de projet doit consigner l'accord et corriger la règle avant l'ouverture. À rappeler au PO : le code de l'iPhone peut remplacer Face ID, et la clé d'accès suit son compte Apple.

## Ce qui tient
- **Signature** : refusés, testés : signature vide, nulle ou au format abîmé, autre clé, autre origine, `crossOrigin`, sans Face ID, mauvais genre, défi rejoué, défi d'une autre version. Clés RSA, Ed25519, P-384 et courbe à paramètres libres refusées. Le garde n'analyse pas de CBOR : rien à piéger là. Le compteur est ignoré, ce qui est normal pour une clé synchronisée.
- **Code de liaison** : 192 bits, 5 minutes, une seule fois, gardé sous forme d'empreinte. Il passe après le `#` de l'adresse, donc absent des journaux d'accès. Le deviner est irréaliste.
- **Sessions** : jeton de 256 bits, gardé sous forme d'empreinte ; cookie `__Host-`, `HttpOnly`, `Secure`, `SameSite=Strict`.
- **Demandes venues d'un autre site** : origine exacte exigée, y compris contre le site principal et la préproduction, que `SameSite` seul n'arrêterait pas.
- **Injection** : version limitée à 40 caractères hexadécimaux, aucune commande construite avec du texte reçu.
- **Texte piégé dans la page** : titres, pseudos et déroulé passent par `ech()`, et la politique de contenu interdit tout script ajouté (lu).
- **Conteneur du site piraté** : pas d'accès à la prise du garde ni au port 3002 (lu). Il lui reste I6.
- **Prise du garde** : `0660`, groupe `minax-tour`. Lui parler ne suffit pas pour lancer : il faut une signature, ou un code de liaison en cours (M2).
- **Fichiers** : registre et journal de la Tour en `0600`, dossier en `0700` (testé) ; programmes à root (lu).
- **Secrets** : aucun dans le code du commit, ni dans les journaux du garde. L'adresse de la base passe dans les arguments de `docker run` (existait avant) ; `ProtectProc=invisible` la cache à la page.

## À refaire avant l'ouverture
Une fois I1 à I6 corrigés : relire les corrections, ajouter leurs tests, puis essayer sur le serveur les connexions lentes à travers Caddy et l'isolement réseau de la page.

---

# Relecture des corrections (29/12)

Commit relu : `4d5d95d`. L'audit ci-dessus est inchangé.

## Verdict : feu orange, une seule correction avant d'ouvrir

I1, I2, I3, I5 et I6 sont corrigés. **I4 se contourne par un lien symbolique (N1).** Ne pas ouvrir `tour.<domaine>` avant de l'avoir corrigé. N2 est à corriger dans la même passe : la Tour pourrait refuser toute nouvelle version sans se réparer seule. Aucun moyen trouvé, pour un inconnu, de lancer ou de lire.

**Testé** : copie du garde, de la page et du déployeur dans un dossier temporaire, dépôt local, faux Docker ; les 32 tests du dossier passent. **Lu seulement** : systemd, Caddy, GitHub, le Mac, un vrai iPhone.

## Ce que les corrections laissent ou ajoutent

### N1. Important : la configuration comparée à `main` peut changer après la comparaison
- **Où** : `deploy/tour/garde.py` lignes 347 à 358 ; `deploy/serveur/minax-deployer`, `recevoir_paquet` et `appliquer_configuration`.
- **Attaque** : avec la clé de préproduction, on envoie une version de `main` que le serveur n'a pas encore reçue. Dans le paquet, `compose.yml` est un lien vers un fichier que le conteneur de préproduction peut écrire (son dossier `donnees/preprod/fichiers`, qu'il peut rendre lisible). Le fichier est conforme pendant la comparaison, puis changé avant la copie. Le PO confirme avec Face ID, avec le vrai titre sous les yeux, et la configuration piégée s'applique : contrôle du serveur.
- **Vérifié** : testé à partir du lien déjà posé dans `versions/<version>/config`. Le garde propose la version, puis le `compose.yml` changé est appliqué. Un fichier ordinaire différent de `main` est bien refusé.
- **Lu seulement** : la réception du lien par `tar` (celui de mon environnement remplace les liens par des fichiers ; le contrôle du déployeur ne regarde que les noms), les droits du dossier de préproduction, et le moment exact du changement.
- **Correction (mise-en-ligne)** : dans `recevoir_paquet`, refuser tout ce qui n'est pas un fichier ordinaire, avant le `cp -R`. Dans `meme_configuration`, refuser aussi les liens (`O_NOFOLLOW`, dossiers compris), car des versions sont déjà sur le serveur. Ajouter le test.

### N2. Mineur : la copie du dépôt peut rester cassée
- **Où** : `garde.py` lignes 328 à 336.
- **Scénario** : une coupure entre `git init` et les réglages, ou un arrêt brutal qui laisse `refs/heads/main.lock`. Chaque mise à jour échoue ensuite, même en relançant l'installation, alors que le message dit « le garde réessaiera seul ». Plus aucune nouvelle version ne peut partir de l'iPhone. Le retour en arrière et le Mac marchent toujours.
- **Vérifié** : les deux cas testés, en créant l'état cassé à la main.
- **Correction** : préparer la copie à côté puis la renommer ; en cas d'échec avec une copie abîmée, l'effacer et la refaire.

### N3. Mineur : la limite par adresse se contourne en IPv6 abrégé
- **Où** : `page.py` lignes 116 à 119.
- **Scénario** : `2001:db8::1:2:3:4` et `2001:db8::5:6:7:8` sont dans le même réseau mais comptent pour deux. Seuls certains réseaux, avec des zéros à cet endroit, le permettent. L'effet se limite au nombre de demandes.
- **Vérifié** : testé sur la fonction.
- **Correction** : calculer le réseau `/64` avec le module `ipaddress`.

### N4. Mineur : un échec passager de Caddy retire la Tour à la mise en ligne suivante
- **Où** : `preparer-tour.sh` lignes 68 et 78.
- **Scénario** : si le rechargement échoue, `tour.caddy` est effacé même s'il existait avant. Le Caddyfile est bien remis, mais la prochaine mise en production n'y ajoute plus la Tour.
- **Vérifié** : lu.
- **Correction** : remettre l'ancien `tour.caddy`.

### N5. Mineur : dossier temporaire commun à deux lancements
- **Où** : `minax-tour-lancer` lignes 11 à 13 ; `garde.py` lignes 494 à 502.
- **Scénario** : si le garde s'arrête juste entre le départ du lanceur et l'écriture de `lancement.json`, un second lancement est accepté et efface le dossier temporaire du premier. C'est I3, sur une fenêtre infime.
- **Vérifié** : lu.
- **Correction** : un dossier par lancement (`mktemp -d`), effacé à la fin.

## État de chaque point

| Point | État | Vérifié |
|---|---|---|
| I1 | Corrigé | Testé : la page répond par un port hérité, dans un réseau vide, et ne joint plus l'adresse locale. L'unité systemd est lue. |
| I2 | Corrigé | Testé sur la page seule (70 connexions lentes, places rendues). `request_buffers` est lu. |
| I3 | Corrigé, sauf N5 | Présence du dossier testée ; verrou et redémarrage par systemd lus. |
| I4 | **Incomplet : N1** | Testé : hors de `main` ou fichier différent refusé ; lien accepté. |
| I5 | Corrigé | Testé : 6 000 demandes n'effacent rien ; 50 usages simultanés du même défi, un seul accepté ; défi modifié, périmé ou d'un autre garde refusé. |
| I6 | Corrigé | Testé : site au compte-gouttes, tableau cassé, redirection non suivie. |
| M1 | Corrigé | Testé. |
| M2 | Réduit, limite écrite dans la décision | Affichage sur le Mac lu. |
| M3 | Corrigé, sauf N4 | Testé : un seul bloc après trois passages, une ligne vide de plus à chaque fois, sans effet. Validation et rechargement lus. |
| M4 | Non traité, assumé | Voir plus bas. |
| M5 | Corrigé | Lu. |
| M6 | En partie | Lu. Session de 7 jours. L'usage et l'état du serveur partent toujours en entier, et retirer l'iPhone ne demande pas Face ID. Acceptable. |
| M7 | Corrigé | Testé. Une ligne très longue, coupée au début, pourrait encore montrer sa fin (lu). |
| M8 | Corrigé | Lu. |
| M9 | Corrigé | Lu. |

**X-Forwarded-For** : le Caddyfile ne déclare aucun relais de confiance, donc Caddy remplace l'en-tête reçu. Un visiteur ne peut pas choisir son adresse (lu).

## Les choix assumés
- **Session de 7 jours** : d'accord.
- **M4 reporté** : d'accord, puisqu'il existait avant. En faire une tâche : un envoi bloqué retarde aussi un retour en arrière depuis l'iPhone.
- **Images non signées** : acceptable, mais la limite est trop peu claire dans la décision. Écrire la conséquence : quelqu'un qui vole la clé de préproduction peut envoyer un site piégé sous le vrai titre d'une version de `main`. Si le PO le lance, ce site lit la base et les secrets de production. Ni le Mac ni l'iPhone ne le montrent.
- **Accord du PO** : la décision est consignée. Elle doit être dans le commit fusionné, avec les règles corrigées.

## Suite donnée à la relecture (mise-en-ligne, 29/12)
Écrit par celui qui a corrigé, pas par l'auditeur.

| N° | Correction | Vérifié |
|---|---|---|
| N1 | Liens et fichiers spéciaux refusés à la réception du paquet, à la vérification par le garde et à la mise en service | Testé (lien interne à la réception ; lien vers un autre fichier pour les deux autres) |
| N2 | Une copie du dépôt abîmée est refaite à côté, puis remplacée | Testé (verrou resté, fichier manquant) |
| N3 | Réseau `/64` calculé par `ipaddress` | Testé (adresses abrégées) |
| N4 | `tour.caddy` n'est remplacé qu'une fois accepté par Caddy | Rejoué avec un Caddy simulé |
| N5 | Un dossier temporaire par lancement | Lu |

Reste à voir sur le vrai serveur, à l'installation : systemd, Caddy et un vrai iPhone.
