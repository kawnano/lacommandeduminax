#!/bin/bash
# Pont entre la Tour de contrôle (app du Mac du PO, deploy/mac/tour/) et le reste. Appelé par l'app seulement.
#   tableau               état du serveur, stats d'usage, mesures (JSON) : clé ~/.ssh/minax-tableau, lecture seule
#   historique            les versions de main, depuis la copie du projet (après sa mise à jour)
#   sites                 temps de réponse des deux sites, vus depuis ce Mac
#   iphone-relier         crée le code qui relie un iPhone à la Tour (deploy/tour/), avec la clé de production
#   iphone-retirer <id>   retire un iPhone relié, avec la clé de production
#   production <version>  met cette version en production avec deploy/production.sh et la clé de production.
#                         La phrase secrète arrive dans MINAX_PHRASE (lue par phrase-env.sh, jamais écrite).
# Le déroulé de chaque mise en production est gardé dans ~/Library/Logs/minax-production.log.
set -uo pipefail
export PATH="/usr/bin:/bin:/usr/sbin:/sbin:/opt/homebrew/bin:/usr/local/bin"
ICI="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DEPOT="$(cd "$ICI/../.." && pwd)"
HOTE="${MINAX_HOTE:-lacommandeduminax.com}"
CLE_TABLEAU="$HOME/.ssh/minax-tableau"

case "${1:-}" in
  tableau)
    [ -f "$CLE_TABLEAU" ] || { echo "la clé du tableau n'est pas installée (bash deploy/mac/installer-tour.sh)" >&2; exit 1; }
    exec ssh -i "$CLE_TABLEAU" -o IdentitiesOnly=yes -o IdentityAgent=none -o BatchMode=yes \
      -o ConnectTimeout=10 -o ServerAliveInterval=5 -o ServerAliveCountMax=3 "deploiement@$HOTE" tableau
    ;;
  historique)
    # Met à jour la copie (les scripts de mise en production viennent de main), sans bloquer si c'est impossible.
    git -C "$DEPOT" pull --ff-only -q > /dev/null 2>&1 || git -C "$DEPOT" fetch -q origin main 2>/dev/null || true
    ref=origin/main
    git -C "$DEPOT" rev-parse -q --verify "$ref" > /dev/null || ref=HEAD
    echo "total $(git -C "$DEPOT" rev-list --count --first-parent "$ref")"
    git -C "$DEPOT" log --first-parent -n 300 --format='%H%x1f%ct%x1f%s%x1f%b%x1e' "$ref"
    ;;
  sites)
    for env in production preprod; do
      [ "$env" = production ] && url="https://$HOTE/api/sante" || url="https://preprod.$HOTE/api/sante"
      echo "$env $(curl -s -o /dev/null -m 10 -w '%{http_code} %{time_total}' "$url" || echo "000 0")"
    done
    ;;
  iphone-relier | iphone-retirer)
    demande="$1"
    if [ "$1" = iphone-retirer ]; then
      [[ "${2:-}" =~ ^[A-Za-z0-9_-]{16,1400}$ ]] || { echo "iPhone inconnu" >&2; exit 2; }
      demande="iphone-retirer $2"
    fi
    CLE="$HOME/.ssh/minax-production"
    [ -f "$CLE" ] || { echo "Clé de production introuvable." >&2; exit 1; }
    chmod +x "$ICI/phrase-env.sh" 2> /dev/null || true
    # Comme pour une mise en ligne : la clé n'est confiée ni au trousseau ni à un agent.
    SSH_ASKPASS="$ICI/phrase-env.sh" SSH_ASKPASS_REQUIRE=force DISPLAY="${DISPLAY:-:0}" \
      exec ssh -i "$CLE" -o IdentitiesOnly=yes -o IdentityAgent=none -o AddKeysToAgent=no -o ControlPath=none \
      -o IgnoreUnknown=UseKeychain -o UseKeychain=no -o ConnectTimeout=10 "deploiement@$HOTE" "$demande" < /dev/null
    ;;
  production)
    version="${2:-}"
    [[ "$version" =~ ^[0-9a-f]{40}$ ]] || { echo "version invalide" >&2; exit 2; }
    journal="$HOME/Library/Logs/minax-production.log"
    mkdir -p "$(dirname "$journal")"
    echo "Mise en production du $(date '+%d/%m/%Y à %H:%M:%S'), version $version" > "$journal"
    chmod +x "$ICI/phrase-env.sh" 2> /dev/null || true
    # La confirmation a déjà eu lieu dans la fenêtre : production.sh ne redemande rien.
    SSH_ASKPASS="$ICI/phrase-env.sh" SSH_ASKPASS_REQUIRE=force DISPLAY="${DISPLAY:-:0}" MINAX_CONFIRMER=/usr/bin/true \
      bash "$DEPOT/deploy/production.sh" "$version" < /dev/null 2>&1 | tee -a "$journal"
    exit "${PIPESTATUS[0]}"
    ;;
  *)
    echo "action inconnue" >&2; exit 2
    ;;
esac
