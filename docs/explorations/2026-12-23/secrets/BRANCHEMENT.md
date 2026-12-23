# Brancher les six premiers secrets

Mesuré le 23/12 sur la maquette. Rien n'est branché sur le site.

## Ce que ça coûte

**À l'ouverture d'une page : 0,5 Ko**, le guetteur de gestes. Le reste arrive au moment du geste, une seule fois : le navigateur garde les figurines un an.

| Secret | Page | Code | Images | Figurines (Noël) | Total la 1re fois | En 4G |
|---|---|---|---|---|---|---|
| La figurine qu'on attrape | Profil | 7 Ko | 0 | la sienne est déjà là ; compagnon 54 à 125 Ko | 95 à 165 Ko | 0,1 s |
| Le sous-sol | Jeux | 2 Ko | 262 Ko | 282 Ko | 580 Ko | 0,5 s |
| L'arrière-boutique | Bazar | 4 Ko | 90 Ko, puis l'objet touché | 211 Ko | 340 Ko | 0,3 s |
| Un deux trois soleil | Accueil | 1 Ko | 0 | 475 Ko | 510 Ko | 0,4 s |
| La bataille de neige | Accueil | 2 Ko | 20 Ko | 933 Ko | 990 Ko | 0,8 s |
| Condoléances | Accueil | 1 Ko | 0 | 942 Ko | 980 Ko | 0,8 s |

Le total compte aussi le moteur (34 Ko compressés), déjà chargé si le bouton inutile a servi. « En 4G » : téléchargement seul, à 10 Mbit/s.

**Pendant la scène**, avec un processeur ralenti quatre fois (un téléphone moyen), notre code prend environ 1 ms par image, avec des pointes de 18 à 36 ms quand les visages se redessinent. L'arrivée des figurines occupe le téléphone jusqu'à 0,3 s d'un coup, pendant que la page est immobile. Le dessin 3D lui-même n'est pas mesuré ici (pas de carte graphique) : c'est l'essai sur un vrai téléphone qui le dira.

**Un gain à reprendre sur le site.** `L()` et `H()` relisaient la taille de l'écran à chaque appel, ce qui oblige le navigateur à recalculer la page. En la retenant, le sous-sol passe de 34 à 1 ms par image. `src/components/bouton-inutile/scene.ts` a les mêmes lignes : le bouton inutile en profiterait aussi.

## Où chacun se branche

Un seul composant, `src/components/secrets/Guetteur.tsx`, posé dans `src/app/(site)/layout.tsx`. Il lit la page avec `usePathname`, écoute les gestes de cette page et charge le secret avec `import()`, comme `BoutonInutile.tsx`. Changer de page ou Échap coupe la scène.

| Secret | Le geste, et l'élément écouté | À toucher dans le site |
|---|---|---|
| La figurine qu'on attrape | Tenir 0,35 s, ou tirer vers le haut à la souris, sur `.pf-figurine` | `profil/Figurine3d.tsx` : le glissé de côté la fait déjà tourner, il reste tel quel |
| Le sous-sol | Continuer à descendre une fois en bas de la page | rien d'autre que le guetteur |
| L'arrière-boutique | Trois appuis sur l'enseigne, `.bazar-etal > header` | rien d'autre que le guetteur |
| Un deux trois soleil | 40 s sans toucher à rien | `quand.ts` : une fois par jour |
| La bataille de neige | Un appui sur la neige posée en haut de `.affiche` | seulement pendant la période de Noël (`site/periode.ts`) |
| Condoléances | Revenir à l'accueil après trois défaites de suite | une lecture de plus côté serveur : les trois dernières parties gagnées ou perdues (l'historique existe, `server/activite`), puis `quand.ts` |

## Dans quel ordre

1. Reverser les ajouts de `src/scene.ts` dans le moteur du bouton inutile, avec le gain de vitesse. Aucun changement visible.
2. Le guetteur, avec le sous-sol, l'arrière-boutique et la bataille de neige : ils ne demandent rien d'autre.
3. Un deux trois soleil, avec la règle « une fois par jour » (`src/quand.ts`, 12 tests).
4. Condoléances, avec la lecture des dernières parties.
5. La figurine qu'on attrape, en dernier : elle partage la figurine du profil et a besoin des compagnons en 3D de l'équipe des loges.

Chaque étape peut partir seule en préproduction.
