"""Assemble la maquette « Les questions des Jungles » (pistes A et B) : python3 construire.py <dossier de sortie>.
Deux pistes (piste-a.html, piste-b.html) qui partagent choix.html, fin.html, style.css et logique.js ; téléphone et ordinateur pour chacune.
Les questions et les idées viennent de db/editions/2026-the-jungles.json, jamais recopiées à la main.
Les images et les polices sont envoyées une fois sur la planche ; leurs adresses sont dans images.json."""
import json, sys
from pathlib import Path

ici = Path(__file__).resolve().parent
edition = json.loads((ici.parents[3] / "db/editions/2026-the-jungles.json").read_text())
images = json.loads((ici / "images.json").read_text())
sortie = Path(sys.argv[1]).resolve() / "project"
sortie.mkdir(parents=True, exist_ok=True)

# Le petit nom et l'icône de chaque case de l'assiette.
CASES = {
    "note": ("Note", "etoile"), "mot": ("Mot", "plume"), "moment": ("Moment", "photo"),
    "m-artiste": ("Artiste", "trophee"), "m-son": ("Son", "note"), "m-album": ("Album", "disque"), "m-pire": ("Pire", "nul"),
    "m-boucle": ("Boucle", "boucle"), "m-decouverte": ("Découverte", "boussole"), "m-concert": ("Concert", "ticket"), "mood": ("Mood", "humeur"),
    "s-top": ("Série", "trophee"), "s-pire": ("Pire", "nul"), "s-lachee": ("Lâchée", "lache"), "s-decouverte": ("Découverte", "boussole"),
    "a-top": ("Anime", "trophee"), "a-pire": ("Pire", "nul"), "a-decouverte": ("Découverte", "boussole"),
    "f-top": ("Film", "trophee"), "f-pire": ("Pire", "nul"), "f-revu": ("Revu", "boucle"), "f-classique": ("Découverte", "boussole"), "f-nombre": ("Vus", "oeil"),
    "j-top": ("Jeu", "trophee"), "j-pire": ("Pire", "nul"), "j-temps": ("Poncé", "boucle"), "j-decouverte": ("Découverte", "boussole"), "j-heures": ("Heures", "horloge"),
    "l-top": ("Lecture", "livre"), "c-meme": ("Meme", "humeur"), "c-createur": ("Créateur", "perso"), "c-video": ("Vidéo", "lecture"), "c-decouverte": ("Découverte", "boussole"),
    "b-oeuvre": ("Œuvre", "trophee"), "b-perso": ("Perso", "perso"),
    "p-film": ("Film", "film"), "p-jeu": ("Jeu", "manette"), "p-serie": ("Série", "ecran"), "p-album": ("Album", "disque"), "p-flop": ("Flop", "nul"), "pred": ("Prédiction", "boule"),
}
COURTS = {"Anime & manga": "Anime", "Jeux vidéo": "Jeux", "Culture & internet": "Culture"}
ICONES_THEMES = ["etoile", "note", "ecran", "bulle", "film", "manette", "livre", "trophee", "boule"]
CARRES = {"son", "album", "artiste", "libre"}

themes = []
for i, t in enumerate(edition["themes"]):
    questions = []
    for q in t["questions"]:
        if q["etape"] != "propositions":
            continue
        nom, icone = CASES[q["code"]]
        genre = {"categorie": "mur", "oeuvre": "mur"}.get(q["type"], q["type"])
        if q["code"] == "mood":
            genre = "humeurs"
        elif genre == "mur" and not q["suggestions"]:
            genre = "mot"  # rien à montrer : on écrit tout de suite
        questions.append({
            "c": q["code"], "t": q["titre"], "a": q["aide"] or "", "g": genre, "n": nom, "i": icone, "max": max(1, q["maxChoix"]),
            "forme": "carre" if q["source"] in CARRES else "portrait", "cat": q["type"] == "categorie", "sec": bool(q["secrete"]),
            "o": q["options"] or [], "s": [[s["titre"], s["sousTitre"] or s["annee"] or ""] for s in q["suggestions"]],
        })
    themes.append({"nom": t["nom"], "court": COURTS.get(t["nom"], t["nom"]), "i": ICONES_THEMES[i], "q": questions})
assert sum(len(t["q"]) for t in themes) == 41, "41 questions attendues"

def lire(nom):
    texte = (ici / nom).read_text()
    for cle, adresse in images.items():
        texte = texte.replace(f"[[{cle}]]", adresse)
    return texte


style = lire("style.css")
PLANCHES = {
    "Main.dc.html": ("a", "A, téléphone", 390, 844, 0, 0), "A-ordinateur.dc.html": ("a", "A, ordinateur", 1440, 900, 470, 0),
    "B-telephone.dc.html": ("b", "B, téléphone", 390, 844, 0, 1040), "B-ordinateur.dc.html": ("b", "B, ordinateur", 1440, 900, 470, 1040),
}
for fichier, (piste, titre, l, h, _, _) in PLANCHES.items():
    gabarit = lire(f"piste-{piste}.html").replace("<<choix>>", lire("choix.html")).replace("<<fin>>", lire("fin.html"))
    logique = lire("logique.js").replace("/*PISTE*/", piste).replace("/*THEMES*/[]", json.dumps(themes, ensure_ascii=False, separators=(",", ":"))).replace("/*IMAGES*/{}", json.dumps(images))
    (sortie / fichier).write_text(f"""<!doctype html>
<html lang="fr">
<head>
<meta charset="utf-8">
<title>Les questions des Jungles, {titre.lower()}</title>
<script src="./support.js"></script>
</head>
<body>
<x-dc>
<helmet>
<style>
{style}</style>
</helmet>
{gabarit}</x-dc>
<script type="text/x-dc" data-dc-script data-props='{{"$preview":{{"width":{l},"height":{h}}}}}'>
{logique}</script>
</body>
</html>
""")
(sortie / "canvas.json").write_text(json.dumps({
    "v": 3, "createdOnFiles": {"v": 1, "at": "2026-12-22T12:10:00Z"}, "title": "Les questions des Jungles",
    "launch": {"view": "canvas"}, "pages": [],
    "boards": {
        f: {"x": x, "y": y, "w": l, "h": h, "title": titre, "is_interactive": True, **({"radius": 28} if l < 500 else {"expand": "fill"})}
        for f, (_, titre, l, h, x, y) in PLANCHES.items()
    },
    "order": list(PLANCHES), "notes": {}, "designSystems": [],
}, ensure_ascii=False))
print(len(PLANCHES), "planches,", sum(len(t["q"]) for t in themes), "questions,", len(themes), "thèmes")
