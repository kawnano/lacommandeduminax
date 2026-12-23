"""Assemble la maquette Recos : styles du site, figurines, et les images d'œuvres gardées hors du dépôt.

    python3 construire.py <dossier des images d'œuvres> <dossier de sortie>

Le dossier des images contient `oeuvres.json` (id, type, titre, sous, fichier) et les images ; il est dans les fichiers du projet (recos/images).
"""
import json, os, re, shutil, sys, colorsys
import numpy as np
from PIL import Image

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
for m in ("recos", "burger", "tshirt"):
    shutil.copy(f"{ICI}/images/{m}.webp", f"{OUT}/img/")
shutil.copy(f"{R}/public/bande/portraits/gobelin-256.webp", f"{OUT}/img/tete-gobelin.webp")
for f in "nain gobelin chat parrain randonneur coureur gorille ours durag".split():
    shutil.copy(f"{R}/public/bande/portraits/{f}-256.webp", f"{OUT}/img/p-{f}.webp")
    im = Image.open(f"{R}/public/bande/entiere/{f}-2x.webp").convert("RGBA")
    # Le corps seul : l'ombre au sol de l'image (sombre et transparente) s'arrêterait net sur nos fonds de couleur.
    p = np.array(im)
    p[(p[..., 3] < 215) & (p[..., :3].max(-1) < 120)] = 0
    im = Image.fromarray(p)
    im = im.crop(im.getchannel("A").point(lambda a: 255 if a > 150 else 0).getbbox())
    im.thumbnail((760, 760))
    im.save(f"{OUT}/img/f-{f}.webp", quality=84)


def teinte(im):
    """La couleur de la scène : la plus présente parmi les couleurs vives de l'image."""
    q = im.convert("RGB").resize((60, 60))
    seaux = {}
    for r, v, b in q.getdata():
        h, l, s = colorsys.rgb_to_hls(r / 255, v / 255, b / 255)
        c = s * (1 - abs(2 * l - 1))
        if 0.02 < h < 0.11:  # la peau et le bois sont partout : ils comptent moins
            c *= 0.35
        if c > 0.12:
            k = int(h * 24)
            seaux[k] = seaux.get(k, 0) + c
    if sum(seaux.values()) < 60:
        return 212, 16
    k = max(seaux, key=seaux.get)
    return round((k + 0.5) * 15), 48


oeuvres = json.loads(lire(f"{SRC}/oeuvres.json"))
for o in oeuvres:
    im = Image.open(f"{SRC}/{o['fichier']}").convert("RGB")
    if o["type"] in ("resto", "vetement"):
        c = min(im.size)
        im = im.crop(((im.width - c) // 2, (im.height - c) // 2, (im.width + c) // 2, (im.height + c) // 2))
    im.thumbnail((500, 750))
    if "h" not in o:
        o["h"], o["s"] = teinte(im)
    im.save(f"{OUT}/img/{o['id']}.webp", quality=82)
    del o["fichier"]
open(f"{OUT}/donnees.js", "w", encoding="utf8").write("const OEUVRES=" + json.dumps(oeuvres, ensure_ascii=False, separators=(",", ":")).replace("},{", "},\n{") + ";\n")
