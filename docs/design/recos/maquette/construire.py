"""Assemble la maquette Recos : styles du site, figurines, et les images d'œuvres gardées hors du dépôt.

    python3 construire.py <dossier des images d'œuvres> <dossier de sortie>

Le dossier des images contient `oeuvres.json` (id, type, titre, sous, fichier) et les images ; il est dans les fichiers du projet (recos/images).
"""
import base64, io, json, os, re, shutil, sys
from PIL import Image, ImageFilter, ImageOps

ICI = os.path.dirname(os.path.abspath(__file__))
R = os.path.abspath(os.path.join(ICI, "../../../.."))
SRC, OUT = sys.argv[1], sys.argv[2]
os.makedirs(f"{OUT}/img", exist_ok=True)
lire = lambda p: open(p, encoding="utf8").read()

css = "\n".join(lire(f"{R}/src/styles/{n}.css") for n in ("tokens", "composants", "navigation", "progression"))
css = css.replace("/polices/", "polices/").replace(":root[data-theme=sombre]", ":root[data-theme=dark]")
css = '@font-face{font-family:Bungee;src:url(polices/bungee.woff2) format("woff2");font-display:swap}\n' + css
# Sans choix dans la page, on suit le réglage de l'appareil.
nuit = re.search(r":root\[data-theme=dark\]\{(.*?)\n\}", css, re.S).group(1)
css += "\n@media (prefers-color-scheme:dark){:root:not([data-theme]){" + nuit + "}}\n"
open(f"{OUT}/site.css", "w", encoding="utf8").write(css)
os.makedirs(f"{OUT}/polices", exist_ok=True)
for p in ("geologica-400", "geologica-600", "bungee"):
    shutil.copy(f"{R}/public/polices/{p}.woff2", f"{OUT}/polices/")
for n in ("index.html", "app.css", "app.js"):
    shutil.copy(f"{ICI}/{n}", OUT)

for m in ("maison", "trophee", "manette", "bazar", "reglages"):
    shutil.copy(f"{R}/public/menu/{m}.webp", f"{OUT}/img/")
for m in ("recos", "burger", "bonplan", "eclat", "jaime", "nul", "signet", "bulle", "de", "film", "tele", "disque", "livre", "lieu", "lien", "plus", "lecture", "cassette"):
    shutil.copy(f"{ICI}/images/{m}.webp", f"{OUT}/img/")
shutil.copy(f"{R}/public/bande/portraits/gobelin-256.webp", f"{OUT}/img/tete-gobelin.webp")
for f in "nain gobelin chat parrain randonneur coureur gorille ours durag".split():
    shutil.copy(f"{R}/public/bande/portraits/{f}-256.webp", f"{OUT}/img/p-{f}.webp")
shutil.copy(f"{R}/public/bande/portraits/nain-512.webp", f"{OUT}/img/g-nain.webp")

def fond(im):
    """Le fond de la vitrine : l'image réduite à quelques points, que le navigateur étale en couleurs douces."""
    f = io.BytesIO()
    im.resize((60, 64)).filter(ImageFilter.GaussianBlur(9)).resize((14, 15)).save(f, "WEBP", quality=80)
    return "data:image/webp;base64," + base64.b64encode(f.getvalue()).decode()


# Les lieux en 3D (decors/decors.py) : rangés à côté des images d'œuvres, avec la place exacte du cadre.
D = os.path.join(SRC, "../decors")
decors = {}
# La couleur qui prolonge chaque lieu vers le bas, sous les textes.
SOLS = dict(cinema="#1c0508", salon="#1f1040", disques="#0b0b30", biblio="#231006", arcade="#0d0730", resto="#4a1c0c", affaires="#062f2b")
for n in ("cinema", "salon", "disques", "biblio", "arcade", "resto", "affaires"):
    im = Image.open(f"{D}/{n}.png").convert("RGB")
    im.save(f"{OUT}/img/d-{n}.webp", quality=80, method=6)
    decors[n] = {**json.loads(lire(f"{D}/{n}.json")), "sol": SOLS[n]}

# Les briques du resto. Les murs des autres lieux sont dessinés dans app.css.
MURS = dict(resto="#b9592a")
brique = Image.open(f"{D}/mur.png").convert("L").resize((900, 600))
for n, c in MURS.items():
    teinte = [int(c[i:i + 2], 16) for i in (1, 3, 5)]
    Image.merge("RGB", [brique.point([min(255, int(t * (.66 + min(v, 105) / 210))) for v in range(256)]) for t in teinte]).save(f"{OUT}/img/m-{n}.webp", quality=72, method=6)

oeuvres = json.loads(lire(f"{SRC}/oeuvres.json"))
for o in oeuvres:
    im = Image.open(f"{SRC}/{o['fichier']}").convert("RGB")
    if o["type"] in ("resto", "bonplan"):
        im = ImageOps.fit(im, (800, 864))
    im.thumbnail((800, 900))
    o["fond"] = fond(im)
    o.pop("h", None), o.pop("s", None)
    o["r"] = round(im.width / im.height, 3)
    im.save(f"{OUT}/img/{o['id']}.webp", quality=82)
    del o["fichier"]
open(f"{OUT}/donnees.js", "w", encoding="utf8").write("const OEUVRES=" + json.dumps(oeuvres, ensure_ascii=False, separators=(",", ":")).replace("},{", "},\n{") + ";\nconst DECORS=" + json.dumps(decors) + ";\n")
