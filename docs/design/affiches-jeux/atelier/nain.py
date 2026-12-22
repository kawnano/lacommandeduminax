"""Le nain et les 5 questions : au fond de la mine, le Nain anime le duel devant son arche aux cinq gemmes. Trois brillent déjà, la mèche brûle."""
import random
from studio import *
from studio import _maille

random.seed(12)
scene("#4a3070", 0.45)
camera((0, -7.6, 1.95), (0, 0, 1.42), 41, flou=((0, -0.4, 1.4), 2.0))


# ---------------------------------------------------------------- les outils de cette scène
def groupe(faire, ou=(0, 0, 0), tourne=(0, 0, 0), taille=1.0):
    """Tout ce que `faire` pose, déplacé d'un bloc."""
    avant = set(bpy.data.objects)
    r = faire()
    M = Matrix.LocRotScale(Vector(ou), Euler([math.radians(a) for a in tourne]), Vector((taille,) * 3))
    for o in set(bpy.data.objects) - avant:
        o.matrix_basis = M @ Matrix.LocRotScale(o.location, o.rotation_euler, o.scale)
    return r


def noeuds(nom):
    m = bpy.data.materials.new(nom)
    m.use_nodes = True
    m.node_tree.nodes.clear()
    return m, m.node_tree, lambda t: m.node_tree.nodes.new("ShaderNode" + t)


def rond(couleur, opacite, force=1.0, creux=1.0):
    """Une lueur ronde qui s'efface vers le bord d'un `panneau`."""
    m, n, neuf = noeuds("rond")
    s, e, t, mel, g, p, mp, k = (neuf(x) for x in ("OutputMaterial", "Emission", "BsdfTransparent", "MixShader", "TexGradient", "TexCoord", "Mapping", "Math"))
    g.gradient_type = "SPHERICAL"
    mp.inputs["Location"].default_value, mp.inputs["Scale"].default_value = (-1, -1, 0), (2, 2, 2)
    k.operation, k.inputs[1].default_value = "POWER", creux
    q = neuf("Math")
    q.operation, q.inputs[1].default_value = "MULTIPLY", opacite
    e.inputs[0].default_value, e.inputs[1].default_value = (*lin(couleur), 1), force
    for x, y in ((p.outputs["UV"], mp.inputs[0]), (mp.outputs[0], g.inputs[0]), (g.outputs[1], k.inputs[0]), (k.outputs[0], q.inputs[0]), (q.outputs[0], mel.inputs[0]), (t.outputs[0], mel.inputs[1]), (e.outputs[0], mel.inputs[2]), (mel.outputs[0], s.inputs[0])):
        n.links.new(x, y)
    return m


def braise(couleur, force=1.0):
    """Une couleur qui brille sans rien recevoir des lampes voisines : elle garde sa teinte."""
    m, n, neuf = noeuds("braise")
    s, e = neuf("OutputMaterial"), neuf("Emission")
    e.inputs[0].default_value, e.inputs[1].default_value = (*lin(couleur), 1), force
    n.links.new(e.outputs[0], s.inputs[0])
    return m


def fond_seul(o):
    """Un décor lumineux qui n'éclaire rien et ne fait pas d'ombre."""
    o.visible_shadow = o.visible_diffuse = o.visible_glossy = False
    return o


# ---------------------------------------------------------------- la galerie : la roche taillée à la pioche
def bois(teinte="#c98a4b"):
    """Un bois veiné dans la longueur (l'axe x de la pièce)."""
    if teinte in _BOIS:
        return _BOIS[teinte]
    m = bpy.data.materials.new("bois")
    m.use_nodes = True
    n, b = m.node_tree, m.node_tree.nodes["Principled BSDF"]
    p, mp, t, r, bo = (n.nodes.new("ShaderNode" + x) for x in ("TexCoord", "Mapping", "TexNoise", "ValToRGB", "Bump"))
    mp.inputs["Scale"].default_value = (0.7, 7, 7)
    t.inputs["Scale"].default_value, t.inputs["Detail"].default_value = 2.2, 5
    c = lin(teinte)
    r.color_ramp.elements[0].position, r.color_ramp.elements[1].position = 0.36, 0.62
    r.color_ramp.elements[0].color, r.color_ramp.elements[1].color = (*[x * 0.5 for x in c], 1), (*c, 1)
    bo.inputs["Strength"].default_value, bo.inputs["Distance"].default_value = 0.5, 0.03
    b.inputs["Roughness"].default_value = 0.55
    for x, y in ((p.outputs["Object"], mp.inputs[0]), (mp.outputs[0], t.inputs[0]), (t.outputs[0], r.inputs[0]), (r.outputs[0], b.inputs["Base Color"]), (t.outputs[0], bo.inputs["Height"]), (bo.outputs[0], b.inputs["Normal"])):
        n.links.new(x, y)
    _BOIS[teinte] = m
    return m


_BOIS = {}


def poutre(a, b, e=0.3, teinte="#c98a4b"):
    """Une poutre d'un point à l'autre."""
    a, b = Vector(a), Vector(b)
    o = boite(((b - a).length, e, e), bois(teinte), (a + b) / 2, bord=0.05)
    o.rotation_euler = (b - a).to_track_quat("X", "Z").to_euler()
    return o


def roche(points, m, bord=0.05):
    """Une nappe de roche à facettes : `points` est une grille de points."""
    nv, nu = len(points), len(points[0])
    f = []
    for j in range(nv - 1):
        for i in range(nu - 1):
            a, b, c, d = j * nu + i, j * nu + i + 1, (j + 1) * nu + i + 1, (j + 1) * nu + i
            f += [(a, b, c), (a, c, d)] if random.random() < 0.5 else [(a, b, d), (b, c, d)]
    me = bpy.data.meshes.new("roche")
    me.from_pydata([p for l in points for p in l], [], f)
    o = _maille(me, m, (0, 0, 0), (0, 0, 0), 1.0, False)
    b = o.modifiers.new("bord", "BEVEL")
    b.width, b.segments, b.limit_method, b.angle_limit, b.harden_normals = bord, 2, "ANGLE", math.radians(8), False
    return o


ROCHE = matiere("#a0583f", 0.75, grain=0.35)
SOL = matiere("#8a4a30", 0.7, grain=0.4)
# Un tunnel en arrondi : de y = -3 (devant nous) à y = 15.
grille = []
for j in range(30):
    y, l = -3.2 + j * 0.62, []
    for i in range(25):
        a = math.radians(-14 + i * 208 / 24)
        r = random.uniform(-0.28, 0.2)
        l.append((math.cos(a) * (3.05 + r), y + random.uniform(-0.16, 0.16), 0.9 + math.sin(a) * (3.55 + r) + random.uniform(-0.1, 0.1)))
    grille.append(l)
roche(grille, ROCHE)
roche([[(-3.6 + i * 0.5 + random.uniform(-0.12, 0.12), -4 + j * 0.55, random.uniform(-0.09, 0.05)) for i in range(16)] for j in range(36)], SOL, 0.04)

# Les étais, qui s'éloignent vers la lueur du fond.
for k, y in enumerate((1.7, 4.6, 7.6, 10.6)):
    t = ("#c98a4b", "#b87a40")[k % 2]
    for c in (-1, 1):
        poutre((c * 2.3, y, -0.1), (c * 2.2, y, 3.8), 0.32, t)
        poutre((c * 2.16, y - 0.02, 3.05), (c * 1.45, y - 0.02, 3.74), 0.2, t)
        for z in (3.72, 3.94):
            sphere(0.05, matiere("#4a4552", 0.3, metal=1), (c * 2.12, y - 0.2, z))
    poutre((-2.9, y, 3.9), (2.9, y, 3.9), 0.36, t)

# Les rails, jusqu'au bout.
FER = matiere("#c9b8a8", 0.25, metal=1)
for i in range(25):
    boite((1.9, 0.26, 0.1), bois("#8f5d33"), (0, -5 + i * 0.8, 0.05), (0, 0, random.uniform(-3, 3)), bord=0.03)
for c in (-1, 1):
    boite((0.09, 21, 0.13), FER, (c * 0.62, 5, 0.16), bord=0.02)
# La lueur du fond.
fond_seul(panneau(9, 9, matiere("#6a2610", lueur=0.6), (0, 15.4, 1.6)))
fond_seul(panneau(6.4, 6.4, rond("#ffc24e", 1.0, 1.2, 0.8), (0, 15.2, 1.5)))
ampoule((0, 13, 1.6), 900, "#ffab45", 0.8)


VERRE, FLAMME = braise("#ff9d2a", 0.95), braise("#ffe9a0", 1.3)


def lanterne(ou, force=60, t=1.0, corde=0.0):
    """La lanterne de mine : une cage de laiton, une flamme. `ou` : son anneau, en haut."""
    LAITON = matiere("#e0a040", 0.25, metal=1)

    def f():
        if corde:
            tube([(0, 0, 0), (0, 0, corde)], 0.018, "#3a2a22")
        tore(0.075, 0.016, LAITON, (0, 0, -0.06), (90, 0, 0))
        tour([(0.0, -0.12), (0.05, -0.12), (0.07, -0.17), (0.17, -0.24), (0.18, -0.27), (0.0, -0.27)], LAITON)
        cylindre(0.13, 0.3, VERRE, (0, 0, -0.42), cotes=32)
        sphere(0.07, FLAMME, (0, -0.09, -0.45), taille=(0.8, 0.8, 1.5))
        for i in range(5):
            a = i * math.tau / 5 + 0.3
            tube([(0.155 * math.cos(a), 0.155 * math.sin(a), -0.26), (0.155 * math.cos(a), 0.155 * math.sin(a), -0.58)], 0.014, LAITON)
        tour([(0, -0.57), (0.175, -0.57), (0.185, -0.6), (0.185, -0.65), (0.16, -0.68), (0, -0.68)], LAITON)
    groupe(f, ou, taille=t)
    if force:
        ampoule((ou[0], ou[1] - 0.3 * t, ou[2] - 0.42 * t), force, "#ffb45e", 0.14)


for y, x, f in ((1.35, -1.95, 40), (1.35, 1.95, 40)):
    lanterne((x, y, 3.42), f, 0.85, 0.35)


for y in (4.4, 7.6):
    ampoule((0, y, 3.2), 110, "#ffb45e", 0.2)

# ---------------------------------------------------------------- les gemmes
def gemme(r, couleur, ou, tourne=(0, 0, 0), allumee=1.0, taille=1.0):
    """Une gemme taillée en brillant, table vers nous (-y)."""
    n = 8
    cercle = lambda R, y, d=0: [(R * math.cos((i + d) * math.tau / n), y, R * math.sin((i + d) * math.tau / n)) for i in range(n)]
    v = cercle(0.56 * r, -0.34 * r, 0.5) + cercle(0.86 * r, -0.2 * r) + cercle(r, 0, 0.5) + cercle(0.96 * r, 0.08 * r, 0.5) + [(0, 0.6 * r, 0)]
    f = [tuple(range(n))]
    for i in range(n):
        k = (i + 1) % n
        f += [(i, n + k, k), (i, 2 * n + i, n + i), (i, n + k, 2 * n + i), (n + k, 2 * n + k, 2 * n + i), (2 * n + i, 3 * n + i, 3 * n + k, 2 * n + k), (3 * n + i, 4 * n, 3 * n + k)]
    me = bpy.data.meshes.new("gemme")
    me.from_pydata(v, [], f)
    bm = bmesh.new()
    bm.from_mesh(me)
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me)
    bm.free()
    o = _maille(me, matiere(eclaircir(couleur, 0.0), 0.08, lueur=allumee * 0.75, vernis=1.0), ou, tourne, taille, False, 0.012 * r / 0.3, 2)
    # Chaque facette a son ton, comme si la lumière jouait dedans.
    for k in (-0.6, -0.35, 0.08, 0.34):
        me.materials.append(matiere(eclaircir(couleur, k), 0.08, lueur=allumee, vernis=1.0))
    for p in me.polygons[1:]:
        c = p.center
        p.material_index = 1 + int(min(3, max(0, (c.z - c.x * 0.6) / r * 1.7 + 2 + random.uniform(-0.9, 0.9))))
    return o


def eclaircir(c, k):
    """Vers le blanc (k > 0) ou vers le noir (k < 0)."""
    v = [int(c[i : i + 2], 16) for i in (1, 3, 5)]
    return "#" + "".join(f"{int(x + ((255 - x) * k if k > 0 else x * k)):02x}" for x in v)


def cristaux(ou, couleur, t=1.0, n=6, lueur=0.5):
    """Une touffe de cristaux bruts qui sort de la roche."""
    def f():
        for i in range(n):
            a, p = i * 2.4, 0 if i == 0 else random.uniform(18, 42)
            h, r = (0.75, 0.17) if i == 0 else (random.uniform(0.32, 0.6), random.uniform(0.09, 0.14))
            c = bmesh.new()
            bmesh.ops.create_cone(c, cap_ends=True, segments=6, radius1=r * 0.8, radius2=r, depth=h)
            bmesh.ops.translate(c, vec=(0, 0, h / 2), verts=c.verts)
            haut = [x for x in c.faces if x.normal.z > 0.9][0]
            q = bmesh.ops.inset_region(c, faces=[haut], thickness=r * 0.75)
            bmesh.ops.translate(c, vec=(0, 0, r * 1.2), verts=haut.verts)
            me = bpy.data.meshes.new("cristal")
            c.to_mesh(me)
            c.free()
            _maille(me, matiere(couleur, 0.1, lueur=lueur, vernis=1.0), (math.cos(a) * 0.1 * (i > 0), math.sin(a) * 0.1 * (i > 0), 0), (-math.sin(a) * p, math.cos(a) * p, random.uniform(0, 60)), 1.0, False, 0.012, 2)
    groupe(f, ou, taille=t)


# L'arche du jeu : du bois cerclé d'or et cinq gemmes serties, une par question. Trois sont allumées.
C, R = (0, 0.55, 1.72), 1.6
OR = matiere("#f0b53c", 0.22, metal=1)
bande = lambda r1, r2, a0, a1, n=60: [(math.cos(math.radians(a0 + (a1 - a0) * i / n)) * r1, math.sin(math.radians(a0 + (a1 - a0) * i / n)) * r1) for i in range(n + 1)] + [(math.cos(math.radians(a1 - (a1 - a0) * i / n)) * r2, math.sin(math.radians(a1 - (a1 - a0) * i / n)) * r2) for i in range(n + 1)]
forme(bande(R + 0.4, R - 0.4, 0, 180), 0.26, bois("#8a4a2a"), C, bord=0.05)
for r in (R + 0.4, R - 0.4):
    tube([(math.cos(math.radians(a)) * r, 0, math.sin(math.radians(a)) * r) for a in range(0, 181, 3)], 0.055, OR, (C[0], C[1] - 0.12, C[2]))
for c in (-1, 1):
    poutre((c * R, C[1], 0), (c * R, C[1], C[2] + 0.02), 0.5, "#a8683a")
    boite((0.98, 0.42, 0.16), OR, (c * R, C[1] - 0.02, C[2] - 0.02), bord=0.05)
    boite((0.86, 0.6, 0.3), ROCHE, (c * R, C[1], 0.12), bord=0.08)
GEMMES = ("#ff1f3d", "#ff9d0a", "#16cf6c", "#1f7dff", "#a63dff")
for i, g in enumerate(GEMMES):
    a = math.radians(162 - i * 36)
    p = (C[0] + math.cos(a) * R, C[1] - 0.17, C[2] + math.sin(a) * R)
    tore(0.31, 0.055, OR, p, (90, 0, 0))
    cylindre(0.3, 0.06, matiere("#3a1a10", 0.6), (p[0], p[1] + 0.04, p[2]), (90, 0, 0))
    gemme(0.29, g, (p[0], p[1] - 0.06, p[2]), (0, 0, 0), (0.5, 0.42, 0.55)[i] if i < 3 else 0.12)
    if i < 3:
        ampoule((p[0], p[1] - 0.5, p[2]), 4, g, 0.1)

# Des cristaux bruts dans la roche et au premier plan.
for ou, g, t in (((-2.15, -0.9, 0.0), "#22d67a", 0.95), ((2.2, -1.0, 0.0), "#b04dff", 1.0), ((-2.45, 1.0, 0.0), "#ffa51f", 0.7), ((2.4, 3.0, 0.0), "#ff2f4e", 0.9)):
    cristaux(ou, g, t)
for i in range(26):  # des éclats de roche
    x = random.choice((-1, 1)) * random.uniform(1.0, 2.6)
    o = sphere(random.uniform(0.07, 0.2), ROCHE, (x, random.uniform(-1.6, 1.2), 0.04), [random.uniform(0, 360) for _ in range(3)], (1.2, 0.9, 0.7))
    o.data = o.data.copy()


def pioche(ou, tourne, manche, t=1.0):
    """La pioche d'un joueur ; `manche` : sa couleur. Posée par le bas du manche."""
    def f():
        cylindre(0.055, 1.5, bois("#d9a05c"), (0, 0, 0.75), bord=0.02)
        cylindre(0.066, 0.5, matiere(manche, 0.4), (0, 0, 0.27), bord=0.02)
        boite((0.2, 0.16, 0.2), matiere("#5d6472", 0.3, metal=1), (0, 0, 1.42), bord=0.03)
        a = [math.radians(x) for x in range(-52, 53, 8)]
        l = tube([(math.sin(x) * 0.78, 0, 1.44 + (math.cos(x) - 1) * 0.78) for x in a], 0.075, matiere("#c3ccd8", 0.22, metal=1))
        for p, x in zip(l.data.splines[0].points, a):
            p.radius = max(0.12, 1 - (abs(x) / 0.92) ** 2 * 0.95)
    groupe(f, ou, tourne, t)


pioche((-1.35, -0.75, 0.0), (0, -24, 14), "#2f8dff", 1.0)
pioche((1.35, -0.75, 0.0), (0, 24, -14), "#ff8a1f", 1.0)

# L'estrade : un petit plateau à roulettes, posé sur les rails.
H = 0.56
boite((1.46, 1.22, 0.14), bois("#8f5a30"), (0, -0.24, H - 0.12), bord=0.03)
boite((1.6, 0.07, 0.2), bois("#c98a4b"), (0, -0.89, H - 0.12), bord=0.025)
for i in range(5):
    boite((1.64, 0.25, 0.06), bois(("#d59a58", "#c4864a")[i % 2]), (0, -0.78 + i * 0.262, H - 0.03), bord=0.02)
for c in (-1, 1):
    boite((0.1, 0.03, 0.24), OR, (c * 0.68, -0.935, H - 0.12), bord=0.012)
    for y in (-0.72, 0.2):
        cylindre(0.14, 0.09, matiere("#6b7080", 0.3, metal=1), (c * 0.62, y, 0.35), (0, 90, 0), bord=0.02)

# La dynamite : sa mèche brûle, c'est le temps qui reste.
def dynamite():
    rouge = matiere("#e0342b", 0.45)
    for x, y in ((-0.1, 0), (0.1, 0), (0, -0.13)):
        cylindre(0.095, 0.46, rouge, (x, y, 0.23), bord=0.02)
        cylindre(0.03, 0.03, "#f3e6c8", (x, y, 0.47))
    tube([(-0.2, -0.05, 0.24), (-0.1, -0.2, 0.24), (0, -0.235, 0.24), (0.1, -0.2, 0.24), (0.2, -0.05, 0.24)], 0.03, "#f3e6c8", lisse=True)
    tube([(0, -0.03, 0.46), (0.03, -0.05, 0.6), (0.16, -0.06, 0.68), (0.27, -0.06, 0.62)], 0.02, "#f3e6c8", lisse=True)
    feu = braise("#ffd45a", 1.6)
    sphere(0.045, feu, (0.28, -0.07, 0.62))
    for i in range(12):
        a, l = i * math.tau / 12, random.uniform(0.1, 0.2)
        tube([(0.28 + math.cos(a) * 0.06, -0.08, 0.62 + math.sin(a) * 0.06), (0.28 + math.cos(a) * l, -0.1, 0.62 + math.sin(a) * l)], 0.008, feu)
    ampoule((0.3, -0.35, 0.7), 10, "#ffc04a", 0.05)


groupe(dynamite, (0.62, -0.72, H), (0, 0, -8), 0.8)

# ---------------------------------------------------------------- le Nain
def pieces(id):
    """Les morceaux d'une figurine (mains, chaussures, chat roux…) : un numéro par point, et une fonction pour les choisir à leur place."""
    f = f"{TMP}/{id}-neutre-0-0.bin"
    if not os.path.exists(f):
        subprocess.run(["node", os.path.join(ICI, "figurine.mjs"), id, "neutre", "0", "0", f], check=True)
    brut = open(f, "rb").read()
    n, ni = np.frombuffer(brut, np.uint32, 2)
    d = np.frombuffer(brut, np.float32, n * 11, 8).reshape(n, 11)
    T = np.frombuffer(brut, np.uint32, ni, 8 + n * 44).reshape(-1, 3)
    P = d[:, [0, 2, 1]] * (1, -1, 1)
    P = P - (0, 0, P[:, 2].min())
    _, soude = np.unique(np.round(P * 400).astype(int), axis=0, return_inverse=True)
    lien = np.arange(soude.max() + 1)
    A = soude.ravel()[T]
    while True:  # chaque triangle donne à ses trois points le plus petit numéro du voisinage
        bas = lien[A].min(1)
        suite = lien.copy()
        for k in range(3):
            np.minimum.at(suite, A[:, k], bas)
        suite = suite[suite]
        if (suite == lien).all():
            break
        lien = suite
    num = lien[soude.ravel()]
    boites = {u: (P[num == u].min(0), P[num == u].max(0)) for u in np.unique(num)}
    return lambda choix: np.isin(num, [u for u, (a, b) in boites.items() if choix(a, b)])


du_nain = pieces("nain")
a_droite = du_nain(lambda a, b: a[0] > 0.3 and b[1] < -0.1 and a[1] < -0.1 and b[2] < 0.85)  # la main, la manchette et le porte-voix
tunique = du_nain(lambda a, b: b[0] - a[0] > 0.9 and b[2] < 0.7)

NAIN = dict(ou=(-0.05, -0.35, H), tourne=(0, 0, -6), taille=1.52)
MAIN = (0.74, -0.24, 0.9)


def bras():
    """Le bras refait, tendu sur le côté : la main tient l'anneau de la lanterne."""
    bleu, peau = matiere("#2a5789", 0.55), matiere("#d5a17f", 0.5)
    sphere(0.2, bleu, (0.2, 0.0, 0.5), taille=(0.62, 1.15, 1))
    t = tube([(0.2, 0, 0.55), (0.42, -0.08, 0.56), (0.62, -0.17, 0.68), (0.71, -0.22, 0.81)], 0.1, bleu, lisse=True)
    for b, r in zip(t.data.splines[0].bezier_points, (1.2, 1.05, 0.95, 0.9)):
        b.radius = r
    tore(0.075, 0.032, matiere("#b38136", 0.4), (0.715, -0.224, 0.82), (22, 30, 0))
    sphere(0.095, peau, MAIN)
    for i in range(4):
        tube([(MAIN[0] - 0.07 + i * 0.043, MAIN[1] - 0.05, MAIN[2] + 0.05), (MAIN[0] - 0.07 + i * 0.043, MAIN[1] - 0.105, MAIN[2] + 0.005), (MAIN[0] - 0.07 + i * 0.043, MAIN[1] - 0.075, MAIN[2] - 0.05)], 0.027, peau, lisse=True)


with sans_salle():
    figurine("nain", "malicieux", **NAIN, regard=(0.1, 0), tete=(-3, 5, 4), garder=lambda P: ~a_droite & ~(tunique & (P[:, 0] > 0.27)))
    groupe(bras, **NAIN)
    # Sa lanterne : elle l'éclaire.
    m = Matrix.LocRotScale(Vector(NAIN["ou"]), Euler([math.radians(a) for a in NAIN["tourne"]]), Vector((NAIN["taille"],) * 3)) @ Vector(MAIN)
    lanterne((m.x, m.y - 0.03, m.z + 0.02), 22, 0.95)

# ---------------------------------------------------------------- la lumière
projecteur((-2.6, -6.5, 4.2), (0, 0, 1.5), 2000, "#fff0da", 30, 0.8, 0.6)
zone((2.5, -5, 1.2), (0.2, 0, 1.2), 90, "#a888ff", 2)
projecteur((0.6, 3.4, 3.0), (0, 0, 1.5), 900, "#ffc56e", 50, 0.8, 0.4)  # le contre-jour, sur les boucles
for c in (-1, 1):  # le premier plan : pioches, cristaux, poteaux de l'arche (sans reflet : il blanchirait les gemmes)
    zone((c * 3.0, -6, 3.0), (c * 1.2, 0, 1.0), 150, "#ffd8b0", 2.5).visible_glossy = False
rendre("nain", salle=True)
