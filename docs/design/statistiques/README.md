# Statistiques personnelles : la figurine monte sur ton chiffre

*Proposition du 22/12/2026 (designer), à valider par le PO. Rien n'est construit.*

Maquette cliquable : https://claude.ai/artifact/5ak742gum8A2Ezjysg9h3J. Sources : `maquette/` (`python3 docs/design/statistiques/maquette/construire.py <dossier>`, puis ouvrir `index.html`). Les nombres sont des exemples.

## Où : derrière la porte « Exploits »
Le profil ne change pas : toujours trois portes. « Exploits » s'ouvre sur les médailles d'aujourd'hui, avec quatre voisines : Parties, Victoires, Records, Temps. C'est la même rangée d'emplacements que « Ma tenue ». Une quatrième porte chargerait l'écran que le PO vient de faire alléger (« trop d'infos d'un coup »).

## Comment : un sujet, un chiffre
- La figurine quitte son socle et monte sur le chiffre en relief. On ne voit qu'un nombre à la fois.
- Dessous, le détail par jeu. Toucher un jeu met son nombre sous la figurine ; le toucher encore revient au total.
- Records n'a pas de total : il s'ouvre sur le dernier record battu.
- Un jeu jamais essayé dit « À essayer » et mène au jeu. Un compte tout neuf voit 0 et « Choisir un jeu ».
- Visible par soi seul.

## Ce qui existe en base, jeu par jeu
Vérifié dans le code au commit 224d9b5.

| Jeu | Parties et durée | Victoires | Record |
|---|---|---|---|
| La course du rat | oui | non, on finit toujours attrapé | magot (`score_course`) |
| La lucarne | oui | oui, solo et duel | points du meilleur tournoi (`score_lucarne`) |
| Plus ou moins | oui | non, jeu sans fin | kilos (`score_plus`) |
| Dernier étage | oui | en équipe : repartir avec un gain | étage le plus haut (`resultat.etage`) |
| Le nain et les 5 questions | oui | oui | bonnes réponses sur 5 (`resultat.justesParJoueur`) |
| La balance | oui | oui | aucun : le score dépend du nombre de tours et de joueurs |
| La file | oui | en équipe : service terminé | aucun : dépend du nombre de manches choisi |
| Le contrat | table `contrat` | contrat rempli | aucun |

Temps passé : `temps_passe`, par partie du site et par jour. La Tierlist n'a pas de parties : elle compte seulement dans le temps.

## Règles proposées
- Une partie de moins de 20 secondes ne compte pas (comme pour les défis).
- Une égalité n'est pas une victoire. Le nain et La balance notent aujourd'hui les deux premiers ex æquo comme gagnants : à écarter dans la lecture.
- Un contrat compte comme une partie une fois jugé (rempli ou raté).

## Pour construire
1. Une lecture serveur `src/server/progression/` à côté de `exploits.ts`, demandée seulement quand on ouvre la porte. Essai sur une base locale (40 000 parties, dont environ 8 100 du compte lu) : 53 ms pour les parties, victoires et records, 1 ms pour le temps. Aucune migration.
2. `src/lib/activite.ts` : `bazar` manque dans `ZONES`, son temps tombe dans « autre ». À ajouter.
3. `src/components/profil/Loge.tsx` et `src/styles/profil.css` : la rangée, le chiffre en relief (classes `st-` de `maquette/app.css`).
4. Bungee n'a pas le signe euro dans notre fichier de police : la maquette le dessine avec Geologica épaissie.

## À savoir
L'historique commence le 18/12 en préproduction. La version en production (984ffc71) ne l'a pas encore : là, les compteurs partiront de zéro à la prochaine mise en production. Seul le record de La course du rat y est déjà gardé.
