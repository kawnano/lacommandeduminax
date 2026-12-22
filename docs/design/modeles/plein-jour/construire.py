# Rassemble une maquette en plein jour dans un dossier prêt à ouvrir (ou à mettre en ligne) : ses fichiers, le moteur
# commun, et les modèles 3D des figurines avec leurs portraits (public/bande) en base64 dans modeles.js.
# python3 docs/design/modeles/plein-jour/construire.py la-balance   (ou la-file) → docs/design/<jeu>/maquette/sortie/
import base64, shutil, sys
from pathlib import Path
ICI = Path(__file__).resolve().parent
DESIGN = ICI.parents[1]
PUB = ICI.parents[3] / "public" / "bande"
jeu = sys.argv[1]
ids = ["nain", "gobelin", "chat", "parrain", "randonneur", "coureur", "gorille", "ours", "durag"] + (["controleur"] if jeu == "la-file" else [])
src = DESIGN / jeu / "maquette"
out = src / "sortie"
out.mkdir(exist_ok=True)
b64 = lambda p: base64.b64encode(p.read_bytes()).decode()
lignes = ["// Produit par construire.py : les modèles 3D et les portraits des figurines (public/bande).", "window.MODELES = {"]
for i in ids:
    lignes.append(f'  "{i}": {{ corps: "{b64(PUB / "corps" / f"{i}.corps")}", portrait: "data:image/webp;base64,{b64(PUB / "portraits" / f"{i}-128.webp")}" }},')
(out / "modeles.js").write_text("\n".join(lignes + ["};"]) + "\n")
for f in ("briques.js", "figurines.js", "moteur.js"):
    shutil.copy(ICI / f, out / f)
for f in src.iterdir():
    if f.is_file() and f.suffix in (".js", ".html"):
        shutil.copy(f, out / f.name)
print("ok", out)
