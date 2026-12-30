# T-partage · Aperçu des liens et bouton Inviter

- **Responsable** : Claude (designer, dev-front, dev-back)
- **Statut** : fini (PR 57 et PR suivante)
- **Demande du PO (18/12)** : « que l'aperçu du lien partagé donne envie + un moyen simple de partager le site à tes proches/amis ».
- **Choix du PO** : le bouton Inviter à l'accueil **et** dans le haut du site (« Les deux »).

## Fait
- Images d'aperçu : site, The Jungles, partie (`src/server/apercu/`, `opengraph-image.tsx`), titres et descriptions (`src/app/layout.tsx`, `jungles/page.tsx`, `jouer/[code]/page.tsx`).
- Carte « Fais venir tes potes » à l'accueil et fenêtre Inviter (`src/components/partage/`, `src/styles/partage.css`).
- Tests : `tests/unitaires/apercu.test.ts`, `tests/navigateur/partage.spec.ts`.

- Icône Inviter du haut, membres connectés, juste avant Réglages (`src/components/site/EnTete.tsx`), posée après la PR #54 comme convenu avec le fil des réglages.
- 30/12 : image de The Jungles refaite avec le théâtre en 3D, demandée par le PO avant son rappel du dernier jour. Puis le site, les treize jeux, les invitations, la Tierlist et les Recos (`src/server/apercu/liens.ts`).
