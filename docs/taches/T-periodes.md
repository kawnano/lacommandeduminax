---
responsable: claude (designer, dev-front)
statut: Noël validé par le PO (« c'est top », 18/12 22 h 53), fusionné vers la préproduction
dépend de: la demande du PO du 18/12 (« le site change de thème global selon la période »)
branche: claude/project-thread-91stpd
---
# Le site selon la période

Le site s'habille tout seul selon la date de Paris : Noël (1er au 26 décembre), Nouvel An (27 décembre au 2 janvier), semaine avant la cérémonie (à venir, suit la date de la cérémonie de l'édition). Hors période, le comptoir de tous les jours.

Maquette du thème de Noël (captures, vidéos, planche d'écoute) : artifact « Le site à Noël » (f1c691cd-9cfa-4497-9076-8d9ed2daaca7), sources dans le dossier du projet `maquettes/noel/`.

## Comment ça marche
- `src/components/site/periode.ts` : le calendrier et le script du `<head>` qui pose `data-periode` sur `<html>` avant l'affichage. `?periode=noel` dans l'adresse force une période le temps de l'onglet, `?periode=aucune` la coupe, `?periode=auto` revient à la date.
- `src/components/site/Decor.tsx` : la guirlande (dans le haut du site) et la neige (layout des pages du site), toujours dans la page, cachées hors période. Rien dans les jeux en plein écran, la cérémonie et les récaps.
- `src/styles/periodes.css` : couleurs de la période, guirlande, neige qui tombe derrière le contenu, neige posée (affiche, cartes de jeux, menu du téléphone), scène du bas. Animations coupées en mode « mouvements réduits ».
- Le bonnet (le PO, 18/12 21 h 09 : « bien modélisé », qui suit les têtes qui tournent) : une pièce 3D des modèles, posée tête par tête dans `docs/design/comptoir/figurines/noel.mjs`. `NOEL=1` devant `cuire.mjs`, `cuire-corps.mjs` et `portraits.mjs` donne `<id>-noel.tete`, `corps/<id>-noel.corps`, `portraits/<id>-noel-<taille>.webp`. Le site les prend pendant Noël : `habitDeSaison()` (logo, accueil, profil) et `HabitsDeSaison.tsx` (tous les portraits, une fois la page prise en main par React). Une figurine sans version de Noël garde celle de tous les jours.
- La scène du bas (`SceneDeSaison`, layout des pages du site) : sapin, cadeaux, bonhomme de neige, Père Noël, dessinés par le moteur des figurines (`docs/design/comptoir/decor-noel/decor.mjs` → `public/decor/noel/`). Images chargées seulement pendant la période. Cachée pendant les questions.
- Réglages : « Décor de saison » (`ReglageDecor`), allumé par défaut (le PO, 18/12), montré seulement pendant une période. Coupé (`localStorage minax:decor = non`), plus de `data-periode` : ni décor, ni bonnets, ni musique de Noël. `data-saison` garde la période du jour.
- Musique : partition `noel` dans `src/components/son/musique.ts` (célesta, grelots, clochette, `niveau` 0,8 : -43 dB RMS contre -41 pour le comptoir), choisie par `ambiancePour` à la place du comptoir pendant Noël. Les jeux et les Jungles gardent la leur.

## Tests
- `tests/unitaires/periodes.test.ts` : calendrier, jour à Paris, script du `<head>` (décor coupé, `?periode=`).
- `tests/navigateur/periodes.spec.ts` : décor à Noël, rien qui dépasse, `?periode=aucune`, réglage qui coupe tout et reste coupé, pas d'interrupteur hors période.

## Nouvel An (27 décembre au 2 janvier)
- Guirlande d'étoiles (`GuirlandeEtoiles`, dans le haut du site) à la place des ampoules.
- Dans le voile de `Neige` : confettis à la place des flocons, cinq feux d'artifice (`.feu`) qui éclatent au loin.
- Serpentins sur le haut de l'affiche, des cartes de jeux et du menu du téléphone, à la place de la neige posée.
- Scène du bas (classes `na-*`) : champagne, flûtes, « 2027 » en ballons, ballons ; aussi à côté du nom du site sur tablette et dans la loge du profil. Objets : `docs/design/comptoir/decor-nouvel-an/decor.mjs` → `public/decor/nouvel-an/` (moins d'une minute et demie par objet en session cloud).
- Musique et têtes : celles de tous les jours.
- Piège : `periodes.css` est dans `@layer components`, `tokens.css` hors couche : changer `--fond` par période n'a aucun effet.

## Reste à faire
- Nouvel An : compte à rebours le 31 au soir et bouchon qui saute à minuit, chapeau de fête en 3D, musique festive (planche d'écoute d'abord).
- Semaine de la cérémonie (maquette, puis code).
