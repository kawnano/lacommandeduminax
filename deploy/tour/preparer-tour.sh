#!/bin/bash
# Prépare le serveur pour la Tour de contrôle de l'iPhone. Lancé en administrateur par deploy/mac/installer-tour.sh :
#     sudo bash preparer-tour.sh <dossier>
#     (<dossier>/tour/…, <dossier>/minax-deployer, <dossier>/versions.txt)
# 1. met à jour minax-deployer (relier un iPhone, garder l'adresse de la Tour à chaque version) ;
# 2. installe le garde et la page (deux services séparés, sur le serveur seulement) ;
# 3. ouvre tour.<domaine> dans Caddy, seulement si l'adresse existe déjà chez OVHcloud.
# Ne touche ni au site, ni aux données, ni aux secrets. On peut le relancer sans risque.
set -euo pipefail

SOURCE="$1"
RACINE=/srv/minax
DEST=/usr/local/lib/minax-tour
[ "$(id -u)" = 0 ] || { echo "à lancer en administrateur" >&2; exit 1; }
DOMAINE="$(grep -E '^DOMAINE=' "$RACINE/.env" | cut -d= -f2-)"
[[ "$DOMAINE" =~ ^[a-z0-9.-]+$ ]] || { echo "domaine illisible dans $RACINE/.env" >&2; exit 1; }

echo "-- Tour de contrôle de l'iPhone"
command -v python3 > /dev/null || DEBIAN_FRONTEND=noninteractive apt-get install -y -q --no-install-recommends python3 > /dev/null
bash -n "$SOURCE/minax-deployer"
bash -n "$SOURCE/tour/minax-tour-lancer"
python3 -I - "$SOURCE/tour/garde.py" "$SOURCE/tour/page.py" <<'PY'
import sys
for f in sys.argv[1:]:
    compile(open(f, encoding="utf-8").read(), f, "exec")
PY
# Écrit à côté, puis mis en place d'un coup : une mise en service en cours n'est pas gênée.
install -o root -g root -m 755 "$SOURCE/minax-deployer" /usr/local/bin/.minax-deployer.nouveau
mv -f /usr/local/bin/.minax-deployer.nouveau /usr/local/bin/minax-deployer

getent group minax-tour > /dev/null || groupadd --system minax-tour
id minax-tour > /dev/null 2>&1 || useradd --system --gid minax-tour --home-dir /nonexistent --no-create-home --shell /usr/sbin/nologin minax-tour

rm -rf "$DEST.nouveau"
install -d -o root -g root -m 755 "$DEST.nouveau"
cp -R "$SOURCE/tour/." "$DEST.nouveau/"
chown -R root:root "$DEST.nouveau"
chmod -R u=rwX,go=rX "$DEST.nouveau"
chmod 755 "$DEST.nouveau/minax-tour-lancer"
rm -rf "$DEST.ancien"
if [ -d "$DEST" ]; then mv "$DEST" "$DEST.ancien"; fi
mv "$DEST.nouveau" "$DEST"
rm -rf "$DEST.ancien"

if [ -s "$SOURCE/versions.txt" ]; then
  install -o deploiement -g deploiement -m 640 "$SOURCE/versions.txt" "$RACINE/etat/versions.txt"
fi

for s in garde page; do
  sed -e "s|^ExecStart=|Environment=MINAX_TOUR_RP=tour.$DOMAINE\nExecStart=|" "$DEST/minax-tour-$s.service" > "/etc/systemd/system/minax-tour-$s.service"
  chmod 644 "/etc/systemd/system/minax-tour-$s.service"
done
systemctl daemon-reload
systemctl enable minax-tour-garde.service minax-tour-page.service > /dev/null 2>&1
systemctl restart minax-tour-garde.service minax-tour-page.service

if ! getent ahosts "tour.$DOMAINE" > /dev/null; then
  echo "ATTENTION : l'adresse tour.$DOMAINE n'existe pas encore. Ajoute-la chez OVHcloud, puis relance cette ligne."
  exit 0
fi
install -o root -g deploiement -m 640 "$SOURCE/tour/tour.caddy" "$RACINE/tour.caddy"
if ! grep -q '^tour\.' "$RACINE/Caddyfile"; then
  copie="$(mktemp)"
  cat "$RACINE/Caddyfile" > "$copie"
  cat "$RACINE/tour.caddy" >> "$RACINE/Caddyfile" # sur place : Caddy lit ce même fichier
  caddy() { docker compose --project-directory "$RACINE" -f "$RACINE/compose.yml" exec -T caddy caddy "$@"; }
  if ! caddy validate --config /etc/caddy/Caddyfile > /dev/null 2>&1 || ! caddy reload --config /etc/caddy/Caddyfile > /dev/null 2>&1; then
    cat "$copie" > "$RACINE/Caddyfile"
    rm -f "$copie" "$RACINE/tour.caddy"
    echo "ERREUR : Caddy a refusé l'adresse de la Tour ; rien n'a changé pour les sites" >&2
    exit 1
  fi
  rm -f "$copie"
fi
sleep 1
curl -s -o /dev/null -m 5 -w '' "http://127.0.0.1:3002/" || { echo "ERREUR : la page de la Tour ne démarre pas" >&2; exit 1; }
echo "Tour de l'iPhone prête : https://tour.$DOMAINE"
