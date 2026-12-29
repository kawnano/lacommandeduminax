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
