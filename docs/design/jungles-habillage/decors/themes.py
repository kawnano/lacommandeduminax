"""Un décor par thème, derrière la figurine qui anime les questions : un fond calme d'un seul ton, l'estrade de l'affiche, deux ou trois gros objets.
python themes.py <dossier> <largeur> <passes> <thème> [<thème> ...]      thème : 0 à 8, dans l'ordre de la piste
L'image est carrée. Les pieds de la figurine sont à 50 % en largeur et PIEDS en hauteur (voir plus bas)."""
import sys
from base import *

NOMS = ["annee", "musique", "series", "anime", "cinema", "jeux", "culture", "top", "demain"]
#        fond       estrade
TONS = [("#c98a1b", "#8c3b12"), ("#5a35a8", "#33166e"), ("#127a7c", "#0c4a50"), ("#c2487f", "#7d1f4e"), ("#7a2850", "#3f1230"),
        ("#2450c8", "#142c80"), ("#2f8a4c", "#17522e"), ("#5a3a1c", "#33200e"), ("#232c78", "#121742")]
Z = .34  # le dessus de l'estrade


def bout(points, r, m):  # un tube droit, bouts ronds
    tube(points, r, m, 0)
    for p in (points[0], points[-1]):
        boule(r, m, p, fin=16)


def annee():
    """La fête : un gâteau, des ballons, un cadeau."""
    creme, rose, choc = mat("#fff3df", .35, vernis=.3), mat("#ef6f8f", .3, vernis=.5), mat("#7b3f22", .35, vernis=.4)
    x, y = -1.75, .55
    cylindre(.95, .1, mat("#f6f1e4", .2, vernis=1.), (x, y, 0), arrondi=.04)
    for r, h, z, m in ((.8, .62, .1, choc), (.55, .5, .72, creme)):
        cylindre(r, h, m, (x, y, z), arrondi=.06)
        c = rose if m is choc else mat("#f7c33a", .3, vernis=.5)
        cylindre(r + .02, .12, c, (x, y, z + h - .08), arrondi=.05)
        for i in range(12):
            a = 2 * math.pi * i / 12
            L = .14 + .12 * ((i * 7) % 3) / 2
            bout([(x + (r + .01) * math.cos(a), y + (r + .01) * math.sin(a), z + h - .03), (x + (r + .01) * math.cos(a), y + (r + .01) * math.sin(a), z + h - L)], .07 if r > .6 else .055, c)
    for i, c in enumerate(["#3fa7d6", "#e8402c", "#59b36a"]):
        a = 2 * math.pi * i / 3 + .5
        px, py = x + .27 * math.cos(a), y + .27 * math.sin(a)
        cylindre(.045, .34, mat(c, .3), (px, py, 1.24), arrondi=.01)
        boule(.06, mat("#ffd06a", .3, lueur=9), (px, py, 1.66), (1, 1, 1.6), fin=16)
    for bx, by, bz, r, c in ((1.55, 1.1, 2.55, .5, "#e8402c"), (2.25, .9, 1.95, .46, "#3f8fe0"), (1.95, 1.5, 3.2, .42, "#fff0c9"), (-1.25, 1.8, 3.05, .4, "#ef6f8f")):
        m = mat(c, .16, vernis=1.)
        boule(r, m, (bx, by, bz), (1, 1, 1.18))
        cylindre(.09, .1, m, (bx, by, bz - r * 1.27), r2=.02, arrondi=0)
        tube([(bx, by, bz - r * 1.25), (bx + .1, by, bz - r * 2.2), ((bx + 1.8) / 2 if bx > 0 else bx - .1, by, .9), (1.8 if bx > 0 else bx, 1, .3)], .014, mat("#fff6e4", .5))
    boite(.8, .8, .62, mat("#3fa58b", .35, vernis=.4), (1.85, .55, 0), (0, 0, .3), .06)
    boite(.88, .88, .16, mat("#4dbb9f", .35, vernis=.4), (1.85, .55, .6), (0, 0, .3), .05)
    for t in (.3, .3 + math.pi / 2):
        boite(.17, .9, .79, mat("#fff0c9", .3), (1.85, .55, 0), (0, 0, t), .02)
    for s in (-1, 1):
        anneau(.15, .055, mat("#fff0c9", .3), (1.85 + s * .15, .55, .88), (1.2, 0, s * .5))


def musique():
    """La scène : deux enceintes, un micro sur pied, un vinyle doré."""
    noir, gris = mat("#241a3a", .45, vernis=.3), mat("#8d83a8", .4)
    for x, t, h in ((-1.95, .28, 2.3), (2.0, -.28, 1.75)):
        y = .9
        boite(1.25, .9, h, noir, (x, y, 0), (0, 0, t), .1)
        n = 2 if h > 2 else 1
        for i in range(n + 1):
            r = .42 if i < n else .2
            z = .55 + i * .92 if i < n else h - .3
            dx, dy = .47 * math.sin(t), -.47 * math.cos(t)
            px, py = x + dx, y + dy
            anneau(r, .06, dore() if i < n else gris, (px, py, z), (math.pi / 2, 0, t))
            boule(r * .95, mat("#ff8d3a" if i < n else "#f6d14a", .35, vernis=.4), (px, py + .05, z), (1, .3, 1), (0, 0, t))
            boule(r * .4, noir, (px - .0, py - .08, z), (1, .6, 1), (0, 0, t))
    tourner([(0, 0), (1.05, 0), (1.05, .05), (0, .05)], mat("#181226", .22, vernis=1.), (.95, 1.95, 2.75), (math.pi / 2 - .1, 0, -.12), 96)
    for r in (.55, .7, .85, .97):
        anneau(r, .012, mat("#4c3f70", .3), (.95, 1.89, 2.75), (math.pi / 2 - .1, 0, -.12))
    cylindre(.36, .05, dore(), (.95, 1.9, 2.75), (math.pi / 2 - .1, 0, -.12))
    x, y = -1.0, .15
    cylindre(.32, .07, noir, (x, y, Z), arrondi=.03)
    bout([(x, y, Z), (x, y, 1.75)], .035, mat("#cfd3e0", .2, metal=1.))
    bout([(x, y - .1, 1.72), (x + .1, y - .3, 1.95)], .07, noir)
    boule(.17, mat("#d9dce6", .3, metal=.9), (x + .15, y - .38, 2.06))
    n = mat("#ffd23f", .25, lueur=1.2, vernis=.4)
    for x, z, k in ((-.95, 3.3, 1.), (2.1, 3.3, .75)):
        boule(.2 * k, n, (x - .22 * k, 1.4, z), (1.2, .7, .9), (0, .4, 0)); boule(.2 * k, n, (x + .42 * k, 1.4, z + .1 * k), (1.2, .7, .9), (0, .4, 0))
        bout([(x - .04 * k, 1.4, z), (x - .04 * k, 1.4, z + .75 * k)], .05 * k, n); bout([(x + .6 * k, 1.4, z + .1 * k), (x + .6 * k, 1.4, z + .87 * k)], .05 * k, n)
        bout([(x - .04 * k, 1.4, z + .75 * k), (x + .6 * k, 1.4, z + .87 * k)], .09 * k, n)


def series():
    """Le salon : une grosse télé, un canapé, un lampadaire."""
    bois, c = mat("#c9713a", .4, vernis=.4), mat("#f08a3c", .75, velours=.4)
    x, y = -1.75, 1.0
    boite(2.0, .9, 1.55, bois, (x, y, .75), (0, 0, .22), .2)
    boite(1.42, .12, 1.12, mat("#23303a", .3, vernis=.6), (x - .02, y - .42, .97), (0, 0, .22), .18)
    boite(1.22, .1, .94, mat("#9df0e2", .2, lueur=1.1, vernis=1.), (x - .01, y - .47, 1.06), (0, 0, .22), .16)
    plaque([(-.17, -.24), (-.17, .24), (.27, 0)], .05, mat("#fffaf0", .3, lueur=.8), (x + .03, y - .56, 1.53), (0, 0, .22), .02)
    for i in range(2):
        cylindre(.09, .07, dore(), (x + .85, y - .27, 1.75 - i * .33), (math.pi / 2, 0, .22), arrondi=.02)
    for s in (-1, 1):
        bout([(x + s * .12, y, 2.28), (x + s * .62, y, 3.0)], .03, mat("#e6e9ee", .2, metal=1.)); boule(.08, mat("#e8402c", .2, vernis=1.), (x + s * .62, y, 3.0), fin=16)
        for d in (-.3, .3):
            bout([(x + s * .75, y + d, .78), (x + s * .85, y + d, .04)], .06, mat("#7a3f1f", .4))
    x, y, t = 2.0, 1.0, -.25
    boite(1.9, 1.0, .5, c, (x, y, .15), (0, 0, t), .18); boite(1.9, .4, 1.15, c, (x + .1, y + .45, .35), (0, 0, t), .19)
    for s in (-1, 1):
        boite(.38, 1.05, .8, c, (x + s * .9 * math.cos(t), y + s * .9 * math.sin(t), .12), (0, 0, t), .18)
    boite(.62, .2, .55, mat("#ffe2a0", .7, velours=.4), (x - .3, y - .05, .62), (-.25, .2, t), .12)
    x, y = 1.7, 1.9
    bout([(x, y, .05), (x, y, 2.9)], .05, dore())
    cylindre(.62, .62, mat("#ffe6ae", .6, lueur=2.2), (x, y, 2.75), r2=.36, arrondi=.02)


def anime():
    """Le Japon des mangas : un torii, un cerisier, une pile de tomes."""
    r, n = mat("#e23b2a", .35, vernis=.5), mat("#3a1626", .4)
    for s in (-1, 1):
        cylindre(.15, 2.75, r, (s * 1.45, 1.9, 0), arrondi=.03); cylindre(.21, .3, n, (s * 1.45, 1.9, 0), arrondi=.04)
    boite(3.5, .2, .2, r, (0, 1.9, 2.12), arrondi=.04)
    pts = [(-2.15, 3.02), (-1.2, 2.85), (0, 2.8), (1.2, 2.85), (2.15, 3.02), (2.25, 3.32), (1.2, 3.12), (0, 3.07), (-1.2, 3.12), (-2.25, 3.32)]
    plaque(pts, .42, r, (0, 1.9, -.1), arrondi=.05); plaque([(x * 1.03, z + (.3 if i < 5 else .16)) for i, (x, z) in enumerate(pts)], .52, n, (0, 1.9, -.12), arrondi=.04)
    boite(.42, .1, .55, mat("#f7c33a", .35), (0, 1.8, 2.3), arrondi=.04)
    t = mat("#6b3a2a", .55)
    tube([(2.25, 1.0, 0), (2.2, 1.0, .6), (2.4, 1.05, 1.2), (2.25, 1.0, 1.9)], .13, t); tube([(2.35, 1.0, 1.1), (1.95, .9, 1.6), (1.8, .9, 1.95)], .08, t)
    rnd = random.Random(4)
    for x, y, z, k in ((2.3, 1, 2.35, .62), (1.8, .85, 2.15, .45), (2.75, 1, 2.05, .5), (2.05, 1.2, 2.75, .45), (2.7, 1.1, 2.7, .42)):
        boule(k, mat("#ffb7d0", .6), (x, y, z), fin=24)
        for _ in range(9):
            a, b = rnd.uniform(0, 6.28), rnd.uniform(-.6, 1.2)
            boule(k * .42, mat(["#ffc9dc", "#ff9fc0", "#ffe0ea"][rnd.randrange(3)], .6), (x + k * .8 * math.cos(a) * math.cos(b), y + k * .8 * math.sin(a) * math.cos(b), z + k * .8 * math.sin(b)), fin=16)
    z = 0
    for i, (c, a) in enumerate((("#2f6fd6", .1), ("#f7c33a", -.12), ("#3fa58b", .2), ("#e23b2a", -.05), ("#7d5be0", .14))):
        boite(1.05, .78, .25, mat(c, .35, vernis=.4), (-1.95, .45, z), (0, 0, a), .035)
        boite(.98, .74, .18, mat("#fff6e6", .7), (-1.91, .42, z + .035), (0, 0, a), .01)
        z += .26
    for i in range(22):
        boule(.05, mat("#ffc9dc", .5), (rnd.uniform(-2.6, 2.6), rnd.uniform(-.6, 1.2), rnd.uniform(.3, 3.4)), (1.4, .4, .9), (rnd.random() * 3, rnd.random() * 3, 0), 12)


def cinema():
    """Le plateau : un clap, un projecteur, un seau de pop-corn."""
    n, b = mat("#1d1820", .35, vernis=.5), mat("#fff6e4", .35, vernis=.3)
    x, y, t = -1.75, .95, .2
    boite(1.9, .14, 1.25, n, (x, y, .05), (-.08, 0, t), .05)
    for z in (.5, .82):
        boite(1.7, .02, .03, b, (x, y - .11 + z * .06, z), (-.08, 0, t), 0)
    for dz, rot in ((1.34, 0), (1.62, -.3)):
        o = boite(1.9, .16, .26, n, (x - (.0 if not rot else .04), y + .1, dz + (0 if not rot else .22)), (0, rot, t), .04)
        for i in range(4):
            p = plaque([(-.14, -.13), (.06, -.13), (.16, .13), (-.04, .13)], .02, b, arrondi=.004)
            p.parent = o
            p.location = (-.72 + i * .48, -.09, .13)
    # le projecteur
    x, y = 1.85, 1.2
    m, g = mat("#5a6478", .35, metal=.3, vernis=.4), dore()
    for a in (0, 2.1, 4.2):
        bout([(x, y, 1.35), (x + .6 * math.cos(a + .5), y + .6 * math.sin(a + .5), .05)], .05, n)
    boite(1.15, .6, .75, m, (x, y, 1.35), (0, 0, .5), .1)
    lx, ly = x - .62 * math.cos(.5), y - .62 * math.sin(.5)
    cylindre(.22, .3, n, (lx + .05, ly, 1.7), (0, -math.pi / 2, .5), arrondi=.04); boule(.19, mat("#fff0b8", .2, lueur=7), (lx - .22, ly - .12, 1.7), (.5, 1, 1), (0, 0, .5))
    for dx, z, r in ((-.32, 2.5, .46), (.48, 2.62, .54)):
        px, py = x + dx * math.cos(.5), y + dx * math.sin(.5)
        cylindre(r, .16, g, (px, py + .08, z), (math.pi / 2, 0, .5), arrondi=.04)
        for i in range(5):
            a = 2 * math.pi * i / 5
            cylindre(r * .2, .03, n, (px + .58 * r * math.cos(a) * math.cos(.5) + .05, py - .09 + .58 * r * math.cos(a) * math.sin(.5), z + .58 * r * math.sin(a)), (math.pi / 2, 0, .5), arrondi=0)
    # le pop-corn
    x, y = 1.35, -.35
    for i in range(16):
        a0, a1 = 2 * math.pi * i / 16, 2 * math.pi * (i + 1) / 16
        me = bpy.data.meshes.new("p"); q = [(r * math.cos(a), r * math.sin(a), z) for a, r, z in ((a0, .3, 0), (a1, .3, 0), (a1, .43, .72), (a0, .43, .72))]
        me.from_pydata(q, [], [(0, 1, 2, 3)]); o = bpy.data.objects.new("p", me); bpy.context.scene.collection.objects.link(o)
        poser(o, mat("#e23b2a", .4, vernis=.3) if i % 2 else b, (x, y, Z), lisse=False)
    rnd = random.Random(2)
    for i in range(46):
        a, r = rnd.uniform(0, 6.28), .4 * math.sqrt(rnd.random())
        boule(rnd.uniform(.07, .11), mat(["#fff2c4", "#ffe08a", "#fffaf0"][i % 3], .6), (x + r * math.cos(a), y + r * math.sin(a), Z + .72 + .16 * (1 - r / .4) + rnd.uniform(0, .06)), fin=12)


def jeux():
    """La salle d'arcade : une borne, une manette géante, des pièces."""
    x, y, t = -1.85, 1.15, .28
    c = mat("#e23b2a", .35, vernis=.4)
    prof = [(-.55, 0), (.55, 0), (.55, 2.95), (-.45, 2.95), (-.62, 2.5), (-.3, 2.4), (-.18, 1.55), (-.72, 1.32), (-.62, 1.0)]
    v = bpy.data.objects.new("borne", None); bpy.context.scene.collection.objects.link(v)
    for s in (-1, 1):
        o = plaque(prof, .12, mat("#f7c33a", .35, vernis=.4), (s * .62, 0, 0), (0, 0, math.pi / 2), .03); o.parent = v
    for o in (boite(1.15, .95, 1.1, c, (0, .05, 0), arrondi=.03), boite(1.15, .6, 1.8, c, (0, .22, 1.1), arrondi=.03), boite(1.12, .5, .1, mat("#1b2350", .3, vernis=.4), (0, -.42, 1.3), (.42, 0, 0), .03),
              boite(1.0, .06, .82, mat("#6ff0ff", .2, lueur=1.3, vernis=1.), (0, -.2, 1.62), (-.14, 0, 0), .05), boite(1.12, .3, .42, mat("#fff0b8", .3, lueur=1.3), (0, -.38, 2.5), arrondi=.05),
              cylindre(.03, .2, mat("#dfe5ea", .2, metal=1.), (-.3, -.45, 1.36)), boule(.09, mat("#ffd23f", .2, vernis=1.), (-.3, -.47, 1.6)), boule(.07, mat("#59d67a", .2, vernis=1.), (.12, -.48, 1.41), (1, 1, .6)), boule(.07, mat("#ffd23f", .2, vernis=1.), (.34, -.45, 1.43), (1, 1, .6))):
        o.parent = v
    p = ["..#...#..", "...#.#...", "..#####..", ".##.#.##.", "#########", "#.#####.#", "#.#...#.#", "...#.#..."]
    for j, l in enumerate(p):
        for i, q in enumerate(l):
            if q == "#":
                o = boite(.075, .03, .075, mat("#1c3fae", .4), ((i - 4) * .08, -.265 + (3.5 - j) * .0113, 1.99 + (3.5 - j) * .08), arrondi=0); o.parent = v
    v.location, v.rotation_euler = (x, y, 0), (0, 0, t)
    # la manette, debout contre des cubes
    x, y, z = 1.85, .75, 1.2
    m = mat("#f4f1ea", .3, vernis=.6)
    v = bpy.data.objects.new("manette", None); bpy.context.scene.collection.objects.link(v)
    L = [plaque(lisser([(-1.0, .1), (-.75, .42), (0, .36), (.75, .42), (1.0, .1), (1.02, -.45), (.75, -.6), (.42, -.2), (-.42, -.2), (-.75, -.6), (-1.02, -.45), (-1.0, .1)], 6)[:-1], .42, m, arrondi=.13),
         boite(.42, .06, .14, mat("#3a3f55", .4), (-.55, -.24, .03), arrondi=.03), boite(.14, .06, .42, mat("#3a3f55", .4), (-.55, -.24, -.11), arrondi=.03)]
    for i, k in enumerate(("#e23b2a", "#f7c33a", "#2fae5e", "#2f7be0")):
        a = i * math.pi / 2
        L.append(boule(.1, mat(k, .2, vernis=1.), (.55 + .18 * math.cos(a), -.24, .1 + .18 * math.sin(a)), (1, .6, 1)))
    for s in (-1, 1):
        L.append(cylindre(.15, .12, mat("#3a3f55", .4), (s * .24, -.2, -.12), (math.pi / 2, 0, 0), arrondi=.05))
    for o in L: o.parent = v
    v.location, v.rotation_euler = (x, y, z + .28), (-.12, .16, -.22)
    boite(.75, .75, .75, mat("#f7a93a", .35, vernis=.4), (1.5, 1.0, 0), (0, 0, .1), .08); boite(.75, .75, .75, mat("#59b36a", .35, vernis=.4), (2.3, 1.05, 0), (0, 0, -.15), .08)
    for x, z, a in ((1.0, 3.05, .5), (1.75, 3.3, -.3), (2.45, 3.0, .7)):
        cylindre(.25, .08, dore(), (x, 1.2, z), (math.pi / 2, 0, a), arrondi=.03); anneau(.17, .02, dore(), (x + .045 * math.sin(a), 1.12, z), (math.pi / 2, 0, a))


def culture():
    """Internet et le reste : un téléphone géant, une pile de livres, des bulles."""
    x, y, t = -1.75, 1.05, .22
    boite(1.35, .18, 2.7, mat("#20242c", .3, vernis=.6), (x, y, .03), (-.06, 0, t), .16)
    boite(1.17, .06, 2.4, mat("#d9f5ff", .25, lueur=.55, vernis=1.), (x + .02, y - .08, .18), (-.06, 0, t), .1)
    boite(.95, .06, .72, mat("#e23b2a", .3, vernis=.5), (x + .02, y - .1, 1.6), (-.06, 0, t), .1)
    plaque([(-.14, -.17), (-.14, .17), (.2, 0)], .05, mat("#ffffff", .3), (x + .05, y - .2, 1.96), (0, 0, t), .015)
    for i, (l, c) in enumerate(((.95, "#8fcfe6"), (.7, "#8fcfe6"), (.95, "#f7c33a"), (.55, "#8fcfe6"))):
        boite(l, .05, .15, mat(c, .4), (x - (.95 - l) / 2 + .02, y - .13, 1.25 - i * .25), (-.06, 0, t), .06)
    z = 0
    for c, a, l in (("#2f6fd6", .1, 1.5), ("#e8a33c", -.14, 1.35), ("#d9483b", .06, 1.4), ("#f4ead2", -.05, 1.2)):
        boite(l, 1.0, .1, mat(c, .4, vernis=.3), (1.85, .85, z), (0, 0, a), .03); boite(l, 1.0, .1, mat(c, .4, vernis=.3), (1.85, .85, z + .29), (0, 0, a), .03)
        boite(l - .1, .94, .24, mat("#fff6e6", .7), (1.88, .85, z + .07), (0, 0, a), .01)
        z += .39
    tourner([(0, 0), (.3, 0), (.38, .55), (.34, .55), (.28, .06), (0, .06)], mat("#fff6e4", .25, vernis=.8), (1.9, .8, z)); anneau(.18, .05, mat("#fff6e4", .25, vernis=.8), (2.32, .8, z + .3), (math.pi / 2, 0, 0)); cylindre(.32, .02, mat("#5a2f18", .3), (1.9, .8, z + .47), arrondi=0)
    for x, z, k, c, s in ((1.35, 2.95, .62, "#fff6e4", -1), (2.35, 3.2, .42, "#f7c33a", 1), (-.75, 3.15, .36, "#8fe0b0", 1)):
        m = mat(c, .3, vernis=.5)
        boule(k, m, (x, 1.5, z), (1.25, .4, .85)); cylindre(k * .3, k * .6, m, (x + s * k * .5, 1.5, z - k * .55), (math.pi - s * .5, 0, 0) if False else (0, math.pi + s * .5, 0), r2=.01, arrondi=0)
        for i in (-1, 0, 1):
            boule(k * .14, mat("#2f8a4c", .3), (x + i * k * .45, 1.5 - k * .4, z), fin=16)


def top():
    """Le palmarès : trois marches d'or, une coupe, une couronne de lauriers."""
    g = dore()
    from affiche import trophee
    for x, h, n in ((-1.75, 1.15, "2"), (1.8, .8, "3")):
        boite(1.45, 1.15, h, mat("#f3e3bd", .35, vernis=.4), (x, 1.1, 0), arrondi=.06); boite(1.55, 1.25, .1, g, (x, 1.1, h), arrondi=.03)
        lettres(n, g, .62, .1, (x, .5, h * .5 - .2), police="bungee")
    trophee((-1.75, 1.05, 1.42), 1.25)
    c = mat("#dfe5ea", .13, metal=1.)
    tourner([(1.0, 0), (1.03, .03), (.97, .08)] + [(.97 * math.cos(a), .08 + .86 * math.sin(a)) for a in [i * math.pi / 40 for i in range(1, 21)]], c, (1.8, 1.05, .92), ech=.68); boule(.09, mat("#d2281a", .2, vernis=1.), (1.8, 1.05, 1.64))
    for i in range(26):
        a = math.pi / 2 + .32 + (2 * math.pi - .64) * i / 25
        x, z = 1.95 * math.cos(a), 2.0 + 1.62 * math.sin(a)
        for s in (-1, 1):
            f = boule(.24, g, (x + s * .12 * math.cos(a), 2.3, z + s * .12 * math.sin(a)), (.42, .16, 1.), (0, -a + s * .55 + (math.pi if a > math.pi * 1.5 else 0), 0), 16)
    plaque(etoile(.36), .14, mat("#ffd23f", .25, lueur=.6, vernis=.5), (0, 2.2, 3.62), arrondi=.04)


def demain():
    """2027 : une boule de cristal, une fusée, une lune et des étoiles."""
    x, y = -1.8, .85
    tourner([(0, 0), (.62, 0), (.66, .08), (.5, .2), (.42, .42), (.56, .58), (.5, .62), (0, .5)], dore(), (x, y, 0))
    boule(.74, mat("#b48cff", .08, vernis=1., lueur=.35), (x, y, 1.18), fin=64)
    plaque(etoile(.3), .1, mat("#fff0b8", .3, lueur=3), (x, y - .74, 1.2), arrondi=.03)
    x, y = 1.9, 1.1
    r, b = mat("#e8402c", .25, vernis=.8), mat("#f6f3ec", .25, vernis=.8)
    tourner([(0, .5), (.4, .5), (.52, .9), (.56, 1.4), (.48, 1.95), (.36, 2.3)], b, (x, y, 0)); tourner([(.37, 2.28), (.25, 2.55), (.1, 2.78), (0, 2.85)], r, (x, y, 0))
    cylindre(.3, .22, mat("#5a6478", .3, metal=.7), (x, y, .32), r2=.38)
    anneau(.23, .06, dore(), (x - .05, y - .5, 1.6), (math.pi / 2, 0, 0)); boule(.22, mat("#7fd8ff", .1, vernis=1., lueur=.5), (x - .05, y - .44, 1.6), (1, .5, 1))
    for a in (.0, 2.09, 4.19):
        a -= math.pi / 2 - .5
        plaque([(.4, .4), (.95, .1), (1.0, .55), (.5, 1.2)], .1, r, (x, y, 0), (0, 0, a), .03)
    for k, c in ((.3, "#ffb03a"), (.18, "#fff0b8")):
        boule(k, mat(c, .4, lueur=3), (x, y, .18), (1, 1, .8), fin=16)
    pts = [(.62 * math.cos(a), .62 * math.sin(a)) for a in [math.radians(50 + i * 260 / 30) for i in range(31)]] + [(.27 + .5 * math.cos(a), .06 + .5 * math.sin(a)) for a in [math.radians(292 - i * 224 / 30) for i in range(31)]]
    plaque(pts, .2, mat("#ffe08a", .3, lueur=.7, vernis=.4), (-.95, 1.9, 3.15), (0, .3, 0), .05)
    for x, z, k in ((.9, 3.4, .2), (-2.2, 2.75, .15), (2.6, 3.1, .15), (1.05, 2.5, .1), (-1.6, 3.65, .1)):
        plaque(etoile(k), .06, mat("#ffe9a8", .3, lueur=1.6), (x, 2, z), (0, x, 0), .015)


def decor(n, l, p, sortie):
    vider()
    fond, est = TONS[n]
    ciel("#ffffff", .42)
    # Un fond qui remonte en courbe, sans ligne d'horizon
    c = mat(fond, .9)
    prof = [(-9, 0), (3.2, 0)] + [(3.2 + 2.4 * math.sin(a), 2.4 - 2.4 * math.cos(a)) for a in [i * math.pi / 40 for i in range(1, 21)]] + [(5.6, 14)]
    me = bpy.data.meshes.new("fond"); me.from_pydata([(s * 16, y, z) for y, z in prof for s in (-1, 1)], [], [(2 * i, 2 * i + 1, 2 * i + 3, 2 * i + 2) for i in range(len(prof) - 1)])
    o = bpy.data.objects.new("fond", me); bpy.context.scene.collection.objects.link(o); poser(o, c)
    # L'estrade de l'affiche
    cylindre(1.5, Z, mat(est, .4, vernis=.4), (0, 0, 0), arrondi=.05, cotes=96); anneau(1.5, .045, dore(), (0, 0, Z - .03))
    for i in range(22):
        a = 2 * math.pi * i / 22
        if math.sin(a) < .3:
            ampoule((1.51 * math.cos(a), 1.51 * math.sin(a), Z * .45), .055, 14)
    globals()[NOMS[n]]()
    lumiere("AREA", (-4, -6, 6.5), (0, .5, 1.2), 620, 3, "#fff6ea")
    lumiere("AREA", (5, -5, 3), (0, .5, 1.2), 190, 3, "#ffe3d2")
    lumiere("SPOT", (0, -3, 8), (0, .6, .6), 500, .6, "#fff3d6", .75)
    camera((0, -13.5, 2.75), (0, 0, 1.75), 72)
    rendre(sortie, l, l, p)


if __name__ == "__main__":
    ou, l, p = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
    for n in map(int, sys.argv[4:]):
        decor(n, l, p, f"{ou}/{n}-{NOMS[n]}.png")
