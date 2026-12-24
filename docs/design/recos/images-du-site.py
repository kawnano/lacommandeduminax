"""Prépare les images de Recos pour le site : les lieux en 3D, le mur de briques et les objets.

    python3 images-du-site.py <dossier des décors>

Les décors en PNG (decors/decors.py) sont dans les fichiers du projet (recos/decors) ; la place du cadre va dans src/components/recos/decors.json.
"""
import json, os, shutil, sys
from PIL import Image

ICI = os.path.dirname(os.path.abspath(__file__))
R = os.path.abspath(os.path.join(ICI, "../../.."))
D, OUT = sys.argv[1], f"{R}/public/recos"
os.makedirs(OUT, exist_ok=True)

# La couleur qui prolonge chaque lieu vers le bas, sous les textes.
SOLS = dict(cinema="#1c0508", salon="#1f1040", disques="#0b0b30", biblio="#231006", arcade="#0d0730", resto="#4a1c0c", affaires="#062f2b")
decors = {}
for n, sol in SOLS.items():
    Image.open(f"{D}/{n}.png").convert("RGB").save(f"{OUT}/lieu-{n}.webp", quality=80, method=6)
    with open(f"{D}/{n}.json") as f:
        decors[n] = {k: round(v, 5) for k, v in json.load(f).items()} | {"sol": sol}
with open(f"{R}/src/components/recos/decors.json", "w") as f:
    json.dump(decors, f, indent=2)
    f.write("\n")

brique, c = Image.open(f"{D}/mur.png").convert("L").resize((900, 600)), (0xB9, 0x59, 0x2A)
Image.merge("RGB", [brique.point([min(255, int(t * (.66 + min(v, 105) / 210))) for v in range(256)]) for t in c]).save(f"{OUT}/briques.webp", quality=72, method=6)

for n in "burger bonplan eclat jaime nul signet bulle de film tele disque livre lieu lien plus lecture cassette".split():
    shutil.copy(f"{ICI}/maquette/images/{n}.webp", OUT)
shutil.copy(f"{ICI}/maquette/images/recos.webp", f"{R}/public/menu/recos.webp")
