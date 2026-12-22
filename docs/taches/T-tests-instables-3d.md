---
responsable: claude (testeur)
statut: en cours (PR à venir)
dépend de: rien
branche: claude/tests-instables-179793763232323
---
# Tests qui échouent au premier essai (navigation, profil, course du rat)

Depuis le 19/12, presque chaque passage avait des tests qui échouaient au 1er essai puis passaient : l'aspect des pages
après les questions (`navigation.spec.ts`), le nom affiché et la figurine (`profil.spec.ts`). Sur iPhone, la course du rat
échouait trois fois de suite sur `main`.

## Causes trouvées
- **Les dessins 3D en continu saturaient le navigateur des tests** (pas le serveur : il répondait à `/` en moins de 0,4 s
  au moment des échecs). Au moment des échecs, la page Profil tournait à 3-5 images par seconde, avec des tâches de
  300 à 900 ms enchaînées : clics et saisie attendaient en vain. Mesuré pièce par pièce sur GitHub : le logo qui tourne
  en haut de chaque page coûte le plus (Safari : 14 images par seconde avec, 51 sans), puis la figurine du profil et celle
  de l'accueil. Même risque sur un vieux téléphone.
  → `src/components/site/rythme3d.ts` : quand une image coûte plus de deux rafraîchissements, le mouvement continu se
  redessine au plus une fois pour quatre fois son coût ; les gestes restent suivis à chaque image. Le logo ne se redessine
  plus quand rien ne bouge. Branché sur `LogoBande.tsx`, la figurine de l'accueil et celle du profil. Sur un appareil à
  l'aise, rien ne change. Mesure après correction (Safari des tests) : profil 38-43 images par seconde, accueil 26-35.
- **Tierlist, vrai défaut sur Safari** : glisser une carte sur sa propre ligne posait parfois la carte en main (l'appui
  qui suit le glissement arrivait après le délai qui devait l'étouffer) → attendu jusqu'au prochain appui, une seconde au
  plus (`src/components/tierlist/glisser.ts`).
- **Course du rat, démo** : sa première légende arrive après environ 3 s de jeu ; le jeu avance au rythme de l'affichage,
  et le Safari des tests dessine la 3D à 4 images par seconde (légende après 17 s) → attente portée à 40 s, jeu inchangé.
- **Bouton inutile** : deux menus du bas un instant (le menu s'affiche tout de suite, puis l'exemplaire définitif prend
  sa place, depuis la PR 91) → le test attend qu'il n'en reste qu'un.
