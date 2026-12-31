# Recos : se conseiller des choses entre nous

Demande du PO du 23/12/2026 : un fil où l'on se conseille des films, des séries, des livres, de la musique, des vêtements, des restos, et où l'on voit ce que chacun regarde et aime en ce moment. Maquette validée le 24/12 (« ben non construit la comme ça ») et construite sur le site.

## L'idée
L'œuvre est la vedette. Celui qui conseille n'est qu'une petite tête à côté de son avis. Réagir se fait en un toucher avec trois vrais objets : un cœur (« J'aime »), une tomate (« Nul », elle s'écrase sur l'affiche), un marque-page (« Je note », garde dans sa liste). Le même toucher annule.

Une seule page. Le menu du haut, ce sont les thèmes : Tout, Films, Séries, Musique, Livres, Jeux, Restos, Bons plans, un objet en 3D chacun. Toucher un thème filtre toute la page et lui donne son décor.

De haut en bas, partout pareil :
1. le menu des thèmes, avec « Ma liste » au bout de la même ligne (un marque-page qui ouvre les affiches gardées, et un dé qui choisit) ;
2. un bouton rouge toujours visible pour ajouter une reco : un plus en 3D, fixe, au milieu en bas (juste au-dessus du menu au téléphone) ;
3. les recos, toutes au même format.

Une reco se lit comme sur Instagram : l'œuvre entière sur toute la largeur, les réactions juste dessous (cœur, tomate, bulle, et le marque-page au bout), le titre, puis la tête et le nom de qui conseille avec son avis juste à côté, et les mots des autres. Pas de bulle de couleur autour de l'avis : l'affiche est la seule grande couleur. La bulle ouvre la ligne pour écrire. Toucher l'œuvre l'ouvre en grand dans son lieu en 3D.

L'avis (30/12) : jusqu'à 1 500 caractères, et jusqu'à six « plus » et six « moins » courts, si on veut. Dans le fil, on voit l'essentiel : quatre lignes de texte, ou deux lignes et les deux premiers points de chaque côté. Toucher l'avis ouvre tout sur place, « Réduire » la referme ; un avis court s'affiche en entier, comme avant. Même règle en grand et au tirage au sort. Sur ordinateur, l'œuvre suit la lecture d'un long avis. Pour écrire : on touche « Les plus » ou « Les moins », la ligne suivante arrive toute seule, une ligne vide ne compte pas. Ce qu'on écrit est gardé si la feuille se ferme par mégarde. Images : `plus-moins.py`.

Une affiche à la fois, sur téléphone comme sur ordinateur. Dès la tablette, la carte prend toute la largeur : l'œuvre dans son lieu en 3D à gauche (l'écran du cinéma, la télé du salon, la pochette sur le disque), la phrase, le titre, les réactions et les mots à droite. Elle est réglée sur la hauteur de la fenêtre.

Pas de rangée « En ce moment », elle faisait doublon avec les recos. Si la personne est encore dedans, c'est écrit à côté de l'heure (« l'écoute en ce moment »). Toucher sa tête montre tout ce qu'elle regarde, écoute, lit ou joue.

| Thème | Son décor |
|---|---|
| Films | le cinéma : rideau rouge, enseigne à ampoules |
| Séries | le salon : papier peint violet, enseigne orange comme la télé |
| Musique | les disques : sillons bleu nuit, néon rose |
| Livres | la biblio : bois, dos de livre relié |
| Jeux | l'arcade : grille au néon, fronton jaune |
| Restos | le resto : briques orange, auvent rayé |
| Bons plans | la boutique : rayures vertes, étiquettes de prix géantes, enseigne en étiquette |

Les murs et les enseignes sont dessinés en CSS (`app.css`), sauf les briques.

### Toutes la même importance
- Aucun classement, aucune étiquette, aucune reco plus grande qu'une autre. Une reco est toujours pour tout le monde : on ne choisit pas à qui elle s'adresse (le PO, 24/12).
- Les dernières d'abord, avec une plus ancienne glissée toutes les deux : rien ne tombe dans l'oubli.
- Aucun compteur de choses manquées. Tout en bas : « Tu as tout vu. »

### Des gestes, pas des boutons
Réagir, c'est prendre un objet (cœur, tomate, marque-page). Conseiller, c'est le seul vrai bouton, à la demande du PO. Écrire, c'est une ligne en pointillés. Tirer au sort, c'est un dé. Chaque geste garde une zone d'au moins 44 px et fonctionne au clavier.

Avis du PO déjà donnés, le 23/12 : première version, « les figurines prennent toute la place » et trop de clics ; deuxième (grille de cartes chargées), « la présentation est horrible » ; troisième (trois présentations en 3D plein écran), « un truc un peu plus classique avec notre DA » ; quatrième (fil classique), « je veux ça mais avec un mélange avec le mur et les endroits par thème, je veux que les boutons se ressentent pas comme des boutons », que les recos « ne tombent pas dans l'oubli » et que ceux qui ont raté des choses ne se sentent pas débordés. Cinquième : « c'est très bien », avec un tri dans les trois vues et toujours pas de boutons qui se voient. Sixième : ce tri. Septième, la version actuelle : le mélange avec l'exploration de Codex (grandes affiches « En ce moment », recos suivantes en compact, « Tout » au début des genres, réactions plus petites), à la suite de « vasy je veux voir ça » (24/12). Avis : « j'aime toujours pas, la séparation du fil et du mur je la comprends pas vraiment ». Huitième : une seule page, les thèmes en menu ; « c'est beaucoup mieux », sauf les recos mises en avant et la liste à l'écart du menu. Neuvième : toutes les recos au même format, à la manière d'Instagram, et la liste sur la ligne du menu. Dixième, la version actuelle : sans « En ce moment », et une affiche à la fois sur ordinateur.

## Les décors
`decors/decors.py` (Blender en Python, avec l'atelier des affiches de jeux) : `python3 decors.py <nom> fini`, deux à quatre minutes par image en session cloud. Chaque lieu garde un cadre vide vu de face ; sa place exacte est écrite à côté de l'image, et la page y pose l'affiche. Images et places : fichiers du projet, `recos/decors`. Les objets des réactions : `maquette/images/jouets.py`.

## Sur le site
| Quoi | Où |
|---|---|
| Page et feuilles | `src/app/(site)/recos/`, `src/components/recos/`, `src/styles/recos.css` |
| La tomate reçue, sur toutes les pages sauf pendant une partie | `TomatesAuPassage.tsx` (chargée seulement s'il y en a), `src/styles/recos-tomate.css` |
| Règles et base | `src/server/recos/`, `src/lib/recos.ts`, `db/schema/recos.ts` |
| Décors et objets | `public/recos/`, refaits par `images-du-site.py` depuis les images de l'atelier |

- Il faut un compte. Une réaction par personne et par reco, pas sur les siennes.
- Une reco de plus de 14 jours est « ancienne » ; un cœur, un marque-page ou un mot la fait remonter, pas une tomate.
- Garder ce que quelqu'un regarde en ce moment, sans qu'il l'ait conseillé, crée une fiche hors du fil.
- L'import lit et copie avec l'API de YouTube : 50 unités par titre, 9 000 par jour pour tout le site, 100 titres par playlist. La copie est privée.
- Sans réglages Google sur le serveur, « Importer » n'apparaît pas.

## Refaire la maquette
`python3 maquette/construire.py /mnt/project-files/recos/images <dossier de sortie>` (Pillow). Les affiches et les photos ne sont pas dans le dépôt : elles sont dans les fichiers du projet.
Photos de démonstration (Flickr, CC BY 2.0, recadrées) : Elizabeth M (pizza), Dale Cruse (burger), Paul Sableman (sushis), Shinji (baskets), beatrice contardi (veste), MIKI Yoshihito (casque), Dan4th Nicholas (cafetière).

## Où le trouver

Un resto ou un bon plan (promo, bonne affaire, outil) s'ajoute sur un seul écran : photo, nom, une ligne « Adresse ou lien », son avis. On écrit le nom du resto, l'adresse arrive avec ; rien ne fait sortir de la page. Un lien collé est reconnu tout seul. Sur le site, l'adresse s'écrit à la main : les adresses proposées de la maquette étaient inventées, leur source reste à choisir. Sur une reco déjà là, l'épingle ouvre la carte et le maillon ouvre le site.

## Écouter, regarder, importer

- « Regarder » ouvre la fiche du film ou de la série dans Stremio. La première fois, on choisit l'appli ou le navigateur ; le choix est retenu par appareil, car l'appli peut être sur l'un et pas sur l'autre. Sur iPhone, où l'appli n'est pas dans l'App Store, on va droit au navigateur. Si l'appli ne s'ouvre pas, le site le dit.
- « Jouer » (jeux trouvés chez Steam) : ouvre la fiche du jeu sur Steam, avec la manette du menu. Un jeu ajouté à la main n'en a pas.
- « Bande-annonce » (films, séries, animés, jeux) : une petite télé en 3D (`ecran.py`) au coin bas de l'affiche, qui dépasse un peu, et à côté de « Regarder ». Un morceau de l'affiche bouge dans son écran. La vidéo s'ouvre en plein écran devant l'affiche floue, le lecteur YouTube ne se charge qu'au toucher, et la musique du site se tait. Rien quand il n'y en a pas ; « YouTube » sous le mot quand elle ne peut se lire que là-bas. Où on la trouve : `src/server/recos/annonces.ts`.
- « Écouter » demande une seule fois « Tu écoutes sur quoi ? » (Spotify, YouTube Music, Apple Music), puis ouvre directement. Le choix est gardé dans le compte. Il se change dans Ma liste, « Mes applis », comme celui de Stremio, et dans « Toi, en ce moment ». Quand l'album n'y est pas, les autres services sont proposés.
- Une playlist se partage en collant son lien. « Importer » la copie dans le service de chacun, en un toucher, et dit combien de titres ont été trouvés.

Simulé dans la maquette : l'import, le nom et la pochette d'une playlist collée, et l'album absent d'Apple Music (celui de Laylow, pris comme exemple). Ce que chaque service permet vraiment : `docs/decisions/a-trancher/2026-12-24-recos-ecouter-regarder-importer.md`.

## La tomate

Elle part de l'objet qu'on touche, vole jusqu'à l'affiche (au milieu de ce qu'on en voit), s'écrase, éclabousse, coule, puis s'efface. À sa prochaine visite, celui qui a conseillé la prend en pleine tête : on voit qui l'a lancée et pour quelle reco, « M'essuyer » ferme. Plusieurs tomates arrivent l'une après l'autre. Avec les mouvements réduits, elle apparaît écrasée, sans vol ni coulure animée.
