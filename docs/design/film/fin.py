"""Scènes 4 à 6 : la tour, la bataille qu'on ne voit pas, The Jungles, la fin."""
from kit import *
from outils import _objet, _maille, _poser, _tourner

HEROS = ["nain", "gorille", "ours", "parrain", "chat", "coureur", "durag"]


def dos_nu(P):
    """Le Randonneur sans son sac (le colis prend la place)."""
    return ~((P[:, 1] > 0.38) & (P[:, 2] < 1.75) & (P[:, 2] > 0.4) & (abs(P[:, 0]) < 0.6))


@plan_
def p18():  # la tour, en contre-plongée ; en bas, minuscules, les autres
    d = affiche("tour", jusqua="# ---------------------------------------------------------------- la montagne d'or", change=[("groupe(la_tour, (1.05, 3.9, 0.55), (0, 1.5, 0), 0.8)", "pass"), ("for x, z, f in ((0.1, 2.6, 26), (2.0, 2.9, 30), (1.1, 4.6, 26)):", "for x, z, f in ():"),
        ("for c in (-1, 1):  # les parois\n    for k in range(17):", "for c in (-1, 1):\n    for k in range(0):"), ("for k in range(12):  # la voûte", "for k in range(0):"), ("for x, y, z, h, r in ((-2.0", "for x, y, z, h, r in () and ((-2.0"), ("fond_seul(panneau(", "0 and fond_seul(panneau(")])
    degrade((0.4, "#5fe6d8"), (0.62, "#1f7f8c"), (1, "#07323d"), force=0.7)
    z = -0.6
    for i in range(9):  # une tour sans fin : dix tronçons qui se resserrent
        r, h = 1.75 - i * 0.1, 3.0
        def t(r=r, h=h, i=i):
            d.etage(r, h, 0, 7)
            for x in (-0.55, 0.55):
                d.fenetre(x * r, 1.6, r, 0.2, 0.44)
            d.creneaux(r, h, 18)
        groupe(t, (math.sin(i * 1.3) * 0.16, 3.0, z), (0, math.cos(i * 1.7) * 2.2, 0))
        z += h + 0.32
    groupe(lambda: d.toit(1.2, 2.2, 0), (0.1, 3.0, z)); groupe(lambda: d.fanion(2.9, l=1.6), (0.1, 3.0, z), taille=1.2)
    for c in (-1, 1):
        for k in range(12):
            rocher(random.uniform(1.5, 2.4), d.ROCHES[k % 3], (c * (6.2 + random.uniform(-0.4, 0.9) + k * 0.1), 3 + random.uniform(-1, 3), -0.5 + k * 2.1), finesse=3)
    sol(d.ROCHES[1], 40, z=-0.62, bosses=0.2, pas=0.3)
    for i, (id, x, y) in enumerate((("ours", -2.0, -0.5), ("parrain", -1.35, -1.1), ("gorille", -0.55, -0.7), ("nain", 0.1, -1.4), ("chat", 0.7, -0.8), ("coureur", 1.4, -1.0), ("durag", 2.05, -0.6))):
        figurine(id, "neutre", (x, y, -0.5), (0, 0, 180 + x * -14), 0.62, tete=(-26, 0, 0))
    for zz, f in ((3, 120), (9, 160), (16, 200)):
        ampoule((0.4, -0.2, zz), f, "#ffc05a", 0.4)
    projecteur((-6, -8, 4), (0, 3, 8), 9000, "#fff1d6", 80, 0.8, 0.8)
    projecteur((5, 8, 26), (0, 3, 14), 9000, "#8ffff0", 70, 0.9, 0.8)
    zone((3, -6, 2.5), (0, -1, 0.3), 260, "#ffd9a8", 2)
    cam((0.4, -7.6, -0.2), (0.05, 2.0, 4.3), 17, roulis=-4)


@plan_
def p19():  # le Roi gobelin, sur son or
    d = affiche("tour", persos=False)
    figurine("gobelin", "blase", (0, 0, 1.36), (0, 0, -3), 1.3, regard=(-0.1, -0.35), tete=(8, 5, 0))
    zone((-2.5, -6, 3.5), (0, 0, 2.4), 240, "#fff1d6", 2)
    cam((0.1, -8.4, 1.55), (0.12, 0, 2.55), 36, flou=((0, -0.5, 2.6), 3))


def plaine(couleur="#8a6b4f"):
    scene("#e8b27a", 0.7)
    degrade((0.44, "#ffd08a"), (0.56, "#f58a5b"), (0.72, "#8a4a7a"), (1, "#2a2358"), force=0.75)
    sol(matiere(couleur, 0.85, grain=0.6), 50, bosses=0.14, pas=0.25)


@plan_
def p20():  # l'alignement héroïque
    plaine()
    L = [("durag", "defi", -3.7, 1.1, 14, 1.0), ("coureur", "concentre", -2.75, 0.75, 10, 1.0), ("ours", "malicieux", -1.75, 0.25, 6, 1.1), ("gorille", "rage", -0.35, 0.2, 2, 1.16), ("nain", "defi", 0.72, -0.35, -4, 1.0), ("parrain", "colere", 1.7, 0.5, -8, 1.08), ("chat", "defi", 2.75, 0.3, -12, 1.0)]
    for id, e, x, y, t, k in L:
        o = figurine(id, e, (x, y, 0.02), (0, 0, t), k, grosse_tete=1.02)
    for x in (-5.4, 5.2):
        fumee((x, 4, 0), 1.6, "#d9926a", 14, int(x + 9), 0.05, 0.6)
    q = random.Random(3)
    for _ in range(110):
        sphere(q.uniform(0.006, 0.02), matiere("#ffc27a", lueur=5), (q.uniform(-5, 5), q.uniform(-2, 3), q.uniform(0.1, 3.4)))
    # le téléphone de l'Ours : il filme
    def tel():
        boite((0.3, 0.04, 0.52), matiere("#1d2030", 0.2, vernis=0.6), bord=0.02)
        boite((0.26, 0.045, 0.46), matiere("#7fd0ff", 0.2, lueur=1.4), (0, 0.003, 0), bord=0.01)
        sphere(0.03, matiere("#ff3b30", lueur=6), (0.09, -0.025, 0.19))
        tube([(0, 0, -0.26), (0, 0.06, -0.85)], 0.025, matiere("#30343f", 0.4))
    groupe(tel, (-1.12, -0.6, 1.2), (0, 8, -14), 1.0)
    soleil((0.15, -1, -0.32), 5.5, "#ffb066", 2)
    zone((-3.5, -6, 2.4), (0, 0, 1.3), 620, "#ffe2c4", 3)
    zone((4, -5, 1.0), (0, 0, 1.2), 240, "#b9a0ff", 3)
    cam((0.0, -6.3, 0.35), (-0.35, 0, 1.3), 31, flou=((0, 0, 1.2), 6))


@plan_
def p21():  # la petite cuillère
    plaine()
    figurine("nain", "defi", (0, 0, 0), (0, 0, 8), 1.0, regard=(0, 0), tete=(2, 0, 0), garder=lambda P: ~((P[:, 0] > 0.34) & (P[:, 2] < 0.98) & (P[:, 2] > 0.3) & ~((P[:, 0] < 0.5) & (P[:, 2] > 0.74))))
    A = matiere("#e4e9f0", 0.12, metal=1.0)
    peau = matiere("#dba07c", 0.5)
    tube([(0.33, -0.05, 0.6), (0.5, -0.2, 0.62), (0.52, -0.42, 0.86)], 0.085, matiere("#2f5f9e", 0.6), lisse=True)
    sphere(0.115, matiere("#2f5f9e", 0.6), (0.33, -0.03, 0.62))
    sphere(0.105, peau, (0.52, -0.46, 0.93))
    def cuillere():
        tube([(0, 0, -0.14), (0, -0.01, 0.12), (0, 0.0, 0.32)], 0.02, A, lisse=True)
        sphere(0.085, A, (0, 0, 0.41), taille=(0.85, 0.3, 1.25))
    groupe(cuillere, (0.52, -0.5, 0.95), (6, 8, 0), 1.0)
    for id, e, x, y, t in (("gorille", "blase", -1.6, 0.95, 48), ("parrain", "sceptique", 1.75, 0.95, -48), ("chat", "surpris", -2.9, 1.7, 48), ("ours", "sceptique", 3.0, 1.7, -46)):
        figurine(id, e, (x, y, 0), (0, 0, t), 1.05, regard=(0.3 if x < 0 else -0.3, -0.5), tete=(10, 0, 0))
    soleil((0.15, -1, -0.32), 5.5, "#ffb066", 2)
    zone((-2.5, -5, 2.4), (0, 0, 0.9), 330, "#ffe8cf", 2)
    zone((3, -4, 1.0), (0, 0, 0.9), 90, "#b9a0ff", 2)
    cam((0.05, -4.3, 0.75), (0.08, 0, 0.98), 38, flou=((0.2, -0.45, 0.95), 2.2))


def petit_gobelin(ou, tourne, taille, e):
    figurine("gobelin", e, ou, tourne, taille, jambes=(48, -44), grosse_tete=1.1)


@plan_
def p22():  # la charge, et le Randonneur au milieu
    plaine()
    G = [("gorille", "rage", -3.1, -0.2, 1.12), ("nain", "crie", -2.0, -1.0, 1.0), ("ours", "crie", -4.3, 0.7, 1.08), ("chat", "rage", -3.7, -1.2, 0.98), ("parrain", "rage", -5.2, -0.4, 1.08), ("coureur", "crie", -2.6, 1.3, 1.0), ("durag", "crie", -5.6, 1.5, 1.0)]
    for id, e, x, y, k in G:
        c = Corps(id) if id not in ("gorille", "nain", "durag") else None
        figurine(id, e, (x, y, 0.16), (18, 0, 62), k, regard=(0.3, 0), jambes=(50, -46), grosse_tete=1.05)
    q = random.Random(8)
    for x, y in ((2.5, -0.9), (3.2, 0.3), (2.3, 1.2), (4.0, -1.0), (4.4, 1.1), (5.2, -0.2), (5.7, 1.4), (5.9, -1.2)):
        petit_gobelin((x, y, 0.14), (18, 0, -62 + q.uniform(-6, 6)), q.uniform(0.72, 0.86), q.choice(["crie", "rage", "malicieux"]))
    # lui, tranquille
    figurine("randonneur", "gene", (0.15, -0.5, 0), (0, 0, 16), 1.05, regard=(0.2, 0), jambes=(16, -14))
    colis((-0.72, -0.95, 0.28), (0, -8, 20), 0.72)
    for x in (-6.2, -4.4, 4.6, 6.4):
        fumee((x, 2.6, 0), 1.3, "#e0a074", 12, int(x + 9), 0.05, 0.6)
    pts = []
    for _ in range(60):
        c = q.choice((-1, 1)); x = c * q.uniform(2.2, 6.5); y, z = q.uniform(-2, 1.5), q.uniform(0.2, 2.6)
        pts.append(((x, y, z), (x + c * q.uniform(0.4, 1.2), y, z)))
    traits(pts, translucide("#fff0d0", 0.6, 1.2), 0.006)
    soleil((0.15, -1, -0.32), 5.0, "#ffb066", 2)
    zone((-3, -7, 3.4), (0, 0, 1), 800, "#ffe8cf", 4)
    projecteur((0.3, -3.5, 6.5), (0.1, -0.5, 0.8), 900, "#fff4dc", 28, 0.6, 0.4)
    cam((0, -8.8, 0.7), (0, 0, 1.45), 31, flou=((0, -0.5, 1), 7))


def base_theatre():
    import importlib
    sys.path.insert(0, os.path.join(ICI_FILM, "../jungles-habillage/decors"))
    import base as J
    J._mats.clear()
    return J


BLESSES = {"gorille": 1, "nain": 2, "ours": 3, "chat": 4, "parrain": 5, "coureur": 6, "durag": 7}


def blesser(id, o):
    """Pansements et bandages : chacun ses dégâts."""
    if id == "gorille": pansement(o, (0.2, -0.5, 1.42), (0, 25, 14), 1.1); pansement(o, (0.2, -0.505, 1.42), (0, -65, 14), 1.1)
    if id == "nain": bande(o, 0.98, 0.5, (-30, 16, 0), 0.0); pansement(o, (-0.24, -0.45, 0.86), (0, -30, -24), 0.8)
    if id == "ours": pansement(o, (0.2, -0.46, 1.86), (-14, 20, 16), 1.2); pansement(o, (0.2, -0.465, 1.86), (-14, -70, 16), 1.2)
    if id == "chat": pansement(o, (-0.24, -0.46, 1.32), (0, 25, -20), 1.0)
    if id == "parrain": bande(o, 1.56, 0.545, (-34, -16, 0), 0.0)
    if id == "coureur": pansement(o, (0.28, -0.45, 1.32), (0, -25, 24), 1.0)
    if id == "durag": pansement(o, (-0.2, -0.5, 1.72), (-10, 20, -14), 1.1)


@plan_
def p23():  # le public
    scene("#1a0f1c", 0.35)
    V, V2, O = matiere("#a3161c", 0.65, grain=0.1), matiere("#7d0f16", 0.7), matiere("#e3a63a", 0.25, metal=0.9)
    def fauteuil():
        boite((1.0, 0.24, 1.15), V, (0, 0.62, 0.95), (-6, 0, 0), bord=0.12)
        boite((1.0, 0.85, 0.24), V2, (0, 0.2, 0.42), bord=0.1)
        for c in (-1, 1):
            boite((0.13, 0.8, 0.16), O, (c * 0.56, 0.18, 0.78), bord=0.05)
            boite((0.12, 0.7, 0.7), V2, (c * 0.56, 0.2, 0.36), bord=0.04)
    rangs = [[("chat", "rire"), ("gorille", "emu"), ("nain", "victoire"), ("parrain", "blase"), ("ours", "larmes")], [("arbitre", "content"), ("coureur", "fourire"), ("durag", "clin"), ("controleur", "sceptique"), ("troll", "content"), ("rat", "rire")]]
    for r, rang in enumerate(rangs):
        for i, (id, e) in enumerate(rang):
            x = (i - (len(rang) - 1) / 2) * 1.3
            y, z = r * 1.75, r * 0.62
            groupe(fauteuil, (x, y, z), taille=1.05)
            o = figurine(id, e, (x, y + 0.02, z + (0.42 if id != "nain" else 0.72)), (0, 0, x * -3), 0.86 if id != "nain" else 1.0, tete=(0, 5 * (-1) ** i, 0))
            bpy.context.view_layer.update()
            blesser(id, o)
    for r in (2, 3, 4):
        for i in range(9):
            x = (i - 4) * 1.3 + (r % 2) * 0.6
            groupe(fauteuil, (x, r * 1.75, r * 0.62))
            sphere(0.42, matiere("#1f1420", 0.8), (x, r * 1.75 + 0.1, r * 0.62 + 1.55))
    for x in (-8.5, 8.5):
        for z in (2.2, 3.6):
            sphere(0.16, matiere("#ffd58a", lueur=12), (x, 6.5, z)); ampoule((x * 0.96, 6.0, z), 60, "#ffb85a", 0.2)
    zone((0, -6, 5), (0, 0.6, 1.2), 850, "#ffe6bd", 3)
    zone((-6, 1, 4.5), (0, 0.6, 1.2), 320, "#ff8a5a", 2)
    zone((6, 1, 4.5), (0, 0.6, 1.2), 320, "#9a7bff", 2)
    cam((0, -6.6, 1.75), (0, 0, 1.45), 35, flou=((0, -0.2, 1.4), 4))


def scene_theatre():
    J = base_theatre()
    scene("#2a1420", 0.4)
    J.rideau(-9, 9, 8, 0, 2.6, J.mat("#b3141c", 0.7, velours=0.5), 30, 0.17, graine=3)
    for s in (-1, 1):
        J.rideau(s * 7.4, s * 3.7, 8, 0, 0.9, J.mat("#d01c22", 0.65, velours=0.5), 9, 0.16, serre=(2.3, s * 6.6), graine=5 + s)
    for i in range(-16, 17):
        boite((0.58, 9, 0.2), matiere(["#7a3420", "#843a23", "#6f2e1c"][i % 3], 0.3, vernis=0.4), (i * 0.6, 0, -0.1), bord=0.012)
    for i in range(-14, 15):  # la rampe
        sphere(0.07, matiere("#ffdf9a", lueur=10), (i * 0.42, -2.6, 0.08))
    projecteur((-3.5, -5, 7), (0, 0, 1.2), 3200, "#fff0d0", 26, 0.35, 0.2)
    projecteur((3.5, -5, 7), (0, 0, 1.2), 2200, "#ffe0c0", 26, 0.35, 0.2)
    zone((0, -5, 1.0), (0, 0, 1.4), 90, "#ffc27a", 4)
    zone((0, 2.0, 6), (0, 0, 1.6), 380, "#ff6a5a", 2)


def micro(x, y, h):
    N = matiere("#2a2d38", 0.3, metal=0.6)
    cylindre(0.24, 0.05, N, (x, y, 0.03)); tube([(x, y, 0.03), (x, y, h)], 0.022, N)
    sphere(0.085, matiere("#c9ced8", 0.35, metal=0.8), (x, y, h + 0.06), taille=(1, 1, 1.15)); tore(0.08, 0.014, matiere("#e3a63a", 0.2, metal=1), (x, y, h + 0.05))


@plan_
def p24():  # l'enveloppe
    scene_theatre()
    figurine("gobelin", "malicieux", (0, 0, 0), (0, 0, -8), 1.2, regard=(0.2, -0.5), tete=(6, 4, 0))
    def env():
        boite((0.78, 0.03, 0.52), matiere("#f0b93a", 0.25, metal=0.6), bord=0.01)
        forme([(-0.37, 0.24), (0.37, 0.24), (0, 0.62)], 0.02, matiere("#d99c25", 0.3, metal=0.6), (0, 0.02, 0), bord=0.004)
        boite((0.62, 0.02, 0.42), matiere("#fffaf0", 0.6), (0, 0.0, 0.2), bord=0.005)
        cylindre(0.09, 0.03, matiere("#c3211a", 0.25, vernis=0.6), (0, -0.03, -0.02), (90, 0, 0), bord=0.012)
    groupe(env, (0.5, -0.78, 0.95), (-16, 8, -14), 0.95)
    # la statue du trophée, sur son guéridon
    def trophee():
        T = matiere("#f2b233", 0.18, metal=1.0)
        tour([(0, 0), (0.2, 0), (0.2, 0.03), (0.09, 0.08), (0.06, 0.2), (0.09, 0.27), (0.24, 0.36), (0.34, 0.56), (0.37, 0.82), (0.35, 0.84), (0.31, 0.8), (0, 0.5)], T)
        for s in (-1, 1):
            tube([(s * 0.33, 0, 0.76), (s * 0.55, 0, 0.76), (s * 0.52, 0, 0.5), (s * 0.27, 0, 0.42)], 0.035, T, lisse=True)
    cylindre(0.42, 1.0, matiere("#7c1a14", 0.4, vernis=0.4), (-1.75, 0.1, 0.5), r2=0.36); tore(0.38, 0.03, matiere("#e3a63a", 0.2, metal=1), (-1.75, 0.1, 1.0))
    groupe(trophee, (-1.75, 0.1, 1.02), (0, 0, 10), 0.95)
    micro(1.15, -0.55, 1.35)
    cam((0.1, -6.0, 1.35), (-0.25, 0, 1.5), 40, flou=((0, -0.4, 1.5), 3))


@plan_
def p25():  # le discours du Nain
    scene_theatre()
    o = figurine("nain", "larmes", (0, 0, 0.42), (0, 0, 4), 1.12, tete=(-6, 0, 0))
    bpy.context.view_layer.update()
    blesser("nain", o)
    boite((1.5, 1.0, 0.42), matiere("#a8682f", 0.5, grain=0.3), (0, 0, 0.21), bord=0.04)
    T = matiere("#f2b233", 0.18, metal=1.0)
    def trophee():
        tour([(0, 0), (0.2, 0), (0.2, 0.03), (0.09, 0.08), (0.06, 0.2), (0.09, 0.27), (0.24, 0.36), (0.34, 0.56), (0.37, 0.82), (0.35, 0.84), (0.31, 0.8), (0, 0.5)], T)
        for s in (-1, 1):
            tube([(s * 0.33, 0, 0.76), (s * 0.55, 0, 0.76), (s * 0.52, 0, 0.5), (s * 0.27, 0, 0.42)], 0.035, T, lisse=True)
        cylindre(0.27, 0.14, matiere("#4a1d12", 0.3, vernis=0.6), (0, 0, -0.07))
    groupe(trophee, (-0.98, -0.1, 0.62), (0, -12, 0), 1.25)
    micro(0.62, -0.75, 1.12)
    figurine("gobelin", "blase", (2.05, 0.7, 0), (0, 0, -30), 1.12, regard=(-0.6, -0.2))
    zone((-1.2, -4.5, 2.4), (0, 0, 1.2), 260, "#fff0d8", 1.4)
    q = random.Random(1)
    for _ in range(90):
        boite((0.09, 0.012, 0.055), matiere(q.choice(["#f7cf5a", "#e8402c", "#fff1c9", "#3fa58b", "#7d6be0"]), 0.4), (q.uniform(-3.6, 3.6), q.uniform(-2, 1.6), q.uniform(0.3, 3.4)), [q.uniform(0, 360) for _ in range(3)], bord=0)
    # les têtes du public, au premier plan
    for x, id in ((-2.2, "gorille"), (1.55, "ours")):
        figurine(id, "neutre", (x, -3.1, -1.55), (0, 0, 180), 0.95)
    cam((0, -6.4, 1.05), (0.1, 0, 1.28), 38, flou=((0, -0.2, 1.4), 2.5))


@plan_
def p26():  # la photo de groupe et le logo
    scene("#fff3df", 0.9)
    boite((40, 0.2, 24), matiere("#f3c23c", 0.8), (0, 3.6, 6), bord=0)
    boite((40, 20, 0.2), matiere("#f3c23c", 0.6), (0, -4, -0.1), bord=0)
    L = [("randonneur", "gene", -3.95, 0.9, 12, 0), ("ours", "victoire", -2.85, 0.4, 10, 0), ("parrain", "fier", -1.75, 0.8, 6, 0), ("gobelin", "rire", -0.62, 0.35, 4, 0), ("chat", "content", 0.62, 0.7, 0, 0), ("gorille", "victoire", 1.75, 0.6, -6, 0), ("coureur", "rire", 2.9, 0.4, -8, 0), ("durag", "clin", 3.95, 0.8, -12, 0)]
    for id, e, x, y, t, z in L:
        o = figurine(id, e, (x, y, z), (0, 0, t), 1.0, tete=(0, 4 * (1 if x > 0 else -1), 0))
        bpy.context.view_layer.update()
        blesser(id, o)
    o = figurine("nain", "fourire", (0.05, -0.75, 0), (0, 0, 0), 1.0)
    bpy.context.view_layer.update(); blesser("nain", o)
    texte("LA COMMANDE DU", matiere("#1d1a1a", 0.35), 1.75, 0.24, ou=(0, 2.2, 5.0), bord=0.02)
    texte("MINAX", matiere("#d3150a", 0.35, vernis=0.4), 3.4, 0.4, ou=(0, 2.1, 3.62), bord=0.03)
    soleil((0.4, 1, -0.9), 2.6, "#fff0d8", 6)
    zone((0, -7, 4), (0, 0, 1.6), 520, "#ffffff", 5)
    cam((0, -9.6, 2.0), (0, 0, 2.55), 33)


@plan_
def p27():  # seul sous la pluie
    scene("#0c1428", 0.6)
    degrade((0.4, "#3a558f"), (1, "#0a1026"), force=0.5)
    import livraison
    livraison.porte()
    sol(matiere("#2c3350", 0.18, grain=0.5, vernis=0.6), 30, z=-0.66)
    figurine("randonneur", "fatigue", (-0.5, -1.5, 0), (4, 0, 10), 1.05, regard=(0.2, -0.3), tete=(8, 4, 0))
    colis((0.85, -1.5, 0), (0, 0, -8), 1.15)
    # le terminal de livraison
    def term():
        boite((0.3, 0.09, 0.5), matiere("#ffcf3f", 0.4), bord=0.04)
        boite((0.23, 0.095, 0.24), matiere("#bfeaff", 0.2, lueur=1.6), (0, -0.004, 0.08), bord=0.01)
        for i in range(3):
            for k in range(2):
                boite((0.055, 0.1, 0.04), matiere("#30343f", 0.5), (-0.075 + i * 0.075, -0.006, -0.1 - k * 0.065), bord=0.008)
    groupe(term, (-0.42, -2.12, 0.92), (-24, 0, 8), 1.0)
    pluie(1100, (-5, -3.2, -0.6), (5, -0.4, 6), 0.55, 0.007, alpha=0.4)
    zone((-4, -7, 5), (0, -1.5, 1), 520, "#9fc0ff", 3)
    zone((2.5, -6, 2.2), (0, -1.5, 1.2), 200, "#ffe0b8", 2)
    cam((0.15, -7.4, 1.05), (0.15, 0, 1.3), 38, flou=((0, -1.6, 1.2), 4))


@plan_
def p28():  # l'ombre immense
    scene("#0c1428", 0.6)
    degrade((0.4, "#a9c8f5"), (0.5, "#5f88cf"), (0.68, "#22396f"), (1, "#0a1026"), force=0.6)
    sol(matiere("#2c3350", 0.12, grain=0.5, vernis=0.6), 60, bosses=0.06, pas=0.3)
    figurine("randonneur", "peur", (0.9, 0, 0), (0, 0, 176), 0.9, tete=(-28, 0, 0))
    colis((-0.35, 0.05, 0), (0, 0, 12), 0.95)
    # une silhouette : un manteau, un chapeau, deux yeux. Rien de plus.
    N = matiere("#04060d", 1.0)
    def lui():
        tour([(0, 0), (1.9, 0), (1.75, 0.6), (1.5, 2.2), (1.45, 3.3), (1.2, 3.9), (0.6, 4.3), (0, 4.4)], N)
        sphere(1.05, N, (0, 0, 4.9))
        for c in (-1, 1):
            tube([(c * 1.15, 0, 3.6), (c * 1.9, -0.3, 2.6), (c * 1.8, -0.9, 1.6)], 0.42, N, lisse=True)
            sphere(0.085, matiere("#ffd35a", lueur=14), (c * 0.36, -1.0, 4.95), taille=(1.5, 0.5, 0.7))
        tour([(0, 0), (1.9, 0), (1.92, 0.08), (1.05, 0.16), (0.95, 1.1), (0.8, 1.25), (0, 1.25)], N, (0, 0, 5.45), (0, 5, 0))
    groupe(lui, (0.0, 7.5, 0), (0, 0, 0), 1.35)
    pluie(1100, (-7, -1.5, 0), (7, 6, 9), 0.7, 0.009, alpha=0.4)
    zone((0, 13, 5), (0, 0, 0.5), 5200, "#dfeaff", 7)
    zone((-4, -5, 2.6), (0.4, 0, 0.8), 190, "#ffd9a8", 2)
    cam((0.3, -6.4, 0.55), (0.1, 0, 2.45), 23, roulis=2)


@plan_
def p29():  # le Minax, c'était le Dealer
    scene("#0c1428", 0.6)
    degrade((0.4, "#a9c8f5"), (0.5, "#5f88cf"), (0.68, "#22396f"), (1, "#0a1026"), force=0.6)
    sol(matiere("#2c3350", 0.12, grain=0.5, vernis=0.6), 60, bosses=0.06, pas=0.3)
    figurine("randonneur", "choque", (-1.35, 0.1, 0), (0, 0, 52), 1.0, regard=(-0.4, 0.1), tete=(-4, 0, 6))
    figurine("durag", "clin", (0.95, 0, 0), (0, 0, -14), 1.12, tete=(3, 6, 0))
    for x, z, t in ((0.3, 0.62, 10), (0.95, 0.12, -6), (1.62, 0.62, -12)):
        colis((x, -0.84, z), (0, t * 0.6, t), 0.36)
    colis((-0.35, 0.75, 0), (0, 0, 10), 1.0)
    eclair((-13.5, 40, 25), 22, graine=4, larg=0.17); eclair((-0.5, 42, 27), 23, graine=11, larg=0.17)
    pluie(1000, (-6, -1.8, 0), (6, 5, 7), 0.6, 0.007, alpha=0.35)
    zone((0.6, 6, 4.5), (0.3, 0, 1.2), 1500, "#dfeaff", 4)
    zone((2.6, -4.8, 3.2), (0.8, 0, 1.2), 330, "#ffe0b5", 1.8)
    zone((-3.6, -4.5, 2.6), (-1, 0, 1.2), 200, "#ffd9a8", 2)
    cam((0.1, -6.3, 1.0), (0.05, 0, 1.36), 35, flou=((0.9, -0.3, 1.3), 4), roulis=-1.5)


if __name__ == "__main__":
    lancer()
