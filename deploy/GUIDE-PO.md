# Guide pas à pas · Ce que le PO fait lui-même

*Agent mise-en-ligne. Fais une étape à la fois, et dis-moi quand elle est faite : je te donne alors la suivante, avec les détails exacts. Je ne vois, ne lis et ne tape jamais tes mots de passe ni tes clés.*

Avant de commencer : réponds aux questions de `deploy/PLAN-MISE-EN-LIGNE.md` (adresse, engagement, sauvegarde, dépôt public ou privé).

---

## Étape 1 · Choisir (fait le 16/12/2026)
Choisis l'adresse principale, l'adresse courte éventuelle, et « sans engagement » ou « 12 mois ». Mes recommandations sont dans le plan.

## Étape 2 · Créer ta clé SSH (sur ton Mac, 2 minutes) (fait)
Une clé SSH, c'est une paire de fichiers qui remplace le mot de passe pour entrer sur le serveur : une partie **privée**, qui ne quitte jamais ton Mac, et une partie **publique**, qu'on peut donner sans risque.
1. Ouvre l'application **Terminal**.
2. Tape : `ssh-keygen -t ed25519 -C "minax-po"` puis Entrée.
3. Appuie sur Entrée pour garder l'emplacement proposé, puis choisis une phrase secrète (tu ne la verras pas s'afficher, c'est normal). Note-la dans ton gestionnaire de mots de passe.
4. Tape : `cat ~/.ssh/id_ed25519.pub` puis Entrée. La ligne qui s'affiche (elle commence par `ssh-ed25519`) est ta clé **publique** : c'est elle que tu colleras chez OVHcloud.

Ne partage jamais le fichier `id_ed25519` sans `.pub` : c'est ta clé privée.

## Étape 3 · Créer ton compte OVHcloud (fait)
1. Va sur [ovhcloud.com](https://www.ovhcloud.com/fr/) → « Mon compte » → « Créer un compte ».
2. Active la **double authentification** (Espace client → ton nom → Sécurité). C'est ce compte qui contrôle le site : il mérite cette protection.

## Étape 4 · Acheter le ou les noms de domaine (fait le 16/12/2026 : `lacommandeduminax.com`)
1. Sur [la page des noms de domaine](https://www.ovhcloud.com/fr/domains/), cherche l'adresse choisie.
2. Si `lacommandeduminax.com` est encore libre, ajoute-la au panier (les autres adresses, plus tard).
3. Refuse les options : hébergement web, e-mail et autres services. On n'en a pas besoin.
4. Garde la gestion des adresses (la « zone DNS ») chez OVHcloud : c'est inclus.
5. Si une adresse n'est plus libre, arrête-toi et dis-le-moi : on choisira une autre option.

## Étape 5 · Commander le serveur VPS-1 (fait le 16/12/2026 : Erith, IPv4 `51.38.70.134`)
1. Sur [la page VPS](https://www.ovhcloud.com/fr/vps/), choisis **VPS-1**.
2. Engagement : selon ton choix de l'étape 1.
3. Localisation : **Europe (Royaume-Uni - Erith)**, la seule disponible le 16/12/2026.
4. Système : **Debian 13** (ou la Debian la plus récente proposée), **sans application préinstallée**.
5. Clé SSH : colle la clé publique de l'étape 2.
6. Options : aucune (sauf si tu as choisi la sauvegarde Premium).
7. Une fois le serveur livré (OVHcloud envoie un e-mail), donne-moi **son adresse IPv4 et son adresse IPv6**. Ce ne sont pas des secrets : elles servent à fabriquer le tableau de l'étape 6.

## Étape 6 · Faire pointer les adresses vers le serveur (fait le 16/12/2026)
`lacommandeduminax.com`, `www` et `preprod` pointent vers `51.38.70.134` et `2001:41d0:801:2000::5859`.

## Étape 7 · Installer et sécuriser le serveur (depuis ton Mac, environ 10 minutes)
Un seul script fait tout : mises à jour, connexion par clé uniquement, pare-feu, Docker, base de données, HTTPS, sauvegarde de nuit. Il crée aussi, sur ton Mac, les deux clés de déploiement.
1. Ouvre **Terminal** et va dans le dossier du projet (celui de Codex), par exemple : `cd ~/chemin/vers/lacommandeduminax`
2. Mets-le à jour : `git pull`
3. Lance : `bash deploy/serveur/installer-depuis-le-mac.sh`
4. Il te demande de choisir une **phrase secrète pour la clé de production**. Choisis-en une solide et garde-la dans ton gestionnaire de mots de passe : elle sera demandée à chaque mise en production. C'est ce qui garantit que toi seul peux la lancer.
5. À la fin, il affiche :
   - deux **variables** (`SERVEUR_HOTE` et `SERVEUR_CLE_HOTE`) pour l'étape 8 ;
   - deux clés `CLE_REPONSES` : **copie-les dans ton gestionnaire de mots de passe**. Elles protègent les réponses secrètes et ne sont pas dans les sauvegardes. Ne les envoie à personne, ni à Claude ni à Codex.

Si quelque chose bloque, copie le message d'erreur (jamais une clé) et donne-le à Claude.

## Étape 8 · Brancher GitHub sur le serveur (5 minutes)
Dans le dépôt GitHub → **Settings** → **Secrets and variables** → **Actions** :
1. Onglet **Variables** → **New repository variable**, deux fois : `SERVEUR_HOTE` puis `SERVEUR_CLE_HOTE`, avec les valeurs affichées à l'étape 7.
2. Onglet **Secrets** → **New repository secret** : nom `SSH_PREPROD`. Pour la valeur, tape dans Terminal `pbcopy < ~/.ssh/minax-preprod`, puis colle avec Cmd+V.
3. Ensuite, efface la copie de cette clé sur ton Mac : `rm ~/.ssh/minax-preprod` (GitHub la garde). **Ne touche pas à `~/.ssh/minax-production`.**

Cette clé ne peut que mettre à jour la préproduction : même si elle fuitait, la production resterait protégée.

## Étape 9 · Première préproduction
Rien à faire : à la prochaine fusion dans `main`, le site part tout seul sur `https://preprod.lacommandeduminax.com`. Claude te dit quand c'est le cas.

## Ensuite, à chaque mise en production
Suis `deploy/MISE-EN-PRODUCTION.md` : la répétition (une fois), le jour J, et quoi faire si ça se passe mal. Le dossier du projet sur ton Mac est `~/Document/minax-installation`.

**Ajouter un secret plus tard** : `ssh debian@lacommandeduminax.com`, puis `sudo minax-secret preprod NOM_DU_SECRET`. La valeur ne s'affiche pas. Tant que la production n'est pas lancée, n'utilise pas `minax-secret production` (il essaierait de la démarrer) : Claude te donne une commande qui écrit le secret sans rien démarrer.

**Brancher TMDB** (films et séries) : le secret s'appelle `TMDB_JETON` (le « API Read Access Token » de ton compte TMDB, pas la courte « API Key »). Il va dans `preprod.env` et `production.env`.

**Brancher YouTube** (vidéos et chaînes) : le secret s'appelle `YOUTUBE_CLE` (la clé d'API Google Cloud, restreinte à « YouTube Data API v3 »). Même chemin : `sudo minax-secret preprod YOUTUBE_CLE`.

**Brancher l'import YouTube Music** (Recos) : trois secrets, `GOOGLE_ID`, `GOOGLE_SECRET` et `CONTACT_SITE` (l'adresse montrée sur la page « Tes données »). Dans la console Google Cloud, sur le projet de la clé YouTube : portée `https://www.googleapis.com/auth/youtube`, audience External puis « Publish app », et un client « Web application » avec les adresses de retour `https://preprod.lacommandeduminax.com/api/recos/youtube/retour` et `https://lacommandeduminax.com/api/recos/youtube/retour`.

**Restaurer une sauvegarde** : voir `deploy/RESTAURER.md`.

**Brancher Discord** (tierlists) : dans Discord, Paramètres du serveur, Intégrations, Webhooks, Nouveau webhook ; choisis le salon, puis « Copier l'URL du webhook ». Le secret s'appelle `DISCORD_TIERLIST`, et cette adresse ne se partage pas : qui l'a peut écrire dans le salon. Même chemin : `sudo minax-secret preprod DISCORD_TIERLIST`.

**Prénoms de la bande** : ils ne sont jamais dans le dépôt (public) et ne s'affichent plus : les figurines portent leur surnom (« Le Roi gobelin »). Le réglage `BANDE_PRENOMS` du serveur (`nain=Prénom;gobelin=Prénom;randonneur=Prénom/Autre`) sert seulement à reconnaître la figurine d'un pseudo. Même chemin : `sudo minax-secret preprod BANDE_PRENOMS`, puis `production`.
