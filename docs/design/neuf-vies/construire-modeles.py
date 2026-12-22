# Recopie les modèles 3D des figurines (public/bande/corps) et leurs portraits dans maquette/modeles.js, en base64.
# python3 docs/design/neuf-vies/construire-modeles.py
import base64
from pathlib import Path
ICI = Path(__file__).resolve().parent
PUB = ICI.parents[2] / "public" / "bande"
CORPS = ["chat", "ours", "parrain", "nain", "gobelin"]
PORTRAITS = [*CORPS, "gorille", "randonneur", "durag"]
lignes = ["// Fichier produit par construire-modeles.py : modèles 3D (public/bande/corps) et portraits des figurines.", "window.MODELES = {"]
for i in PORTRAITS:
    p = base64.b64encode((PUB / "portraits" / f"{i}-128.webp").read_bytes()).decode()
    c = base64.b64encode((PUB / "corps" / f"{i}.corps").read_bytes()).decode() if i in CORPS else ""
    lignes.append(f'  "{i}": {{ corps: "{c}", portrait: "data:image/webp;base64,{p}" }},')
lignes.append("};")
(ICI / "maquette" / "modeles.js").write_text("\n".join(lignes) + "\n")
print("ok", (ICI / "maquette" / "modeles.js").stat().st_size)
