---
responsable: claude (dev-front)
statut: en cours
dépend de: rien
branche: claude/project-thread-ex76tp
---
# Les défauts nets du bilan du 22/12

Le PO a demandé le 22/12 de passer tout le site au peigne fin. Le bilan relève douze défauts nets et quatre chantiers ; ici, seulement les défauts.

Corrigés :
1. Vote au téléphone : la page ne s'élargit plus, la barre du bas reste entière (`site.css`) ; la bulle du « ? » reste à l'écran (`Infobulle.tsx`).
2. Mauvais mot de passe : le message est sous le champ, au-dessus du bouton.
3. Fin du vote avec des questions passées : « 18 questions sans réponse » et « Y répondre » d'abord.
4. Plus ou moins : « Autre sujet » lisible.
5. Noël au téléphone : plus de sapin ni de Père Noël posés sur le menu, ils cachaient des boutons. La scène du bas de page reste.
6. Téléphone couché : accueil du site, accueils des jeux (`petits-ecrans.css`, et la feuille de La course du rat, La lucarne et Le nain).
7. Adresse inconnue : notre page (`src/app/not-found.tsx`).
8. Gagnants et cérémonie : les questions sans aucune réponse ne sont plus montrées.
10. La course du rat en dessin simple (appareil sans 3D) : les enseignes tiennent dans leur panneau.
11. Accueil d'un membre au téléphone : tient sans défiler.
12. Dernier étage : la question du piano n'a plus qu'une bonne réponse.

Laissé à son chantier : 9, la bulle de la figurine des Jungles qui déborde avec un titre long (PR 128, `Animateur.tsx` et `jungles.css`).

Fini quand : la PR est fusionnée et la préproduction vérifiée.
