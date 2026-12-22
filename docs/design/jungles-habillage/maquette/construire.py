"""Assemble la maquette : python construire.py <site.json de capturer.mjs> <dossier des décors calculés> <sortie>
La sortie est une page autonome (index.html, css/, js/, images/ et les fichiers du site dont elle se sert)."""
import json, re, shutil, sys
from pathlib import Path
from PIL import Image

ICI = Path(__file__).resolve().parent
RACINE = ICI.parents[3]
capture, decors, sortie = map(Path, sys.argv[1:4])
shutil.rmtree(sortie, ignore_errors=True)
for d in ("css", "js", "images"):
    (sortie / d).mkdir(parents=True)

TAILLES = {"titre": 900, "passee": 560, "af-debout": 1000, "af-couche": 1100}
noms = "af-debout af-couche titre passee 0-annee 1-musique 2-series 3-anime 4-cinema 5-jeux 6-culture 7-top 8-demain".split()
for n in noms:
    im = Image.open(decors / f"{n}.png")
    if n == "titre":
        im = im.crop(im.getbbox())
    l = TAILLES.get(n, 900)
    im.resize((l, round(im.height * l / im.width)), Image.LANCZOS).save(sortie / f"images/{n}.webp", quality=84, method=6)

d = json.loads(capture.read_text())
images, rang = [], {}


def range_image(m):
    u = m.group(0)
    if u not in rang:
        rang[u] = len(images)
        images.append(u.split(',', 1)[1])
    return f"§{rang[u]}§"


utiles = set()


def adresse(prefixe):
    def f(m):
        chemin = m.group(2)
        if not (RACINE / "public" / chemin).is_file():
            return m.group(0)
        utiles.add(chemin)
        return f"{m.group(1)}{prefixe}site/{chemin}"
    return f


def page(h):
    h = re.sub(r"data:image/svg\+xml[^\"]*", range_image, h)
    h = re.sub(r' srcset="[^"]*"', "", h)
    return re.sub(r'((?:src|href)=")/([^"?]+)(?:\?v=\w+)?', adresse(""), h)


for p in d["pages"].values():
    p["html"] = page(p["html"])
for k in ("haut", "neige", "saison"):
    d["coque"][k] = page(d["coque"][k])
css = re.sub(r"/\*# sourceMappingURL.*?\*/", "", d.pop("css"))
css = re.sub(r"(url\([\"']?)/([^\"')?]+)(?:\?v=\w+)?", adresse("../"), css)
(sortie / "css/site.css").write_text(css)
d["images"] = images
(sortie / "js/ecrans.js").write_text("window.ECRANS=" + json.dumps(d, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/") + ";")
shutil.copy(ICI.parent / "habillage.css", sortie / "css/habillage.css")
shutil.copy(ICI.parent / "habiller.js", sortie / "js/habiller.js")
shutil.copy(ICI / "maquette.js", sortie / "js/maquette.js")
for u in utiles:
    c = sortie / "site" / u
    c.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy(RACINE / "public" / u, c)
(sortie / "index.html").write_text("""<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>The Jungles, le grand soir</title>
<meta name="claude:search" content="Maquette jouable de The Jungles, les awards annuels d'un site entre amis : l'affiche, la page de l'édition, 41 questions en neuf thèmes, les nommés et l'écran de fin. Décors de théâtre en 3D, rideaux dorés, figurines, ampoules. On touche une affiche pour la poser sur l'assiette.">
<link rel="stylesheet" href="css/site.css"><link rel="stylesheet" href="css/habillage.css">
<style>@media (max-width:68.74rem){.gs-questions .bi-place{display:none!important}}.logo-bande>img{width:92%}</style></head>
<body style="visibility:hidden"><script src="js/ecrans.js"></script><script src="js/habiller.js"></script><script src="js/maquette.js"></script></body></html>
""")
f = [x for x in sortie.rglob("*") if x.is_file()]
print(len(f), "fichiers,", round(sum(x.stat().st_size for x in f) / 1e6, 1), "Mo")
