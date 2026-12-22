"""Assemble les façades calculées (travail/<id>.png et <id>-nuit.png) en deux planches pour le jeu.

python3 planche.py : écrit public/jeux/course-du-rat/facades.webp (le jour), facades-nuit.webp (les fenêtres
allumées, en gris) et src/components/course-du-rat/facades.ts (où est chaque façade, sa taille, son enseigne).
"""
import json, os
from PIL import Image, ImageFilter, ImageChops

ICI = os.path.dirname(os.path.abspath(__file__))
RACINE = os.path.normpath(os.path.join(ICI, "../../.."))
SORTIE = os.path.join(RACINE, "public/jeux/course-du-rat")
PX_RENDU, PX_JEU, LARGEUR = 128, 96, 2048

def hauteur(b):
    return 2.35 + b["NE"] * 1.05 + 0.5 + (0.45 if b["TOIT"] == 2 else 1.33)

immeubles = json.load(open(os.path.join(ICI, "immeubles.json"), encoding="utf8"))
places, x, y, ligne = [], 0, 0, 0
images = []
for b in immeubles:
    jour = Image.open(os.path.join(ICI, "travail", b["id"] + ".png")).convert("RGBA")
    nuit = Image.open(os.path.join(ICI, "travail", b["id"] + "-nuit.png")).convert("RGBA")
    # Le bruit du calcul se lisse avant la réduction ; la nuit ne garde que les fenêtres franchement claires.
    a = jour.getchannel("A")
    jour = jour.convert("RGB").filter(ImageFilter.MedianFilter(3))
    jour.putalpha(a)
    m = nuit.convert("L").filter(ImageFilter.MedianFilter(5)).point(lambda v: max(0, min(255, (v - 50) * 2)))
    w, h = round(b["L"] * PX_JEU), round(hauteur(b) * PX_JEU)
    jour, m = jour.resize((w, h), Image.LANCZOS), m.resize((w, h), Image.LANCZOS)
    if x + w > LARGEUR:
        x, y, ligne = 0, y + ligne + 2, 0
    places.append((b, x, y, w, h))
    images.append((jour, m))
    x, ligne = x + w + 2, max(ligne, h)
H = y + ligne
pj = Image.new("RGBA", (LARGEUR, H), (0, 0, 0, 0))
pn = Image.new("L", (LARGEUR, H), 0)
for (b, x, y, w, h), (jour, m) in zip(places, images):
    pj.alpha_composite(jour, (x, y))
    pn.paste(m, (x, y))
pj.save(os.path.join(SORTIE, "facades.webp"), "WEBP", quality=78, method=6, alpha_quality=60)
pn.save(os.path.join(SORTIE, "facades-nuit.webp"), "WEBP", quality=60, method=6)

lignes = []
for b, x, y, w, h in places:
    lignes.append(
        f'  {{ id: "{b["id"]}", rect: [{x}, {y}, {w}, {h}], largeur: {b["L"]}, haut: {hauteur(b):.2f}, '
        f'corniche: {2.35 + b["NE"] * 1.05 + 0.5:.2f}, mur: "{b["MUR"]}", bois: "{b["BOIS"]}", '
        f'store: {json.dumps(b.get("store"))}, vitrine: [{-b["L"] / 2 + 0.35:.2f}, {(b["L"] / 2 - (0.35 if b["BOUTIQUE"] == 1 else 1.45)):.2f}], '
        f'enseigne: "{b["enseigne"]}" }},'
    )
ts = f'''/**
 * Les façades du kit de décor (docs/design/decor/), vues de face, rangées dans facades.webp (le jour)
 * et facades-nuit.webp (les fenêtres allumées). Fichier écrit par docs/design/decor/planche.py : ne pas le modifier à la main.
 * rect : place dans la planche, en pixels ({PX_JEU} par unité du jeu). largeur, haut, corniche : en unités du jeu.
 * vitrine : bords de la vitrine, depuis le milieu de la façade. Le bandeau de l'enseigne va de 1,62 à 1,88 de haut.
 */
export type Facade = {{ id: string; rect: [number, number, number, number]; largeur: number; haut: number; corniche: number; mur: string; bois: string; store: string | null; vitrine: [number, number]; enseigne: string }};

export const PX_FACADE = {PX_JEU};

export const FACADES: readonly Facade[] = [
{chr(10).join(lignes)}
];
'''
open(os.path.join(RACINE, "src/components/course-du-rat/facades.ts"), "w", encoding="utf8").write(ts)
print("planche", LARGEUR, "x", H, [os.path.getsize(os.path.join(SORTIE, f)) for f in ("facades.webp", "facades-nuit.webp")])
