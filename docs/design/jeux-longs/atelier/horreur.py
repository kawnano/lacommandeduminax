"""Rien derrière toi : une console de 1998. Peu de facettes, couleurs comptées, brouillard qui cache tout."""
import math
import random

from rendus import *

L, H = 480, 320
BRUME = np.array(S.lin("#1b2a33"), np.float32)


def bruite(c1, c2, echelle, mat=1.0):
    """Une texture de console : du bruit en gros grains entre deux couleurs."""
    m = S.bpy.data.materials.new("t")
    m.use_nodes = True
    n, b = m.node_tree, m.node_tree.nodes["Principled BSDF"]
    t, r = n.nodes.new("ShaderNodeTexNoise"), n.nodes.new("ShaderNodeValToRGB")
    t.inputs["Scale"].default_value, t.inputs["Detail"].default_value = echelle, 8
    r.color_ramp.interpolation = "CONSTANT"
    e = r.color_ramp.elements
    e[0].position, e[0].color = 0, (*S.lin(c1), 1)
    e[1].position, e[1].color = 0.52, (*S.lin(c2), 1)
    k = e.new(0.42)
    k.color = (*[(a + b_) / 2 for a, b_ in zip(S.lin(c1), S.lin(c2))], 1)
    n.links.new(t.outputs[0], r.inputs[0])
    n.links.new(r.outputs[0], b.inputs["Base Color"])
    b.inputs["Roughness"].default_value = mat
    return m


def arbre(x, y, h, r, g, m):
    """Un tronc nu, un peu tordu, et quelques branches comme des doigts."""
    pts, a = [], g.uniform(0, 6)
    for i in range(6):
        k = i / 5
        pts.append((x + math.sin(a + k * 3) * 0.25 * k, y, h * k - 0.2))
    for i in range(5):
        p, q = pts[i], pts[i + 1]
        d = S.Vector(q) - S.Vector(p)
        o = S.cylindre(r * (1 - i * 0.13), d.length * 1.05, m, tuple((S.Vector(p) + S.Vector(q)) / 2), bord=0, cotes=6, r2=r * (1 - (i + 1) * 0.13))
        o.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
        o.data.shade_flat()
    for i in range(g.randint(3, 6)):
        z, s = g.uniform(0.38, 0.95) * h, g.choice((-1, 1))
        l, p = g.uniform(0.7, 1.7), S.Vector((x, y, z))
        for j in range(2):
            q = p + S.Vector((s * l * (0.6 if j == 0 else 0.35), g.uniform(-0.3, 0.3), l * (0.2 if j == 0 else 0.55)))
            d = q - p
            o = S.cylindre(r * 0.3 / (j + 1), d.length, m, tuple((p + q) / 2), bord=0, cotes=4, r2=r * 0.16 / (j + 1))
            o.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
            p = q


def allume(o, force):
    """L'écran de L'IA éclaire tout seul : ses points bleu clair brillent."""
    m = o.data.materials[0].copy()
    o.data.materials[0] = m
    n, L = m.node_tree, m.node_tree.links.new
    b = n.nodes["Principled BSDF"]
    a, p = n.nodes.new("ShaderNodeAttribute"), n.nodes.new("ShaderNodeSeparateColor")
    a.attribute_name = "couleur"
    L(a.outputs["Color"], p.inputs[0])
    k = n.nodes.new("ShaderNodeMath")
    k.operation = "SUBTRACT"
    L(p.outputs[1], k.inputs[0])
    L(p.outputs[0], k.inputs[1])
    g = n.nodes.new("ShaderNodeMath")
    g.operation, g.inputs[1].default_value = "GREATER_THAN", 0.18
    L(k.outputs[0], g.inputs[0])
    f = n.nodes.new("ShaderNodeMath")
    f.operation, f.inputs[1].default_value = "MULTIPLY", force
    L(g.outputs[0], f.inputs[0])
    L(a.outputs["Color"], b.inputs["Emission Color"])
    L(f.outputs[0], b.inputs["Emission Strength"])


def foret(graine, libre, n=70, prof=(1.5, 26)):
    g, m = random.Random(graine), bruite("#1d1a18", "#4a4038", 9)
    poses = []
    while len(poses) < n:
        y = g.uniform(*prof)
        x = g.uniform(-3 - y * 0.62, 3 + y * 0.62)
        if libre(x, y) or any((x - a) ** 2 + (y - b) ** 2 < 0.7 for a, b in poses):
            continue
        poses.append((x, y))
        arbre(x, y, g.uniform(6, 9), g.uniform(0.17, 0.36), g, m)
    sol = S.panneau(90, 90, bruite("#161a12", "#3a3d26", 260), (0, 30, 0), (0, 0, 0))
    herbe = S.matiere("#39452a", 1)
    for _ in range(260):
        y = g.uniform(-3, 16)
        x = g.uniform(-3 - y * 0.6, 3 + y * 0.6)
        if not libre(x, y):
            S.cylindre(0.05, g.uniform(0.2, 0.5), herbe, (x, y, 0.15), (g.uniform(-20, 20), g.uniform(-20, 20), 0), r2=0, bord=0, cotes=3)
    return sol


def marcheur(expr, ou, tourne, **k):
    o = S.figurine("randonneur", expr, ou, tourne, garder=lambda P: ~((P[:, 0] < -0.56) & (P[:, 2] > 1.12)), **k)
    return simplifier(o, 7000)


def console(c, portee, nom, plus=None, teinte=(1, 1, 1), expo=1.0):
    """Brouillard par la distance, 32 niveaux par couleur, points de trame, gros pixels."""
    x = c["beaute"] * expo * np.array(teinte, np.float32)
    f = 1 - np.exp(-np.maximum(0, c["z"] - portee[0]) / portee[1])
    x = x * (1 - f[..., None]) + BRUME * f[..., None]
    if plus:
        x = plus(x)
    x = ecran(x)
    h, l = x.shape[:2]
    n = 31
    x = np.floor(x * n + trame(h, l)[..., None]) / n
    ecrire(nom, x, sans_perte=True)


def halo(x, cx, cy, r, couleur, force):
    h, l = x.shape[:2]
    yy, xx = np.mgrid[:h, :l]
    d = np.sqrt((xx - cx * l) ** 2 + (yy - cy * h) ** 2) / (r * h)
    return x + np.array(S.lin(couleur), np.float32) * (force * np.exp(-d * 3))[..., None]


def face(chose):
    S.scene("#0c1418", 0.35)
    foret(4, lambda x, y: abs(x) < 1.15 + max(0, 5 - y) * 0.12 and y < 14)
    S.panneau(2.3, 40, bruite("#2a241c", "#4d4433", 90), (0, 16, 0.012), (0, 0, 0))
    marcheur("peur", (0.25, 0, 0), (0, 0, 6), regard=(0.6, 0), grosse_tete=1.1)
    # L'IA : sa seule lampe
    f = S.figurine("fee", "content", (-1.0, -0.35, 1.75), (0, -8, 22), 0.4)
    simplifier(f, 9000)
    allume(f, 1.2)
    S.ampoule((-1.5, -2.3, 3.0), 150, "#ffe3a8", 0.05)
    S.ampoule((-1.0, 0.5, 2.6), 60, "#b9a4ff", 0.05)
    S.zone((4, 9, 9), (0, 0, 1), 420, "#6fa3c0", 3)
    if chose:
        # la même, laissée allumée la veille
        d = S.figurine("fee", "rire", (1.85, 3.9, 0.1), (4, -6, -10), (1.3, 1.3, 1.95), tete=(10, 22, 0))
        simplifier(d, 10000)
        allume(d, 4)
        S.ampoule((1.2, 2.2, 4.3), 34, "#7ff0ff", 0.05)
        S.ampoule((2.6, 5.4, 5.4), 260, "#ff3b52", 0.05)
    S.camera((0, -6.6, 1.6), (0.05, 0, 1.85), 50)
    c = couches(L, H, 40)
    console(c, (7.6, 5.2), "horreur-" + ("chose" if chose else "rien"), lambda x: halo(x, 0.36, 0.36, 0.34, "#ffdf9e", 0.16))


def dos():
    """Le jeu : dans le dos du Randonneur, le refuge au bout."""
    S.scene("#0c1418", 0.3)
    foret(11, lambda x, y: abs(x - math.sin(y * 0.28) * 0.9) < 1.5 or (-2.7 < x < 0 and y < 6) or (abs(x) < 3.4 and 10 < y < 17), 80)
    for i in range(26):
        y = -3 + i * 0.7
        S.panneau(2.2, 1.0, bruite("#2f281e", "#574c39", 60), (math.sin(y * 0.28) * 0.9, y, 0.012 + i * 0.0004), (0, 0, 0))
    b, t, v = bruite("#2b1f16", "#5b4632", 14), bruite("#1c2024", "#343b40", 12), S.matiere("#ffb648", 1, lueur=5)
    S.boite((3.6, 3, 2.1), b, (0.2, 14, 1.05), bord=0)
    for s in (-1, 1):
        S.boite((2.5, 3.6, 0.14), t, (0.2 + s * 0.98, 14, 2.6), (0, s * 36, 0), bord=0)
    S.boite((0.75, 0.1, 1.45), S.matiere("#120c08", 1), (0.75, 12.48, 0.72), bord=0)
    S.boite((0.8, 0.1, 0.65), v, (-0.75, 12.48, 1.2), bord=0)
    S.ampoule((-0.75, 11.6, 1.3), 120, "#ffb045", 0.1)
    marcheur("peur", (0.05, 0, 0), (0, 0, 174), jambes=(18, -18), grosse_tete=1.1)
    f = S.figurine("fee", "content", (0.95, 1.2, 1.7), (0, 6, 16), 0.42)
    simplifier(f, 9000)
    allume(f, 1.2)
    S.projecteur((0.9, 1.9, 2.3), (0.1, 7, 0.4), 1700, "#ffe6b0", 62, 0.5)
    S.ampoule((0.1, -1.2, 3.6), 80, "#ffe3a8", 0.05)
    S.zone((-5, -4, 6), (0, 0, 1), 420, "#6fa3c0", 3)
    # et l'autre, qui attend entre deux troncs
    d = S.figurine("fee", "rire", (-1.75, 5.2, 0), (0, -5, 6), (0.95, 0.95, 1.5), tete=(4, 16, 0))
    simplifier(d, 8000)
    allume(d, 3)
    S.camera((0.1, -5.6, 2.9), (0.1, 5, 1.35), 38)
    c = couches(L, H, 40)
    console(c, (7, 7.5), "horreur-jeu", lambda x: halo(halo(x, 0.62, 0.38, 0.3, "#ffdf9e", 0.12), 0.47, 0.42, 0.18, "#ff9d3c", 0.12))


if voulu("rien"):
    face(False)
if voulu("chose"):
    face(True)
if voulu("jeu"):
    dos()
