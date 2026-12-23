# Progression, économie et événements · exploration

Prototype, à valider par le PO. Rien ici ne touche au site. Maquette : https://claude.ai/artifact/AMW6CQLjBKpbB1x5pHuMGj (privée).

## Ce que dit la simulation
300 années tirées au sort, avec les vraies règles (`src/lib/progression.ts`, `src/lib/bazar.ts`) et les vrais catalogues des équipes Bazar et loges. Les rythmes de jeu sont des hypothèses. Objets achetés au bout d'un an :

| Il joue | Aujourd'hui (13 à vendre) | Plus d'objets, mêmes gains (200) | Proposition (200) |
|---|---|---|---|
| Tous les jours | 13, plus rien à acheter au jour 73, 6 715 Minax qui dorment | 74 | 97 |
| Un soir sur deux | 13, plus rien au jour 219 | 25 | 67 |
| Le week-end | 10 | 15 | 49 |
| Une fois par semaine | 3 | 4 | 21 |
| Longue absence, puis retour | 13 | 23 | 47 |
| Arrivé au 4e mois | 12 | 22 | 46 |

- Ajouter le Bazar et les loges sans toucher aux gains supprime le mur des dix semaines, pour tout le monde. Mais qui vient peu n'y gagne presque rien : 4 objets au lieu de 3 en une année.
- Ce qui change la vie des occasionnels, ce sont les défis payés un par un, les tickets gardés et la grande commande. Sans tickets gardés, 18 objets au lieu de 21 pour une visite par semaine ; sans grande commande, 13.
- La grande commande se remplit en entier 88 % des semaines (76 % pour un petit groupe, 74 % pour un groupe qui joue peu).

## La proposition
- **Défis** : 4, 5 et 6 Minax, plus 10 pour les trois. Le total du jour reste 25, mais un seul défi rapporte déjà.
- **Tickets gardés** : trois au plus attendent pendant une absence. Une partie peut en cocher plusieurs.
- **Grande commande** : chaque partie met un objet dans la caisse de la semaine (10 au plus par personne). Le but suit les quatre dernières semaines du groupe. Trois paliers, 10, 10 et 15 Minax pour chaque participant, et personne n'est montré comme absent.
- **Bazar et loges** : 148 objets en vente au départ, puis un chaque vendredi, rangé en six saisons de huit semaines. Rien ne disparaît. Prix de 40 à 240 Minax, objet par objet dans `simulation/catalogues.json`. Pas de compagnons en or : avec 200 objets, ils ne servent plus.
- **Statue** : l'or vient des parties, chacun peut en ajouter. Pas de date limite.
- **Trophées** : un objet par jeu, en couleurs, bronze, argent, or (mêmes seuils que les loges). Ils ne donnent pas de Minax.
- **Titres** : tous les cinq niveaux jusqu'au 60e, en or dans un jeu, saison complète, exploits secrets. Un seul compteur de secrets sur le site, dans les Exploits, partagé avec ceux de l'équipe « secrets » : ici on ne montre que ceux qui donnent un titre.
- **Défis entre amis** : battre un score en trois jours. L'enjeu est un titre ridicule, accepté par les deux. Jamais de Minax.

Aucun paiement, aucun avantage en jeu, aucune perte en cas d'absence.

## Où est quoi
- `simulation/moteur.mjs` : le simulateur, le même dans Node et dans la page. `node --test simulation/essais.mjs` (11 essais), `node simulation/mesurer.mjs 300` (environ 40 s, écrit `resultats.json`). `simulation/catalogues.mjs` fabrique `catalogues.json` à partir des catalogues des deux équipes.
- `maquette/` : `node maquette/construire.mjs <dossier>` après `npm ci`, puis servir le dossier.
- `ressources/catalogue/planche.py` : les vignettes des objets, tirées des rendus des deux équipes.
- `ressources/` : les scripts Blender (`bpy`) des objets, des saisons et des statues, sur l'atelier `docs/design/affiches-jeux/atelier/`.

## Intégration, en trois étapes séparées
1. **Réglages** (faible) : barème, titres, prix, tickets gardés. `progression.ts`, `bazar.ts`, lecture des jours passés.
2. **Arrivages et saisons** (moyenne) : une date de sortie par objet, l'habillage du Bazar. Dépend des meubles des loges.
3. **Grande commande et statue** (moyenne) : deux tables, un calcul le dimanche, deux écrans.
