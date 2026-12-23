"""Écrit la fiche de l'équipe dans le dossier commun de la session : python3 outils/fiche.py [montrable|fini]"""
import json, sys
D = "/mnt/project-files/explorations-2026-12-23/photomaton/"
f = {
  "equipe": 9, "titre": "Le photomaton",
  "resume": "Un studio photo en 3D où l'on place les figurines, leur pose, leur visage, le décor, la lumière et le cadrage, puis on prend une vraie photo à garder. Avec une cabine à quatre poses et des photos souvenirs composées toutes seules après une partie ou aux Jungles.",
  "etat": sys.argv[1] if len(sys.argv) > 1 else "montrable",
  "prototypes": [{"nom": "Le photomaton (studio, cabine, souvenirs), ordinateur et téléphone", "lien": "https://claude.ai/artifact/DrucFxNassgaYvvL7XP9vv", "apercu": D + "apercu.png"}],
  "ressources": [
    "13 décors en 3D tirés des jeux : studio, cabine, théâtre, stade, ring, ascenseur, mine, poste, vieille ville, bal, manège, bureau, classe",
    "10 figurines avec de vrais bras articulés et 6 formes de main, 33 poses, toutes les expressions du site",
    "30 chapeaux, lunettes, objets de cou et de dos, et 15 compagnons, repris du Bazar",
    "16 objets à tenir (ballon, sceptre, micro, pancarte à écrire, cloche d'or)",
    "8 éclairages, 7 rendus de tirage, 4 formats, 3 bords",
    "Un moteur photo réutilisable : ombres douces, flou de fond, image jusqu'à 3840 x 2160",
  ],
  "code": "branche claude/explo-photomaton, dossier docs/explorations/2026-12-23/photomaton/",
  "pr": ["https://github.com/kawnano/lacommandeduminax/pull/205"], "tests": "Essayé dans un vrai navigateur à 390 x 844, 375 x 620, 844 x 390 et 1440 x 900, en clair, en sombre et en mouvements réduits. Safari et un vrai téléphone restent à essayer.",
  "complexite": "moyenne : tout se passe dans le navigateur, rien à enregistrer pour commencer ; il reste à brancher les vrais résultats des parties et des Jungles.",
  "dependances": ["Les objets et compagnons de la branche du Bazar", "Les résultats de partie déjà enregistrés par le site", "Les gagnants des Jungles", "Aucun service externe, aucune bibliothèque ajoutée"],
  "decisions_po": [
    {"question": "Où vivent les photos ?", "options": ["Sur l'appareil seulement, on les enregistre soi-même", "Un album commun sur le site"], "conseil": "Sur l'appareil d'abord : rien à stocker, et on voit si tout le monde s'en sert avant de créer un album."},
    {"question": "La photo d'après-partie s'affiche-t-elle toute seule ?", "options": ["Oui, sur l'écran de fin", "Seulement si on touche « La photo »"], "conseil": "Sur l'écran de fin des jeux à plusieurs, une seule photo, jamais deux fois la même."},
  ],
  "bugs_corriges": ["Le manteau du Dealer qui se déformait quand un bras se croise : les bras sont maintenant des modèles à part", "La pose « Je ne veux pas voir » qui ne cachait pas les yeux", "Le garde-à-vous et les muscles trop fermés", "Le grain visible dans les ombres douces", "Le cadrage de départ trop large", "Des figurines absentes quand on changeait vite de photo", "Le bord du décor visible quand on ajoutait beaucoup de monde"],
  "reste_a_faire": ["Un essai sur un vrai téléphone et dans Safari", "Brancher les vrais résultats des parties, si le PO valide"],
}
json.dump(f, open(D + "fiche.json", "w"), ensure_ascii=False, indent=1)
