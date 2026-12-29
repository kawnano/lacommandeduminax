#!/bin/bash
# À lancer UNE fois sur le Mac du PO (on peut le relancer sans risque, pour mettre l'app à jour ou la réparer) :
#     cd ~/Document/minax-installation && git pull && bash deploy/mac/installer-tour.sh
#
# Installe la « Tour de contrôle » : une app avec les versions en ligne et en préproduction, ce qui partira,
# les stats d'usage, l'état du serveur, l'historique, et le bouton de mise en ligne.
# 1. crée la clé ~/.ssh/minax-tableau (sans phrase secrète) : elle ne peut que LIRE l'état du serveur ;
# 2. prépare le serveur avec ta clé habituelle (utilisateur debian) : deploy/tableau/preparer-tableau.sh, puis
#    deploy/tour/preparer-tour.sh (la Tour sur l'iPhone) ;
# 3. construit l'app (swiftc, outils en ligne de commande d'Apple) dans ~/Applications, et la met dans le Dock
#    à la place de l'ancienne app « Mise en production ».
# La mise en ligne garde la clé ~/.ssh/minax-production et sa phrase secrète, tapée dans l'app à chaque fois.
# Installer l'app ne met rien en production.
set -euo pipefail

[ "$(uname)" = Darwin ] || { echo "Ce script s'installe sur le Mac." >&2; exit 1; }
ICI="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DEPOT="$(cd "$ICI/../.." && pwd)"
[ -f "$DEPOT/deploy/production.sh" ] || { echo "deploy/production.sh introuvable à côté de ce script." >&2; exit 1; }
case "$DEPOT" in *[\"\\\|\&]*) echo "Le chemin du projet contient un caractère non pris en charge : $DEPOT" >&2; exit 1 ;; esac

HOTE="${MINAX_HOTE:-lacommandeduminax.com}"
ADMIN="${MINAX_ADMIN:-debian}"
CLE="$HOME/.ssh/minax-tableau"
NOM="Tour de contrôle"
APP="${MINAX_APP:-$HOME/Applications/$NOM.app}"
ANCIENNE="$HOME/Applications/Mise en production.app"
SANS_SERVEUR="${MINAX_SANS_SERVEUR:-}" # pour les vérifications automatiques : n'appelle pas le serveur
travail="$(mktemp -d)"; trap 'rm -rf "$travail"' EXIT

if ! xcrun --find swiftc > /dev/null 2>&1; then
  echo "Il manque les outils en ligne de commande d'Apple. Lance :  xcode-select --install" >&2
  echo "puis relance cette ligne une fois l'installation finie." >&2
  exit 1
fi

if [ -z "$SANS_SERVEUR" ]; then
  echo "== Clé du tableau (lecture seule)"
  mkdir -p "$HOME/.ssh"; chmod 700 "$HOME/.ssh"
  [ -f "$CLE" ] || ssh-keygen -q -t ed25519 -N "" -C "minax-tableau" -f "$CLE"

  echo "== Préparation du serveur"
  mkdir "$travail/envoi"
  cp -R "$DEPOT/deploy/tableau" "$travail/envoi/tableau"
  cp "$CLE.pub" "$travail/envoi/minax-tableau.pub"
  # La Tour de l'iPhone (deploy/tour/) : ses programmes, sa page, et les titres des versions.
  cp -R "$DEPOT/deploy/tour" "$travail/envoi/tour"
  cp "$DEPOT/deploy/serveur/minax-deployer" "$travail/envoi/minax-deployer"
  bash "$ICI/commande.sh" historique > "$travail/envoi/versions.txt" || true
  COPYFILE_DISABLE=1 tar -C "$travail/envoi" -czf - tableau tour minax-tableau.pub minax-deployer versions.txt | ssh "$ADMIN@$HOTE" \
    'set -e; d="$(mktemp -d)"; tar -xzf - --no-same-owner -C "$d"; sudo bash "$d/tableau/preparer-tableau.sh" "$d"; sudo bash "$d/tour/preparer-tour.sh" "$d"; rm -rf "$d"'
fi

echo "== Construction de l'app"
sed "s|__DEPOT__|$DEPOT|" "$ICI/tour/main.swift" > "$travail/main.swift"
xcrun swiftc -O -swift-version 5 -o "$travail/TourDeControle" "$travail/main.swift" -framework Cocoa -framework WebKit
contenu="$travail/app/Contents"
mkdir -p "$contenu/MacOS" "$contenu/Resources/tour/polices"
cp "$travail/TourDeControle" "$contenu/MacOS/TourDeControle"
cp "$ICI/tour/index.html" "$contenu/Resources/tour/index.html"
cp "$DEPOT"/public/polices/geologica-400.woff2 "$DEPOT"/public/polices/geologica-600.woff2 "$contenu/Resources/tour/polices/"
jeu="$travail/icone.iconset"; mkdir "$jeu"
for t in 16 32 128 256 512; do
  sips -z "$t" "$t" "$ICI/icone.png" --out "$jeu/icon_${t}x${t}.png" > /dev/null
  sips -z $((t * 2)) $((t * 2)) "$ICI/icone.png" --out "$jeu/icon_${t}x${t}@2x.png" > /dev/null
done
iconutil -c icns "$jeu" -o "$contenu/Resources/icone.icns"
version="$(git -C "$DEPOT" rev-parse --short HEAD 2> /dev/null || echo 1)"
cat > "$contenu/Info.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleName</key><string>$NOM</string>
  <key>CFBundleDisplayName</key><string>$NOM</string>
  <key>CFBundleIdentifier</key><string>com.lacommandeduminax.tour-de-controle</string>
  <key>CFBundleExecutable</key><string>TourDeControle</string>
  <key>CFBundleIconFile</key><string>icone</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleShortVersionString</key><string>1.0</string>
  <key>CFBundleVersion</key><string>$version</string>
  <key>LSMinimumSystemVersion</key><string>12.0</string>
  <key>NSHighResolutionCapable</key><true/>
  <key>NSPrincipalClass</key><string>NSApplication</string>
</dict>
</plist>
PLIST
plutil -lint "$contenu/Info.plist" > /dev/null
codesign --force --sign - "$travail/app" > /dev/null 2>&1 || echo "   (signature locale impossible : l'app marche quand même sur ce Mac)"
mkdir -p "$(dirname "$APP")"
osascript -e 'tell application id "com.lacommandeduminax.tour-de-controle" to quit' > /dev/null 2>&1 || true
rm -rf "$APP"
mv "$travail/app" "$APP"
xattr -cr "$APP" 2> /dev/null || true
touch "$APP"

echo "== Dans le Dock"
# Retire l'ancienne app « Mise en production » (fenêtres successives), puis ajoute la Tour de contrôle.
rm -rf "$ANCIENNE"
/usr/bin/python3 - "$APP" <<'PY' || echo "   (Dock inchangé : ajoute l'app à la main depuis ~/Applications)"
import plistlib, subprocess, sys, urllib.parse
app = sys.argv[1]
brut = subprocess.run(["defaults", "export", "com.apple.dock", "-"], capture_output=True, check=True).stdout
import os
copie = os.path.expanduser("~/Library/Application Support/LaCommandeDuMinax")
os.makedirs(copie, exist_ok=True)
open(os.path.join(copie, "dock-avant-tour.plist"), "wb").write(brut)  # pour revenir en arrière : defaults import com.apple.dock <ce fichier>
dock = plistlib.loads(brut)
apps = dock.get("persistent-apps", [])
def chemin(t):
    u = t.get("tile-data", {}).get("file-data", {}).get("_CFURLString", "")
    return urllib.parse.unquote(u.replace("file://", "")).rstrip("/")
garder = [t for t in apps if not chemin(t).endswith("/Mise en production.app")]
change = len(garder) != len(apps)
if not any(chemin(t) == app.rstrip("/") for t in garder):
    garder.append({"tile-data": {"file-data": {"_CFURLString": app, "_CFURLStringType": 0}}, "tile-type": "file-tile"})
    change = True
if change:
    dock["persistent-apps"] = garder
    subprocess.run(["defaults", "import", "com.apple.dock", "-"], input=plistlib.dumps(dock), check=True)
    subprocess.run(["killall", "Dock"], check=False)
    print("   Dock mis à jour")
else:
    print("   déjà dans le Dock")
PY

if [ -z "$SANS_SERVEUR" ]; then
  echo "== Essai du tableau"
  if bash "$ICI/commande.sh" tableau > /dev/null; then echo "   le serveur répond"; else echo "   le serveur ne répond pas encore : copie ce texte à Claude" >&2; fi
  open "$APP"
fi

echo
echo "Prêt : la « $NOM » (la sonnette rouge) est dans le Dock et dans $(dirname "$APP")."
