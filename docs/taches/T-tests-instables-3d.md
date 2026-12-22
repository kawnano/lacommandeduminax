---
responsable: claude (testeur)
statut: fini (PR 132, PR 145, puis le test des Réglages au téléphone)
dépend de: rien
branche: claude/tests-instables-179793763232323
---
# Tests qui échouent au premier essai (navigation, profil, course du rat, La lucarne, parties en cours)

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
- **La lucarne, vrai défaut** (`lucarne.spec.ts`, « un match rapide va jusqu'au bout ») : un clic sur « Match rapide »
  juste après la fin du chargement passait avant que la page ait posé son décor ; la démo de l'accueil repartait alors
  par-dessus le match : tableau figé à 0-0, 1:00, pendant que deux figurines jouaient seules. Reproduit 4 fois sur 4 en
  cliquant à l'instant où le chargement s'en va. Un joueur rapide sur un téléphone lent pouvait tomber dessus.
  → le décor des menus lit l'écran demandé au moment du clic, pas celui du dernier affichage (`Lucarne.tsx`). Nouveau test :
  le match lancé dès la fin du chargement démarre.
  Le match lui-même dure de 1 min 25 à plus de 2 min (l'horloge s'arrête 3,3 s après chaque but, et l'ordinateur marque
  souvent contre un joueur immobile) : le test attend la fin tant que l'horloge ou le score bouge, et dit où il s'est
  arrêté sinon.
- **Parties en cours** (`parties.spec.ts`, « Cachée ») : aucun échec sur GitHub depuis la PR 132 : 9 passages
  (ordinateur et Safari), chaque test des parties joué 2 à 4 fois, 0 échec. Les échecs relevés avant venaient de la même saturation (inscriptions et
  pages qui n'avançaient plus). Test inchangé, aucun délai allongé.
- **Partage, Safari** (`partage.spec.ts`, « membre : le même bouton ouvre les amis en ligne ») : échouait à chaque essai
  sur iPhone. Le test attendait les Réglages cachés en haut au téléphone, alors que le PO les a voulus de nouveau en haut
  de toutes les pages le 22/12 (`docs/decisions/validees/2026-12-22-suite-du-bilan.md`, PR 133). Le site est juste :
  le test vérifie maintenant que les Réglages sont visibles.
