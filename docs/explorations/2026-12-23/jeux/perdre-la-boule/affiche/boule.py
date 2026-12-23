"""Perdre la boule : la tête de l'Ours s'envole au-dessus du gâteau ; son corps, coiffé de chantilly, lui court après.

    flock /tmp/blender.lock /tmp/b3d/bin/python boule.py          # brouillon → /tmp/affiches/boule.png
    flock /tmp/blender.lock /tmp/b3d/bin/python boule.py grand    # → ../images/affiche.webp (960 x 1280) et -moyen
"""
import math, os, random, subprocess, sys

DOSSIER = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, os.path.abspath(os.path.join(DOSSIER, "../../../../../design/affiches-jeux/atelier")))
GRAND = "grand" in sys.argv[1:]
from studio import *

random.seed(11)


def tete_seule(id, expression, ou, tourne, taille, regard=(0, 0)):
    """La tête entière, barbe comprise (le modèle du jeu) ; `ou` est son milieu."""
    f = f"{TMP}/tete-{id}-{expression}-{regard[0]}-{regard[1]}.bin"
    if not os.path.exists(f):
        subprocess.run(["node", os.path.join(DOSSIER, "tete.mjs"), id, expression, str(regard[0]), str(regard[1]), f], check=True)
    # L'atelier pose une figurine sur son point le plus bas : on la remonte de la moitié de sa hauteur.
    o = figurine(f"tete-{id}", expression, (0, 0, 0), (0, 0, 0), 1.0, regard=regard)
    zs = [v.co.z for v in o.data.vertices]
    c = (max(zs) + min(zs)) / 2
    R = Euler([math.radians(a) for a in tourne]).to_matrix()
    o.rotation_euler, o.scale = [math.radians(a) for a in tourne], (taille,) * 3
    o.location = Vector(ou) - R @ Vector((0, 0, c * taille))
    return o


scene("#ffc2bd", 0.75)
camera((0.0, -7.2, 2.9), (0.0, 0, 0.98), 42, flou=((0, -1.2, 1.6), 2.2))
BONBONS = ["#ef4056", "#ffc531", "#2fb8a6", "#7a6bea", "#ff7fb0", "#ff8b2e"]
sucre = lambda c, l=0.0: matiere(c, 0.22, vernis=0.6, lueur=l)

# Le fond : un ciel dragée, puis de gros gâteaux dans la brume.
m = bpy.data.materials.new("ciel")
m.use_nodes = True
n = m.node_tree
n.nodes.clear()
so, lu, ra, pl, se = (n.nodes.new("ShaderNode" + x) for x in ("OutputMaterial", "Emission", "ValToRGB", "TexCoord", "SeparateXYZ"))
for a, b in ((pl.outputs["Generated"], se.inputs[0]), (se.outputs["Y"], ra.inputs[0]), (ra.outputs[0], lu.inputs[0]), (lu.outputs[0], so.inputs[0])):
    n.links.new(a, b)
e = ra.color_ramp.elements
e[0].color, e[1].color, e[0].position, e[1].position = (*lin("#ffb3a8"), 1), (*lin("#7cc4ee"), 1), 0.36, 0.72
panneau(80, 50, m, (0, 40, 9))
for x, y, r, c in ((-9, 30, 5.5, "#f59db4"), (8.5, 28, 5, "#c3b4f4"), (0.5, 34, 5.5, "#bfe0a2")):
    for k, (q, z, h) in enumerate(((1, -3, 5.5), (0.66, 2.5, 3.8), (0.34, 6.3, 3))):
        cylindre(r * q, h, matiere(c, 0.6, lueur=0.18), (x, y, z + h / 2), bord=0.3)
        for i in range(26):
            a = i / 26 * 6.283
            sphere(0.42 * (0.6 + q * 0.5), matiere("#fff3ea", 0.6, lueur=0.12), (x + math.cos(a) * r * q, y + math.sin(a) * r * q, z + h - 0.1), taille=(1, 1, 0.8))

# La rivière de chocolat.
bm = bmesh.new()
nx, ny = 150, 110
g = [[bm.verts.new((-22 + 44 * i / nx, 2 + 26 * j / ny, -1.35 + 0.13 * math.sin(i * 0.42 + j * 0.3) + 0.1 * math.sin(j * 0.8 - i * 0.2))) for i in range(nx + 1)] for j in range(ny + 1)]
for j in range(ny):
    for i in range(nx):
        bm.faces.new((g[j][i], g[j][i + 1], g[j + 1][i + 1], g[j + 1][i]))
from studio import _objet

_objet(bm, matiere("#5b2c17", 0.16, vernis=0.8), (0, 0, 0), (0, 0, 0), 1.0)

# Le gâteau : le glaçage rose, qui coule au bord du fond.
boite((9.2, 12, 1.1), matiere("#f8a3bd", 0.3, vernis=0.45), (0, -2.2, -0.55), bord=0.18)
boite((9.0, 11.8, 0.5), matiere("#ffe9c8", 0.6), (0, -2.2, -1.2), bord=0.05)
grain = {c: sphere(1, sucre(c), (0, 60, 0), taille=0.01) for c in BONBONS}


def vermicelle(c, ou, tourne, k=1.0):
    copie(grain[c or random.choice(BONBONS)], ou, tourne, (0.085 * k, 0.026 * k, 0.026 * k))


for i in range(150):
    x, y = random.uniform(-3.4, 3.4), random.uniform(-5.4, 3.4)
    if math.hypot(x - 1.35, (y + 0.1)) < 1.2:
        continue
    vermicelle(None, (x, y, 0.02), (0, random.uniform(-14, 14), random.uniform(0, 180)))


def canne(a, b, r=0.23, pas=0.42):
    """Un sucre d'orge : un tube blanc, et des bandes rouges en hélice."""
    a, b = Vector(a), Vector(b)
    l = (b - a).length
    tube([a, b], r, sucre("#fffaf4"))
    d = (b - a).normalized()
    u = d.cross(Vector((0, 0, 1))).normalized()
    v = d.cross(u)
    for q in range(2):
        pts = []
        for i in range(int(l / 0.045) + 1):
            s = i * 0.045
            o = s / 0.95 * 6.283 + q * math.pi
            pts.append(a + d * s + (u * math.cos(o) + v * math.sin(o)) * (r - 0.055))
        tube(pts, 0.1, sucre("#e92f4b"))
    for p in (a, b):
        sphere(r * 1.12, sucre("#e92f4b"), p)


canne((-4.4, 3.4, 0.26), (4.4, 3.4, 0.26))

# Le trou, en donut, et le corps qui saute à côté, sa chantilly sur le cou.
T = Vector((1.25, 0.55, 0))
cylindre(0.72, 0.02, matiere("#2a1009", 0.95), T + Vector((0, 0, 0.012)))
tore(0.86, 0.15, sucre("#fff6ee"), T + Vector((0, 0, 0.02)))
for i in range(16):
    a = i / 16 * 6.283
    vermicelle(BONBONS[i % 6], T + Vector((math.cos(a) * 0.86, math.sin(a) * 0.86, 0.175)), (0, 0, math.degrees(a * 2.3)))

K = 1.18
COU_OURS = 1.19
C = Vector((-1.12, 0.1, 0.22))
figurine("ours", "neutre", C, (7, 5, 30), K, jambes=(34, -30), garder=lambda P: P[:, 2] < COU_OURS - 0.02)
cr = matiere("#fff8ee", 0.55)
sommet = C + Vector((0.06, -0.06, COU_OURS * K - 0.08))
# Des tours de poche à douille, un peu penchés, puis la cerise.
for k in range(4):
    r = 0.42 - k * 0.095
    for i in range(9):
        a = i / 9 * 6.283 + k * 0.35
        sphere(0.17 - k * 0.025, cr, sommet + Vector((math.cos(a) * r * 0.72 + k * 0.03, math.sin(a) * r * 0.72, 0.05 + k * 0.17)), taille=(1, 1, 0.92))
    sphere(r * 0.9, cr, sommet + Vector((k * 0.03, 0, 0.04 + k * 0.17)), taille=(1, 1, 0.5))
sphere(0.17, sucre("#e3142f"), sommet + Vector((0.1, -0.02, 0.78)))
tube([sommet + Vector((0.1, -0.02, 0.92)), sommet + Vector((0.16, 0, 1.12)), sommet + Vector((0.3, 0, 1.25))], 0.018, "#5b7a2c", lisse=True)

# La tête, en plein vol, vers nous ; une autre roule derrière.
tete_seule("ours", "crie", (0.4, -1.7, 1.56), (4, -16, -14), 1.12, regard=(-0.35, 0.1))
tete_seule("nain", "peur", (1.62, -1.55, 0.52), (-10, 24, -22), 0.74, regard=(-0.6, 0.3))

# Des gommes, et des douceurs géantes sur les bords.
def gomme(x, y, r, c):
    tour([(0, 0), (r * 1.02, 0), (r * 1.05, 0.06), (r * 0.98, r * 0.75), (r * 0.78, r * 1.25), (r * 0.4, r * 1.5), (0, r * 1.55)], matiere(c, 0.18, vernis=0.7, lueur=0.1), (x, y, 0))


gomme(-2.6, 1.6, 0.5, "#ffc531")
gomme(-2.3, 2.5, 0.42, "#7a6bea")
gomme(2.75, -0.9, 0.46, "#2fb8a6")


def cupcake(x, y, z, e, c, d):
    for i in range(26):
        a = i / 26 * 6.283
        tube([(x + math.cos(a) * 1.2 * e, y + math.sin(a) * 1.2 * e, z), (x + math.cos(a) * 1.68 * e, y + math.sin(a) * 1.68 * e, z + 1.7 * e)], 0.23 * e, matiere(d, 0.5))
    for k in range(5):
        R = (1.75 - k * 0.38) * e
        tore(R * 0.62, R * 0.44 + 0.08 * e, matiere(c, 0.4, vernis=0.3), (x + 0.04 * k, y, z + (1.95 + k * 0.56) * e))
    sphere(0.42 * e, sucre("#e3142f"), (x + 0.16, y, z + 4.9 * e))
    for i in range(34):
        a, k = random.uniform(3.2, 6.2), random.random()
        R = (2.35 - k * 1.55) * e
        vermicelle(None, (x + math.cos(a) * R, y + math.sin(a) * R, z + (2.05 + k * 2) * e), (random.uniform(0, 90), random.uniform(0, 90), random.uniform(0, 180)), 2.4)


cupcake(-3.7, 7.2, -1.3, 0.92, "#b9eadf", "#ff8b2e")


def sucette(x, y, z, h, r, c):
    tube([(x, y, z), (x, y, z + h)], 0.09, matiere("#fff8ee", 0.5))
    cylindre(r, 0.34, sucre("#fff4ec"), (x, y, z + h + r * 0.9), (90, 0, 0), bord=0.14)
    pts = [(x + math.cos(i * 0.22) * r * 0.9 * i / 86, y - 0.2, z + h + r * 0.9 + math.sin(i * 0.22) * r * 0.9 * i / 86) for i in range(4, 87)]
    tube(pts, 0.085, sucre(c), lisse=True)


sucette(3.35, 5.6, -1.2, 3.7, 1.15, "#ef4056")
sucette(4.6, 9.5, -1.2, 5.2, 1.3, "#7a6bea")
for k, c in enumerate(("#a9cf72", "#f58fae", "#ffd76b")):  # une pile de macarons
    q = (3.0 + 0.08 * (k % 2), 4.6, -1.0 + k * 0.62)
    for s in (0, 0.33):
        cylindre(0.72, 0.22, matiere(c, 0.5), (q[0], q[1], q[2] + s), bord=0.09)
    cylindre(0.63, 0.16, matiere("#fff3e2", 0.6), (q[0], q[1], q[2] + 0.165), bord=0.05)

# Les miettes et les vermicelles qui volent derrière la tête.
for i in range(46):
    u = random.random()
    p = Vector((0.4 - u * 0.9, -1.4 + u * 2.0, 0.95 + 0.7 * math.sin(u * 2.6))) + Vector([random.gauss(0, 0.34 + u * 0.15) for _ in range(3)])
    if p.z > 0.05 and not (p.x < -0.2 and p.z < 1.45):  # rien devant le ventre
        vermicelle(None, p, [random.uniform(0, 180) for _ in range(3)], random.uniform(1.0, 1.7))
for i in range(12):
    a = random.uniform(0, 6.283)
    sphere(random.uniform(0.035, 0.085), cr, (0.35 + math.cos(a) * random.uniform(0.8, 1.2), -1.3, 1.35 + math.sin(a) * random.uniform(0.6, 1.0)))

zone((-3.8, -5.4, 5.4), (0, 0, 1.2), 900, "#fff0dc", 2.8)
zone((4, -4.2, 2.4), (0.6, 0, 1.2), 330, "#ffc4d8", 2.6)
zone((1.8, 4.6, 5.6), (0, 0, 1.4), 1000, "#ffe9d0", 2.6)
projecteur((-5, 2, 11), (0, 9, 0), 5200, "#fff2de", 95, 0.9, 1.0)
if GRAND:
    rendre("boule-grand", large=960, grains=72)
    from PIL import Image

    i = Image.open("/tmp/affiches/boule-grand.png").convert("RGB")
    ou = os.path.join(DOSSIER, "../images")
    i.save(f"{ou}/affiche.webp", quality=84, method=6)
    i.resize((480, 640), Image.LANCZOS).save(f"{ou}/affiche-moyen.webp", quality=82, method=6)
else:
    rendre("boule")
