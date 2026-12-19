---
responsable: claude (testeur)
statut: fini (PR 91)
dépend de: rien
branche: claude/project-thread-3vn9n7
---
# Remettre au vert les tests Safari (iPhone)

Les tests Safari ne bloquent pas la fusion, mais doivent être verts avant la production
(`docs/decisions/validees/2026-12-16-safari-avant-la-production.md`). Rouges sur `main` depuis le 18/12 au soir.

## Causes trouvées, et ce qui est fait
- **La neige du décor de Noël** (PR 69), dessinée sans carte graphique par le Safari des tests : les pages passent de
  50 à 15-20 images par seconde, certaines ne finissent plus de charger (« délai de 30 s dépassé »). Mesures pièce par pièce
  sur GitHub : la guirlande, la scène du bas, les images de fond et la 3D n'y sont pour presque rien ; une neige en image,
  à pas (`steps()`), sans `will-change` ou sur la moitié de l'écran ne suffit pas.
  → `playwright.config.ts` : la suite principale tourne décor coupé (`sansDecor`, comme le réglage « Décor de saison »),
  les tests ne dépendent plus de la date ; `periodes.spec.ts` repart des réglages par défaut et teste le décor.
- **Vrais défauts du site** :
  - bouton retour de « Toutes les tierlists » à 42 px au téléphone → `.rond` ne rétrécit plus (`composants.css`) ;
  - le menu des onglets arrivait avec le compte, en différé : sur un téléphone lent, le menu du bas apparaissait après coup
    → il est dans la page dès le premier affichage, l'onglet actif s'allume juste après (`EnTete.tsx`, `LiensNavigation.tsx`).
- **Tests périmés ou fragiles** :
  - accueil du téléphone allégé le 19/12 : avancement et date regardés sur la page The Jungles (`propositions`, `admin`) ;
  - `/contrat` : l'accueil plein écran couvre le menu exprès (`iphone.spec.ts`) ;
  - temps passé : l'inscription envoie le temps du formulaire en partant ; la molette n'existe pas sur Safari téléphone ;
  - défilement après un jeu : pas de molette sur Safari téléphone, la page défile par le code (`navigation.spec.ts`) ;
  - Contrat : deux tests partageaient la pile (l'admin retirait la mission tirée par l'autre) → joués l'un après l'autre ;
  - vitrine du profil : course contre une attente d'1,5 s → téléchargement retenu tant que le test ne le lâche pas ;
  - délais trop courts sans carte graphique : `test.slow()` pour la figurine du profil et la Tierlist à deux comptes ;
  - aspect des pages : mesuré une fois le haut du site en place ;
  - menu du bas : on attend que son exemplaire définitif ait pris la place du premier.
- **Machine des tests surchargée** : deux Safari à la fois, chacun dessinant la 3D sans carte graphique, les clics
  attendaient en vain que la page se dessine → un seul Safari à la fois en CI (`playwright.config.ts`), Chromium reste à deux.

## Résultat
Passage Safari complet du 19/12 sur la branche : 3 morceaux verts (109 tests passés, 3 sautés exprès).
Passent au 2e essai quand la machine est chargée : le Contrat de bout en bout et l'aspect des pages après les questions
(le haut du site, qui attend le compte, tarde parfois à arriver).
