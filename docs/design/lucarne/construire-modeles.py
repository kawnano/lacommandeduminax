# Recopie les modèles 3D des figurines (public/bande/corps) et leurs portraits dans maquette/modeles.js, en base64.
# python3 docs/design/lucarne/construire-modeles.py
import base64
from pathlib import Path
ICI = Path(__file__).parent
PUB = ICI.parents[2] / "public" / "bande"
IDS = ["nain", "gobelin", "chat", "parrain", "randonneur", "coureur", "gorille", "ours", "durag", "rat", "controleur", "troll", "livreur", "arbitre", "dore", "pere-noel"]
lignes = ["// Fichier produit par construire-modeles.py : modèles 3D (public/bande/corps) et portraits des figurines.", "window.MODELES = {"]
for i in IDS:
    c = base64.b64encode((PUB / "corps" / f"{i}.corps").read_bytes()).decode()
    p = base64.b64encode((PUB / "portraits" / f"{i}-128.webp").read_bytes()).decode()
    lignes.append(f'  "{i}": {{ corps: "{c}", portrait: "data:image/webp;base64,{p}" }},')
lignes.append("};")
(ICI / "maquette" / "modeles.js").write_text("\n".join(lignes) + "\n")
print("ok", (ICI / "maquette" / "modeles.js").stat().st_size)
