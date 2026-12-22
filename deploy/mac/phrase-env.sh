#!/bin/bash
# Donne à ssh la phrase secrète de la clé de production, tapée dans la Tour de contrôle (SSH_ASKPASS).
# Elle arrive par l'environnement de la mise en ligne (MINAX_PHRASE) : elle n'est ni affichée, ni écrite.
# Toute autre question de ssh (serveur inconnu, mot de passe…) est refusée : rien ne change.
case "${1:-}" in
  *assphrase*) ;;
  *) echo "Question de ssh refusée : ${1:-}" >&2; exit 1 ;;
esac
[ -n "${MINAX_PHRASE:-}" ] || exit 1
printf '%s\n' "$MINAX_PHRASE"
