"""python planche.py <vignettes du Bazar> <vignettes des loges> <vignettes.json des loges>
Réunit les vignettes des deux équipes voisines : images/objets-tous.webp (96 px, 16 par rangée, dans l'ordre de catalogues.json)
et images/arrivages.webp (160 px, 8 par rangée, dans l'ordre des vendredis)."""
import json, pathlib, sys
from PIL import Image
ICI = pathlib.Path(__file__).parent
bazar, loges, ou = pathlib.Path(sys.argv[1]), pathlib.Path(sys.argv[2]), json.load(open(sys.argv[3]))
objets = json.load(open(ICI / "../../simulation/catalogues.json"))["objets"]
feuilles = {}
def image(o):
    if o["ou"] == "bazar":
        f = bazar / f"{o['id']}.webp"
        return Image.open(f).convert("RGBA") if f.exists() else None
    rayon, i, colonnes, rangees = ou[o["id"][5:]]
    f = feuilles.setdefault(rayon, Image.open(loges / f"{rayon}.webp").convert("RGBA"))
    l, h = f.width // colonnes, f.height // rangees
    return f.crop((i % colonnes * l, i // colonnes * h, i % colonnes * l + l, i // colonnes * h + h))
def poser(planche, im, x, y, t, marge):
    im = im.crop(im.getchannel("A").getbbox())
    k = (t - 2 * marge) / max(im.size)
    im = im.resize((max(1, round(im.width * k)), max(1, round(im.height * k))), Image.LANCZOS)
    planche.alpha_composite(im, (x * t + (t - im.width) // 2, y * t + (t - im.height) // 2))
tous = [(o, image(o)) for o in objets]
dessines = [(o, im) for o, im in tous if im]
P = Image.new("RGBA", (16 * 96, -(-len(dessines) // 16) * 96))
for n, (o, im) in enumerate(dessines): poser(P, im, n % 16, n // 16, 96, 5)
P.save(ICI / "../../maquette/images/objets-tous.webp", quality=82, method=6)
json.dump([o["id"] for o, _ in dessines], open(ICI / "../../maquette/images/objets-tous.json", "w"))
A = Image.new("RGBA", (8 * 160, 7 * 160))
for o, im in tous:
    if "vendredi" in o: poser(A, im, o["vendredi"] % 8, o["vendredi"] // 8, 160, 7)
A.save(ICI / "../../maquette/images/arrivages.webp", quality=86, method=6)
print(len(dessines), "sur", len(objets), [o["id"] for o, im in tous if not im])
