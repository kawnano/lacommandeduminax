"""Scène 3 : la poursuite à travers les jeux."""
from kit import *
from outils import _objet, _maille, _poser, _tourner


def rue():
    d = affiche("course", jusqua="corps_rat, corps_fisc")
    soleil((0.55, 0.75, -0.72), 4.3, "#ffe9c2", 3)
    zone((-2.6, -5.5, 3.0), (0, 0, 1.2), 260, "#fff1dc", 2.6)
    zone((1.5, 4.6, 5.4), (0, 0, 1.4), 420, "#ffd79a", 2.5)
    return d


@plan_
def p10():  # la course du rat : le Roi du mercato détale, le Contrôleur veut sa taxe
    d = rue()
    c = Corps("coureur", (0.36, 0.34), 0.45, epaule=(0.38, 0, 1.0), coude=0.8)
    figurine("coureur", "effort", (-0.9, 0.5, 0.22), (16, 5, 14), 1.12, regard=(0.4, 0.1), tete=(-12, -4, -10), grosse_tete=1.05,
             poses=[*c.bras(1, (-40, 0, 0), (52, 0, 0)), *c.jambe(1, 62, -28), *c.jambe(-1, -64, 42)])
    colis((-0.15, 0.1, 0.62), (14, -18, 18), 0.86)
    f = Corps("controleur", (0.34, 0.33), 0.5)
    M = dict(avant=(10, 0, 0), tout=(-178, -9, 0), long=0.5)
    figurine("controleur", "rage", (1.35, 2.2, 0.3), (15, -8, -16), 1.3, regard=(-0.5, -0.2), tete=(-6, 6, -4), poses=[*f.bras(-1, **M), *f.bras(1, (0, 0, 0), (50, 0, 0)), *f.jambe(-1, 60, -25), *f.jambe(1, -60, 38)])
    figurine("rat", "rire", (-2.5, 2.9, 0.2), (14, 0, 22), 1.0, regard=(0.6, 0), jambes=(36, -36))
    F = d.FACTURE
    for x, y, z, r, t in ((0.75, -0.9, 0.75, (66, 18, -30), 0.75), (2.9, 1.6, 2.6, (60, -15, 30), 0.9), (0.35, 0.6, 2.6, (72, -22, 14), 0.8), (-2.0, 0.6, 2.45, (60, 25, -20), 0.7), (2.3, 0.6, 0.8, (50, 20, 40), 0.8)):
        papier(F, 0.6 * t, 0.84 * t, (x, y, z), r, 0.9, 0.5)
    cam((0.15, -4.1, 0.6), (0.1, 1, 1.52), 25, flou=((-0.6, 0.3, 1.4), 5), roulis=5)


@plan_
def p11():  # le Chat tombe du ciel
    d = rue()
    figurine("chat", "victoire", (0.2, 0.9, 1.35), (44, 14, 10), 1.02, regard=(0, -0.2), tete=(-22, 0, 0), jambes=(50, -40))
    colis((-1.35, -0.55, 1.35), (-10, 26, 22), 0.8)
    c = Corps("coureur", (0.36, 0.34), 0.45, epaule=(0.38, 0, 1.0), coude=0.8)
    figurine("coureur", "choque", (1.75, 1.9, 0.05), (-10, -8, -24), 1.05, regard=(-0.7, 0.7), tete=(-22, 0, 0), poses=[*c.bras(1, (0, 0, 0), (-60, 0, 0)), *c.jambe(1, 30, 0)])
    figurine("controleur", "colere", (2.75, 3.6, 0.05), (0, 0, -30), 1.1, regard=(-0.6, 0.6), tete=(-14, 0, 0))
    traits([((x, -1.2 + y, 4.8 + z), (x - 0.1, -1.3 + y, 3.6 + z)) for x, y, z in [(random.uniform(-1.2, 1.4), random.uniform(-0.5, 0.8), random.uniform(-0.5, 1)) for _ in range(26)]], translucide("#ffffff", 0.7, 1.4), 0.008)
    cam((0.1, -3.8, 0.35), (0.1, 1, 2.0), 22, flou=((0, -2, 2.4), 5), roulis=-7)


@plan_
def p12():  # la lucarne : le Gorille arme, le Nain est tout petit dans les cages
    d = affiche("lucarne", jusqua="# Le ballon, en vol", change=[("camera((0.15, -6.2, 0.55), (0.02, 0, 0.98), 41, flou=((0, -0.5, 1.4), 1.3))", "pass"), ("random.seed(4)", "random.seed(4)")])
    # le Gorille de face, au loin ; le Nain de dos, tout près, dans son but
    figurine("gorille", "rage", (-0.55, 1.5, 0), (4, -8, 18), 1.35, regard=(0.2, -0.1), jambes=(-52, 34))
    for k in range(3):
        for c in (-1, 1):
            sphere(0.06 + k * 0.04, matiere("#ffffff", 0.95, alpha=0.55 - k * 0.13, lueur=0.4), (-0.55 + c * (0.62 + k * 0.3), 1.4, 2.35 + k * 0.17))
    colis((0.2, 0.25, 0), (0, 0, 14), 0.72)
    figurine("nain", "peur", (1.25, -2.75, 0), (0, 0, 168), 1.0, tete=(-6, 0, 0))
    B = matiere("#ffffff", 0.3)
    for x in (-2.75, 2.75):
        cylindre(0.1, 4, B, (x, -3.0, 1.35))
    tube([(-2.75, -3.0, 2.62), (2.75, -3.0, 2.62)], 0.1, B)
    zone((-3.5, -6, 5), (0, 0, 1.2), 750, "#fff0d6", 2.6)
    zone((4, -4, 2.5), (0.5, 0, 1.2), 420, "#9dbbff", 2.5)
    zone((0, 3.4, 5.5), (0, 0, 1.6), 900, "#cfe0ff", 3)
    projecteur((0, 1, 10), (0, 2, 0), 5000, "#fff4d8", 80, 0.8, 0.8)
    projecteur((0, 4, 9), (0, 12, 3), 6000, "#ffe9c4", 90, 0.8, 0.8)
    cam((0.1, -7.3, 1.25), (0.1, 0, 1.38), 38, flou=((0, 1, 1), 7))


@plan_
def p13():  # il s'en va, le but explose
    affiche("lucarne", jusqua="# Le ballon, en vol", change=[("for x in (-2.55, 2.55):\n    cylindre(0.1, 3.3", "for x in ():\n    cylindre(0.1, 3.3"), ("tube([(-2.55, 4.2, 3.3)", "0 and tube([(-2.55, 4.2, 3.3)"), ("for i in range(18):", "for i in range(0):"), ("for z in range(1, 12):", "for z in range(0):")])
    figurine("nain", "blase", (-1.0, -3.2, 0), (0, 0, 12), 1.08, regard=(0.2, 0), jambes=(24, -24))
    B, q = matiere("#ffffff", 0.3), random.Random(5)
    tube([(-1.9, 1.6, 0), (-2.2, 1.6, 1.2), (-2.9, 1.7, 2.1)], 0.1, B, lisse=True)
    tube([(3.0, 1.4, 0), (3.4, 1.4, 1.1), (3.2, 1.4, 1.9)], 0.1, B, lisse=True)
    tube([(-0.6, 1.0, 3.2), (0.8, 0.8, 3.75), (2.1, 0.9, 3.3)], 0.1, B, lisse=True)
    for r, m, l in ((1.15, "#f2500c", 0.9), (0.85, "#ff9a14", 1.0), (0.55, "#ffe06a", 1.1)):
        for _ in range(12):
            a, d = q.uniform(0, 3.14), q.uniform(0.2, 1) * r
            sphere(r * q.uniform(0.32, 0.5), translucide(m, 1, l), (0.9 + math.cos(a) * d * 1.3, 0.35 + r * 1.3, 0.8 + math.sin(a) * d * 1.2))
    fumee((0.9, 3.0, 1.0), 2.3, "#4a4668", 22, 3, 0.05)
    fumee((-0.4, 2.8, 0.2), 1.5, "#6b6690", 14, 4, 0.05)
    for _ in range(70):
        a, d = q.uniform(0, 3.14), q.uniform(1.2, 3.4)
        boite([q.uniform(0.03, 0.16) for _ in range(3)], B if q.random() < 0.6 else matiere("#46c266"), (0.9 + math.cos(a) * d, q.uniform(-0.6, 1.6), 0.9 + math.sin(a) * d * 0.9), [q.uniform(0, 360) for _ in range(3)], bord=0.01)
    colis((2.7, -0.4, 2.35), (30, 40, 20), 0.6)
    traits([((0.9 + math.cos(a) * d, 1.0, 1 + math.sin(a) * d), (0.9 + math.cos(a) * (d + l), 0.4, 1 + math.sin(a) * (d + l))) for a, d, l in [(q.uniform(0, 3.14), q.uniform(1.6, 2.4), q.uniform(0.4, 1.4)) for _ in range(50)]], translucide("#fff0c0", 0.8, 2), 0.01)
    zone((-3, -7, 4), (-0.8, -3, 0.8), 380, "#ffe2c0", 2)
    zone((3.0, -0.6, 2.4), (-1, -3.2, 0.9), 420, "#ff8a3a", 1.2)
    ampoule((0.9, 0.0, 1.4), 170, "#ff8a3a", 0.6)
    projecteur((0, 4, 9), (0, 12, 3), 6000, "#ffe9c4", 90, 0.8, 0.8)
    cam((0.1, -6.8, 0.6), (0.15, 0, 1.3), 30, flou=((-1.0, -3.3, 0.9), 4), roulis=-3)


@plan_
def p14():  # le Parrain
    s = affiche("contrat")
    p = figurine("parrain", "fier", (0, 0.05, 0.02), (0, 0, 4), 1.12, regard=(0.35, 0), tete=(4, 0, -6))
    colis((1.05, -1.75, 0.86), (0, 0, 22), 0.72)
    zone((-2.2, -4.6, 3.6), (0, -0.4, 1.6), 160, "#ffd9a0", 1.4)
    cam((-0.25, -6.3, 1.72), (0.02, 0, 1.62), 44, flou=((0, -0.4, 1.8), 3))


@plan_
def p15():  # le Dealer et ses trois Minax
    scene("#101a3a", 0.5)
    degrade((0.4, "#3b2a6b"), (1, "#0a0f2a"), force=0.6)
    q = random.Random(7)
    for c in (-1, 1):  # deux murs de brique
        for r in range(17):
            for k in range(13):
                y = -3 + k * 0.92 + (r % 2) * 0.46
                boite((0.3, 0.88, 0.29), matiere(q.choice(["#7a3f49", "#6c3643", "#87485060"[:7], "#5c2f3f"]), 0.8, grain=0.3), (c * (2.55 + q.uniform(-0.03, 0.03)), y, 0.16 + r * 0.32), bord=0.03)
    boite((8, 0.3, 7), matiere("#33285a", 0.8), (0, 9, 3), bord=0)
    sol(matiere("#2b2a4a", 0.16, grain=0.4, vernis=0.5), 24)
    cylindre(0.38, 1.0, matiere("#5d6b86", 0.35, metal=0.7), (-1.85, 1.9, 0.5)); cylindre(0.42, 0.08, matiere("#76859f", 0.3, metal=0.7), (-1.85, 1.9, 1.02))
    colis((1.85, 2.2, 0), (0, 0, -20), 0.8, mot=False); colis((1.75, 2.1, 0.77), (0, 0, 12), 0.62, mot=False)
    # l'enseigne au néon
    texte("OUVERT", matiere("#ff4fa0", lueur=9), 0.55, 0.05, ou=(2.33, 1.0, 3.0), tourne=(90, 0, -90), bord=0.01)
    ampoule((1.7, 0.7, 2.9), 130, "#ff4fa0", 0.4)
    o = figurine("durag", "clin", (0, 0, 0), (0, 0, 6), 1.16, regard=(0.2, 0), tete=(4, 5, 0))
    # trois petits colis, trois faux Minax
    for x, z, t in ((-0.72, 0.62, 10), (0.0, 0.12, -6), (0.75, 0.62, -12)):
        colis((x, -0.78, z), (0, t * 0.6, t), 0.4)
    zone((-2.0, -4.5, 3.8), (0, 0, 1.2), 300, "#ffdfb0", 1.4)
    zone((0, 5.5, 4), (0, 0, 1.6), 700, "#6f7dff", 2)
    zone((2.2, -3, 1.4), (0, 0, 1.2), 90, "#ff6fb5", 1.4)
    cam((0.0, -5.0, 1.0), (0, 0, 1.24), 32, flou=((0, -0.4, 1.3), 3), roulis=-2)


def tableau(fait=None):
    """L'ardoise géante : ses cinq rangs, posée debout, centre en (0, 0, 2.6)."""
    RANGS = [("S", "#f2a200"), ("A", "#dd4a38"), ("B", "#45ad58"), ("C", "#3a8be0"), ("D", "#8f9f9b")]
    L, H = 9.0, 5.2
    bois, bois2 = matiere("#a8682f", 0.45, grain=0.3, vernis=0.2), matiere("#8a5324", 0.5, grain=0.3)
    boite((L, 0.22, H), matiere("#2b4742", 0.85, grain=0.15), (0, 0.05, 0), bord=0.02)
    for z in (-H / 2, H / 2):
        boite((L + 0.5, 0.46, 0.28), bois, (0, 0, z), bord=0.07)
    for x in (-L / 2, L / 2):
        boite((0.28, 0.46, H + 0.2), bois2, (x, 0, 0), bord=0.07)
    for i, (l, c) in enumerate(RANGS):
        z = H / 2 - 0.62 - i * 0.99
        a, b = (0x2B, 0x47, 0x42), [int(c[k : k + 2], 16) for k in (1, 3, 5)]
        boite((L - 1.75, 0.06, 0.9), matiere(tuple((0.6 * p + 0.4 * q) / 255 for p, q in zip(a, b)), 0.8), (0.6, -0.08, z), bord=0.02)
        boite((0.95, 0.24, 0.9), matiere(c, 0.75), (-L / 2 + 0.75, -0.1, z), bord=0.09)
        texte(l, matiere("#26302f", 0.5), 1.35, 0.08, ou=(-L / 2 + 0.75, -0.24, z))


TETES = [("parrain", "fier", 0, -2.6), ("nain", "victoire", 0, -1.5), ("chat", "content", 0, -0.4), ("durag", "rire", 1, -2.6), ("fee", "sourire", 1, -1.5), ("gorille", "defi", 1, -0.4), ("coureur", "pensif", 2, -2.6), ("randonneur", "gene", 2, -1.5)]


def salle():
    scene("#c4dcdc", 0.45)
    boite((40, 0.2, 14), matiere("#cfe3da", 0.8), (0, 2.4, 5), bord=0)
    boite((40, 0.16, 0.6), matiere("#f3efe2", 0.5), (0, 2.25, 0.2), bord=0.03)
    for i in range(-22, 23):
        boite((0.66, 16, 0.1), matiere("#dda25d" if i % 2 else "#d1954f", 0.35, vernis=0.2, grain=0.1), (i * 0.68, -5, -0.05), bord=0.012)
    soleil((1.0, 1.25, -0.75), 3.0, "#ffe2ab", 1)
    zone((-4, -9, 6), (0, 0, 2.5), 900, "#fff6e6", 4)
    zone((6, -7, 4), (1, 0, 2), 380, "#cfe4ff", 3)


@plan_
def p16():  # l'Ours atterrit dans le rang D
    salle()

    def t():
        tableau()
        for id, e, i, x in TETES:
            z = 5.2 / 2 - 0.62 - i * 0.99
            cylindre(0.43, 0.08, matiere("#f5f1e4", 0.4), (x, -0.14, z), (90, 0, 0), bord=0.02)
            tete(id, e, (x, -0.36, z - 0.4), (0, 0, 0), (0.8, 0.5, 0.8) if id != "nain" else (0.9, 0.55, 0.9), regard=(0.3, -0.5))
    groupe(t, (0, 0, 2.95))
    z = 2.95 + 2.6 - 0.62 - 4 * 0.99
    # le trou qu'il a fait, et lui dedans
    pts = [((0.95 if k % 2 else 0.62) * math.cos(k * math.pi / 9) * 1.15, (0.95 if k % 2 else 0.62) * math.sin(k * math.pi / 9)) for k in range(18)]
    forme(pts, 0.05, matiere("#14211f", 0.9), (1.55, -0.13, z + 0.35), bord=0.01)
    figurine("ours", "boude", (1.55, -0.75, z - 0.42), (6, 0, -14), 0.92, regard=(-0.7, 0.6), tete=(-10, 0, 0), jambes=(20, -14))
    q = random.Random(4)
    for _ in range(60):
        a, d = q.uniform(0, 6.28), q.uniform(0.7, 1.9)
        boite([q.uniform(0.03, 0.13) for _ in range(3)], matiere("#2b4742" if q.random() < 0.6 else "#a8682f"), (1.55 + math.cos(a) * d * 1.2, q.uniform(-1.6, -0.4), max(0.05, z + 0.3 + math.sin(a) * d * 0.8)), [q.uniform(0, 360) for _ in range(3)], bord=0.01)
    fumee((1.55, -0.6, 0.05), 0.9, "#efe9da", 14, 5, 0.1, 0.6)
    cam((-0.7, -9.8, 1.9), (-0.15, 0, 3.0), 28, flou=((1, -0.7, 1.5), 8))


@plan_
def p17():  # il retourne le tableau
    salle()

    def t():
        tableau()
        for id, e, i, x in TETES:
            z = 5.2 / 2 - 0.62 - i * 0.99
            cylindre(0.43, 0.08, matiere("#f5f1e4", 0.4), (x, -0.14, z), (90, 0, 0), bord=0.02)
            tete(id, "choque" if i else "colere", (x, -0.36, z - 0.4), (0, 0, 0), (0.8, 0.5, 0.8) if id != "nain" else (0.9, 0.55, 0.9))
    groupe(t, (0, 0, 2.95), (0, 180, 0))
    z = 2.95 + 2.6 + 0.12
    figurine("ours", "fier", (-0.9, -0.3, z), (0, 0, 8), 1.0, regard=(0, -0.1), tete=(4, 0, 0))
    fumee((-4.4, -0.8, 0), 0.9, "#efe9da", 12, 1, 0.1, 0.6); fumee((4.4, -0.8, 0), 0.9, "#efe9da", 12, 2, 0.1, 0.6); fumee((0.5, -1.0, 0), 0.7, "#efe9da", 12, 3, 0.1, 0.6)
    colis((3.0, -0.2, z), (0, 0, -14), 0.8)
    cam((0.2, -11.8, 1.3), (0, 0, 4.3), 29, roulis=-3)


if __name__ == "__main__":
    lancer()
