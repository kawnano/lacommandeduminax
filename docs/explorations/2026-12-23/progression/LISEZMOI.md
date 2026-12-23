# Progression, économie et événements · exploration

Prototype, à valider par le PO. Rien ici ne touche au site. Maquette : https://claude.ai/artifact/AMW6CQLjBKpbB1x5pHuMGj (privée).

## Ce que dit la simulation
300 années tirées au sort, avec les vraies règles (`src/lib/progression.ts`, `src/lib/bazar.ts`). Les rythmes de jeu sont des hypothèses. Objets achetés au bout d'un an :

| Il joue | Aujourd'hui (13 au Bazar) | Proposition (74 au Bazar) |
|---|---|---|
| Tous les jours | 13, plus rien à acheter au jour 73, 6 715 Minax qui dorment | 54 |
| Un soir sur deux | 13, plus rien au jour 219 | 38 |
| Le week-end | 10 | 35 |
| Une fois par semaine | 3 | 18 |
| Longue absence, puis retour | 13 | 36 |
| Arrivé au 4e mois | 12 | 36 |

Sans nouveaux objets chaque semaine, la proposition se vide aussi (jour 177 pour qui vient tous les jours) : le rythme des arrivages est le réglage qui compte.

## La proposition
- **Défis** : 4, 5 et 6 Minax, plus 10 pour les trois. Le total du jour reste 25, mais un seul défi rapporte déjà.
- **Tickets gardés** : trois au plus attendent pendant une absence. Une partie peut en cocher plusieurs.
- **Grande commande** : chaque partie met un objet dans la caisse de la semaine (10 au plus par personne). Le but suit les quatre dernières semaines du groupe. Trois paliers, 10, 10 et 15 Minax pour chaque participant, et personne n'est montré comme absent.
- **Bazar** : un objet par semaine, rangé en six saisons de huit semaines. Rien ne disparaît. Compagnons en or à trois fois le prix.
- **Statue** : l'or vient des parties, chacun peut en ajouter. Pas de date limite.
- **Trophées** : un objet par jeu, en couleurs, bronze, argent, or (mêmes seuils que les loges). Ils ne donnent pas de Minax.
- **Titres** : tous les cinq niveaux jusqu'au 60e, en or dans un jeu, saison complète, exploits secrets.
- **Défis entre amis** : battre un score en trois jours. L'enjeu est un titre ridicule, accepté par les deux. Jamais de Minax.

Aucun paiement, aucun avantage en jeu, aucune perte en cas d'absence.

## Où est quoi
- `simulation/moteur.mjs` : le simulateur, le même dans Node et dans la page. `node --test simulation/essais.mjs` (9 essais), `node simulation/mesurer.mjs 300` (environ 30 s, écrit `resultats.json`).
- `maquette/` : `node maquette/construire.mjs <dossier>` après `npm ci`, puis servir le dossier.
- `ressources/` : les scripts Blender (`bpy`) des objets, des saisons et des statues, sur l'atelier `docs/design/affiches-jeux/atelier/`.

## Intégration, en trois étapes séparées
1. **Réglages** (faible) : barème, titres, prix, tickets gardés. `progression.ts`, `bazar.ts`, lecture des jours passés.
2. **Arrivages et saisons** (moyenne) : une date de sortie par objet, l'habillage du Bazar. Dépend des meubles des loges.
3. **Grande commande et statue** (moyenne) : deux tables, un calcul le dimanche, deux écrans.
