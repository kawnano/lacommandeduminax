# Tour du Roi gobelin v4 : tout depuis la tour

Claude, 19/12/2026, 2 h (heure de Paris).

## Pourquoi
Retour du PO sur la v3.4 : « j'imaginais des boutons sur le côté comme sur Clash Royale avec des indicateurs clairs de temps », trop de menus, « le fait de devoir voir partout », la gestion des équipes d'expédition ne va pas, « je ne sens pas la satisfaction ». Diagnostic donné au PO : on lisait plus qu'on ne jouait, acheter ne faisait rien de fort, les minuteurs étaient cachés, les expéditions demandaient trop de gestion, pas de but en vue.

## Fait
- Plus de comptoir ni de barre d'écrans : la tour prend tout l'écran.
- Sur chaque étage, dessinés sur la tour : bouton vert « +1 » (sombre avec la part d'or déjà réunie quand on ne peut pas payer), pastille du nombre d'ouvriers, barre et texte du prochain ×2, « Outils ×2 » juste dessous, chef sous l'enseigne (« + Chef » place le meilleur gobelin libre d'un toucher). Appui long = achat en rafale qui accélère.
- Monte-charge et construction : un toucher sur leur panneau ; rouge quand le troll est trop lent.
- Colonne de boutons ronds à gauche, avec anneau de temps : Gobelins (« À placer » et pastille), Expéditions (« Partir », compte à rebours, « Butin ! » qui saute), Gong (quand il sort), Achat ×1/×10/Max.
- Couveuse de 4 places en bas, chaque œuf avec son temps ; « Éclore » qui tremble. La fiche du nouveau gobelin propose tout de suite « Chef de … +N/s ».
- Expéditions : les meilleurs gobelins libres partent d'un geste (sinon le chef qui manquera le moins, qui retrouve son étage au retour). Au retour, un toucher : l'or vole jusqu'au compteur, l'œuf va dans la couveuse, le Roi raconte.
- Gobelins : feuille courte avec « Placer les meilleurs chefs +N/s » et les cartes.
- Un objectif à la fois en haut (18 étapes, puis production ×10), récompense en or ou en œuf.
- Effets : pièces qui volent jusqu'au compteur qui gonfle, étage qui s'illumine à l'achat, gain « +N/s », gros « ×2 » tamponné aux paliers et aux outils.
- Sauvegarde passée en `tour-gobelin-v4` (nouvelle partie).

## Fichiers
`docs/design/tour-gobelin/maquette/index.html`, `docs/design/tour-gobelin/README.md`.

## Pour reprendre
Tests locaux : `?test`, `__tour.zones()` donne les boutons dessinés sur la tour. Avis du PO attendu ; PR 71 reste ouverte.
