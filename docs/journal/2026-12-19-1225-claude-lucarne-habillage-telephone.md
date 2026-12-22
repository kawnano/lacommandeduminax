# La lucarne : le toit du city et le bas de l'écran

Retour du PO (19/12, téléphone, après la PR 78) : « jouable sur téléphone », « les modèles sont top », mais le terrain est un peu bizarre, on ne comprend pas pourquoi le ballon rebondit en plein ciel ; « et le bas aussi » ; « ça ne doit pas distraire », « simple et basique ».

## Fait (`src/components/lucarne/decor.ts`)
- Le grillage monte jusqu'au plafond du jeu et un filet de toit (tube et maille, vu par en dessous) le ferme : le rebond du ballon en haut se comprend.
- Le terrain s'arrête à une ligne de touche avant (-3 sous le sol de jeu) ; dessous, une bordure basse et un sol sombre uni, sous les commandes du téléphone.
- Téléphone debout : le ciel au-dessus du toit est assombri.
- Couché et à l'ordinateur : même toit, en haut de l'écran sous le score ; le reste ne change pas.
