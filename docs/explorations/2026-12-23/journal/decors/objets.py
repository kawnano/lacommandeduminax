"""Les quatre objets détourés de la rédaction, dans le style des icônes du menu : journal plié, ciseaux, surligneur, tampon.

    python objets.py [journal|ciseaux|surligneur|tampon] [fini]
"""
from commun import *
from commun import _maille, _objet, _poser


class groupe:
    """Tout ce qui est posé dedans tourne et se déplace d'un bloc."""

    def __init__(self, tourne=(0, 0, 0), ou=(0, 0, 0)):
        self.M = Matrix.LocRotScale(Vector(ou), Euler([math.radians(a) for a in tourne]), None)

    def __enter__(self):
        self.avant = set(bpy.context.scene.collection.objects)

    def __exit__(self, *a):
        bpy.context.view_layer.update()
        for o in bpy.context.scene.collection.objects:
            if o not in self.avant:
                o.matrix_world = self.M @ o.matrix_basis


def rond(profil, m, ou=(0, 0, 0), taille=1.0, n=10):
    """`tour`, mais avec un profil en courbe douce : aucune facette."""
    P = [Vector(p) for p in profil]
    P = [P[0]] + P + [P[-1]]
    q = []
    for i in range(1, len(P) - 2):
        for k in range(n):
            t = k / n
            v = 0.5 * (2 * P[i] + (P[i + 1] - P[i - 1]) * t + (2 * P[i - 1] - 5 * P[i] + 4 * P[i + 1] - P[i + 2]) * t * t + (3 * P[i] - P[i - 1] - 3 * P[i + 1] + P[i + 2]) * t ** 3)
            q.append((max(0.0, v.x), v.y))
    return tour(q + [tuple(P[-1])], m, ou, taille=taille, cotes=128)


def journal():
    papier_, tranche = matiere(ROSE, 0.55, vernis=0.12), matiere("#fff4ec", 0.6)
    L, H, e = 2.5, 1.7, 0.27
    with groupe((38, 0, 0), (0, 0, 0)), groupe((0, 0, -24)):
        for k in range(3):  # trois épaisseurs, reliées par des plis ronds
            z = (k - 1) * (e + 0.02)
            for f in range(3):  # chaque épaisseur, trois feuilles qui dépassent un peu
                boite((L - 0.03 * ((f + k) % 3), H - 0.05, e / 3 - 0.014), tranche if f == 1 else papier_, (0.012 * (f - 1), 0, z + (f - 1) * e / 3), bord=0.035)
        for y, z in ((-H / 2 + 0.02, 0.5), (H / 2 - 0.02, -0.5)):
            cylindre((2 * e + 0.02) / 2, L, papier_, (0, y, z * (e + 0.02)), (0, 90, 0), bord=0.06)
        f = 1.5 * e + 0.02
        enc, bl = matiere(ENCRE, 0.4, vernis=0.2), matiere(BLEU, 0.35, vernis=0.4)
        for x in range(5):  # le bandeau du titre : cinq pavés d'encre, aucun mot
            boite((0.32 + 0.09 * (x % 2), 0.24, 0.07), enc, (-0.86 + x * 0.44, 0.58, f), bord=0.03)
        boite((0.98, 0.9, 0.08), bl, (-0.55, -0.16, f), bord=0.035)
        etoile(0.33, matiere("#ffd928", 0.3, vernis=0.5), (-0.55, -0.17, f + 0.07), (0, 0, 8), 0.1, 0.035)
        for i in range(4):
            boite((0.86 if i < 3 else 0.5, 0.1, 0.05), enc, (0.62 - (0 if i < 3 else 0.18), 0.2 - i * 0.24, f), bord=0.02)
        el = matiere("#f4e21a", 0.35, vernis=0.4)  # l'élastique
        a, h = H / 2 + e + 0.04, 1.5 * e + 0.11
        P = [(0.1, a, -h), (0.1, a, h), (0.1, -a, h), (0.1, -a, -h)]
        q = adoucir([(p[1], p[2]) for p in P], 0.4, 8)
        o = tube([(0.12, y, z) for y, z in q], 0.055, el, ferme=True)
        o.scale = (1.9, 1, 1)


def ciseaux():
    acier, or_ = matiere("#d5d9e6", 0.28, metal=0.55, vernis=0.4), matiere("#f0b53a", 0.25, metal=0.8)
    with groupe((56, 0, 0), (0, 0, -0.12)), groupe((0, 0, -30)):
        for c, coul, z in ((1, BLEU, 0.07), (-1, "#ff6f91", -0.07)):
            with groupe((0, 0, c * 21), (0, 0, z)):
                lame = [(-0.17 * c, -0.25), (-0.2 * c, 0.25), (-0.13 * c, 1.0), (0.1 * c, 1.72), (0.17 * c, 1.7), (0.17 * c, 0.2), (0.15 * c, -0.25)]
                forme(adoucir(lame, 0.2), 0.13, acier, (0, 0, 0), (0, 0, 0), bord=0.045)
                m = matiere(coul, 0.28, vernis=0.5)
                tube([(0, -0.1, 0), (0.04 * c, -0.42, 0), (0.2 * c, -0.72, 0)], 0.15, m, lisse=True)
                n = 40
                tube([(0.34 * c + 0.36 * math.cos(a) * (1.0), -1.08 + 0.45 * math.sin(a), 0) for a in (2 * math.pi * i / n for i in range(n))], 0.135, m, ferme=True)
        cylindre(0.15, 0.42, or_, (0, 0, 0.02), bord=0.05)
        boite((0.2, 0.045, 0.04), matiere("#8a5a1c", 0.4), (0, 0, 0.235), (0, 0, 35), bord=0.012)


def surligneur():
    J, vif = matiere("#f7ea1c", 0.3, vernis=0.5), matiere("#f7ea1c", 0.4, lueur=0.25)
    enc = matiere(ENCRE, 0.32, vernis=0.4)
    # Le trait qu'il vient de tirer, épais comme de la pâte.
    with groupe((62, 0, 0), (0, 0, 0)):
        P = [(-1.25, -0.9), (-0.7, -0.72), (0.0, -0.86), (0.7, -0.7), (1.25, -0.85)]
        h = [(x, y + 0.2) for x, y in P]
        b = [(x, y - 0.2) for x, y in P][::-1]
        forme(adoucir(h + b, 0.35, 8), 0.1, vif, (0, 0, -0.05), (0, 0, 0), bord=0.045)
        with groupe((-58, 0, -32), (-0.62, -0.62, 0.02)):  # le feutre, pointe en bas, posé sur le trait
            tour([(0, 0.02), (0.12, 0.02), (0.15, 0.06), (0.17, 0.3), (0.0, 0.3)], matiere("#e9d80a", 0.7), (0, 0, 0), taille=(1, 0.75, 1))
            rond([(0.16, 0.22), (0.2, 0.22), (0.24, 0.28), (0.3, 0.52), (0.36, 0.58), (0.38, 0.64), (0.38, 0.86)], enc)
            rond([(0.38, 0.84), (0.43, 0.86), (0.45, 0.92), (0.45, 2.2), (0.42, 2.3), (0.36, 2.33), (0.0, 2.34)], J)
            rond([(0.3, 2.3), (0.33, 2.33), (0.33, 2.44), (0.29, 2.5), (0, 2.51)], enc)
            tour([(0.452, 1.2), (0.468, 1.22), (0.468, 1.42), (0.452, 1.44)], matiere(BLEU, 0.3, vernis=0.4))
            with groupe((0, 0, 20)):
                etoile(0.17, matiere("#fff6ee", 0.35, vernis=0.3), (0, -0.45, 1.78), (90, 0, 0), 0.07, 0.022)


def tampon():
    bois, laiton = matiere("#ff5a4a", 0.22, vernis=0.7), matiere("#f0b53a", 0.25, metal=0.8)
    with groupe((0, 0, 0), (0.28, 0.25, -0.75)):
        with groupe((0, 0, 24)):
            boite((1.42, 0.98, 0.14), matiere(BLEU, 0.55), (0, 0, 0.07), bord=0.05)
            boite((1.55, 1.1, 0.34), matiere("#c9824a", 0.35, vernis=0.4), (0, 0, 0.31), bord=0.11)
            for c in (-1, 1):
                boite((0.05, 1.12, 0.06), laiton, (c * 0.62, 0, 0.31), bord=0.02)
        tour([(0.0, 0.0), (0.3, 0.0), (0.32, 0.05), (0.3, 0.11), (0.0, 0.11)], laiton, (0, 0, 0.47))
        rond([(0.24, 0.0), (0.27, 0.06), (0.2, 0.2), (0.17, 0.36), (0.2, 0.52), (0.34, 0.68), (0.45, 0.88), (0.46, 1.06), (0.38, 1.25), (0.22, 1.36), (0, 1.39)], bois, (0, 0, 0.55))
    # L'empreinte qu'il vient de laisser : une étoile dans un rond, à l'encre bleue.
    enc = matiere(BLEU, 0.45, vernis=0.2)
    tore(0.46, 0.045, enc, (-0.78, -0.75, -0.72), taille=(1, 1, 0.8))
    etoile(0.33, enc, (-0.78, -0.75, -0.71), (0, 0, 10), 0.08, 0.03)


for nom, f in dict(journal=journal, ciseaux=ciseaux, surligneur=surligneur, tampon=tampon).items():
    voulus = [a for a in sys.argv[1:] if a != "fini"]
    if voulus and nom not in voulus:
        continue
    s = scene("#e6e0f0", 0.5)
    f()
    camera((0, -11, 4.6), (0, 0, 0), 36 * 11.9 / 3.4)
    zone((-3.5, -6, 6.5), (0, 0, 0), 560, "#fff6ea", 2.2)
    zone((5, -3, 2.5), (0, 0, 0), 170, "#ffd9e2", 3)
    zone((2.5, 5, 5), (0, 0, 0), 420, "#d8e2ff", 2.5)
    # Cadrage au plus juste : on mesure l'objet dans l'image, puis on recentre.
    from commun import _taille
    _taille(640, 640)
    g = bpy.context.evaluated_depsgraph_get()
    P = []
    for o in s.collection.objects:
        if o.type in ("MESH", "CURVE"):
            e = o.evaluated_get(g)
            me = e.to_mesh()
            P += [voir(o.matrix_world @ v.co) for v in me.vertices]
            e.to_mesh_clear()
    xs, ys = [p[0] for p in P], [p[1] for p in P]
    c = s.camera.data
    t = max(max(xs) - min(xs), max(ys) - min(ys)) / 0.93
    c.shift_x, c.shift_y = ((max(xs) + min(xs)) / 2 - 0.5) / t, (0.5 - (max(ys) + min(ys)) / 2) / t
    c.lens /= t
    tirer("objet-" + nom, 640, 640, transparent=True, meta=False, ech=0.6)
