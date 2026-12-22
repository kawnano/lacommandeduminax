# Tierlist : figurine rapide et envoi sur Discord

- **Qui** : Claude (designer, dev-back, dev-front)
- **Fait** : décisions `2026-12-22-tierlist-figurine-rapide.md` et `2026-12-22-tierlist-discord.md`. Contrat : une carte `personne` accepte une figurine `rapide.<5 chiffres>` ; `PageTierlistDTO.discord`. Aucune migration.
- **Fichiers** : `src/lib/figurine-rapide*.ts`, `src/lib/pots.ts` (couleurs sorties de `atelier.ts`), `src/server/figurine-rapide.ts`, `src/app/api/figurines/rapide/`, `src/server/tierlist/discord.ts`, `src/components/tierlist/`, `src/styles/tierlist-choix.css`, `public/bande/visages/rapides/`, tests.
- **À savoir** : `portraitFigurine()` rend l'adresse d'une figurine rapide comme celle des autres ; `src/components/figurines/visage-jeu.ts` sait charger un modèle assemblé. Refaire un morceau : `docs/design/atelier/tetes-rapides.mjs`. Le bouton Discord n'a pas de test navigateur (pas de secret dans les vérifications) : l'envoi est testé côté serveur, avec un faux Discord.
- **Reste** : l'avis du PO ; le secret `DISCORD_TIERLIST` en production.
