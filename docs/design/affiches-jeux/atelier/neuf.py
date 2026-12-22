"""Les neuf vies : la vieille ville la nuit, le Chat saute d'un balcon à l'autre au-dessus de la ruelle, et la brume monte avec ses vies perdues."""
import random
from studio import *
from studio import _tourner

random.seed(9)
scene("#3a35b0", 0.42)
OEIL = (0.35, -6.6, 3.7)
camera(OEIL, (0.05, 0, 1.0), 37, flou=((0, -0.3, 1.6), 2.0))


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


def degrade(arrets, force=1.0):
    """Une matière qui brille, du bas vers le haut d'un `panneau` : `arrets` = [(hauteur 0 à 1, couleur, opacité), …]."""
    m, n, neuf = noeuds("degrade")
    s, e, t, mel, r, a, p, sep = (neuf(x) for x in ("OutputMaterial", "Emission", "BsdfTransparent", "MixShader", "ValToRGB", "ValToRGB", "TexCoord", "SeparateXYZ"))
    n.links.new(p.outputs["UV"], sep.inputs[0])
    for rampe, val in ((r, lambda c, o: (*lin(c), 1)), (a, lambda c, o: (o, o, o, 1))):
        n.links.new(sep.outputs["Y"], rampe.inputs[0])
        while len(rampe.color_ramp.elements) < len(arrets):
            rampe.color_ramp.elements.new(0.5)
        for el, (h, c, o) in zip(rampe.color_ramp.elements, arrets):
            el.position = h
        for el, (h, c, o) in zip(rampe.color_ramp.elements, arrets):
            el.color = val(c, o)
    e.inputs[1].default_value = force
    for x, y in ((r.outputs[0], e.inputs[0]), (a.outputs[0], mel.inputs[0]), (t.outputs[0], mel.inputs[1]), (e.outputs[0], mel.inputs[2]), (mel.outputs[0], s.inputs[0])):
        n.links.new(x, y)
    return m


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


def fond_seul(o):
    """Un décor lumineux qui n'éclaire rien et ne fait pas d'ombre."""
    o.visible_shadow = o.visible_diffuse = o.visible_glossy = False
    return o


def nuance(c, k):
    return "#" + "".join(f"{min(255, int(int(c[i : i + 2], 16) * k)):02x}" for i in (1, 3, 5))


# ---------------------------------------------------------------- la vieille ville
PIERRE, FER, BOIS = matiere("#efe2c4", 0.6), matiere("#2c2a4a", 0.35), matiere("#8d5a34", 0.6)
VITRE, FEU = matiere("#1a2160", 0.12, vernis=0.5), matiere("#ffc058", lueur=2.6)


def fenetre(x, z, volet, lit, l=0.72, h=1.12, fleurs=None, ouvert=True):
    """Une fenêtre à volets sur une façade (la façade regarde vers -y, à y = 0)."""
    boite((l + 0.26, 0.14, h + 0.26), PIERRE, (x, -0.03, z), bord=0.03)
    boite((l, 0.1, h), FEU if lit else VITRE, (x, -0.075, z), bord=0.01)
    boite((0.05, 0.05, h), PIERRE, (x, -0.13, z), bord=0.01)
    for k in (-0.18, 0.2):
        boite((l, 0.05, 0.045), PIERRE, (x, -0.13, z + k * h), bord=0.01)
    boite((l + 0.42, 0.3, 0.1), PIERRE, (x, -0.13, z - h / 2 - 0.13), bord=0.03)
    vo, vf = matiere(volet, 0.45), matiere(nuance(volet, 0.7), 0.5)
    for c in (-1, 1):
        vx = x + c * (l * 0.79 + 0.1) if ouvert else x + c * l * 0.26
        boite((l * 0.52, 0.09, h + 0.1), vo, (vx, -0.1 if ouvert else -0.17, z), bord=0.02)
        for k in range(6):
            boite((l * 0.36, 0.05, 0.075), vf, (vx, -0.145 if ouvert else -0.215, z + (k - 2.5) * h * 0.155), (28, 0, 0), bord=0.01)
    if fleurs:
        boite((l + 0.1, 0.24, 0.2), matiere("#b8573a", 0.6), (x, -0.24, z - h / 2 + 0.02), bord=0.03)
        for k in range(9):
            sphere(0.11, matiere(random.choice(("#4f9a58", "#3c8049")), 0.6), (x + (k / 8 - 0.5) * l, -0.26 + random.uniform(-0.08, 0.06), z - h / 2 + 0.17 + random.uniform(-0.03, 0.05)))
            if k % 2 == 0:
                sphere(0.06, matiere(fleurs, 0.5), (x + (k / 8 - 0.5) * l + 0.03, -0.35, z - h / 2 + 0.24))


def maison(L, bas, haut, mur, volet, allumees=0.3, pas=1.75, etage=2.35, decale=0.0, toit=None):
    """Une façade de `L` de large, de `bas` à `haut` ; elle regarde vers -y."""
    m = matiere(mur, 0.85, grain=0.25)
    boite((L, 3, haut - bas), m, (0, 1.5, (bas + haut) / 2), bord=0.06)
    for c in (-1, 1):  # les pierres d'angle
        for i in range(int((haut - bas) / 0.55)):
            boite((0.42 if i % 2 else 0.3, 0.16, 0.47), PIERRE, (c * (L / 2 - (0.17 if i % 2 else 0.11)), 0.0, bas + 0.3 + i * 0.55), bord=0.035)
    nb = max(1, int((L - 0.9) / pas))
    z = haut - 1.35 + decale
    while z > bas + 0.8:
        boite((L + 0.04, 0.14, 0.14), PIERRE, (0, -0.01, z + etage / 2 + 0.05), bord=0.03)
        for i in range(nb):
            lit = random.random() < allumees
            fenetre((i - (nb - 1) / 2) * pas, z, volet, lit, fleurs=random.choice(("#ff6f86", "#ffd05a", "#f6f0ff")) if random.random() < 0.35 else None, ouvert=lit or random.random() < 0.75)
        for _ in range(3):  # des briques à nu
            bx, bz = random.uniform(-L / 2 + 0.6, L / 2 - 0.6), z + random.uniform(0.85, 1.05)
            for k in range(3):
                boite((0.26, 0.06, 0.1), matiere(nuance(mur, 0.8), 0.8), (bx + k * 0.3 - (0.14 if _ % 2 else 0), 0.0, bz), bord=0.02)
        z -= etage
    boite((L + 0.3, 0.5, 0.2), PIERRE, (0, 0.0, haut), bord=0.05)
    if toit:
        pan(L + 0.5, toit, haut)


def pan(L, couleur, z, long=1.5):
    """Un pan de tuiles rondes qui descend vers la rue."""
    n = int(L / 0.3)
    mod = {}
    for r in range(4):
        for i in range(n):
            c = nuance(couleur, random.choice((0.82, 0.92, 1.0, 1.1)))
            t = mod.get(c)
            ou, inc = (-L / 2 + (i + 0.5) * L / n, -0.42 + r * 0.42, z + 0.16 + r * 0.24), (-60, 0, 0)
            if t is None:
                mod[c] = cylindre(0.165, 0.56, matiere(c, 0.5), ou, inc, r2=0.14, cotes=20)
            else:
                copie(t, ou, inc)


def balcon(l, p, pots=True, garde=True):
    """Un balcon de pierre : `l` de large, `p` d'avancée vers -y ; on marche à z = 0."""
    boite((l, p, 0.17), PIERRE, (0, -p / 2, -0.085), bord=0.05)
    boite((l - 0.16, p - 0.1, 0.1), PIERRE, (0, -p / 2 + 0.03, -0.21), bord=0.04)
    for c in (-1, 0, 1):
        forme([(0, 0), (0, -0.62), (0.13, -0.62), (0.2, -0.36), (p * 0.45, -0.2), (p * 0.7, 0)], 0.17, PIERRE, (c * (l / 2 - 0.24), 0, -0.25), (90, 0, -90), bord=0.04)
    if garde:
        for z in (0.1, 0.78):
            tube([(-l / 2 + 0.06, -0.05, z), (-l / 2 + 0.06, -p + 0.07, z), (l / 2 - 0.06, -p + 0.07, z), (l / 2 - 0.06, -0.05, z)], 0.032, FER)
        n = int(l / 0.17)
        for i in range(n + 1):
            x = -l / 2 + 0.06 + i * (l - 0.12) / n
            tube([(x, -p + 0.07, 0), (x, -p + 0.07, 0.78)], 0.017, FER)
        for c in (-1, 1):
            for i in range(1, int(p / 0.17)):
                tube([(c * (l / 2 - 0.06), -p + 0.07 + i * 0.17, 0), (c * (l / 2 - 0.06), -p + 0.07 + i * 0.17, 0.78)], 0.017, FER)


def pot(ou, t=1.0, fleur="#ff6f86"):
    def f():
        tour([(0, 0), (0.15, 0), (0.2, 0.28), (0.235, 0.28), (0.235, 0.37), (0.19, 0.37), (0.17, 0.3), (0, 0.3)], matiere("#cf6a44", 0.5))
        for i in range(9):
            a = i * 2.4
            sphere(0.13 + 0.03 * (i % 3), matiere(("#4f9a58", "#3f8650", "#63b06a")[i % 3], 0.55), (math.cos(a) * 0.14, math.sin(a) * 0.14, 0.47 + 0.045 * i))
        for i in range(7):
            a = i * 2.4 + 0.8
            sphere(0.062, matiere(fleur, 0.45), (math.cos(a) * 0.24, math.sin(a) * 0.24, 0.5 + 0.06 * i))
    groupe(f, ou, taille=t)


def lanterne(ou, force=60, t=1.0):
    """Une lanterne au bout de son bras de fer, qui avance vers -y."""
    def f():
        tube([(0, 0, 0.1), (0, -0.2, 0.3), (0, -0.5, 0.22), (0, -0.55, 0.05)], 0.028, FER, lisse=True)
        boite((0.18, 0.05, 0.3), FER, (0, -0.02, 0.1), bord=0.02)
        cylindre(0.2, 0.15, FER, (0, -0.55, -0.02), r2=0.03, cotes=6, bord=0.01)
        cylindre(0.1, 0.36, matiere("#ffcf7a", lueur=9), (0, -0.55, -0.28), r2=0.15, cotes=6, bord=0.01)
        for i in range(6):
            a = i * math.pi / 3
            tube([(0.1 * math.cos(a), -0.55 + 0.1 * math.sin(a), -0.47), (0.155 * math.cos(a), -0.55 + 0.155 * math.sin(a), -0.09)], 0.015, FER)
        cylindre(0.12, 0.05, FER, (0, -0.55, -0.48), cotes=6, bord=0.01)
        ampoule((0, -0.8, -0.3), force, "#ffb35a", 0.12)
    groupe(f, ou, taille=t)


# Les deux rangées de façades : elles s'enfoncent dans la ruelle.
G, D = (0, 0, 90), (0, 0, -90)
BAS = -9
groupe(lambda: (maison(6.2, BAS, 9, "#d97c52", "#2f8f9c", 0.32), lanterne((1.1, 0, 2.7), 34)), (-2.75, 1.1, 0), G)
groupe(lambda: maison(5.2, BAS, 6.3, "#c9607a", "#e0b04a", 0.35, toit="#c8553a"), (-2.5, 7.0, 0), (0, 0, 86))
groupe(lambda: maison(6.0, BAS, 4.4, "#d8a05a", "#4f8a62", 0.35, toit="#b84c3a"), (-2.75, 12.8, 0), (0, 0, 92))
groupe(lambda: (maison(5.6, BAS, 9, "#5f79d0", "#c24d5f", 0.3, decale=0.7), lanterne((-1.6, 0, -1.2), 34)), (2.85, 1.0, 0), D)
groupe(lambda: maison(5.0, BAS, 5.4, "#8d6fd0", "#2f8f9c", 0.35, toit="#4a5fd0"), (2.55, 6.5, 0), (0, 0, -94))
groupe(lambda: maison(6.4, BAS, 3.6, "#c4785a", "#5a4a9a", 0.35, toit="#c8553a"), (2.8, 12.4, 0), (0, 0, -88))

# Le balcon du départ (à gauche, plus bas) et celui de l'arrivée (à droite, plus haut).
groupe(lambda: (balcon(2.0, 1.3), pot((0.62, -0.35, 0), 0.9)), (-2.75, 0.2, -0.55), G)
groupe(lambda: (balcon(2.1, 1.25), pot((-0.6, -0.4, 0), 1.0, "#ffd05a")), (2.85, 0.7, 1.05), D)
groupe(lambda: balcon(1.8, 0.9), (2.55, 5.4, -1.6), D)
groupe(lambda: balcon(1.8, 0.9), (-2.5, 6.2, 1.2), G)

# Le linge tendu en travers de la ruelle, plus loin.
corde = [(-2.6, 5.6, 4.75), (0, 5.6, 4.3), (2.6, 5.6, 4.7)]
tube(corde, 0.022, matiere("#f3e6d0", 0.7), lisse=True)
for i, (x, c, quoi) in enumerate(((-1.75, "#ffd05a", 0), (-1.0, "#7ec4ff", 1), (-0.2, "#ff8aa0", 0), (0.65, "#f6f0ff", 1), (1.45, "#7fe0b0", 0))):
    z = 4.73 - 0.43 * (1 - (x / 2.6) ** 2) - 0.02
    tee = [(-0.17, 0), (-0.33, -0.12), (-0.25, -0.29), (-0.17, -0.23), (-0.19, -0.7), (0.19, -0.7), (0.17, -0.23), (0.25, -0.29), (0.33, -0.12), (0.17, 0)]
    pan_ = [(-0.2, 0), (-0.23, -0.75), (-0.05, -0.75), (0, -0.3), (0.05, -0.75), (0.23, -0.75), (0.2, 0)]
    forme(pan_ if quoi else tee, 0.05, matiere(c, 0.75), (x, 5.6, z), (90 + random.uniform(-6, 6), 0, random.uniform(-10, 10)), bord=0.02)

# ---------------------------------------------------------------- le ciel, la lune
fond_seul(panneau(90, 60, degrade([(0.3, "#ff9ac0", 1), (0.42, "#a868e0", 1), (0.56, "#4a38b8", 1), (0.8, "#1d1870", 1)], 0.9), (0, 48, 4)))
LUNE = (0.9, 34, -4.0)
sphere(6.6, matiere("#fff0c4", 1, lueur=1.25), LUNE)
for x, z, r in ((-2.6, 2.4, 1.0), (1.8, 3.6, 0.7), (3.2, -0.4, 1.2), (-1.0, -1.6, 0.8), (-4.2, -0.6, 0.6)):
    y = -math.sqrt(6.66**2 - x * x - z * z)
    fond_seul(cylindre(r, 0.02, matiere("#f2d796", 1, lueur=1.0), (LUNE[0] + x, LUNE[1] + y, LUNE[2] + z), (math.degrees(math.asin(-z / 6.66)) + 90, 0, math.degrees(math.atan2(x, -y))), bord=0))
fond_seul(panneau(34, 34, rond("#ffdca0", 0.75, 1.0, 1.4), (LUNE[0], 42, LUNE[2])))
for _ in range(70):
    x, z = random.uniform(-14, 14), random.uniform(-2, 16)
    fond_seul(sphere(random.choice((0.03, 0.045, 0.07)), matiere("#fff6e0", lueur=3), (x, 40, z)))

# ---------------------------------------------------------------- la brume, qui monte d'en bas
for y, h, o in ((13.5, 1.0, 0.9), (9.0, 0.4, 0.75), (5.6, -0.6, 0.7), (3.0, -1.5, 0.6)):
    fond_seul(panneau(14, 9, degrade([(0.0, "#8f7cf0", o), (0.45, "#b7a2ff", o * 0.95), (0.78, "#e4c8ff", o * 0.5), (1.0, "#ffd9f0", 0)], 1.0), (0, y, h - 4.5)))

VAPEUR = matiere("#e9dcff", 0.9, lueur=0.3)
for i in range(70):
    y = random.uniform(-0.6, 5.5)
    x = random.uniform(-2.9, 2.9)
    sphere(random.uniform(0.4, 0.95), VAPEUR, (x, y, -2.75 - 0.12 * y + 0.35 * math.sin(x * 2.1 + y) + random.uniform(-0.3, 0.15)), taille=(1.25, 1, 0.8))

for i in range(110):  # de petits flocons sur les gros
    x, y = random.uniform(-2.9, 2.9), random.uniform(-1.0, 5.5)
    sphere(random.uniform(0.14, 0.34), VAPEUR, (x, y, -2.2 - 0.12 * y + 0.35 * math.sin(x * 2.1 + y) + random.uniform(-0.3, 0.1)), taille=(1.2, 1, 0.85))


def fantome(ou, t=1.0, tourne=(0, 0, 0)):
    """Une vie perdue : un petit chat de brume, qui remonte."""
    def f():
        v = matiere("#dff1ff", 0.5, lueur=1.6, alpha=0.93)
        tour([(0.0, -0.75), (0.05, -0.68), (0.1, -0.5), (0.19, -0.3), (0.27, -0.1), (0.3, 0.08), (0.27, 0.24), (0.18, 0.36), (0.07, 0.41), (0, 0.415)], v)
        for c in (-1, 1):
            cylindre(0.12, 0.22, v, (c * 0.17, 0, 0.4), (0, c * 16, 0), r2=0.015, cotes=24, bord=0.01)
            sphere(0.042, "#2a2378", (c * 0.105, -0.265, 0.14), taille=(0.8, 0.5, 1.25))
            sphere(0.07, v, (c * 0.29, -0.1, -0.08), taille=(1.3, 0.9, 0.8))
        tube([(-0.05, -0.29, 0.045), (-0.025, -0.3, 0.02), (0, -0.3, 0.045), (0.025, -0.3, 0.02), (0.05, -0.29, 0.045)], 0.01, "#2a2378")
    groupe(f, ou, tourne, t)
    ampoule((ou[0], ou[1] - 0.6, ou[2]), 12, "#bfe0ff", 0.2)


fantome((0.88, 0.1, -0.6), 0.92, (0, 14, -8))
fantome((-0.42, 1.9, -1.35), 0.85, (0, -12, 10))

# ---------------------------------------------------------------- le Chat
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


du_chat = pieces("chat")
mains = du_chat(lambda a, b: a[0] * b[0] > 0 and b[0] - a[0] < 0.3 and a[2] > 0.45 and b[2] < 0.82)  # les mains et les manchettes
roux = du_chat(lambda a, b: a[1] + b[1] < -1.0 and b[2] < 1.3) & ~mains
pull = du_chat(lambda a, b: b[0] - a[0] > 1.1 and b[2] < 1.3 and a[2] < 0.6)
ceinture = du_chat(lambda a, b: b[0] - a[0] > 0.7 and b[2] < 0.7 and a[2] > 0.4)


def saute(P, N):
    # Les jambes en grand écart ; le pull et les bras sont refaits plus bas.
    jambe = ~roux & ~pull & ~mains & ~ceinture
    pres = (1 - pente(0.42, 0.62, P[:, 2])) * jambe
    for a, c, w in ((58, -30, pente(-0.03, 0.05, P[:, 0])), (-62, 48, 1 - pente(-0.05, 0.03, P[:, 0]))):
        _tourner(P, N, pres * w, (0, 0, 0.56), rotation(-a, c))


CHAT = dict(ou=(-0.32, -0.35, 0.3), tourne=(6, 20, 26), taille=1.14)


def bras(points, tourne, cote=1):
    t = tube(points, 0.15, matiere("#da982f", 0.6), lisse=True)
    for b, r in zip(t.data.splines[0].bezier_points, (1.15, 1.05, 0.95, 0.85)):
        b.radius = r
    groupe(lambda: main("#633f2e", cote), Vector(points[-1]) + Vector((0.01, -0.01, 0.04 if points[-1][2] > 1 else 0)), tourne)


def main(peau, cote=1):
    """Une main ouverte, doigts vers le haut, paume vers nous."""
    p = matiere(peau, 0.5)
    tore(0.115, 0.05, matiere("#c28123", 0.6), (0, 0, -0.03))
    sphere(0.125, p, (0, 0, 0.12), taille=(1, 0.75, 1))
    for i, (x, h, a) in enumerate(((-0.085, 0.3, -20), (-0.028, 0.34, -6), (0.03, 0.34, 8), (0.085, 0.3, 22))):
        k = math.sin(math.radians(a))
        tube([(x, 0, 0.17), (x + k * 0.12, -0.01, h)], 0.036, p)
        sphere(0.036, p, (x + k * 0.12, -0.01, h))
    tube([(-0.08 * cote, -0.02, 0.08), (-0.18 * cote, -0.03, 0.17)], 0.038, p)
    sphere(0.038, p, (-0.18 * cote, -0.03, 0.17))


figurine("chat", "victoire", **CHAT, regard=(0.5, 0.5), tete=(-6, 4, -6), poses=(saute,), eclat=1.12, garder=lambda P: ~mains & ~roux & ~(pull & (P[:, 2] < 0.98)))
groupe(lambda: tour([(0.37, 0.52), (0.395, 0.62), (0.4, 0.78), (0.385, 0.92), (0.34, 1.03), (0.25, 1.1), (0, 1.12)], matiere("#da982f", 0.6), taille=(1, 0.95, 1)), **CHAT)
groupe(lambda: tube([(-0.2, -0.345, 0.6), (-0.13, -0.37, 0.76), (0.13, -0.37, 0.76), (0.2, -0.345, 0.6)], 0.022, matiere("#c78a28", 0.6), lisse=True), **CHAT)  # la poche
groupe(lambda: bras([(0.24, 0, 0.98), (0.52, -0.1, 1.0), (0.78, -0.2, 1.2), (0.92, -0.26, 1.46)], (0, 18, 0)), **CHAT)
groupe(lambda: bras([(-0.24, 0, 0.98), (-0.5, 0.02, 0.9), (-0.8, 0.0, 0.88), (-1.05, -0.05, 1.0)], (0, -62, 0), -1), **CHAT)
# Le chat roux saute avec lui.
figurine("chat", "neutre", (-1.02, -0.75, -0.02), (0, -26, 30), 1.12, garder=lambda P: roux)

# ---------------------------------------------------------------- la lumière
projecteur((-2.4, -6, 2.6), (-0.95, -0.9, 0.45), 520, "#ffe0b8", 17, 0.7, 0.3)  # le chat roux
projecteur((-1.4, -5, 5.5), (0.25, 0, 3.1), 420, "#fff2dc", 14, 0.7, 0.3)  # le chat blanc
projecteur((-2.2, -6.5, 4.6), (0, 0, 1.75), 3100, "#ffeace", 25, 0.7, 0.5)  # sur lui seul : les murs restent dans la nuit
projecteur((2.6, -5.5, 1.0), (0.1, 0, 1.3), 420, "#b9a4ff", 28, 0.8, 0.6)
projecteur((1.4, 6, 5.6), (-0.2, 0, 1.6), 3600, "#ffe9b8", 26, 0.6, 0.6)  # la lune, sur les épaules
zone((0, 0.5, -2.6), (0, 0, 1), 210, "#b79aff", 3)  # la brume éclaire par en dessous
zone((0.5, 20, 7), (0, 6, 0), 900, "#b9b4ff", 5)
rendre("neuf")
