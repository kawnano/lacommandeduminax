# La lucarne : terrain entier au téléphone, ballon jamais coincé

Retour du PO (19/12, sur son téléphone) : « presque injouable sur téléphone parce que tu ne vois pas tout le terrain » et « le ballon est stuck entre les 2 joueurs très souvent, cela ne doit jamais arriver ».

## Fait
- Téléphone debout, en match : la caméra montre tout le terrain, les deux lignes de but toujours à l'écran (cages un peu rognées, la caméra glisse de 0,5 vers elles). Les figurines sont plus petites qu'avant, mais on voit l'adversaire et les deux buts. Couché ou à l'ordinateur : inchangé.
- Ballon coincé entre les deux joueurs (touché par les deux et entre eux) plus de 0,15 s : il saute (vitesse verticale 10,5 à 11,5), passe à travers les joueurs 0,3 s, et les deux joueurs reculent d'un pas. Même règle en solo et en duel (règles partagées).
- Test unitaire : deux joueurs qui poussent l'un vers l'autre, ballon entre eux ; il doit sortir par le haut et ne jamais rester coincé plus de 0,6 s (échoue sans la règle).

## Fichiers
`src/lib/lucarne/regles.ts` (BLOCAGE, champs coince et libre du ballon), `src/components/lucarne/scene.ts` (mesurer), `tests/unitaires/lucarne.test.ts`.

## Pour reprendre
La maquette (`docs/design/lucarne/maquette/`) recevra les mêmes corrections avec les personnages à débloquer (fil en cours).
