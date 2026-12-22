# 22/12 11 h 50 · Claude · Figurine des Jungles : plus de rectangle derrière

Retour du PO (22/12, thème de Noël, Safari) : un rectangle se voyait derrière la figurine animateur des Jungles, sur tous les thèmes.

Cause : la figurine portait la classe `scene` (variante « scene » d'Animateur.tsx). Depuis la scène dorée des figurines (progression.css, `.scene` : fond doré, rayons, coupe au bord), cette classe lui donnait un fond et une taille qui n'étaient pas les siens. Rien à voir avec Noël, qui ne faisait que le rendre plus visible.

Corrigé : classes `animateur-scene` et `animateur-titre` (`.titre` est aussi prise, par les titres). propositions.spec.ts vérifie sur chaque sorte de question que la figurine n'a ni fond ni coupe.

Vérifié en local : chaque thème, 390 px et ordinateur, clair et sombre, avec et sans décor. Safari : par les vérifications iPhone de GitHub.

Fichiers : src/components/jungles/Animateur.tsx, src/styles/jungles.css, tests/navigateur/propositions.spec.ts.

Ajout (12 h 30, relevé par la revue du site) : au téléphone, la bulle de la figurine passe sur deux lignes au lieu de déborder quand le titre choisi est long (`.animateur-titre .animateur-bulle`, plus de `white-space:nowrap`, largeur limitée à l'écran).
