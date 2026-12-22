#!/bin/bash
# preparer.sh : prépare et sécurise le serveur de La Commande du Minax (Debian 13).
#
# Ne se lance pas à la main : le PO lance deploy/serveur/installer-depuis-le-mac.sh sur son Mac,
# qui envoie le dossier deploy/ et les clés publiques au serveur, puis exécute ce script en administrateur.
# On peut le relancer sans risque : il ne refait que ce qui manque et ne touche jamais aux données ni aux secrets existants.
#
# Ce qu'il fait :
#   1. mises à jour, puis mises à jour de sécurité automatiques ;
#   2. connexion SSH par clé uniquement, pas de connexion directe en administrateur ;
#   3. pare-feu : seuls les ports 22 (SSH), 80 et 443 (site) sont ouverts ;
#   4. Docker (paquets Debian) ;
#   5. utilisateur « deploiement », qui ne peut lancer que minax-deployer, avec une clé par environnement ;
#   6. /srv/minax : configuration, secrets générés sur place, dossiers des fichiers ;
#   7. sauvegarde de nuit ;
#   8. démarrage de PostgreSQL et de Caddy.

set -euo pipefail

PAQUET="${1:?usage : preparer.sh <dossier envoyé par le Mac>}"
DOMAINE="${MINAX_DOMAINE:-lacommandeduminax.com}"
RACINE=/srv/minax
SOURCE="$PAQUET/deploy"
CLES="$PAQUET/cles"
UTILISATEUR_ADMIN="${SUDO_USER:-debian}"

etape() { echo; echo "== $*"; }
erreur() { echo "ERREUR : $*" >&2; exit 1; }

[ "$(id -u)" -eq 0 ] || erreur "à lancer en administrateur (sudo)"
. /etc/os-release
[ "${ID:-}" = "debian" ] && [ "${VERSION_ID:-}" = "13" ] || erreur "prévu pour Debian 13 (trouvé : ${PRETTY_NAME:-inconnu})"
for f in compose.yml Caddyfile postgres/initialiser.sh serveur/minax-deployer serveur/minax-secret \
         sauvegarde/minax-sauvegarder sauvegarde/minax-restaurer sauvegarde/minax-sauvegarde.service sauvegarde/minax-sauvegarde.timer; do
  [ -f "$SOURCE/$f" ] || erreur "fichier manquant dans l'envoi : deploy/$f"
done
for f in minax-preprod.pub minax-production.pub; do
  [ -f "$CLES/$f" ] || erreur "clé publique manquante : $f"
  grep -qE '^ssh-ed25519 [A-Za-z0-9+/=]+( .*)?$' "$CLES/$f" || erreur "clé publique invalide : $f"
done
[ -s "/home/$UTILISATEUR_ADMIN/.ssh/authorized_keys" ] \
  || erreur "aucune clé SSH pour $UTILISATEUR_ADMIN : on ne coupe pas les mots de passe sans clé (risque de se bloquer dehors)"

export DEBIAN_FRONTEND=noninteractive

etape "1/8 Mises à jour du système"
apt-get update -q
apt-get -y -q -o Dpkg::Options::=--force-confold full-upgrade
apt-get -y -q install --no-install-recommends \
  ca-certificates curl openssl jq ufw unattended-upgrades apt-listchanges rclone \
  docker.io docker-cli docker-compose # docker-cli : la commande « docker », à part dans Debian 13
cat > /etc/apt/apt.conf.d/20auto-upgrades <<'CONF'
APT::Periodic::Update-Package-Lists "1";
APT::Periodic::Unattended-Upgrade "1";
APT::Periodic::AutocleanInterval "7";
CONF
cat > /etc/apt/apt.conf.d/52minax-unattended <<'CONF'
// Mises à jour de sécurité automatiques ; redémarrage la nuit seulement si le noyau l'exige.
Unattended-Upgrade::Automatic-Reboot "true";
Unattended-Upgrade::Automatic-Reboot-Time "04:30";
Unattended-Upgrade::Remove-Unused-Dependencies "true";
CONF
systemctl enable --now unattended-upgrades > /dev/null

etape "2/8 Connexion SSH par clé uniquement"
cat > /etc/ssh/sshd_config.d/10-minax.conf <<CONF
# La Commande du Minax : connexion par clé uniquement.
PasswordAuthentication no
KbdInteractiveAuthentication no
PermitRootLogin no
PubkeyAuthentication yes
AllowUsers $UTILISATEUR_ADMIN deploiement copie
MaxAuthTries 3
LoginGraceTime 30
X11Forwarding no
AllowAgentForwarding no
CONF
# La configuration n'est appliquée que si elle est valide (sinon on pourrait se retrouver dehors).
id deploiement > /dev/null 2>&1 || useradd --create-home --shell /bin/bash --user-group deploiement
sshd -t || { rm -f /etc/ssh/sshd_config.d/10-minax.conf; erreur "configuration SSH invalide : rien n'est changé"; }
systemctl reload ssh

etape "3/8 Pare-feu"
ufw default deny incoming > /dev/null
ufw default allow outgoing > /dev/null
ufw limit 22/tcp comment 'SSH' > /dev/null
ufw allow 80/tcp comment 'site (HTTP)' > /dev/null
ufw allow 443/tcp comment 'site (HTTPS)' > /dev/null
ufw allow 443/udp comment 'site (HTTP/3)' > /dev/null
ufw --force enable > /dev/null
ufw status verbose | sed -n '1,20p'

etape "4/8 Docker"
systemctl enable --now docker > /dev/null
docker version --format 'Docker {{.Server.Version}}'
docker compose version
cat > /etc/docker/daemon.json <<'CONF'
{
  "log-driver": "json-file",
  "log-opts": { "max-size": "10m", "max-file": "3" },
  "live-restore": true
}
CONF
systemctl restart docker

etape "5/8 Utilisateur de déploiement"
usermod -aG docker deploiement
passwd -l deploiement > /dev/null
install -d -o root -g root -m 755 /home/deploiement/.ssh
# La clé de la Tour de contrôle (lecture seule, deploy/tableau/preparer-tableau.sh) est gardée si elle existe.
tableau="$(grep -F 'command="/usr/local/bin/minax-tableau"' /home/deploiement/.ssh/authorized_keys 2> /dev/null || true)"
{
  echo "# Chaque clé ne peut lancer que minax-deployer, pour son seul environnement."
  echo "restrict,command=\"/usr/local/bin/minax-deployer preprod\" $(cat "$CLES/minax-preprod.pub")"
  echo "restrict,command=\"/usr/local/bin/minax-deployer production\" $(cat "$CLES/minax-production.pub")"
  [ -z "$tableau" ] || echo "$tableau"
} > /home/deploiement/.ssh/authorized_keys
chown root:root /home/deploiement/.ssh/authorized_keys
chmod 644 /home/deploiement/.ssh/authorized_keys
install -o root -g root -m 755 "$SOURCE/serveur/minax-deployer" /usr/local/bin/minax-deployer
install -o root -g root -m 755 "$SOURCE/serveur/minax-secret" /usr/local/bin/minax-secret

etape "6/8 Dossier /srv/minax"
install -d -o root -g deploiement -m 751 "$RACINE" # traversable, pas listable (copie des sauvegardes)
install -d -o root -g deploiement -m 750 "$RACINE/postgres" "$RACINE/secrets"
install -d -o deploiement -g deploiement -m 750 "$RACINE/etat" "$RACINE/versions"
getent group minax-copie > /dev/null || groupadd --system minax-copie
install -d -o root -g minax-copie -m 750 "$RACINE/sauvegardes" # lisible par la copie sur le Mac (deploy/sauvegarde/COPIE-SUR-LE-MAC.md)
for env in preprod production; do
  install -d -o root -g root -m 755 "$RACINE/donnees" "$RACINE/donnees/$env"
  install -d -o 1000 -g 1000 -m 750 "$RACINE/donnees/$env/fichiers" # utilisateur « node » du site
done
# La configuration ne s'installe qu'une fois ; ensuite, seule la mise en production la change.
for f in compose.yml Caddyfile postgres/initialiser.sh; do
  [ -f "$RACINE/$f" ] || install -o deploiement -g deploiement -m 640 "$SOURCE/$f" "$RACINE/$f"
done
chmod 755 "$RACINE/postgres/initialiser.sh" # lu par PostgreSQL dans son conteneur ; rien de secret
if [ ! -f "$RACINE/.env" ]; then
  printf 'DOMAINE=%s\nIMAGE_PREPROD=minax:aucune\nIMAGE_PRODUCTION=minax:aucune\n' "$DOMAINE" > "$RACINE/.env"
  chown deploiement:deploiement "$RACINE/.env"; chmod 640 "$RACINE/.env"
fi

# Secrets : générés ici, une seule fois, jamais affichés sauf CLE_REPONSES (à garder par le PO).
alea() { openssl rand -hex 32; }
# Ce témoin reste tant que CLE_REPONSES n'a pas été affichée : si le script s'arrête avant la fin,
# la relance les affiche quand même.
A_AFFICHER="$RACINE/secrets/.cles-a-afficher"
if [ ! -f "$RACINE/secrets/postgres.env" ]; then
  touch "$A_AFFICHER"; chmod 600 "$A_AFFICHER"
  mdp_pg="$(alea)"; mm_pre="$(alea)"; ma_pre="$(alea)"; mm_prod="$(alea)"; ma_prod="$(alea)"
  {
    echo "POSTGRES_USER=postgres"
    echo "POSTGRES_PASSWORD=$mdp_pg"
    echo "MDP_MIGRATIONS_PREPROD=$mm_pre"
    echo "MDP_APP_PREPROD=$ma_pre"
    echo "MDP_MIGRATIONS_PRODUCTION=$mm_prod"
    echo "MDP_APP_PRODUCTION=$ma_prod"
  } > "$RACINE/secrets/postgres.env"
  for env in preprod production; do
    if [ "$env" = preprod ]; then mm="$mm_pre"; ma="$ma_pre"; else mm="$mm_prod"; ma="$ma_prod"; fi
    cle="$(alea)"
    {
      echo "DATABASE_URL=postgres://minax_app_$env:$ma@postgres:5432/minax_$env"
      echo "DATABASE_URL_MIGRATIONS=postgres://minax_migrations_$env:$mm@postgres:5432/minax_$env"
      echo "CLE_REPONSES=$cle"
    } > "$RACINE/secrets/$env.env"
  done
fi
chown root:deploiement "$RACINE"/secrets/*.env
chmod 640 "$RACINE"/secrets/*.env

etape "7/8 Sauvegarde de nuit"
install -o root -g root -m 755 "$SOURCE/sauvegarde/minax-sauvegarder" /usr/local/bin/minax-sauvegarder
install -o root -g root -m 755 "$SOURCE/sauvegarde/minax-restaurer" /usr/local/bin/minax-restaurer
install -o root -g root -m 644 "$SOURCE/sauvegarde/minax-sauvegarde.service" /etc/systemd/system/
install -o root -g root -m 644 "$SOURCE/sauvegarde/minax-sauvegarde.timer" /etc/systemd/system/
systemctl daemon-reload
systemctl enable --now minax-sauvegarde.timer > /dev/null
systemctl list-timers minax-sauvegarde.timer --no-pager | sed -n '1,2p'

etape "8/8 Démarrage de PostgreSQL et de Caddy"
docker compose --project-directory "$RACINE" -f "$RACINE/compose.yml" up -d postgres caddy
docker compose --project-directory "$RACINE" -f "$RACINE/compose.yml" ps

echo
echo "=================================================================="
echo " Serveur prêt."
echo
echo " À copier dans GitHub (Settings > Secrets and variables > Actions > Variables) :"
echo "   SERVEUR_HOTE     = $DOMAINE"
echo "   SERVEUR_CLE_HOTE = $DOMAINE $(cut -d' ' -f1,2 /etc/ssh/ssh_host_ed25519_key.pub)"
if [ -f "$A_AFFICHER" ]; then
  echo
  echo " IMPORTANT : copie ces deux clés dans ton gestionnaire de mots de passe."
  echo " Elles protègent les réponses secrètes et ne sont PAS dans les sauvegardes."
  echo " Sans elles, une restauration sur un nouveau serveur perdrait les réponses secrètes en cours."
  echo
  for env in preprod production; do
    echo "  CLE_REPONSES $env : $(grep -E '^CLE_REPONSES=' "$RACINE/secrets/$env.env" | cut -d= -f2-)"
  done
  rm -f "$A_AFFICHER"
fi
echo "=================================================================="
