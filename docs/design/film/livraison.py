"""Scènes 1 et 2 : la livraison, puis tout le monde est le Minax."""
from kit import *
from outils import _objet, _maille, _poser, _tourner

NUIT = ((0.0, "#22345e"), (0.25, "#16234a"), (0.7, "#080d22"))


@plan_
def p01():  # les chaussures dans la boue
    scene("#0c1428", 1)
    degrade((0.45, "#40639c"), (0.6, "#1a2b55"), (1, "#080d1e"), force=0.8)
    boue = matiere("#4a3524", 0.22, grain=0.9, vernis=0.7)
    sol(boue, 16, bosses=0.16, pas=0.06, plat=lambda x, y: 1)
    figurine("randonneur", "effort", (0.1, 0, 0.0), (8, 0, -48), 1.0, jambes=(40, -32))
    for x, y, r in ((0.95, -0.55, 0.3), (-1.3, 0.5, 0.45), (1.8, 1.2, 0.6), (-2.2, 2.2, 0.7)):
        cylindre(r, 0.02, matiere("#33507e", 0.03, metal=0.6), (x, y, 0.05), bord=0.005, taille=(1.4, 1, 1))
    q = random.Random(2)
    ecl = matiere("#6b4c33", 0.2, vernis=1)
    for _ in range(70):  # la boue qui gicle sous la semelle
        a, d = q.uniform(-2.6, 0.6), q.uniform(0.15, 0.75)
        sphere(q.uniform(0.005, 0.017), ecl, (0.25 + math.cos(a) * d, -0.45 + math.sin(a) * d * 0.6, 0.05 + q.uniform(0.02, 0.5) * (1 - d * 0.6)))
    for k in range(16):
        x, y = q.uniform(-2, 2), q.uniform(-0.8, 2)
        tore(q.uniform(0.04, 0.1), 0.004, matiere("#bcd4f5", 0.1), (x, y, 0.09))
    for x, y, r in ((-2.6, 1.6, 0.5), (2.6, 2.6, 0.8), (-3.6, 3.6, 1.2), (0.6, 5, 0.9)):
        rocher(r, matiere("#3b455f", 0.6, grain=0.4), (x, y, 0.05), finesse=3)
    pluie(900, (-3, -0.9, 0), (3, 4, 2.4), 0.3, 0.0035)
    zone((2.6, 3.0, 2.2), (0, 0, 0.3), 330, "#8fb8ff", 1.5)
    zone((-2.0, -2.8, 1.4), (0, 0, 0.3), 150, "#ffc890", 1.5)
    cam((0.5, -2.0, 0.17), (0.02, 0, 0.3), 29, flou=((0.1, -0.35, 0.2), 2.2), roulis=-3)


@plan_
def p02():  # la montagne, tout petit avec son énorme colis
    scene("#0c1428", 1)
    degrade((0.42, "#5b7fc0"), (0.55, "#31497f"), (0.75, "#131f45"), (1, "#070b1c"), force=1.0)
    from mathutils import noise
    def montagne(ou, r, h, coul, graine, n=150, neige=0.62):
        v = []
        for j in range(n + 1):
            for i in range(n + 1):
                x, y = (i / n - 0.5) * 2, (j / n - 0.5) * 2
                d = math.hypot(x, y)
                b = noise.ridged_multi_fractal(Vector((x * 2.2 + graine, y * 2.2, graine)), 0.9, 2.1, 6, 1.0, 2.0) * 0.16
                v.append((x * r, y * r, h * max(0, 1 - d) ** 1.25 + h * b * (0.35 + 0.65 * min(1, max(0, 1.15 - d))) - h * 0.12))
        me = bpy.data.meshes.new("mont")
        me.from_pydata(v, [], [(j * (n + 1) + i, j * (n + 1) + i + 1, (j + 1) * (n + 1) + i + 1, (j + 1) * (n + 1) + i) for j in range(n) for i in range(n)])
        a = me.color_attributes.new("couleur", "FLOAT_COLOR", "POINT")
        z = np.array([p[2] for p in v]) / h
        k = np.clip((z - neige) / 0.1, 0, 1)[:, None]
        a.data.foreach_set("color", np.c_[np.array(lin(coul)) * (1 - k) + np.array(lin("#dfe9ff")) * k, np.ones(len(v))].ravel())
        m = bpy.data.materials.new("mont"); m.use_nodes = True
        t = m.node_tree.nodes.new("ShaderNodeAttribute"); t.attribute_name = "couleur"
        p = m.node_tree.nodes["Principled BSDF"]; p.inputs["Roughness"].default_value = 0.75
        m.node_tree.links.new(t.outputs["Color"], p.inputs["Base Color"])
        return _maille(me, m, ou, (0, 0, 0), 1.0, lisse=False)
    montagne((17, 46, -7), 34, 40, "#3a4870", 3.1)
    montagne((-32, 74, -12), 40, 34, "#2c3963", 7.7)
    # la maison tout en haut, une fenêtre allumée
    def maison():
        boite((2.2, 2, 2), "#4b3a45", (0, 0, 1)); forme([(-1.5, 0), (1.5, 0), (0, 1.5)], 2.4, matiere("#7b2b2f", 0.6), (0, 0, 1.95))
        boite((0.8, 0.1, 1.1), matiere("#ffcf66", lueur=14), (0, -1.05, 0.95))
    groupe(maison, (18.6, 43.2, 30.2), (0, 0, -10), 1.2)
    ampoule((18, 41, 32), 900, "#ffb84d", 0.5)
    # l'arête où il marche
    pierre = matiere("#2a3454", 0.7, grain=0.6)
    for k in range(30):
        x = -11 + k * 0.75
        rocher(1.35, matiere("#2e3a5e" if k % 2 else "#263050", 0.7, grain=0.5), (x, random.uniform(-0.2, 0.7), -1.75 + (x + 11) * 0.2), finesse=3)
    x = -2.6
    z = -1.75 + (x + 11) * 0.2 + 1.1
    figurine("randonneur", "effort", (x + 0.15, -0.35, z), (18, 0, 58), 0.95, jambes=(34, -30))
    colis((x - 1.2, 0.3, z + 0.75), (0, 14, -14), 1.7)
    eclair((-9.5, 60, 36), 30, graine=4, larg=0.22)
    pluie(1500, (-10, -4, -3), (10, 8, 9), 0.9, 0.009, alpha=0.28)
    soleil((0.55, -0.55, -0.6), 1.5, "#a9c6ff", 4)
    zone((-7, 6, 5), (-2.6, 0, 1), 1500, "#bcd6ff", 3)
    zone((-3, -7, 4), (-2.4, 0, 1), 520, "#ffd9a8", 3)
    cam((-0.6, -12.5, -0.6), (1.2, 0, 2.9), 27)


@plan_
def p03():  # l'étiquette
    scene("#0c1428", 0.6)
    degrade((0.4, "#5b7fc0"), (1, "#0a1026"), force=0.6)
    colis((0, 0, 0), (0, 0, -9), 3.2, mot=False)
    q = random.Random(4)
    eau = matiere("#f4f8ff", 0.03, vernis=1.0, alpha=0.3)
    for _ in range(190):
        x, z = q.uniform(-1.65, 1.65), q.uniform(0.4, 2.7)
        r = q.uniform(0.008, 0.03)
        M = Euler((0, 0, math.radians(-9))).to_matrix() @ Vector((x, -1.53, z))
        sphere(r, eau, M, taille=(1, 0.6, q.uniform(1, 1.7)))
    # L'IA se penche pour lire
    figurine("fee", "suspicieux", (1.42, -2.35, 0.62), (6, -10, -34), 0.6, regard=(-0.6, -0.3), grosse_tete=1.1)
    pluie(500, (-3, -4, -0.5), (3, -1.6, 4), 0.4, 0.004, alpha=0.3)
    zone((-3.4, -5, 4.2), (0, -1.5, 1.4), 330, "#ffe2bb", 1.6)
    zone((3.6, -1.6, 3.5), (0.8, -1.6, 1.8), 220, "#8fb8ff", 1.5)
    cam((-0.35, -5.6, 1.75), (0.13, -1.5, 1.5), 48, flou=((0, -1.5, 1.5), 2.0), roulis=2)


def porte(ouverte=False):
    """La porte immense, son mur, ses deux torches."""
    P = [matiere(c, 0.8, grain=0.45) for c in ("#5a607c", "#4c526e", "#666d8b", "#434962")]
    B1, B2, F = matiere("#7a4526", 0.55, grain=0.5), matiere("#653619", 0.6, grain=0.5), matiere("#23263a", 0.35, metal=0.7)
    q = random.Random(8)
    L, H = 2.5, 5.2
    for r in range(22):
        z = r * 0.5 + 0.25
        x = -10 + (r % 2) * 0.55
        while x < 10:
            w = q.uniform(0.85, 1.25)
            c = x + w / 2
            dedans = abs(c) < L + 0.35 and (z < H - 0.6 or math.hypot(c, z - (H - 0.6)) < L + 0.35)
            if not dedans:
                boite((w * 0.96, 0.6 + q.uniform(-0.06, 0.1), 0.475), q.choice(P), (c, 0.3, z), bord=0.05)
            x += w
    for a in range(-6, 187, 12):  # l'arc
        t = math.radians(a)
        boite((0.62, 0.95, 0.58), P[2], (math.cos(t) * (L + 0.28), 0.12, H - 0.6 + math.sin(t) * (L + 0.28)), (0, 90 - a, 0), bord=0.06)
    for c in (-1, 1):
        for k in range(8):
            boite((0.62, 0.95, 0.58), P[2], (c * (L + 0.28), 0.12, 0.3 + k * 0.6), bord=0.06)

    def battant(c):
        n = 7
        for i in range(n):
            x0 = c * (i + 0.5) * L / n
            h = H - 0.6 + math.sqrt(max(0, L * L - x0 * x0))
            boite((L / n * 0.94, 0.22, h), B1 if i % 2 else B2, (x0, 0.3, h / 2), bord=0.03)
        for z in (0.9, 2.6, 4.3):
            boite((L * 0.94, 0.08, 0.2), F, (c * L / 2, 0.16, z), bord=0.02)
            for i in range(5):
                sphere(0.07, F, (c * (0.3 + i * 0.48), 0.1, z))
        tore(0.26, 0.05, matiere("#d9a63a", 0.25, metal=0.9), (c * 0.42, 0.06, 2.2), (90, 0, 0))
    groupe(lambda: battant(-1), (0, 0, 0))
    if ouverte:  # le battant droit rentre vers l'intérieur, autour de son gond
        def tourne_():
            groupe(lambda: battant(1), (-L, 0, 0))
        groupe(tourne_, (L, 0.2, 0), (0, 0, -72))
    else:
        battant(1)
    for k in range(3):
        boite((7.5 - k * 0.8, 1.0, 0.22), P[k], (0, -0.9 - (2 - k) * 0.7 + 0.2, -0.55 + k * 0.22), bord=0.05)
    boite((7.0, 1.6, 0.22), P[1], (0, -0.2, -0.11), bord=0.05)
    for c in (-1, 1):
        x = c * 3.9
        tube([(x, 0, 2.7), (x, -0.45, 2.75), (x, -0.5, 3.1)], 0.06, F)
        tour([(0.08, 0), (0.2, 0.3), (0.22, 0.34)], F, (x, -0.5, 3.05))
        for r_, z, m in ((0.2, 0.42, "#ff7a1a"), (0.15, 0.6, "#ffb42e"), (0.09, 0.8, "#ffe9a0")):
            sphere(r_, matiere(m, lueur=9), (x, -0.5, 3.05 + z), taille=(1, 1, 1.5))
        ampoule((x, -0.95, 3.7), 170, "#ff9a3c", 0.2)


@plan_
def p04():  # la porte immense
    scene("#0c1428", 0.6)
    degrade((0.4, "#3a558f"), (1, "#0a1026"), force=0.55)
    porte()
    sol(matiere("#2c3350", 0.25, grain=0.6, vernis=0.5), 30, z=-0.66)
    figurine("randonneur", "neutre", (-0.55, -0.9, 0), (0, 0, 168), 0.95, tete=(-14, 0, 0), garder=lambda P: ~((P[:, 1] > 0.38) & (P[:, 2] < 1.75) & (P[:, 2] > 0.4) & (abs(P[:, 0]) < 0.6)))
    colis((1.05, -0.75, 0), (0, 0, 12), 1.45)
    pluie(1000, (-7, -7, -0.6), (7, -1.2, 8), 0.8, 0.008, alpha=0.3)
    zone((-6, -9, 7), (0, 0, 2.5), 900, "#87aefc", 4)
    zone((3, -8, 2), (0.5, -1, 1), 160, "#ffd9a8", 3)
    cam((-1.9, -11.5, 0.15), (0.1, 0, 2.95), 31, roulis=-2)


@plan_
def p05():  # le Nain ouvre
    scene("#0c1428", 0.6)
    degrade((0.4, "#3a558f"), (1, "#0a1026"), force=0.5)
    porte(True)
    boite((12, 0.2, 12), matiere("#7a4b2c", 0.8), (0, 6, 5), bord=0)
    boite((12, 8, 0.2), matiere("#8a5532", 0.5, grain=0.3), (0, 4.2, -0.1), bord=0)
    zone((1.4, 3.6, 3.4), (0.7, -0.5, 0.6), 330, "#ffb65a", 1.8)
    ampoule((1.6, 3.4, 2.4), 200, "#ffb04a", 0.4)
    o = figurine("nain", "fatigue", (0.95, -0.05, 0), (0, 0, -22), 1.0, regard=(-0.3, 0.25), tete=(-6, 8, 0))
    bonnet_de_nuit(o)
    figurine("randonneur", "fatigue", (-0.95, -1.25, 0), (4, 0, 122), 0.95, regard=(0.4, -0.3), tete=(8, 0, 0), garder=lambda P: ~((P[:, 1] > 0.38) & (P[:, 2] < 1.75) & (P[:, 2] > 0.4) & (abs(P[:, 0]) < 0.6)))
    colis((-1.95, -1.75, 0.5), (0, 8, 32 - 180), 1.45)
    pluie(700, (-5, -4, -0.6), (5, -1.6, 6), 0.6, 0.006, alpha=0.3)
    zone((-4, -6, 4), (0, -0.5, 1), 320, "#9fc0ff", 3)
    zone((1.8, -4.5, 2.2), (0.9, 0, 0.9), 130, "#ffd9a8", 2)
    cam((-0.55, -6.4, 1.15), (0.05, 0, 1.28), 38, flou=((0.9, -0.2, 1), 3))


@plan_
def p06():  # gros plan : la lumière dorée
    scene("#05070f", 0.4)
    o = figurine("nain", "emerveille", (0, 0, 0), (4, 0, 6), 1.0, regard=(0, -0.55), tete=(8, 0, 0))
    bonnet_de_nuit(o)
    boite((12, 0.2, 8), matiere("#3b2418", 0.8), (0, 3, 2), bord=0)
    for x, z, r in ((-2.2, 1.9, 0.3), (2.4, 1.5, 0.4), (1.7, 2.1, 0.2), (-3.1, 1.2, 0.35)):
        fond_seul(panneau(r * 2, r * 2, rond("#ffb65a", 0.8, 1.6, 0.6), (x, 2.8, z)))
    # le bord du carton, en bas du cadre
    C = matiere("#c58d50", 0.75, grain=0.15)
    boite((4, 0.03, 0.5), C, (0, -0.95, 0.42), (-28, 0, 0), bord=0.01)
    boite((4, 0.02, 0.02), matiere("#ffe08a", lueur=12), (0, -0.78, 0.26), bord=0)
    q = random.Random(3)
    for _ in range(60):
        sphere(q.uniform(0.004, 0.012), matiere("#ffe9a0", lueur=14), (q.uniform(-1.5, 1.5), q.uniform(-1.1, 0.3), q.uniform(0.4, 1.7)))
    zone((0, -0.95, 0.2), (0, 0, 1.1), 46, "#ffc23d", 0.9)
    zone((-1.8, 1.6, 2.2), (0, 0, 1.2), 90, "#6f9dff", 1)
    zone((1.4, -2.6, 1.7), (0, 0, 1), 22, "#ffd9b0", 1)
    cam((0.0, -3.15, 0.92), (0.03, 0, 1.03), 50, flou=((0, -0.42, 0.95), 1.8))


@plan_
def p07():  # vu du fond du colis : toutes les têtes
    scene("#0a0c18", 0.35)
    # le plafond, loin au-dessus
    boite((30, 30, 0.2), matiere("#4a2c1c", 0.8), (0, 0, 9), bord=0)
    for k in range(-4, 5):
        boite((0.35, 30, 0.35), matiere("#2f1a10", 0.8), (k * 2.0, 0, 8.6), bord=0.05)
    for id, e, x, y, z, t, k in (("nain", "emerveille", 0.05, 0.1, 0.25, 0, 1.0), ("chat", "surpris", -1.05, 0.55, 0.1, 10, 0.92), ("durag", "clin", 1.1, 0.5, -0.05, -10, 0.95),
                                 ("gorille", "defi", 2.35, 0.9, 0.0, -22, 1.0), ("ours", "waouh", -2.35, 0.9, -0.1, 22, 0.95), ("parrain", "suspicieux", -1.0, 1.35, 1.5, 6, 1.05),
                                 ("coureur", "surpris", 0.42, 1.45, 1.55, -8, 0.95), ("randonneur", "inquiet", 2.05, 1.6, 1.4, -14, 0.95)):
        figurine(id, e, (x, y, z), (24, 0, t), k, tete=(18, 0, 0), regard=(-x * 0.12, -0.25), grosse_tete=1.14)
    # les rabats
    C = matiere("#c58d50", 0.75, grain=0.15)
    for d, p, t in (((7, 0.05, 1.0), (0, -0.55, 0.1), (-34, 0, 0)), ((0.05, 3, 1.3), (-2.35, -1.7, 0.1), (0, -24, 0)), ((0.05, 3, 1.3), (2.35, -1.7, 0.1), (0, 24, 0))):
        boite(d, C, p, t, bord=0.01)
    zone((0, -2.1, -0.3), (0, 0.5, 1.8), 120, "#ffc23d", 1.6)
    zone((0, 4.6, 5), (0, 1, 1.8), 420, "#7fa8ff", 3)
    zone((0, -4.2, 3.4), (0, 0.6, 1.8), 170, "#ffe9cf", 2.5)
    q = random.Random(6)
    for _ in range(50):
        sphere(q.uniform(0.006, 0.016), matiere("#ffe9a0", lueur=14), (q.uniform(-2, 2), q.uniform(-1.6, 0), q.uniform(-0.2, 2.6)))
    cam((0, -3.9, -0.5), (0, 0.4, 2.02), 25, flou=((0, -0.4, 1.2), 5))


@plan_
def p08():  # la claque
    scene("#1a0f0a", 0.5)
    boite((16, 0.2, 9), matiere("#9a5b34", 0.8), (0, 5, 4), bord=0)
    for i in range(-6, 7):
        boite((0.12, 0.3, 9), matiere("#6b3a1f", 0.7), (i * 1.25, 4.85, 4), bord=0.03)
    for i in range(-14, 15):
        boite((0.56, 14, 0.1), matiere("#b8743f" if i % 2 else "#a8662f", 0.4, vernis=0.2), (i * 0.58, 0, -0.05), bord=0.01)
    g = Corps("gorille", (0.42, 0.4), 0.55, (0.5, 0, 1.15), 0.75)
    figurine("gorille", "rage", (1.15, 1.3, 0), (0, -8, 24), 1.12, regard=(-0.3, -0.1), jambes=(20, -26), poses=[*g.bras(-1, (0, 0, 0), (-82, -30, 0), 0.1), *g.bras(1, (0, 0, 0), (38, 0, 0))])
    figurine("parrain", "surpris", (-1.9, 3.0, 0), (0, 0, 24), 1.0, regard=(0.4, 0))
    figurine("chat", "choque", (-0.55, 3.4, 0), (0, 0, 8), 1.0, regard=(0.1, 0))
    figurine("ours", "peur", (3.2, 3.2, 0), (0, 0, -24), 1.0, regard=(-0.4, 0))
    figurine("durag", "fourire", (-3.3, 3.2, 0), (0, 0, 30), 1.0)
    o = figurine("nain", "choque", (-0.35, -2.5, 1.25), (24, -68, 12), 1.05, tete=(-10, 0, 0), jambes=(46, -46), grosse_tete=1.2)
    m = translucide("#fff3d8", 0.75, 1.3)
    q = random.Random(2)
    c = Vector((0.75, 0.4, 1.35))
    pts = []
    for _ in range(80):
        d = Vector((q.uniform(-1, 1), -1, q.uniform(-0.65, 0.65)))
        a = c + d * q.uniform(1.2, 1.8) + Vector((q.uniform(-1, 1), 0, q.uniform(-0.8, 0.8)))
        pts.append((a, a + d * q.uniform(0.3, 1.0)))
    traits(pts, m, 0.004)
    colis((2.35, 0.3, 0), (0, 0, 20), 1.0, ouvert=True)
    zone((-2.5, -5.5, 4), (0, 0, 1), 900, "#ffe0b5", 2)
    zone((3.4, 3.2, 4), (0.5, 0, 1.2), 420, "#8fb0ff", 1.5)
    zone((2.3, 0.2, 1.4), (0.8, 0.8, 2), 60, "#ffc23d", 0.6)
    cam((0.1, -5.6, 1.15), (0.1, 0, 1.32), 26, flou=((-0.6, -2.6, 1.6), 6), roulis=6)


@plan_
def p09():  # le titre
    scene("#05060d", 0.5)
    degrade((0.42, "#4a1a08"), (0.6, "#160a18"), (1, "#04050c"), force=1)
    O = matiere("#f2b233", 0.2, metal=0.95)
    texte("LA COMMANDE", O, 2.15, 0.5, ou=(0, 0, 3.12), bord=0.035)
    texte("DU", O, 2.15, 0.5, ou=(-3.2, 0, 1.25), bord=0.035)
    texte("MINAX", matiere("#d3150a", 0.3, vernis=0.5), 2.75, 0.6, ou=(1.7, 0, 1.3), bord=0.04)
    figurine("nain", "ko", (-1.72, -0.35, 2.1), (0, 168, 10), 1.15, jambes=(34, -26), tete=(0, 6, 0))
    sol(matiere("#171219", 0.12, grain=0.15), 60, z=0.18)
    q = random.Random(12)
    for _ in range(130):  # les éclats
        a, d = q.uniform(0, 6.28), q.uniform(0.6, 5.5)
        boite([q.uniform(0.02, 0.09) for _ in range(3)], O, (-1.6 + math.cos(a) * d, -0.8 + q.uniform(-1.6, 0.6), max(0.25, 1.5 + math.sin(a) * d * 0.5)), [q.uniform(0, 360) for _ in range(3)], bord=0.004)
    fumee((-5, 4.4, 0.1), 1.8, "#6a3520", 16, 1, 0.05)
    fumee((5, 4.6, 0.1), 2.0, "#6a3520", 16, 2, 0.05)
    projecteur((0, 7, 5.5), (0, 0, 1.8), 6500, "#ff8a3a", 70, 0.8, 0.6)
    zone((-4, -8, 4.5), (0, 0, 1.8), 900, "#ffe2b0", 3)
    zone((4, -8, 3.5), (1.5, 0, 1.8), 600, "#ffd9b0", 3)
    zone((0, -4, 0.4), (0, 0, 2), 130, "#ff9a4a", 4)
    cam((-0.1, -9.4, 1.35), (0, 0, 2.15), 37, flou=((0, 0, 1.9), 9))


if __name__ == "__main__":
    lancer()
