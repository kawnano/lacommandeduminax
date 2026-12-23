"""La tour du Roi gobelin : au fond de la grande caverne, le Roi rit sur sa montagne d'or, sa tour derrière lui. À gauche on pioche le filon, à droite on rapporte le sac."""
import random
from studio import *
from studio import _maille

random.seed(5)
scene("#1f6a78", 0.5)
camera((0, -9.2, 1.75), (0, 0, 2.08), 41, flou=((0, -0.5, 2.6), 2.4))

# Un or de jouet : à moitié métal seulement, il garde sa couleur au milieu de la caverne turquoise.
OR = matiere("#ffb51c", 0.3, metal=0.45, lueur=0.1, vernis=0.4)
OR_CLAIR = matiere("#ffcf4d", 0.26, metal=0.4, lueur=0.12, vernis=0.4)
FER = matiere("#d5dde8", 0.3, metal=0.5)
BOIS, BOIS2 = matiere("#b8773f", 0.6, grain=0.35), matiere("#8a5230", 0.65, grain=0.35)


def groupe(faire, ou=(0, 0, 0), tourne=(0, 0, 0), taille=1.0):
    """Tout ce que `faire` pose, déplacé d'un bloc."""
    avant = set(bpy.data.objects)
    r = faire()
    M = Matrix.LocRotScale(Vector(ou), Euler([math.radians(a) for a in tourne]), Vector((taille,) * 3))
    for o in set(bpy.data.objects) - avant:
        o.matrix_basis = M @ Matrix.LocRotScale(o.location, o.rotation_euler, o.scale)
    return r


def rond(couleur, opacite, force=1.0, creux=1.0):
    """Une lueur ronde qui s'efface vers le bord d'un `panneau`."""
    m = bpy.data.materials.new("rond")
    m.use_nodes = True
    n = m.node_tree
    n.nodes.clear()
    s, e, t, mel, g, p, mp, k, q = (n.nodes.new("ShaderNode" + x) for x in ("OutputMaterial", "Emission", "BsdfTransparent", "MixShader", "TexGradient", "TexCoord", "Mapping", "Math", "Math"))
    g.gradient_type = "SPHERICAL"
    mp.inputs["Location"].default_value, mp.inputs["Scale"].default_value = (-1, -1, 0), (2, 2, 2)
    k.operation, k.inputs[1].default_value, q.operation, q.inputs[1].default_value = "POWER", creux, "MULTIPLY", opacite
    e.inputs[0].default_value, e.inputs[1].default_value = (*lin(couleur), 1), force
    for x, y in ((p.outputs["UV"], mp.inputs[0]), (mp.outputs[0], g.inputs[0]), (g.outputs[1], k.inputs[0]), (k.outputs[0], q.inputs[0]), (q.outputs[0], mel.inputs[0]), (t.outputs[0], mel.inputs[1]), (e.outputs[0], mel.inputs[2]), (mel.outputs[0], s.inputs[0])):
        n.links.new(x, y)
    return m


def fond_seul(o):
    """Un décor lumineux qui n'éclaire rien et ne fait pas d'ombre."""
    o.visible_shadow = o.visible_diffuse = o.visible_glossy = False
    return o


# ---------------------------------------------------------------- la caverne : une clarté turquoise au fond, la roche tout autour
fond_seul(panneau(30, 30, matiere("#0c4552", lueur=0.8), (0, 15, 5)))
fond_seul(panneau(15, 17, rond("#5fe6d8", 0.95, 1.0, 1.1), (0.9, 14.6, 5.6)))
fond_seul(panneau(7, 9, rond("#fff2b8", 0.75, 1.0, 1.5), (1.4, 14.3, 5.0)))


def rocher(r, m, ou, aplati=(1, 1, 1), bosse=0.1, finesse=4):
    """Un bloc de roche à facettes arrondies."""
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=finesse, radius=r)
    pics = [(Vector((random.gauss(0, 1), random.gauss(0, 1), random.gauss(0, 1))).normalized(), random.uniform(0.7, 0.86)) for _ in range(26)]
    for v in bm.verts:
        d = v.co.normalized()
        for n, h in pics:  # des coups de ciseau : chaque plan rabote la boule
            x = d.dot(n) * v.co.length
            if x > h * r:
                v.co -= n * (x - h * r)
        v.co *= 1 + random.uniform(-bosse, bosse) * 0.06
    me = bpy.data.meshes.new("rocher")
    bm.to_mesh(me)
    bm.free()
    o = _maille(me, m, ou, [random.uniform(0, 360) for _ in range(3)] if aplati == (1, 1, 1) else (0, 0, 0), aplati, False)
    b = o.modifiers.new("bord", "BEVEL")
    b.width, b.segments, b.limit_method, b.angle_limit = 0.05 * r, 2, "ANGLE", math.radians(12)
    return o


ROCHES = [matiere(c, 0.8, grain=0.4) for c in ("#2b7f90", "#226c7e", "#38919c", "#1b5a6c")]
for c in (-1, 1):  # les parois
    for k in range(17):
        z = -0.5 + k * 0.62
        y = random.uniform(1.2, 5.5)
        rocher(random.uniform(1.0, 1.5), ROCHES[k % 3], (c * (2.75 + y * 0.42 + random.uniform(-0.1, 0.45) - 0.35 * (z > 5)), y, z))
for k in range(12):  # la voûte
    rocher(random.uniform(0.9, 1.4), ROCHES[(k * 3) % 4], (-4.6 + k * 0.85, random.uniform(2.0, 4.5), 8.5 + abs(k - 5.5) * -0.16 + random.uniform(0, 0.4)))
for x, y, z, h, r in ((-2.0, 2.6, 7.2, 1.7, 0.34), (-1.2, 3.4, 7.8, 1.3, 0.28), (2.0, 2.8, 7.2, 1.9, 0.36), (2.75, 2.2, 6.6, 1.3, 0.28), (1.35, 4.5, 8.4, 1.2, 0.26)):  # les stalactites
    tour([(0.0, -h), (r * 0.16, -h * 0.94), (r * 0.42, -h * 0.55), (r * 0.8, -h * 0.2), (r * 1.3, 0)], ROCHES[1], (x, y, z), cotes=9)

# ---------------------------------------------------------------- la tour, un peu de travers
PIERRE = [matiere(c, 0.75, grain=0.3) for c in ("#b3a9d0", "#9d93c0", "#c4bad9", "#8d84b4")]
TOIT = matiere("#e23b48", 0.45, grain=0.1)
FENETRE = matiere("#ffc64a", lueur=3.2)


def etage(r, h, z, rangs):
    """Un étage de pierres de taille : des blocs arrondis, posés en quinconce."""
    cylindre(r - 0.07, h, matiere("#4c4768", 0.9), (0, 0, z + h / 2), bord=0.01)
    n = int(r * 11)
    for j in range(rangs):
        for i in range(n):
            a = (i + 0.5 * (j % 2)) * math.tau / n
            if math.sin(a) > 0.25:
                continue  # le dos ne se voit pas
            boite((math.tau * r / n * 0.95, 0.16, h / rangs * 0.93), random.choice(PIERRE), (math.cos(a) * r, math.sin(a) * r, z + (j + 0.5) * h / rangs), (0, 0, math.degrees(a) + 90), bord=0.035)


def fenetre(x, z, r, l=0.2, h=0.42):
    """Une fenêtre allumée, en arc."""
    y = -math.sqrt(max(0.0, r * r - x * x)) - 0.09
    arc = [(-l, -h / 2), (l, -h / 2)] + [(l * math.cos(math.radians(a)), h / 2 + l * math.sin(math.radians(a))) for a in range(0, 181, 15)]
    t = (90, 0, math.degrees(math.asin(x / r)))
    forme([(p * 1.32, q * 1.2) for p, q in arc], 0.12, PIERRE[2], (x, y, z), t, 0.03)
    forme(arc, 0.14, FENETRE, (x, y - 0.03, z), t, 0.01)
    boite((0.035, 0.05, h + l), BOIS2, (x, y - 0.11, z + 0.08), (0, 0, t[2]), bord=0.01)
    boite((l * 2, 0.05, 0.035), BOIS2, (x, y - 0.11, z + 0.08), (0, 0, t[2]), bord=0.01)


def creneaux(r, z, n=14):
    tour([(r - 0.1, 0), (r + 0.16, 0.12), (r + 0.16, 0.3), (r - 0.1, 0.3)], PIERRE[1], (0, 0, z), bord=0.02)
    for i in range(n):
        a = i * math.tau / n
        if math.sin(a) < 0.4:
            boite((0.24, 0.16, 0.26), PIERRE[2], (math.cos(a) * (r + 0.08), math.sin(a) * (r + 0.08), z + 0.42), (0, 0, math.degrees(a) + 90), bord=0.03)


def toit(r, h, z):
    tour([(0.0, h), (0.05, h * 0.94), (r * 0.3, h * 0.55), (r * 0.72, h * 0.18), (r * 1.12, 0.0), (r * 1.0, -0.05), (0, -0.05)], TOIT, (0, 0, z), cotes=48)
    for k in range(1, 6):  # les rangs de tuiles
        t = k / 6
        rr = np.interp(t * h, [0, h * 0.18, h * 0.55, h * 0.94], [r * 1.12, r * 0.72, r * 0.3, 0.05])
        tore(rr, 0.028, matiere("#9c2230", 0.5), (0, 0, z + t * h))
    sphere(0.12, OR, (0, 0, z + h + 0.06))
    cylindre(0.025, 0.75, BOIS2, (0, 0, z + h + 0.45))


def fanion(z, x=0.0, l=0.75):
    forme([(0, 0.2), (l * 0.5, 0.26), (l, 0.16), (l * 0.8, 0.0), (l, -0.18), (l * 0.5, -0.12), (0, -0.2)], 0.03, matiere("#ffcf3f", 0.6), (x, 0, z), (90, 0, 4), 0.01)


def la_tour():
    groupe(lambda: (etage(1.42, 3.3, -0.6, 8), fenetre(-0.92, 2.0, 1.42, 0.19, 0.42), fenetre(0.92, 2.0, 1.42, 0.19, 0.42), creneaux(1.42, 2.7, 18)))
    groupe(lambda: (etage(1.12, 1.5, 0, 4), fenetre(-0.5, 0.72, 1.12), fenetre(0.5, 0.72, 1.12), creneaux(1.12, 1.5)), (0.06, 0, 2.95), (0, 3, 0))
    groupe(lambda: (etage(0.84, 1.2, 0, 3), fenetre(0, 0.55, 0.84, 0.21, 0.4), toit(1.02, 1.55, 1.22), fanion(3.35)), (0.16, 0, 4.72), (0, -4, 0))



groupe(la_tour, (1.05, 3.9, 0.55), (0, 1.5, 0), 0.8)
for x, z, f in ((0.1, 2.6, 26), (2.0, 2.9, 30), (1.1, 4.6, 26)):
    ampoule((x, 1.9, z), f, "#ffc05a", 0.2)

# ---------------------------------------------------------------- la montagne d'or
HAUT = 1.42


def colline(x, y):
    r = math.hypot(x / 1.75, (y - 0.1) / 1.55)
    return 0.32 + (HAUT - 0.32) * (1 - float(pente(0.3, 1.55, r))) + 0.05 * math.sin(x * 5.1 + y * 2) * math.cos(y * 4.3)


n = 90
pts = [(-3.6 + 7.2 * i / n, -6.0 + 8.8 * j / n) for j in range(n + 1) for i in range(n + 1)]
me = bpy.data.meshes.new("or")
me.from_pydata([(x, y, colline(x, y) - 0.05) for x, y in pts], [], [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(n) for i in range(n)])
_maille(me, matiere("#c97a0c", 0.5, metal=0.4, grain=0.6), (0, 0, 0), (0, 0, 0), 1.0)


def piece(r=0.12, m=OR):
    """Une pièce au bord relevé."""
    e = r * 0.26
    # Chaque arête est doublée : la face reste plate et le bord net.
    demi = [(0, e * 0.36), (r * 0.74, e * 0.36), (r * 0.76, e * 0.36), (r * 0.8, e * 0.5), (r * 0.82, e * 0.5), (r * 0.94, e * 0.5), (r * 0.96, e * 0.49), (r, e * 0.36), (r, e * 0.32)]
    return tour(demi + [(x, -z) for x, z in reversed(demi)], m, (0, 0, -9), cotes=28)


MODELES = [piece(0.12, OR), piece(0.12, OR_CLAIR), piece(0.135, matiere("#ff9f12", 0.32, metal=0.45, lueur=0.08, vernis=0.4))]
for k in range(4300):
    x, y = random.uniform(-3.0, 3.0), random.uniform(-4.0, 1.6)
    p = 30 if random.random() < 0.85 else 80
    e = 0.05
    nx, ny = (colline(x - e, y) - colline(x + e, y)) / (2 * e), (colline(x, y - e) - colline(x, y + e)) / (2 * e)
    copie(MODELES[k % 3], (x, y, colline(x, y) + random.uniform(-0.03, 0.05)), (math.degrees(-ny) + random.gauss(0, p * 0.5), math.degrees(nx) + random.gauss(0, p * 0.5), random.uniform(0, 360)), random.uniform(0.85, 1.15))


def joyau(r, couleur, ou, tourne=(0, 0, 0)):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, segments=8, radius1=r * 0.05, radius2=r, depth=r)
    bmesh.ops.create_cone(bm, cap_ends=True, segments=8, radius1=r, radius2=r * 0.55, depth=r * 0.4, matrix=Matrix.Translation((0, 0, r * 0.7)))
    me = bpy.data.meshes.new("j")
    bm.to_mesh(me)
    bm.free()
    return _maille(me, matiere(couleur, 0.08, lueur=0.35, vernis=1.0), ou, tourne, 1.0, False, 0.012, 2)


for x, y, r, c, t in ((-0.72, -1.25, 0.13, "#ff2f4e", (60, 20, 0)), (0.62, -1.45, 0.12, "#2f8dff", (75, -30, 0)), (0.05, -1.75, 0.11, "#b04dff", (50, 10, 40)), (1.0, -0.75, 0.11, "#ff2f4e", (70, -20, 0)), (-1.05, -0.5, 0.1, "#2f8dff", (60, 30, 0))):
    joyau(r, c, (x, y, colline(x, y) + 0.1), t)
# Un calice couché, un coffre qui déborde derrière le Roi.
tour([(0, 0), (0.15, 0), (0.16, 0.03), (0.04, 0.08), (0.035, 0.24), (0.1, 0.3), (0.17, 0.42), (0.18, 0.56), (0.155, 0.56), (0.14, 0.42), (0, 0.32)], OR_CLAIR, (0.42, -1.05, colline(0.42, -1.05) + 0.16), (60, 20, 35), 0.85)

# ---------------------------------------------------------------- le filon, à gauche
FILON = matiere("#7d86a6", 0.75, grain=0.35)
VEINE = matiere("#ffb51c", 0.25, metal=0.4, lueur=0.3, vernis=0.6)


def filon():
    rocher(1.05, FILON, (0, 0, 0.55), (1.0, 0.9, 1.15), finesse=4)
    for a, z, r in ((-70, 0.95, 0.17), (-38, 0.5, 0.2), (-100, 0.35, 0.14), (-15, 1.05, 0.15), (-58, 1.42, 0.13), (-30, 1.35, 0.1)):
        k = 0.93 - abs(z - 0.6) * 0.3
        rocher(r, VEINE, (math.cos(math.radians(a)) * k, math.sin(math.radians(a)) * k * 0.9, z), finesse=2)


groupe(filon, (-2.42, -0.75, 0.35), (0, 0, 8), 0.98)
ampoule((-1.75, -1.7, 1.5), 9, "#ffc65a", 0.2)

# ---------------------------------------------------------------- les gobelins
VERT = {None: matiere("#5f9a45", 0.5), "bleu": matiere("#4f9a8a", 0.5)}
_brut = {}


def gobelin(expression, regard, choix):
    """Quels points garder du modèle du Roi : `choix(P, C)` avec les places et les couleurs."""
    f = f"{TMP}/gobelin-{expression}-{regard[0]}-{regard[1]}.bin"
    if not os.path.exists(f):
        subprocess.run(["node", os.path.join(ICI, "figurine.mjs"), "gobelin", expression, str(regard[0]), str(regard[1]), f], check=True)
    b = open(f, "rb").read()
    k, _ = np.frombuffer(b, np.uint32, 2)
    d = np.frombuffer(b, np.float32, k * 11, 8).reshape(k, 11)
    P = d[:, [0, 2, 1]] * (1, -1, 1)
    P = P - (0, 0, P[:, 2].min())
    return choix(P, np.sqrt(np.maximum(d[:, 6:9], 0)))


def dans(P, a, b):
    return ((P >= a) & (P <= b)).all(1)


def bras(points, m, r=0.085):
    t = tube(points, r, m, lisse=True)
    sphere(0.125, m, points[-1])
    return t


def ouvrier(ou, tourne, taille, expression, tunique, coiffe, mains, objet, tete=(0, 0, 0), regard=(0, 0)):
    """Un gobelin de la mine : la tête et les pieds du Roi, sans la couronne ni la cape, dans une tunique de travail."""
    peau = VERT[None]

    def vert(P, C):
        vif = C[:, 1] > C[:, 0] * 1.12  # la peau : le reste (cape, couronne, sceptre, bracelets) s'en va
        en_bras = (P[:, 2] > 0.45) & (P[:, 2] < 1.1) & (np.abs(P[:, 0]) > 0.2)
        visage = (P[:, 2] > 1.12) & (P[:, 2] < 1.9) & ~dans(P, (-0.85, -0.65, 1.3), (-0.5, -0.29, 1.9)) & ~((C[:, 0] > 0.75) & (C[:, 1] < 0.4)) & ~((C.min(1) > 0.65) & (P[:, 2] < 1.185))
        return (vif & ~en_bras) | visage

    g = gobelin(expression, regard, vert)

    def corps():
        figurine("gobelin", expression, regard=regard, tete=tete, garder=lambda P: g)
        tour([(0.0, 0.3), (0.4, 0.3), (0.42, 0.33), (0.37, 0.55), (0.3, 0.85), (0.22, 1.08), (0.14, 1.14), (0, 1.14)], matiere(tunique, 0.7, grain=0.2))
        tore(0.365, 0.045, matiere("#4a2f1f", 0.5), (0, 0, 0.56))
        boite((0.15, 0.05, 0.13), OR, (0, -0.385, 0.56), bord=0.015)
        for c, (coude, main) in zip((-1, 1), mains):
            bras([(c * 0.23, -0.02, 0.98), coude, main], peau)
            tube([(c * 0.2, -0.02, 1.0), tuple(Vector((c * 0.23, -0.02, 0.98)).lerp(Vector(coude), 0.75))], 0.115, matiere(tunique, 0.7, grain=0.2))
        M = rotation(*tete)
        cou = np.array((0, 0, 1.09))
        avant = set(bpy.data.objects)
        coiffe()
        for o in set(bpy.data.objects) - avant:  # la coiffe suit la tête
            o.matrix_basis = Matrix.Translation(cou) @ Matrix(M.tolist()).to_4x4() @ Matrix.Translation(-cou) @ Matrix.LocRotScale(o.location, o.rotation_euler, o.scale)
        objet()
    groupe(corps, ou, tourne, taille)


def bonnet(couleur, bande):
    m = matiere(couleur, 0.8, grain=0.5)
    tour([(0.5, 1.72), (0.51, 1.8), (0.47, 1.95), (0.36, 2.13), (0.2, 2.27), (0.0, 2.32)], m)
    tore(0.505, 0.085, matiere(bande, 0.8, grain=0.5), (0, 0, 1.76))
    tube([(0, 0, 2.24), (0.05, 0.02, 2.42), (0.22, 0.02, 2.46)], 0.1, m, lisse=True)
    sphere(0.12, matiere("#fff2d8", 0.9, grain=0.6), (0.31, 0.0, 2.42))


def casque():
    """Le casque de mine et sa bougie."""
    tour([(0.62, 1.74), (0.63, 1.78), (0.51, 1.84), (0.48, 1.98), (0.37, 2.14), (0.2, 2.24), (0, 2.27)], matiere("#ffb52e", 0.35, vernis=0.5))
    tube([(0, -0.52, 1.9), (0, -0.4, 2.1), (0, -0.2, 2.24), (0, 0.1, 2.28)], 0.045, matiere("#d98a10", 0.4), lisse=True)
    cylindre(0.13, 0.09, FER, (0, -0.54, 1.98), (70, 0, 0))
    cylindre(0.1, 0.1, matiere("#fff3c4", lueur=6), (0, -0.565, 1.99), (70, 0, 0))


def pioche(a, b):
    """La pioche tenue par les deux mains, du point `a` (le bas du manche) vers `b` (le fer)."""
    a, b = Vector(a), Vector(b)
    d = (b - a).normalized()
    tube([tuple(a - d * 0.15), tuple(b)], 0.05, BOIS)

    def fer():
        l = tube([(math.sin(math.radians(x)) * 0.8, 0, (math.cos(math.radians(x)) - 1) * 0.8) for x in range(-46, 47, 6)], 0.085, FER)
        for p, x in zip(l.data.splines[0].points, range(-46, 47, 6)):
            p.radius = max(0.12, 1 - (abs(x) / 48) ** 2 * 0.95)
        boite((0.17, 0.17, 0.19), matiere("#5d6472", 0.3, metal=1), (0, 0, 0), bord=0.03)
    e = d.to_track_quat("Z", "Y").to_euler()
    groupe(fer, b, [math.degrees(x) for x in e])


def sac():
    """Le sac trop plein, sur l'épaule."""
    m = matiere("#c99a5a", 0.85, grain=0.6)
    tour([(0, -0.42), (0.26, -0.4), (0.44, -0.2), (0.47, 0.05), (0.38, 0.3), (0.24, 0.42), (0.31, 0.54), (0.27, 0.55), (0.18, 0.44), (0, 0.42)], m, (0.62, 0.34, 1.02), (0, 14, 0), 1.12)
    tore(0.26, 0.035, matiere("#7a4a26", 0.7), (0.73, 0.34, 1.47), (0, 14, 0))
    for i in range(16):
        o = copie(MODELES[i % 3], (0.77 + random.uniform(-0.2, 0.2), 0.34 + random.uniform(-0.2, 0.2), 1.6 + random.uniform(-0.04, 0.12)), [random.uniform(-70, 70) for _ in range(3)], 1.25)


with sans_salle():
    # Le piocheur : le fer va retomber sur le filon.
    ouvrier((-1.28, -1.3, 0.62), (0, 6, -38), 0.8, "effort", "#8a5a2c", casque, (((-0.45, -0.3, 1.05), (-0.35, -0.62, 1.2)), ((0.42, -0.35, 1.0), (0.2, -0.66, 0.98))),
            lambda: pioche((0.3, -0.66, 0.9), (-0.92, -0.6, 1.62)), tete=(0, 0, 4))
    # Le porteur, tout content.
    ouvrier((1.45, -1.25, 0.6), (4, 0, -14), 0.8, "content", "#6b4b8f", lambda: bonnet("#e2683c", "#f3b04a"), (((-0.42, -0.1, 0.7), (-0.3, -0.4, 0.62)), ((0.52, -0.1, 1.0), (0.55, -0.08, 1.38))), sac, tete=(0, -6, 0))

    # ------------------------------------------------------------ le Roi
    ROI = dict(ou=(0.0, 0.0, HAUT - 0.06), tourne=(0, 0, -3), taille=1.3)
    g = gobelin("rire", (0, 0), lambda P, C: ~(dans(P, (0.235, -0.5, 0.45), (0.7, 0.06, 1.03)) & (C[:, 1] > C[:, 0] * 1.12)) & ~dans(P, (0.36, -0.5, 0.45), (0.7, -0.1, 0.8)))
    figurine("gobelin", "rire", **ROI, tete=(-3, 4, 0), garder=lambda P: g)

    def main_du_roi():
        """Son bras levé : une énorme pièce frappée d'une couronne."""
        m = VERT[None]
        bras([(0.27, -0.05, 0.93), (0.62, -0.28, 0.82), (0.88, -0.42, 1.14)], m, 0.095)
        tore(0.115, 0.04, OR_CLAIR, (0.79, -0.38, 1.03), (25, 40, 0))
        for i in range(4):
            tube([(0.8 + i * 0.05, -0.5, 1.17), (0.79 + i * 0.055, -0.56, 1.24), (0.79 + i * 0.055, -0.53, 1.32)], 0.032, m, lisse=True)

        def monnaie():
            tour([(0, 0.035), (0.3, 0.035), (0.32, 0.06), (0.38, 0.055), (0.4, 0.03), (0.4, -0.03), (0.38, -0.055), (0, -0.05)], OR, tourne=(90, 0, 0), bord=0.005)
            forme([(-0.19, -0.13), (0.19, -0.13), (0.23, 0.13), (0.1, 0.02), (0, 0.19), (-0.1, 0.02), (-0.23, 0.13)], 0.06, OR_CLAIR, (0, -0.045, 0), bord=0.012)
        groupe(monnaie, (0.9, -0.44, 1.58), (0, 10, 8))
    groupe(main_du_roi, **ROI)
    # Les pièces qui volent autour.
    for x, y, z in ((-1.75, -0.9, 2.65), (-0.95, -1.5, 1.75), (1.95, -0.6, 3.15), (-1.5, 0.3, 3.7), (0.75, -1.7, 1.55), (-2.15, 0.2, 3.1)):
        copie(MODELES[0], (x, y, z), [random.uniform(-80, 80) for _ in range(3)], 1.25)

# ---------------------------------------------------------------- la lumière
projecteur((-3.2, -7.0, 6.2), (0, -0.3, 2.2), 3900, "#fff1d6", 36, 0.8, 0.7)
zone((3.8, -5.5, 2.6), (0.4, 0, 1.8), 190, "#c8f4ff", 3)
projecteur((1.0, 3.2, 6.8), (0, -0.2, 2.2), 2400, "#8ffff0", 50, 0.9, 0.5)  # le contre-jour turquoise
zone((0, -5.5, 1.6), (0, 0, 2.2), 95, "#ffd27a", 3)  # la lueur de l'or, d'en bas
projecteur((-1.5, -3.0, 7.5), (1.2, 3.9, 4.6), 1500, "#ffe9c4", 40, 0.9, 0.6)  # la façade de la tour
for c in (-1, 1):
    zone((c * 1.6, -1.5, 5.6), (c * 4.2, 3.0, 3.0), 130, "#7ff0ea", 2.0)  # les parois
rendre("tour")
