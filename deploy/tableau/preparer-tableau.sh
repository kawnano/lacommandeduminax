#!/bin/bash
# Prépare le serveur pour la Tour de contrôle du Mac du PO. Lancé en administrateur par
# deploy/mac/installer-tour.sh (depuis le Mac), avec le dossier envoyé en argument :
#     sudo bash preparer-tableau.sh <dossier>      (<dossier>/tableau/… et <dossier>/minax-tableau.pub)
# 1. installe minax-tableau (lecture seule) et minax-mesurer (mesures toutes les 5 minutes) ;
# 2. autorise la clé « minax-tableau » du Mac à lancer minax-tableau, et rien d'autre.
# Ne touche ni au site, ni aux données, ni aux secrets. On peut le relancer sans risque.
set -euo pipefail

SOURCE="$1"
CLE="$SOURCE/minax-tableau.pub"
CLES=/home/deploiement/.ssh/authorized_keys
[ "$(id -u)" = 0 ] || { echo "à lancer en administrateur" >&2; exit 1; }
grep -qE '^ssh-ed25519 [A-Za-z0-9+/=]+( |$)' "$CLE" || { echo "clé publique invalide" >&2; exit 1; }
[ -f "$CLES" ] || { echo "$CLES absent : le serveur n'est pas préparé (deploy/serveur/preparer.sh)" >&2; exit 1; }

echo "-- outils de la Tour de contrôle"
for f in minax-tableau minax-mesurer; do
  bash -n "$SOURCE/tableau/$f"
  install -o root -g root -m 755 "$SOURCE/tableau/$f" "/usr/local/bin/.$f.nouveau"
  mv -f "/usr/local/bin/.$f.nouveau" "/usr/local/bin/$f"
done
install -o root -g root -m 644 "$SOURCE/tableau/minax-mesurer.service" "$SOURCE/tableau/minax-mesurer.timer" /etc/systemd/system/
systemctl daemon-reload
systemctl enable --now minax-mesurer.timer > /dev/null
/usr/local/bin/minax-mesurer || true

echo "-- clé de la Tour de contrôle (lecture seule)"
nouveau="$(mktemp)"
grep -vF 'command="/usr/local/bin/minax-tableau"' "$CLES" > "$nouveau" || true
echo "restrict,command=\"/usr/local/bin/minax-tableau\" $(head -n 1 "$CLE")" >> "$nouveau"
install -o root -g root -m 644 "$nouveau" "$CLES"
rm -f "$nouveau"

echo "Serveur prêt pour la Tour de contrôle."
