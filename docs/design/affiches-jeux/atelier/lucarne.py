"""La lucarne : le stade la nuit, le ballon file vers nous, deux grosses têtes se le disputent."""
import math, random
from studio import *
from studio import _objet

random.seed(4)
scene("#1b2a86", 0.6)
camera((0.15, -6.2, 0.55), (0.02, 0, 0.98), 41, flou=((0, -0.5, 1.4), 1.3))

# La pelouse, en bandes tondues.
for i in range(22):
    boite((30, 0.95, 0.2), matiere("#1f8a43" if i % 2 else "#15703a", 0.8, grain=0.5), (0, -6 + i * 0.95, -0.1), bord=0)
boite((30, 0.12, 0.21), "#f4f7ee", (0, 3.6, -0.1), bord=0)

# Le but et son filet, dans l'axe.
for x in (-2.55, 2.55):
    cylindre(0.1, 3.3, matiere("#ffffff", 0.3), (x, 4.2, 1.65))
tube([(-2.55, 4.2, 3.3), (2.55, 4.2, 3.3)], 0.1, matiere("#ffffff", 0.3))
fil = matiere("#dfe6ff", 0.6)
for i in range(18):
    x = -2.5 + i * 5 / 17
    tube([(x, 4.2, 3.28), (x, 5.3, 2.9), (x, 5.6, 0)], 0.013, fil)
for z in range(1, 12):
    tube([(-2.5, 5.55, z * 0.27), (2.5, 5.55, z * 0.27)], 0.013, fil)

# Les gradins : des spectateurs de toutes les couleurs, flous.
boite((40, 0.3, 1.0), matiere("#1d2f8f", 0.4), (0, 8.4, 0.5))
teintes = ["#ff5b4a", "#ffd23f", "#4fb0ff", "#f6f4ff", "#ff9f45", "#5fe0a0", "#c08bff"]
modeles = [sphere(0.2, matiere(c, 0.6), (0, 50, 0)) for c in teintes]
for r in range(11):
    boite((40, 0.9, 0.55), "#141c4d", (0, 9.4 + r * 0.8, 0.7 + r * 0.5))
    for i in range(46):
        if random.random() < 0.86:
            copie(random.choice(modeles), (-11.5 + i * 0.52 + random.uniform(-0.12, 0.12), 9.2 + r * 0.8, 1.25 + r * 0.5 + random.uniform(-0.06, 0.12)))

# La lueur de la ville derrière le stade.
halo = bpy.data.materials.new("halo")
halo.use_nodes = True
n = halo.node_tree
n.nodes.clear()
sortie, lueur, rampe, place = (n.nodes.new("ShaderNode" + x) for x in ("OutputMaterial", "Emission", "ValToRGB", "TexCoord"))
sep = n.nodes.new("ShaderNodeSeparateXYZ")
n.links.new(place.outputs["Generated"], sep.inputs[0])
n.links.new(sep.outputs["Y"], rampe.inputs[0])
n.links.new(rampe.outputs[0], lueur.inputs[0])
n.links.new(lueur.outputs[0], sortie.inputs[0])
rampe.color_ramp.elements[0].color, rampe.color_ramp.elements[1].color = (*lin("#7a4bd6"), 1), (*lin("#0b1244"), 1)
rampe.color_ramp.elements[0].position, rampe.color_ramp.elements[1].position = 0.25, 0.72
panneau(60, 26, halo, (0, 24, 10))

# Deux mâts de projecteurs.
for c in (-1, 1):
    cylindre(0.12, 9, "#27336f", (c * 4.7, 11, 4.5))
    boite((2.3, 0.25, 1.35), "#27336f", (c * 4.35, 10.8, 7.35), (10, 0, c * 14))
    for i in range(4):
        for k in range(2):
            sphere(0.25, matiere("#fff3cf", lueur=16), (c * 4.35 + (i - 1.5) * 0.54, 10.6, 7.05 + k * 0.6))
    projecteur((c * 5.5, 5, 8.5), (0, 0, 1.2), 2600, "#ffe9bd" if c < 0 else "#bcd2ff", 40, 0.6, 0.5)

with sans_salle():
    figurine("gorille", "crie", (-1.02, 0.35, 0), (0, -9, 34), 1.08, regard=(0.4, 0.1), jambes=(28, -24))
    figurine("randonneur", "victoire", (1.1, 0.25, 0.42), (0, 12, -30), 0.98, regard=(-0.6, 0.1), jambes=(-30, 34), grosse_tete=1.06)

# Le ballon, en vol au premier plan : douze pentagones cousus sur une sphère.
b, r, nombre = Vector((0.06, -1.7, 1.0)), 0.43, (1 + 5**0.5) / 2
penche = Euler((0.5, 0.3, 0.2)).to_matrix()
sphere(r, matiere("#f8f7ff", 0.35, vernis=0.4), b)
sommets = [Vector(v).normalized() for v in [(0, i, k * nombre) for i in (-1, 1) for k in (-1, 1)] + [(i, k * nombre, 0) for i in (-1, 1) for k in (-1, 1)] + [(k * nombre, 0, i) for i in (-1, 1) for k in (-1, 1)]]


def arc(p, q, n=14, rayon=r):
    return [tuple(b + penche @ (p.lerp(q, i / n).normalized() * rayon)) for i in range(n + 1)]


for v in sommets:
    voisins = [w for w in sommets if 0.3 < v.dot(w) < 0.6]
    u = (voisins[0] - v * v.dot(voisins[0])).normalized()
    voisins.sort(key=lambda w: math.atan2(w.dot(v.cross(u)), w.dot(u)))
    coins = [v.lerp(w, 1 / 3).normalized() for w in voisins]
    bm = bmesh.new()
    for i in range(5):  # chaque pentagone, en cinq parts bien rondes
        p, q, n = coins[i], coins[(i + 1) % 5], 12
        g = [[bm.verts.new((v * (1 - k / n) + p * (k / n) * (1 - (j / k if k else 0)) + q * (k / n) * (j / k if k else 0)).normalized() * r * 1.006) for j in range(k + 1)] for k in range(n + 1)]
        for k in range(n):
            for j in range(k + 1):
                bm.faces.new((g[k][j], g[k + 1][j], g[k + 1][j + 1]))
                if j < k:
                    bm.faces.new((g[k][j], g[k + 1][j + 1], g[k][j + 1]))
        tube(arc(p, q), 0.0055, "#8d94c0")
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-5)
    o = _objet(bm, matiere("#18215c", 0.35, vernis=0.4), b, (0, 0, 0), 1.0)
    o.rotation_euler = (0.5, 0.3, 0.2)
    for c, w in zip(coins, voisins):
        tube(arc(c, w.lerp(v, 1 / 3).normalized()), 0.0055, "#8d94c0")
for i in range(16):  # l'herbe arrachée par la frappe
    a = random.uniform(0, 6.28)
    boite((0.035, 0.012, random.uniform(0.08, 0.17)), "#46c266", (0.1 + math.cos(a) * random.uniform(0.3, 1.1), -1.2 + random.uniform(-0.4, 0.5), random.uniform(0.15, 0.95)), (random.uniform(0, 360), random.uniform(0, 360), 0), bord=0)

zone((-3.5, -6, 5), (0, 0, 1.2), 1150, "#fff0d6", 2.6)
zone((4, -4, 2.5), (0.5, 0, 1.2), 420, "#9dbbff", 2.5)
zone((0, 3.4, 5.5), (0, 0, 1.6), 900, "#cfe0ff", 3)  # le contre-jour des projecteurs, sur les épaules
projecteur((0, 1, 10), (0, 2, 0), 5000, "#fff4d8", 80, 0.8, 0.8)
projecteur((0, 4, 9), (0, 12, 3), 6000, "#ffe9c4", 90, 0.8, 0.8)
rendre("lucarne", salle=True)
