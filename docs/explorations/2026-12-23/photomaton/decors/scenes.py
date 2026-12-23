"""Les scènes du photomaton. Chaque fonction pose ses objets avec l'atelier des affiches (studio.py) et rend ses réglages :
vue de départ, limites de la caméra, place des figurines (repère du site : x à droite, y en haut, z vers l'appareil photo)."""
import os
import math, random
import bpy
import numpy as np
import studio
from studio import *
from mathutils import Euler, Matrix, Vector

SCENES = {}


def decor(f):
    SCENES[f.__name__] = f
    return f


def reglages(cible=(0, 1.35, 0), distance=8.5, azimut=0, hauteur=6, focale=50, az=(-30, 30), ht=(-2, 24), dist=(3.2, 11), x=(-2.6, 2.6), z=(-1.1, 1.3), **k):
    return dict(vue=dict(cible=list(cible), distance=distance, azimut=azimut, hauteur=hauteur, focale=focale), limites=dict(azimut=list(az), hauteur=list(ht), distance=list(dist)), zone=dict(x=list(x), z=list(z), y=k.pop("y", 0)), **k)


def affiche(nom, change=(), jusqua=None):
    """Joue la scène d'une affiche validée ; `change` : des textes remplacés, `jusqua` : on s'arrête avant cette ligne."""
    src = open(os.path.join(studio.ICI, nom + ".py"), encoding="utf8").read()
    if jusqua:
        if jusqua not in src:
            raise SystemExit(f"{nom}.py a changé : « {jusqua} » introuvable")
        src = src[: src.index(jusqua)]
    for a, b in change:
        if a not in src:
            raise SystemExit(f"{nom}.py a changé : « {a} » introuvable")
        src = src.replace(a, b)
    n = {"__name__": "affiche", "__file__": os.path.join(studio.ICI, nom + ".py")}
    exec(compile(src, nom, "exec"), n)
    return n


def derriere(couleur, lueur=0.6, y=-15, z=3, h=8, l=26):
    """Le mur clair qu'on ne voit jamais, dans le dos de l'appareil photo : c'est lui que les métaux reflètent."""
    boite((l, 0.2, h), matiere(couleur, 0.8, lueur=lueur), (0, y, z), bord=0)


def degrade(nom, peintre, PEINDRE):
    """Une matière dont la couleur et la lueur se calculent point par point."""
    m = bpy.data.materials.new(nom)
    m.use_nodes = True
    PEINDRE[m.name] = peintre
    return m


def nappe(grille, m, lisse=True):
    """Une surface tirée d'une grille de points."""
    nv, nu = len(grille), len(grille[0])
    me = bpy.data.meshes.new("nappe")
    me.from_pydata([p for l in grille for p in l], [], [(j * nu + i, j * nu + i + 1, (j + 1) * nu + i + 1, (j + 1) * nu + i) for j in range(nv - 1) for i in range(nu - 1)])
    return studio._maille(me, m, (0, 0, 0), (0, 0, 0), 1.0, lisse)


def carreaux(nx, ny, pas, couleurs, joint="#5b5048", rug=0.3, ou=(0, 0), bord=0.012):
    """Un sol de grands carreaux : `nx`, `ny` = (premier, dernier) ; `couleurs(i, j)`."""
    lots = {}
    for i in range(*nx):
        for j in range(*ny):
            lots.setdefault(couleurs(i, j), []).append((ou[0] + i * pas, ou[1] + j * pas))
    for c, l in lots.items():
        me = bpy.data.meshes.new("sol")
        b = pas - bord
        me.from_pydata([(x + dx * b, y + dy * b, 0) for x, y in l for dx, dy in ((0, 0), (1, 0), (1, 1), (0, 1))], [], [tuple(range(k * 4, k * 4 + 4)) for k in range(len(l))])
        studio._maille(me, matiere(c, rug), (0, 0, 0), (0, 0, 0), 1.0, False)["mince"] = 0
    x0, x1, y0, y1 = ou[0] + nx[0] * pas, ou[0] + nx[1] * pas, ou[1] + ny[0] * pas, ou[1] + ny[1] * pas
    boite((x1 - x0, y1 - y0, 0.2), matiere(joint, 0.7), ((x0 + x1) / 2, (y0 + y1) / 2, -0.11), bord=0)["mince"] = 0


# ---------------------------------------------------------------- le studio photo
@decor
def studio_photo(PEINDRE):
    scene("#e8ecf2", 0.5)
    fond = matiere("#f4f3f1", 0.7)
    # un cyclo en arc : le sol remonte en mur tout autour, sans angle ni bord visible
    C, R, B, H = -6.2, 1.9, 9.8, 11.0
    prof = [(0.01, 0), (2.5, 0), (5, 0), (B - R, 0)] + [(B - R + R * math.sin(math.radians(a)), R - R * math.cos(math.radians(a))) for a in range(6, 91, 6)] + [(B, 4.0), (B, 7), (B, H)]
    nappe([[(q * math.sin(math.radians(t)), C + q * math.cos(math.radians(t)), z) for t in range(-130, 131, 5)] for q, z in prof], fond)
    noir, gris, blanc = matiere("#23262e", 0.35), matiere("#aeb5c0", 0.25, metal=1), matiere("#fbfaf6", 0.6)

    def pied(x, y, h, c):
        for k in range(3):
            a = math.radians(90 + k * 120)
            tube([(x, y, 0.75), (x + 0.62 * math.cos(a), y + 0.62 * math.sin(a), 0.03)], 0.028, noir)
            sphere(0.045, matiere("#d2281a", 0.4), (x + 0.62 * math.cos(a), y + 0.62 * math.sin(a), 0.045))
        cylindre(0.05, 0.9, noir, (x, y, 0.95))
        cylindre(0.032, h - 1.3, gris, (x, y, 1.3 + (h - 1.3) / 2))
        for z in (0.78, 1.4):
            cylindre(0.07, 0.12, noir, (x, y, z), bord=0.02)

    # le parapluie blanc, à gauche
    x, y, h = -4.4, -0.5, 3.5
    pied(x, y, h, noir)
    boite((0.3, 0.42, 0.3), noir, (x, y, h), (0, 0, -35), bord=0.06)
    axe = Vector((0.62, -0.72, -0.12)).normalized()
    q = axe.to_track_quat("Z", "Y")
    c = Vector((x, y, h)) - axe * 0.75
    prof = [(1.25 * math.sin(math.radians(a)) * 1.0, -1.0 * math.cos(math.radians(a)) + 1.0) for a in range(0, 76, 8)]
    v = []
    for r, z in prof:
        v.append([tuple(c + q @ Vector((r * (1 - 0.05 * abs(math.sin(4 * t))) * math.cos(t), r * (1 - 0.05 * abs(math.sin(4 * t))) * math.sin(t), z))) for t in (math.tau * i / 64 for i in range(65))])
    nappe(v, blanc)
    nappe([[tuple(Vector(p) + axe * -0.03) for p in l] for l in v], noir)  # l'envers noir
    tube([tuple(c - axe * 0.12), tuple(Vector((x, y, h)) + axe * 0.3)], 0.022, gris)
    # la boîte à lumière, à droite
    x, y, h = 4.5, -0.6, 3.3
    pied(x, y, h, noir)
    axe = Vector((-0.72, -0.68, -0.14)).normalized()
    e = [(a * k, u, b * k) for k, u in ((0.72, -0.37), (0.16, 0.3)) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
    me = bpy.data.meshes.new("entonnoir")
    me.from_pydata(e, [], [(i, (i + 1) % 4, 4 + (i + 1) % 4, 4 + i) for i in range(4)])
    entonnoir = studio._maille(me, noir, (0, 0, 0), (0, 0, 0), 1.0, False)
    M = Matrix.Translation((x, y, h)) @ axe.to_track_quat("-Y", "Z").to_matrix().to_4x4()
    for o in (boite((1.5, 0.12, 1.5), noir, (0, -0.42, 0), bord=0.05), boite((1.36, 0.04, 1.36), matiere("#fff6e6", 0.6, lueur=1.1), (0, -0.49, 0), bord=0.015), entonnoir, boite((0.3, 0.5, 0.3), noir, (0, 0.35, 0), bord=0.05)):
        bpy.context.view_layer.update()
        o.matrix_world = M @ o.matrix_world
    # un cube et un tabouret de studio, au bord
    boite((0.8, 0.8, 0.8), matiere("#efeae2", 0.55), (-3.3, 0.3, 0.4), (0, 0, 24), bord=0.05)
    cylindre(0.42, 0.55, matiere("#efeae2", 0.55), (3.4, 0.35, 0.275), bord=0.05)
    zone((-4.2, -5.5, 5.6), (0, 0, 1.1), 330, "#fffaf2", 3.2)
    zone((4.8, -4.5, 3.6), (0, 0, 1.2), 95, "#e8f0ff", 3.4)
    zone((0, 0.4, 7.4), (0, 1.2, 0), 90, "#ffffff", 5.0)
    zone((0, -3, 7), (0, 3.4, 3), 120, "#ffffff", 5.0)
    return reglages(pose=1.1, sol=0.12, az=(-35, 35), fin=0.22, contraste=0.12, coeur=(0, 0.6, 0))


SCENES["studio"] = SCENES.pop("studio_photo")


# ---------------------------------------------------------------- la balance : le mur de toise
@decor
def poste(PEINDRE):
    affiche("balance", [("boite((14, 0.3, 9), matiere(\"#a4dcc6\", 0.75), (0, 2.2, 4.5), bord=0)", "boite((26, 0.3, 9), matiere(\"#a4dcc6\", 0.75), (0, 2.2, 5.5), bord=0)"),
                        ("boite((14, 0.34, 3.5), matiere(\"#1f8570\", 0.5), (0, 2.18, -0.75), bord=0)", "boite((26, 0.34, 1.0), matiere(\"#1f8570\", 0.5), (0, 2.18, 0.5), bord=0)"),
                        ("boite((14, 0.44, 0.13)", "boite((26, 0.44, 0.13)")], jusqua="# Le bureau, uni.")
    vert, creme = matiere("#1f7a66", 0.6), matiere("#f7f3e2", 0.4)
    # le sol en grands carreaux, la plinthe
    carreaux((-13, 13), (-9, 3), 1.2, lambda i, j: "#e8dcc0" if (i + j) % 2 else "#b9dcc6", "#6d9484")
    for o in bpy.context.scene.objects:  # la main courante et le soubassement sont plaqués au mur
        if o.type == "MESH" and o.dimensions.x > 20 and o.dimensions.y > 0.31:
            o["mince"] = 1
    boite((26, 0.5, 0.22), matiere("#155e50", 0.4), (0, 2.1, 0.11), bord=0.04)["mince"] = 1
    for c in (-1, 1):  # les murs des côtés
        boite((0.3, 16, 9), matiere("#a4dcc6", 0.75), (c * 8.4, -5.8, 5.5), bord=0)
        boite((0.34, 16, 1.0), matiere("#1f8570", 0.5), (c * 8.4, -5.8, 0.5), bord=0)["mince"] = 1
        boite((0.44, 16, 0.13), matiere("#f7f3e2", 0.4), (c * 8.35, -5.8, 1.03), bord=0.03)["mince"] = 1
        boite((0.5, 16, 0.22), matiere("#155e50", 0.4), (c * 8.35, -5.8, 0.11), bord=0.04)["mince"] = 1
    for z, t in ((1.45, "150"), (4.15, "200")):
        for c in (-1, 1):
            texte(t, vert, 0.3, 0.02, "geologica-600", (c * 2.28, 2.03, z), bord=0.001)
    # sur les côtés : la porte vitrée, le tableau d'affichage, le banc, le gyrophare
    bois, laiton = matiere("#c0713a", 0.45), matiere("#f2bd3c", 0.22, metal=1)
    boite((1.9, 0.4, 3.5), matiere("#f7f3e2", 0.4), (-5.4, 1.88, 1.75), bord=0.05)
    boite((1.6, 0.16, 3.25), bois, (-5.4, 1.79, 1.66), bord=0.05)
    boite((1.15, 0.06, 1.3), matiere("#bfe3ea", 0.15, lueur=0.35), (-5.4, 1.70, 2.35), bord=0.03)
    for x in (-0.2, 0.2):
        boite((0.03, 0.05, 1.3), bois, (-5.4 + x, 1.67, 2.35), bord=0.01)
    sphere(0.09, laiton, (-4.82, 1.62, 1.45))
    boite((2.7, 0.1, 1.8), bois, (5.2, 2.0, 2.9), bord=0.05)
    boite((2.5, 0.06, 1.6), matiere("#d9a566", 0.8), (5.2, 1.95, 2.9), bord=0.02)
    for x, z, l, h, c, t in ((4.45, 3.1, 0.6, 0.8, "#fff8e6", 6), (5.2, 2.75, 0.55, 0.72, "#ffd23f", -7), (5.95, 3.1, 0.6, 0.78, "#fff8e6", 4)):
        boite((l, 0.02, h), matiere(c, 0.6), (x, 1.9, z), (0, t, 0), bord=0.005)
        boite((l * 0.7, 0.012, h * 0.45), matiere("#2f5fb0" if t > 0 else "#e2352a", 0.5), (x, 1.886, z + 0.08), (0, t, 0), bord=0.004)
        sphere(0.045, matiere("#e2352a", 0.3), (x, 1.87, z + h * 0.42))
    boite((2.6, 0.62, 0.12), bois, (5.2, 1.5, 0.78), bord=0.05)
    for x in (4.15, 6.25):
        boite((0.14, 0.5, 0.74), matiere("#1c2f50", 0.35), (x, 1.5, 0.37), bord=0.04)
    boite((0.5, 0.34, 0.12), matiere("#1c2f50", 0.35), (-3.55, 1.95, 3.6), bord=0.04)
    tour([(0.17, 0), (0.17, 0.18), (0.14, 0.28), (0.07, 0.33), (0, 0.34)], matiere("#1f6dff", 0.12, lueur=0.9, vernis=0.8), (-3.55, 1.9, 3.66))
    # la ligne au sol où l'on se place
    boite((4.6, 0.1, 0.012), matiere("#f2bd3c", 0.4), (0, -1.35, 0.004), bord=0.003)
    projecteur((-3.4, -6.5, 5.2), (0.2, 2, 2.2), 2700, "#fff3d6", 44, 0.45, 0.14)
    zone((-3.5, -6.5, 6.5), (0, 0, 1), 620, "#ffeccb", 1.6)
    zone((5, -5, 3), (0.5, 0, 1), 160, "#cfe6ff", 3)
    zone((0, -0.5, 6.8), (0, 0.3, 1.0), 420, "#ffffff", 4)
    return reglages(sol=0.25, z=(-1.2, 1.1), fin=0.24, az=(-32, 32))


def pli(x0, x1, haut, bas, y, m, plis=9, creux=0.13, tombe=0.0, graine=1, fin=7, nz=14, serre=None):
    """Un rideau à gros plis souples. `serre` = (hauteur, x) : là où il est noué sur le côté."""
    h = random.Random(graine)
    ph = [h.uniform(-0.12, 0.12) for _ in range(plis + 2)]
    g = []
    for j in range(nz + 1):
        z, l = haut + (bas - haut) * j / nz, []
        for i in range(plis * fin + 1):
            u = i / (plis * fin)
            f = u * plis
            k = int(min(f, plis - 1e-6))
            o = math.cos((f + ph[k] * math.sin(math.pi * (f - k)) + 0.05 * math.sin(j * 0.5 + k)) * math.tau)
            x, c = x0 + (x1 - x0) * u, creux * (0.75 + 0.25 * j / nz)
            if serre:
                hz, sx = serre
                d = (z - hz) / max(haut - hz, 0.01) if z > hz else (hz - z) / max(hz - bas, 0.01) * 0.55
                t = max(0.0, 1 - d) ** 1.7 * 0.82
                x, c = x * (1 - t) + sx * t, c * (1 - 0.45 * t)
            l.append((x, y + o * c, z))
        g.append(l)
    return nappe(g, m)


# ---------------------------------------------------------------- le photomaton : la cabine
@decor
def cabine(PEINDRE):
    scene("#ffe9d2", 0.22)
    rouge, creme, menthe, encre = matiere("#c8202a", 0.8), matiere("#fbf0da", 0.35, vernis=0.4), matiere("#35a99b", 0.3, vernis=0.5), matiere("#22304f", 0.35)
    chrome, laiton, brique = matiere("#d5dbe2", 0.14, metal=1), matiere("#f0b434", 0.2, metal=1), matiere("#d8322c", 0.28, vernis=0.6)
    W, H, D, F = 2.55, 3.35, 1.75, -1.35  # demi-largeur, hauteur, fond, devant
    # dedans : le rideau, ses anneaux, les parois en lames, le plafond lumineux
    boite((2 * W + 0.6, 0.12, H + 0.5), creme, (0, D + 0.32, H / 2), bord=0)
    pli(-W + 0.05, W - 0.05, H - 0.32, 0.06, D, rouge, 17, 0.085, graine=6, fin=8)
    tube([(-W, D, H - 0.2), (W, D, H - 0.2)], 0.035, laiton)
    for i in range(18):
        tore(0.06, 0.013, laiton, (-W + 0.1 + i * (2 * W - 0.2) / 17, D, H - 0.24), (0, 90, 0))
    for c in (-1, 1):
        boite((0.12, D - F + 0.3, H + 0.3), creme, (c * (W + 0.06), (D + F) / 2, H / 2), bord=0)
        for i in range(6):
            boite((0.05, 0.44, 1.02), menthe, (c * (W - 0.01), F + 0.42 + i * 0.5, 0.62), bord=0.02)
        boite((0.09, D - F, 0.09), laiton, (c * (W - 0.02), (D + F) / 2, 1.2), bord=0.025)
        # trois photos encadrées
        for i, (y, z) in enumerate(((0.95, 2.35), (0.1, 2.45), (-0.65, 2.3))):
            boite((0.05, 0.5, 0.62), encre, (c * (W - 0.015), y, z), bord=0.018)
            boite((0.03, 0.4, 0.52), matiere(("#ffd23f", "#8fd3c8", "#ff9f8e")[(i + (c > 0)) % 3], 0.5), (c * (W - 0.035), y, z), bord=0.008)
            sphere(0.12, matiere(("#7a4a2e", "#f2c09c", "#5fae4a")[(i + (c > 0)) % 3], 0.5), (c * (W - 0.05), y, z + 0.04), taille=(0.35, 1, 1))
            sphere(0.17, matiere(("#2f74d6", "#e2352a", "#7d55e8")[(i + (c > 0)) % 3], 0.5), (c * (W - 0.05), y, z - 0.2), taille=(0.25, 1, 0.55))
    boite((2 * W + 0.3, D - F + 0.3, 0.12), creme, (0, (D + F) / 2, H + 0.1), bord=0)
    boite((3.4, 1.5, 0.06), matiere("#fff3da", 0.6, lueur=1.6), (0, 0.2, H + 0.02), bord=0.02)
    # le sol en damier, dedans et devant
    carreaux((-16, 16), (-14, 4), 0.6, lambda i, j: "#fbf0da" if (i + j) % 2 else "#4bb5a6", "#4d5a58")
    # dehors : la façade
    for c in (-1, 1):
        boite((7.4, 0.3, 6.2), menthe, (c * (W + 0.32 + 3.7), F - 0.02, 3.1), bord=0.05)
        boite((7.4, 0.36, 0.5), encre, (c * (W + 0.32 + 3.7), F - 0.02, 0.25), bord=0.04)
        for z in (0.62, 0.76, 0.9):
            boite((7.4, 0.36, 0.055), chrome, (c * (W + 0.32 + 3.7), F - 0.03, z), bord=0.02)
        boite((0.36, 0.46, 4.0), brique, (c * (W + 0.2), F - 0.03, 2.0), bord=0.09)
        for i in range(8):  # la rampe de lampes
            z = 0.55 + i * 0.4
            cylindre(0.105, 0.06, laiton, (c * (W + 0.2), F - 0.28, z), (90, 0, 0), bord=0.015)
            sphere(0.085, matiere("#fff0c8", lueur=5), (c * (W + 0.2), F - 0.33, z))
        # la vitrine des bandes de quatre photos
        x = c * 4.35
        boite((1.7, 0.16, 2.5), laiton, (x, F - 0.2, 2.55), bord=0.05)
        boite((1.5, 0.16, 2.3), matiere("#fff6e6", 0.5), (x, F - 0.23, 2.55), bord=0.03)
        for k in (-1, 0, 1):
            boite((0.4, 0.03, 1.95), encre, (x + k * 0.47, F - 0.325, 2.55), (0, k * 2, 0), bord=0.01)
            for i in range(4):
                z = 3.24 - i * 0.46
                t = ("#ffd23f", "#8fd3c8", "#ff9f8e", "#b9a2ff")[(i + k + (c > 0)) % 4]
                boite((0.32, 0.02, 0.38), matiere(t, 0.5), (x + k * 0.47, F - 0.345, z), bord=0.006)
                sphere(0.095, matiere(("#7a4a2e", "#f2c09c", "#5fae4a", "#3a2a22")[(i * 2 + k + (c > 0)) % 4], 0.5), (x + k * 0.47, F - 0.355, z + 0.02), taille=(1, 0.35, 1))
                sphere(0.13, matiere(("#2f74d6", "#e2352a", "#7d55e8")[(i + k) % 3], 0.5), (x + k * 0.47, F - 0.35, z - 0.16), taille=(1, 0.25, 0.42))
    # le fronton
    boite((2 * W + 0.76, 0.5, 0.95), brique, (0, F - 0.03, H + 0.62), bord=0.12)
    boite((20, 0.3, 3), menthe, (0, F + 0.05, H + 2.0), bord=0)
    for z in (H + 0.24, H + 1.0):
        boite((2 * W + 0.5, 0.06, 0.05), laiton, (0, F - 0.29, z), bord=0.02)
    texte("PHOTOMATON", matiere("#fff3d2", 0.35, lueur=0.12), 1.2, 0.14, "bungee", (0, F - 0.32, H + 0.61), bord=0.015)
    tour([(0.34, 0), (0.33, 0.06), (0.27, 0.2), (0.14, 0.31), (0.045, 0.34), (0.045, 0.4), (0.075, 0.44), (0.0, 0.5)], laiton, (0, F - 0.05, H + 1.09))
    # le tabouret à vis, dans son coin
    x, y = 1.75, 0.95
    tour([(0.36, 0), (0.36, 0.05), (0.12, 0.1), (0.07, 0.16)], chrome, (x, y, 0))
    cylindre(0.065, 0.6, chrome, (x, y, 0.42), bord=0.01)
    for i in range(11):
        tore(0.075, 0.017, chrome, (x, y, 0.2 + i * 0.045))
    tour([(0.0, 0), (0.33, 0.0), (0.4, 0.05), (0.41, 0.1), (0.37, 0.16), (0.2, 0.185), (0, 0.19)], brique, (x, y, 0.72))
    tore(0.405, 0.022, laiton, (x, y, 0.79))
    derriere("#fff0dc", 0.6, y=-14)
    # la lumière : le plafonnier, les deux rampes, le flash
    zone((0, 0.2, H - 0.05), (0, 0.2, 0), 110, "#fff0d6", 2.2)
    for c in (-1, 1):
        zone((c * 2.3, F - 0.35, 1.9), (c * 0.2, 0.7, 1.4), 60, "#ffe2b4", 1.6)
    zone((-1.6, -6.0, 3.4), (0, 0.5, 1.4), 330, "#fff6ea", 1.6)
    zone((0, -6.5, 7), (0, F, 2.4), 480, "#ffeede", 4)
    return reglages(cible=(0, 1.62, 0), distance=8.4, hauteur=3, focale=46, az=(-17, 17), ht=(-1, 14), dist=(2.6, 10), x=(-1.9, 1.9), z=(-1.1, 0.9), sol=0.3, fin=0.21, contraste=0.36, budget=70000, coeur=(0, 0, 1.2),
                    places=[dict(nom="tabouret", x=x, y=0.91, z=-y, lacet=-12)])


# ---------------------------------------------------------------- les outils des grands décors
def melange(z, *etapes):
    """Un dégradé en lumière linéaire : `etapes` = (hauteur, couleur), du bas vers le haut."""
    h = [e[0] for e in etapes]
    c = np.array([lin(e[1])[:3] for e in etapes])
    return np.stack([np.interp(z, h, c[:, k]) for k in range(3)], 1)


def voute(PEINDRE, R, centre, etapes, force=1.0, de=-115, a=115, bas=-4, haut=30, pas=5):
    """Le ciel, ou le noir de la salle : un grand cylindre peint qui brille sans éclairer."""
    m = degrade("voute", lambda p: (0 * p, melange(p[:, 2], *etapes) * force), PEINDRE)
    g = [[(centre[0] + R * math.sin(math.radians(t)), centre[1] + R * math.cos(math.radians(t)), z) for t in range(de, a + 1, pas)] for z in np.linspace(bas, haut, 14)]
    o = nappe(g, m)
    o["mince"] = 1
    return o


def assemblee(places, habits, peaux, taille=1.0, graine=2, bras=0.0):
    """Un public de petites gens en deux boules (le buste, la tête), en une seule pièce. `places` = [(x, y, z, angle)]."""
    h = random.Random(graine)
    bm = studio.bmesh.new()
    studio.bmesh.ops.create_uvsphere(bm, u_segments=8, v_segments=5, radius=1)
    v, f = np.array([x.co for x in bm.verts]), [[x.index for x in y.verts] for y in bm.faces]
    bm.free()
    P, F, C, k = [], [], [], 0
    for x, y, z, a in places:
        t = taille * h.uniform(0.92, 1.1)
        ca, sa = math.cos(a), math.sin(a)
        habit, peau = h.choice(habits), h.choice(peaux)
        corps = [((0, 0.2, 0.25, 0.19, 0.3), habit, 0), ((0, 0.63, 0.165, 0.16, 0.175), peau, 0)]
        for c in (-1, 1):  # les bras levés, et leurs mains
            if h.random() < bras:
                o = h.uniform(8, 34)
                s, d = math.sin(math.radians(o)), math.cos(math.radians(o))
                corps += [((c * (0.23 + 0.22 * s), 0.3 + 0.22 * d, 0.065, 0.065, 0.27), habit, c * o), ((c * (0.23 + 0.5 * s), 0.3 + 0.5 * d, 0.075, 0.075, 0.08), peau, 0)]
        for (dx, dz, rx, ry, rz), c, o in corps:
            q = v * (rx * t, ry * t, rz * t)
            if o:
                q = q @ np.array(Euler((0, math.radians(o), 0)).to_matrix()).T
            q[:, 0] += dx * t
            P.append(np.stack([x + q[:, 0] * ca - q[:, 1] * sa, y + q[:, 0] * sa + q[:, 1] * ca, z + dz * t + q[:, 2]], 1))
            C.append(np.tile([*lin(c)[:3], 0.6], (len(v), 1)))
            F += [[i + k for i in g] for g in f]
            k += len(v)
    me = bpy.data.meshes.new("assemblee")
    me.from_pydata(np.concatenate(P).tolist(), [], F)
    me.shade_smooth()
    me.color_attributes.new("couleur", "FLOAT_COLOR", "POINT").data.foreach_set("color", np.concatenate(C).astype(np.float32).ravel())
    m = bpy.data.materials.new("lot")
    m.use_nodes = True
    me.materials.append(m)
    o = bpy.data.objects.new("assemblee", me)
    bpy.context.scene.collection.objects.link(o)
    return o


def feston(x, y, z, l, h, m, plis=5, galon=None):
    """Un drapé suspendu par ses deux bouts (comme sur l'affiche de The Jungles)."""
    nx, nv, g = 22, 26, []
    for j in range(nv + 1):
        v = j / nv
        g.append([(x + (i / nx - 0.5) * l, y - 0.1 - math.sin(math.pi * i / nx) ** 0.8 * (0.16 + 0.1 * math.sin(v * plis * 2 * math.pi)) - 0.1 * v, z - (0.16 + 0.84 * math.sin(math.pi * i / nx) ** 0.8) * h * v - 0.12 * h * math.sin(math.pi * i / nx) ** 0.8) for i in range(nx + 1)])
    nappe(g, m)
    if galon:
        tube(g[-1], 0.05, galon)


# ---------------------------------------------------------------- le poids lourd : le ring
@decor
def ring(PEINDRE):
    a = '''        tube([ici(0.3, 0, z), ici(1.0, 0, z - 0.02), ici(1.65, -0.1, z + 0.1), ici(1.95, -0.3, z + 0.5), ici(1.7, -0.45, z + 0.72)], 0.062, m, lisse=True)
        tube([ici(7, 0, z), ici(5.4, 0, z - 0.05), ici(4.6, -0.15, z - 0.3), ici(4.2, -0.5, z - 0.75), ici(4.4, -0.8, z - 1.0)], 0.062, m, lisse=True)'''
    affiche("poids", [("bord = y + 0.12 * x < -1.55", "bord = False"), ("for i in range(8):\n    for j in range(8):", "for i in range(10):\n    for j in range(10):"),
                      ("if m.y + 0.12 * m.x > -0.75:", "if m.y > -6:"), ("for k in (1, 2):\n    for i in range(k, 8):", "for k in (1, 2):\n    for i in range(k, 9):"),
                      ("cylindre(1.12, 0.02, blanc, (0.45, 0.42, 0.006)", "cylindre(1.72, 0.02, blanc, (0, 0.1, 0.006)"), ("cylindre(1.05, 0.02, matiere(ROUGE, 0.5), (0.45, 0.42, 0.012)", "cylindre(1.62, 0.02, matiere(ROUGE, 0.5), (0, 0.1, 0.012)"),
                      (a, "        tube([ici(0.3, 0, z), ici(1.9, -0.02, z - 0.03), ici(3.6, -0.04, z - 0.05), ici(7, 0, z)], 0.062, m, lisse=True)"),
                      ("for r in range(9):", "for r in range(7):"), ("(x, 5, 6.35)", "(x, 5, 4.95)"), ("(x, 4.9, 6.1), taille", "(x, 4.9, 4.7), taille"), ("for z in (6.65, 7.05):", "for z in (5.25, 5.65):"), ("tube([(-5, 5.1, z), (5, 5.1, z)]", "tube([(-9, 5.1, z), (9, 5.1, z)]"),
                      ("for i in range(-9, 10):\n    tube([(i * 0.5, 5.1, 6.65), (i * 0.5 + 0.25, 5.1, 7.05)]", "for i in range(-18, 18):\n    tube([(i * 0.5, 5.1, 5.25), (i * 0.5 + 0.25, 5.1, 5.65)]"),
                      ("(0, 0, 1.3), 3000, \"#fff0d2\", 42", "(0, 0, 1.3), 5200, \"#fff0d2\", 56"), ("(0, 0.6, 0), 2600, \"#fff2da\"", "(0, 0.6, 0), 1500, \"#fff2da\""), ("if abs(a) < 1.1 and random.random() < 0.95:", "if False:"), ("(0, 0, 20), arc=140)", "(0, 0, 2), arc=176)"),
                      ("panneau(60, 30, matiere(\"#1a0a33\", 0.9), (0, 20, 8))", "")])
    places, h = [], random.Random(3)
    for r in range(7):
        R = 7.6 + r * 1.05
        k = int(R * 2.9 / 0.86)
        for i in range(k):
            a = -1.45 + 2.9 * (i + 0.5 * (r % 2)) / k
            places.append((R * math.sin(a), R * math.cos(a) - 0.6, -0.9 + r * 0.62 + h.uniform(-0.05, 0.25), -a + h.uniform(-0.2, 0.2)))
    assemblee(places, ["#ff4636", "#ffb52e", "#22c0b0", "#ff6fb0", "#8a5cf0", "#ffe9c4", "#3d86ff", "#ff8a3c"], ["#f2c09c", "#c98a62", "#7a4a34", "#ffd7b8"], 1.55, bras=0.62)
    boite((14, 14, 0.1), matiere("#12463f", 0.8), (0, -3.6, -0.24), (0, 0, 37), bord=0)
    voute(PEINDRE, 19, (0, -1), ((-4, "#1c0838"), (6, "#3a1470"), (14, "#160730")), haut=18)
    return reglages(cible=(0, 1.35, 0), distance=8.5, hauteur=5, focale=48, az=(-28, 28), ht=(0, 20), dist=(3.2, 10), z=(-1.1, 1.4), sol=0.2, fin=0.26, budget=70000)


# ---------------------------------------------------------------- le dernier étage : l'ascenseur et son hall
@decor
def ascenseur(PEINDRE):
    n = affiche("etage", [("forme([(-6, 0), (-6, 7), (6, 7), (6, 0)", "forme([(-14, 0), (-14, 8), (14, 8), (14, 0)"), ("boite((14, 10, 0.2)", "boite((30, 14, 0.2)"), ("(0, -4.99, -0.1), bord=0)", "(0, -6.99, -0.1), bord=0)"),
                          ("(t0, 9), (t1, 9)", "(t0, 13), (t1, 13)"), ("math.cos(a) * 8, -0.3 + math.sin(a) * 8", "math.cos(a) * 13, -0.3 + math.sin(a) * 13")])
    boite((3.52, 0.1, 0.34), n["LAQUE"], (0, 2.525, 1.8), bord=0)
    zone((0, 0.9, 3.05), (0, 1.0, 0.6), 130, "#ffe6c4", 2.0)
    laiton, sombre, pale = n["LAITON"], n["LAQUE_SOMBRE"], n["OR_PALE"]
    for c in (-1, 1):  # le hall de part et d'autre : pilastres, appliques, cimaise
        for x in (3.5, 6.6, 9.7):
            boite((0.5, 0.24, 8), sombre, (c * x, -0.02, 4), bord=0.05)
            for d in (-0.17, 0, 0.17):
                boite((0.05, 0.05, 6.2), laiton, (c * x + d, -0.15, 3.6), bord=0.02)
            boite((0.66, 0.34, 0.34), laiton, (c * x, -0.03, 0.17), bord=0.05)
        for x in (5.05, 8.15):
            for k in range(5):  # l'applique en éventail
                t = math.radians(-50 + k * 25)
                boite((0.17, 0.09, 0.74 - 0.07 * abs(k - 2)), matiere("#ffdf9e", 0.4, lueur=2.6), (c * x + math.sin(t) * 0.4, -0.1 - 0.02 * (2 - abs(k - 2)), 2.55 + math.cos(t) * 0.4), (0, math.degrees(t), 0), bord=0.04)
            sphere(0.17, laiton, (c * x, -0.13, 2.5), taille=(1, 0.8, 1))
            boite((2.3, 0.08, 1.15), sombre, (c * x, -0.02, 0.92), bord=0.03)
            boite((2.0, 0.08, 0.85), matiere("#8a1c30", 0.35, vernis=0.4), (c * x, -0.05, 0.92), bord=0.03)
        boite((11, 0.16, 0.09), laiton, (c * 8.7, -0.05, 1.62), bord=0.03)["mince"] = 1
        boite((11, 0.2, 0.2), sombre, (c * 8.7, -0.04, 0.1), bord=0.03)["mince"] = 1
        boite((11, 0.2, 0.14), laiton, (c * 8.7, -0.04, 4.6), bord=0.04)["mince"] = 1
        ampoule((c * 5.05, -0.6, 2.8), 26, "#ffcf8a", 0.2)
        ampoule((c * 8.15, -0.6, 2.8), 26, "#ffcf8a", 0.2)
    derriere("#ffd9a8", 0.75, y=-14.5)
    # le bouton d'appel
    boite((0.24, 0.06, 0.5), laiton, (2.76, -0.02, 1.25), bord=0.025)
    for z, l in ((1.36, 3.5), (1.14, 0)):
        cylindre(0.06, 0.05, matiere("#ffb23f", 0.3, lueur=l) if l else pale, (2.76, -0.06, z), (90, 0, 0), bord=0.015)
    return reglages(pose=1.15, cible=(0, 1.55, 0.2), distance=8.2, hauteur=3, focale=46, az=(-26, 26), ht=(0, 18), dist=(3.0, 10), x=(-2.4, 2.4), z=(0.45, 2.3), sol=0.5, fin=0.22, budget=70000,
                    places=[dict(nom=f"cabine {i + 1}", x=x, y=0, z=z, lacet=l) for i, (x, z, l) in enumerate(((-0.85, -0.75, 10), (0.85, -0.75, -10), (0, -1.45, 0), (0, -0.2, 0)))])


# ---------------------------------------------------------------- la lucarne : le stade, la nuit
@decor
def stade(PEINDRE):
    affiche("lucarne", [("for i in range(22):\n    boite((30, 0.95, 0.2)", "for i in range(-9, 22):\n    boite((60, 0.95, 0.2)"), ('boite((30, 0.12, 0.21), "#f4f7ee", (0, 3.6, -0.1), bord=0)', 'boite((60, 0.12, 0.21), "#f4f7ee", (0, 3.8, -0.1), bord=0)')], jusqua="# Les gradins")
    blanc = matiere("#f4f7ee", 0.6)
    for a, b in (((-4.6, 3.8), (-4.6, -0.9)), ((4.6, 3.8), (4.6, -0.9)), ((-4.6, -0.9), (4.6, -0.9))):  # la surface de réparation
        m, d = ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2), (abs(a[0] - b[0]) + 0.12, abs(a[1] - b[1]) + 0.12)
        boite((*d, 0.02), blanc, (*m, 0.0), bord=0)["mince"] = 1
    HAB, PEAU = ["#ff5b4a", "#ffd23f", "#4fb0ff", "#f6f4ff", "#ff9f45", "#5fe0a0", "#c08bff"], ["#f2c09c", "#c98a62", "#7a4a34", "#ffd7b8"]
    C, places, h = (0, -5.5), [], random.Random(4)
    cercle = lambda R, z, a=100, n=60: [(C[0] + R * math.sin(math.radians(-a + 2 * a * i / n)), C[1] + R * math.cos(math.radians(-a + 2 * a * i / n)), z) for i in range(n + 1)]
    # les panneaux du bord du terrain, puis les gradins en arc
    for i in range(-15, 16):
        a = math.radians(i * 6.0)
        boite((1.4, 0.16, 0.85), matiere(["#2f5fff", "#ffd23f", "#f6f4ff", "#ff5b4a"][i % 4], 0.35, lueur=0.12), (C[0] + 13.4 * math.sin(a), C[1] + 13.4 * math.cos(a), 0.45), (0, 0, -math.degrees(a)), bord=0.05)
    marche = matiere("#1b2560", 0.6)
    for r in range(9):
        R, z = 14.6 + r * 0.95, 1.1 + r * 0.62
        nappe([cercle(R - 0.5, z - 0.62), cercle(R - 0.5, z), cercle(R + 0.45, z)], marche, False)
        n = int(R * 3.0 / 0.62)
        for i in range(n):
            if h.random() < 0.9:
                a = -1.5 + 3.0 * (i + 0.5 * (r % 2)) / n + h.uniform(-0.006, 0.006)
                places.append((C[0] + R * math.sin(a), C[1] + R * math.cos(a), z + h.uniform(0, 0.16), -a))
    assemblee(places, HAB, PEAU, 1.12)
    nappe([cercle(23.2, 5.6), cercle(23.2, 8.6), cercle(20.6, 9.3), cercle(20.4, 9.0)], matiere("#2c3a8c", 0.5), False)
    voute(PEINDRE, 34, C, ((-2, "#7a4bd6"), (9, "#6a43c8"), (15, "#2c2590"), (26, "#0b1244")), haut=36)
    for c in (-1, 1):
        for a in (c * 13, c * 40):  # les projecteurs, sous le bord du toit
            t = math.radians(a)
            f = Vector((-math.sin(t), -math.cos(t), 0))
            u = Vector((math.cos(t), -math.sin(t), 0))
            p = Vector((C[0], C[1], 7.7)) - f * 20.0
            boite((2.9, 0.3, 1.6), matiere("#3a4aa8", 0.4), p, (0, 0, -a), bord=0.08)
            for i in range(5):
                for k in range(2):
                    sphere(0.24, matiere("#fff3cf", lueur=14), p + u * ((i - 2) * 0.54) + f * 0.2 + Vector((0, 0, (k - 0.5) * 0.66)))
        projecteur((c * 5.5, 5, 8.5), (0, 0, 1.2), 1800, "#ffe9bd" if c < 0 else "#bcd2ff", 46, 0.6, 0.5)
    zone((-3.5, -6, 5), (0, 0, 1.2), 1150, "#fff0d6", 2.6)
    zone((4, -4, 2.5), (0.5, 0, 1.2), 420, "#9dbbff", 2.5)
    zone((0, 3.4, 5.5), (0, 0, 1.6), 500, "#cfe0ff", 3)
    projecteur((0, 1, 10), (0, 1, 0), 5000, "#fff4d8", 100, 0.8, 0.8)
    for x, y in ((0, 0), (-9, -5), (9, -5)):
        projecteur((x, y, 13), (x * 2.0, 9 if not x else y + 3, 3), 5200, "#ffe9c4", 100, 0.8, 0.8)
    return reglages(cible=(0, 1.35, 0), distance=8.5, hauteur=3, focale=46, az=(-30, 30), ht=(-3, 16), dist=(3.2, 11), z=(-1.6, 1.4), sol=0.08, fin=0.42, contraste=0.4, budget=70000)


# ---------------------------------------------------------------- The Jungles : la scène et son podium
def coupe(lieu, k=1.0):
    x, y, z = lieu
    o = matiere("#f0b434", 0.2, metal=1)
    tour([(0, 0), (0.2, 0.0), (0.2, 0.03), (0.09, 0.08), (0.06, 0.2), (0.09, 0.27), (0.24, 0.36), (0.34, 0.56), (0.37, 0.82), (0.35, 0.84), (0.31, 0.8), (0, 0.5)], o, lieu, taille=k)
    for s in (-1, 1):
        tube([(x + s * 0.33 * k, y, z + 0.76 * k), (x + s * 0.55 * k, y, z + 0.76 * k), (x + s * 0.52 * k, y, z + 0.5 * k), (x + s * 0.27 * k, y, z + 0.42 * k)], 0.035 * k, o, lisse=True)


@decor
def theatre(PEINDRE):
    scene("#2a2350", 0.45)
    velours, clair, nuit = matiere("#eeb21e", 0.7), matiere("#f7c62f", 0.65), matiere("#232a78", 0.75)
    grenat, dore = matiere("#8f1f17", 0.4, vernis=0.35), matiere("#f0b434", 0.2, metal=1)
    pli(-19, 19, 9.5, -0.05, 5.2, nuit, 46, 0.17, graine=3, fin=6, nz=10)
    for i in range(-24, 25):
        boite((0.59, 21, 0.2), matiere(("#7a3420", "#8a3d25", "#6b2c1c")[i % 3], 0.32, vernis=0.35), (i * 0.6, -4, -0.1), bord=0)
    boite((30, 21, 0.1), matiere("#3a160e", 0.8), (0, -4, -0.09), bord=0)
    # la grande roue de lumière
    cz = 3.0
    for i in range(24):
        a = math.tau * i / 24
        r0, r1 = 1.5, 3.1 if i % 2 else 3.6
        for t in range(6):
            r = r0 + (r1 - r0) * t / 5
            sphere(0.055 + 0.013 * t, matiere("#ffc65c", lueur=6 if i % 2 else 3.4), (r * math.cos(a), 4.5, cz + r * math.sin(a)))
    tore(3.8, 0.1, dore, (0, 4.55, cz), (90, 0, 0))
    tore(1.32, 0.075, dore, (0, 4.5, cz), (90, 0, 0))
    # le podium : trois marches rondes, cerclées d'or, leurs ampoules, leur numéro
    places = []
    for num, x, h, r in ((1, 0, 1.05, 1.0), (2, -1.95, 0.7, 0.92), (3, 1.95, 0.42, 0.92)):
        y = 1.75 - (0.25 if num > 1 else 0)
        cylindre(r, h, grenat, (x, y, h / 2), bord=0.05, cotes=72)
        cylindre(r - 0.08, 0.03, matiere("#f6e3b0", 0.35), (x, y, h + 0.005), bord=0.01, cotes=72)
        for z in (0.05, h - 0.05):
            tore(r + 0.005, 0.045, dore, (x, y, z))
        n = 26
        for i in range(n):
            a = math.tau * (i + 0.5) / n
            if math.sin(a) < 0.3 and abs(math.cos(a)) > 0.42 or h < 0.3:
                sphere(0.052, matiere("#ffd27a", lueur=8), (x + r * 1.01 * math.cos(a), y + r * 1.01 * math.sin(a), h / 2))
        texte(str(num), matiere("#ffd048", 0.25, metal=0.3, lueur=0.12), (1.75, 1.35, 0.85)[num - 1], 0.07, "bungee", (x, y - r - 0.02, h / 2), bord=0.012)
        places.append(dict(nom=str(num), x=x, y=round(h + 0.02, 3), z=-y, lacet=0))
    # la cloche du restaurant, suspendue au-dessus du premier
    acier = matiere("#dfe5ea", 0.13, metal=1)
    o = tour([(1.0, 0), (1.03, 0.02), (1.03, 0.06), (0.97, 0.08)] + [(0.97 * math.cos(a), 0.08 + 0.86 * math.sin(a)) for a in (i * math.pi / 2 / 16 for i in range(1, 17))], acier, (0, 1.9, 4.25), taille=0.86)
    tore(0.88, 0.035, dore, (0, 1.9, 4.28))
    cylindre(0.06, 0.1, dore, (0, 1.9, 5.07))
    sphere(0.11, matiere("#d2281a", 0.2, vernis=1), (0, 1.9, 5.19))
    tube([(0, 1.9, 5.25), (0, 1.9, 9)], 0.03, dore)
    # les rideaux d'or, la frise
    for s in (-1, 1):
        pli(s * 9.6, s * 2.6, 7.6, 0.0, 0.7, velours, 11, 0.16, serre=(2.5, s * 7.6), graine=5 + s, fin=8, nz=22)
        tore(0.36, 0.1, dore, (s * 7.5, 0.6, 2.5), (17, 0, 0))
        pli(s * 19, s * 8.6, 7.6, 0.0, 0.9, velours, 13, 0.16, graine=8 + s, fin=6, nz=8)
        # une coupe sur sa colonne
        tour([(0.42, 0), (0.42, 0.12), (0.3, 0.17), (0.26, 0.3), (0.26, 1.0), (0.3, 1.1), (0.4, 1.15), (0.4, 1.25), (0, 1.25)], matiere("#f6f1e4", 0.25, vernis=0.6), (s * 4.5, 1.9, 0))
        coupe((s * 4.5, 1.9, 1.25), 1.15)
    for i in range(-5, 6):
        feston(i * 2.5, 0.35 - 0.12 * (i % 2), 6.3, 2.8, 1.15, clair, 5, dore)
    for i in range(-5, 5):
        sphere(0.17, dore, ((i + 0.5) * 2.5, 0.05, 6.18))
    pli(-19, 19, 9.8, 6.05, 0.55, velours, 46, 0.11, graine=9, fin=6, nz=3)
    derriere("#ffe2b0", 0.55, y=-15)
    zone((-4, -7, 6.5), (0, 1, 1.2), 800, "#fff3e0", 3.5)
    zone((5, -6, 3.5), (0, 1, 1.2), 300, "#ffdccb", 3)
    projecteur((0, 0.2, 9), (0, 1.6, 0), 1500, "#fff0cc", 62, 0.5, 0.5)
    zone((0, 3.4, 7.5), (0, 5.2, 1), 420, "#8f9bff", 4)
    ampoule((0, 3.7, 3.0), 170, "#ffc65c", 0.9)
    return reglages(cible=(0, 1.75, -0.6), distance=9.6, hauteur=4, focale=46, az=(-28, 28), ht=(0, 16), dist=(3.4, 11.5), z=(-0.45, 1.7), sol=0.4, fin=0.27, coeur=(0, 0.6, 1), budget=70000, places=places)


# ---------------------------------------------------------------- le nain : la mine
@decor
def mine(PEINDRE):
    ev = "(3.05 + r + 0.62 * max(0.0, -0.6 - y))"
    affiche("nain", [("for j in range(30):\n    y, l = -3.2 + j * 0.62, []", "for j in range(44):\n    y, l = -11.9 + j * 0.62, []"), ("math.cos(a) * (3.05 + r)", "math.cos(a) * " + ev), ("math.sin(a) * (3.55 + r)", "math.sin(a) * (3.55 + r + 0.3 * max(0.0, -0.6 - y))"),
                     ("(-3.6 + i * 0.5 + random.uniform(-0.12, 0.12), -4 + j * 0.55, random.uniform(-0.09, 0.05)) for i in range(16)] for j in range(36)]", "((-3.6 + i * 0.5 + random.uniform(-0.12, 0.12)) * (1 + 0.24 * max(0.0, 0.4 - (-12 + j * 0.55))), -12 + j * 0.55, random.uniform(-0.09, 0.05)) for i in range(16)] for j in range(51)]"),
                     ("((-2.15, -0.9, 0.0), \"#22d67a\", 0.95), ((2.2, -1.0, 0.0), \"#b04dff\", 1.0)", "((-3.05, -0.7, 0.0), \"#22d67a\", 1.05), ((3.05, -0.8, 0.0), \"#b04dff\", 1.1), ((-4.6, -3.0, 0.0), \"#1f9dff\", 1.1), ((4.7, -3.1, 0.0), \"#ffa51f\", 1.0)"),
                     ("x = random.choice((-1, 1)) * random.uniform(1.0, 2.6)", "x = random.choice((-1, 1)) * random.uniform(2.75, 3.3)"),
                     ("(0.5, 0.42, 0.55)[i] if i < 3 else 0.12", "(0.5, 0.42, 0.55, 0.5, 0.5)[i]")], jusqua="def pioche(")
    def lueur(p):
        d = np.clip(1 - np.hypot(p[:, 0], p[:, 2] - 1.5) / 3.2, 0, 1) ** 0.8
        return 0 * p, np.outer(d, lin("#ffc24e")[:3]) * 1.5 + np.outer(1 - d, lin("#6a2610")[:3]) * 0.6
    nappe([[(-4.5 + i * 0.36, 15.1, -0.5 + j * 0.36) for i in range(26)] for j in range(18)], degrade("lueur", lueur, PEINDRE))["mince"] = 1
    # l'estrade de planches, devant l'arche
    for i in range(9):
        boite((5.7, 0.262, 0.1), matiere(("#c98a4b", "#b87a40", "#d59a58")[i % 3], 0.55), (0, -2.12 + i * 0.27, 0.25), bord=0.025)
    for c in (-1, 1):
        boite((0.12, 2.5, 0.2), matiere("#f0b53c", 0.22, metal=1), (c * 2.84, -1.04, 0.24), bord=0.03)
    boite((5.6, 0.12, 0.2), matiere("#8f5a30", 0.6), (0, -2.24, 0.1), bord=0.02)
    projecteur((-3.2, -8.5, 5.0), (0, -0.6, 1.3), 3000, "#fff0da", 44, 0.8, 0.6)
    zone((3.5, -7, 1.6), (0.2, -0.5, 1.2), 200, "#a888ff", 2)
    projecteur((0.6, 3.4, 3.0), (0, -0.6, 1.5), 900, "#ffc56e", 50, 0.8, 0.4)
    for c in (-1, 1):
        zone((c * 3.4, -6.5, 3.4), (c * 1.6, 0, 1.0), 80, "#ffd8b0", 2.5)
        ampoule((c * 4.4, -3.8, 1.2), 30, "#5fb4ff" if c < 0 else "#ffb45e", 0.4)
    return reglages(cible=(0, 1.6, 0.5), distance=8.3, hauteur=3, focale=46, az=(-20, 20), ht=(0, 14), dist=(3.2, 9.5), x=(-2.3, 2.3), z=(0.1, 1.9), y=0.3, sol=0.12, fin=0.3, coeur=(0, 0, 1.3), budget=70000)


# ---------------------------------------------------------------- la course : la rue
@decor
def rue(PEINDRE):
    lot = '''    def boite(self, x0, x1, y0, y1, z0, z1, c, r=0.03, tourne=None, mat=0.42):
        """Taillée net au loin et pour les petites pièces, arrondie de près."""
        h = np.array([abs(x1 - x0), abs(y1 - y0), abs(z1 - z0)]) / 2
        loin = self.M.translation.y
        if loin > 13 and h.max() < 0.12 or loin > 24 and h.max() < 0.2:
            return
        if not hasattr(self, "droit"):
            s = [(-1, 1, 1), (-1, -1, 1), (1, -1, 1), (1, 1, 1)]
            f = [(0, 0, 1), (0, 0, -1), (0, 1, 0), (0, -1, 0), (1, 0, 0), (-1, 0, 0)]
            P, N = [], []
            for n in f:
                n = Vector(n)
                u = Vector((n.y, n.z, n.x))
                v = n.cross(u)
                for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)):
                    P.append(n + u * a + v * b), N.append(n)
            self.droit = np.array(P), np.array(N), [list(range(k * 4, k * 4 + 4)) for k in range(6)]
        rond = h.min() > 0.045 and loin < 9 and (r >= 0.03)
        if rond:
            r = min(r, h.min() * 0.98)
            p, n, f = self.s * (h - r) + self.n * r, self.n, self.f
        else:
            p, n, f = self.droit[0] * h, self.droit[1], self.droit[2]
        if tourne:
            R = rotation(*tourne)
            p, n = p @ R.T, n @ R.T
        p = p + ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2)
        R = np.array(self.M.to_3x3())
        self.P.append(p @ R.T + np.array(self.M.translation))
        self.N.append(n @ R.T)
        self.C.append(np.tile([*lin(c), mat], (len(p), 1)))
        self.F += [[i + self.k for i in g] for g in f]
        self.k += len(p)

    def boule('''
    n = affiche("course", [("matiere(bois, 0.4), 0.3, 0.03)", "matiere(bois, 0.4), 0.52, 0.03)"), ("segments=3, profile=0.5", "segments=1, profile=0.5"), ("    def boule(", lot),
                           ("(-1, GAUCHE, 0.6), (1, DROITE, 0.2)", "(-1, [(3.8, 3, '#8fd6c4', ROUGE, ORANGE, 'tuiles', ROUGE, 0, True, 'PAPIER'), (4.0, 3, '#ffc79a', BLEU, BLEU, 'zinc', BLEU, 2, False, 'POSTE')] + GAUCHE, -7.2), (1, [(3.9, 3, '#ffd45c', VIOLET, VIOLET, 'zinc', VIOLET, 0, True, 'JOUETS'), (3.9, 2, '#cfe6a8', ROUGE, VERT, 'tuiles', ROUGE, 0, False, 'PAIN')] + DROITE, -7.6)"),
                           ("(-3.0, 5.2), (3.05, 9.5)", "(-3.15, 3.4), (3.15, 7.5)"), ("ampoule", "ampoule") if False else ("nuage = matiere(\"#ffffff\", 0.9, lueur=0.25)", "nuage = matiere(\"#ffffff\", 0.9, lueur=0.5)")],
                jusqua="# ---------------------------------------------------------------- les papiers qui volent")
    voute(PEINDRE, 78, (0, -5), ((-2, "#ffe3a8"), (6, "#ffe3a8"), (20, "#7fcbf7"), (50, "#1f86e8")), haut=80, de=-60, a=60)
    n["soleil"]((0.55, 0.75, -0.72), 4.3, "#ffe9c2", 3)
    zone((-2.6, -5.5, 3.0), (0, 0, 1.2), 260, "#fff1dc", 2.6)
    zone((1.5, 4.6, 5.4), (0, 0, 1.4), 300, "#ffd79a", 2.5)
    return reglages(cible=(0, 1.45, 0), distance=8.0, hauteur=3, focale=40, az=(-16, 16), ht=(-1, 16), dist=(3.2, 9.5), x=(-2.4, 2.4), z=(-1.3, 1.6), sol=0.1, fin=0.4, contraste=0.4, budget=70000)


# ---------------------------------------------------------------- la file : le parc d'attractions, au soir doré
@decor
def parc(PEINDRE):
    n = affiche("file", [("POINTS = [(0.6, -9.5, -6.6), (-1.0, -5.2, -3.3), (-1.6, -1.9, -1.05), (-0.9, 0, 0.12), (0.15, 0.95, 0.6), (1.2, 1.8, 1.25), (1.9, 2.9, 2.1), (1.55, 4.2, 3.2), (-0.1, 5.4, 3.95), (-1.4, 7.8, 5.0), (0.6, 11.5, 6.0), (4, 15, 4.0), (9, 18, 1), (17, 19, -2)]",
                          "POINTS = [(-17, 5.5, 1.1), (-10, 7.4, 1.0), (-4.5, 7.8, 1.15), (0.5, 7.9, 2.2), (4.6, 8.8, 4.6), (7.4, 11, 7.0), (6.0, 15, 8.2), (-1, 18, 7.4), (-9, 20, 5.2), (-20, 21, 3.0)]"),
                         ("for k in (5.5, 12.5, 17.0, 20.0, 24.0, 28.0):", "for k in (4.0, 9.5, 15.0, 19.5, 23.5, 27.5, 32.0, 37.0, 42.0, 48.0):"), ("p.y + 0.6, -16)", "p.y + 0.6, -0.5)"), ("(p.z - z) / (p.z + 16)", "(p.z - z) / (p.z + 0.5)"), ("for q in range(1, 6):", "for q in range(1, 1 + int(p.z / 2.3)):")],
                jusqua="class Corps:")
    n["wagon"](n["a_distance"](10.5), 7, True)
    n["wagon"](n["a_distance"](12.75), 88)
    creme, rouge, violet, jaune = matiere("#fff1da", 0.4), matiere("#ef3550", 0.35, vernis=0.4), matiere("#6a45cf", 0.35, vernis=0.4), matiere("#ffce3d", 0.3, vernis=0.4)
    # la place pavée, puis la pelouse rose du soir
    carreaux((-14, 14), (-12, 4), 1.1, lambda i, j: "#ffd9b4" if (i + j) % 2 else "#f6b79a", "#b9705f", 0.5)
    boite((90, 70, 0.2), matiere("#f29a86", 0.9), (0, 30, -0.13), bord=0)
    boite((31, 0.3, 0.2), creme, (0, 4.5, 0.06), bord=0.06)
    h = random.Random(5)
    arbre_ = [matiere(c, 0.9) for c in ("#e8788a", "#f08d82", "#d9688f", "#ffb184")]
    for i in range(46):
        y = h.uniform(12, 44)
        x = h.uniform(-0.95, 0.95) * (y + 6)
        if 6 < y - 6 < 16 and abs(x) < 6:
            y += 12
        r = h.uniform(1.0, 2.0) * (1 + y / 60)
        sphere(r, h.choice(arbre_), (x, y, r * 0.95), taille=(1, 1, 1.15))
        cylindre(0.2 * r, r, matiere("#9c5a52", 0.8), (x, y, r * 0.3))
    # la grande roue
    roue, X, Y, Z = matiere("#fff0dc", 0.6), -8.5, 27, 10.5
    for q in (-0.7, 0.7):
        tore(8.6, 0.2, roue, (X, Y + q, Z), (90, 0, 0))
    for i in range(14):
        a = math.tau * i / 14
        tube([(X, Y, Z), (X + 8.6 * math.cos(a), Y, Z + 8.6 * math.sin(a))], 0.1, roue)
        tour([(0, -1.6), (0.8, -1.5), (0.95, -0.8), (0.75, -0.2), (0, 0)], (rouge, violet, jaune)[i % 3], (X + 8.6 * math.cos(a), Y, Z + 8.6 * math.sin(a)), taille=1.25)
    for q in (-1, 1):
        tube([(X, Y + 1, Z), (X + q * 5.5, Y + 1, 0)], 0.35, roue)
    # deux mâts de sucre d'orge et leur guirlande
    for c in (-1, 1):
        for k in range(12):
            cylindre(0.13, 0.36, creme if k % 2 else rouge, (c * 4.3, 2.6, 0.2 + k * 0.35), bord=0.02)
        sphere(0.24, jaune, (c * 4.3, 2.6, 4.5))
        cylindre(0.34, 0.24, violet, (c * 4.3, 2.6, 0.12), bord=0.05)
    for x0, x1 in ((-4.3, 0), (0, 4.3), (-12, -4.3), (4.3, 12)):
        f = lambda t: (x0 + (x1 - x0) * t, 2.6, 4.4 - (0.75 if abs(x1 - x0) < 5 else 1.0) * 4 * t * (1 - t))
        tube([f(i / 16) for i in range(17)], 0.02, matiere("#5a3560", 0.6))
        k = 9 if abs(x1 - x0) < 5 else 15
        for i in range(1, k):
            p = Vector(f(i / k))
            sphere(0.085, matiere(("#fff0b8", "#ff9fb4", "#c9b2ff", "#ffd257")[i % 4], lueur=1.9), p + Vector((0, 0, -0.1)))
    # la guérite des tickets et son auvent rayé, les barrières de la file
    x, y = 5.9, 3.4
    boite((2.3, 1.7, 1.1), violet, (x, y, 0.55), bord=0.07)
    boite((2.5, 1.9, 0.12), creme, (x, y, 1.13), bord=0.04)
    for a in (-1, 1):
        boite((0.14, 0.14, 1.5), creme, (x + a * 1.05, y - 0.75, 1.9), bord=0.03)
    boite((2.1, 0.2, 1.5), matiere("#4b2f9c", 0.6), (x, y + 0.7, 1.9), bord=0.02)
    for i in range(8):
        boite((0.35, 1.5, 0.07), creme if i % 2 else rouge, (x - 1.22 + i * 0.35, y - 0.8, 2.78), (24, 0, 0), bord=0.02)
        cylindre(0.175, 0.07, creme if i % 2 else rouge, (x - 1.22 + i * 0.35, y - 1.5, 2.43), (90, 0, 0), bord=0.02)
    boite((2.9, 2.0, 0.2), violet, (x, y + 0.2, 3.1), bord=0.06)
    texte("TICKETS", matiere("#ffce3d", 0.35), 0.8, 0.05, "bungee", (x, y - 0.87, 0.6), bord=0.01)
    for a, b in (((-7.4, 2.2), (-5.2, 2.2)), ((-7.4, 0.6), (-5.2, 0.6)), ((-9.6, 2.2), (-7.4, 2.2)), ((-9.6, 0.6), (-7.4, 0.6))):
        for p in (a, b):
            cylindre(0.06, 1.0, jaune, (*p, 0.5))
            cylindre(0.22, 0.07, jaune, (*p, 0.04), bord=0.02)
            sphere(0.1, jaune, (*p, 1.04))
        tube([(a[0] + (b[0] - a[0]) * i / 10, a[1], 0.92 - 0.9 * (i / 10) * (1 - i / 10)) for i in range(11)], 0.045, rouge)
    nuage = matiere("#ffe9df", 0.9, lueur=0.35)
    for x, y, z, k in ((-24, 62, 27, 3.2), (6, 66, 22, 3.0), (30, 60, 15, 3.6)):
        for dx, dz, r in ((-1.9, 0, 0.75), (-0.9, 0.45, 1.05), (0.2, 0.7, 1.25), (1.3, 0.3, 0.95), (2.2, 0, 0.65)):
            sphere(r * k, nuage, (x + dx * k, y, z + dz * k), taille=(1, 0.7, 0.8))
    voute(PEINDRE, 76, (0, -4), ((-2, "#fff3b8"), (4, "#ffdf8e"), (14, "#ffab84"), (26, "#ff86a8"), (44, "#b884ee"), (66, "#7a86f5")), haut=74, de=-75, a=75)
    n["soleil"]((0.8, 0.6, -0.5), 3.6, "#ffdca6", 3)
    zone((-2.4, -7.5, 3.2), (0, 0, 1.6), 420, "#fff4e8", 3)
    zone((4.2, 4.6, 7.5), (0.6, 1, 1.8), 500, "#ffb3cf", 3)
    return reglages(cible=(0, 1.55, 0), distance=8.5, hauteur=2, focale=44, az=(-26, 26), ht=(-2, 14), dist=(3.2, 10), z=(-1.4, 1.5), sol=0.12, fin=0.4, contraste=0.4)


# ---------------------------------------------------------------- les neuf vies : la terrasse au-dessus des toits, la nuit
@decor
def toits(PEINDRE):
    vieux = [("(-2.75, 1.1, 0), G)", "(-4.9, 1.1, 0), G)"), ("(-2.5, 7.0, 0), (0, 0, 86))", "(-4.4, 7.0, 0), (0, 0, 84))"), ("(-2.75, 12.8, 0), (0, 0, 92))", "(-3.9, 12.8, 0), (0, 0, 86))"),
             ("(2.85, 1.0, 0), D)", "(4.9, 1.0, 0), D)"), ("(2.55, 6.5, 0), (0, 0, -94))", "(4.5, 6.5, 0), (0, 0, -86))"), ("(2.8, 12.4, 0), (0, 0, -88))", "(4.1, 12.4, 0), (0, 0, -85))"),
             ("(-2.75, 0.2, -0.55), G)", "(-4.9, 0.6, 1.75), G)"), ("(2.85, 0.7, 1.05), D)", "(4.9, 0.9, 1.95), D)"), ("(2.55, 5.4, -1.6), D)", "(4.6, 5.4, 0.6), D)"), ("(-2.5, 6.2, 1.2), G)", "(-4.5, 6.2, 1.6), G)"),
             ("BAS = -9", "BAS = -5"), ("corde = [(-2.6, 5.6, 4.75), (0, 5.6, 4.3), (2.6, 5.6, 4.7)]", "corde = [(-4.7, 5.6, 4.95), (0, 5.6, 4.3), (4.7, 5.6, 4.9)]"), ("z = 4.73 - 0.43 * (1 - (x / 2.6) ** 2) - 0.02", "x *= 1.6\n    z = 4.93 - 0.63 * (1 - (x / 4.7) ** 2) - 0.02")]
    n = affiche("neuf", vieux, jusqua="# ---------------------------------------------------------------- le ciel, la lune")
    groupe, maison, G, D = n["groupe"], n["maison"], n["G"], n["D"]
    groupe(lambda: maison(6.2, -3, 9, "#c9607a", "#e0b04a", 0.35, etage=2.45), (-5.3, -5.6, 0), G)
    groupe(lambda: maison(6.2, -3, 9, "#d8a05a", "#2f8f9c", 0.35, etage=2.45), (5.3, -5.6, 0), D)
    # la terrasse : de grandes dalles, une balustrade, des pots
    carreaux((-5, 5), (-10, 2), 1.06, lambda i, j: "#f0dfbb" if (i + j) % 2 else "#e2c795", "#8a6f58", 0.5)
    boite((10.8, 13, 0.4), n["PIERRE"], (0, -4.3, -0.36), bord=0.05)
    boite((10.4, 0.34, 0.16), n["PIERRE"], (0, 2.15, 1.02), bord=0.05)
    boite((10.4, 0.34, 0.16), n["PIERRE"], (0, 2.15, 0.08), bord=0.05)
    for i in range(25):
        tour([(0.07, 0), (0.12, 0.05), (0.07, 0.16), (0.13, 0.36), (0.06, 0.62), (0.1, 0.74), (0.07, 0.82)], n["PIERRE"], (-4.9 + i * 9.8 / 24, 2.15, 0.14))
    for x, y, t, f in ((-4.2, 1.4, 1.5, "#ff6f86"), (4.2, 1.4, 1.6, "#ffd05a"), (-4.3, -1.6, 1.2, "#f6f0ff"), (4.3, -1.8, 1.2, "#ff6f86"), (-3.3, 1.6, 0.95, "#ffd05a"), (3.4, 1.65, 0.9, "#f6f0ff")):
        n["pot"]((x, y, 0), t, f)
    for x, z, t in ((-2.2, 1.1, 0.8), (2.4, 1.1, 0.75)):
        n["pot"]((x, 2.15, z), t, "#ff6f86")
    # la lune et les étoiles
    L = Vector((1.4, 44, 5.0))
    sphere(7.4, matiere("#fff0c4", 1, lueur=1.05), L)["mince"] = 1
    for x, z, r in ((-2.9, 2.7, 1.1), (2.0, 4.0, 0.8), (3.6, -0.4, 1.3), (-1.1, 0.2, 0.9), (-4.7, -0.6, 0.7)):
        y = -math.sqrt(7.44**2 - x * x - z * z)
        cylindre(r, 0.02, matiere("#f2d796", 1, lueur=0.95), L + Vector((x, y, z)), (math.degrees(math.asin(-z / 7.44)) + 90, 0, math.degrees(math.atan2(x, -y))), bord=0)["mince"] = 1
    h = random.Random(9)
    for _ in range(80):
        a = math.radians(h.uniform(-40, 40))
        sphere(h.choice((0.07, 0.1, 0.15)), matiere("#fff6e0", lueur=3), (54 * math.sin(a), -4 + 54 * math.cos(a), h.uniform(4, 30)))["mince"] = 1
    voute(PEINDRE, 58, (0, -4), ((-8, "#ff9ac0"), (1, "#f08fce"), (7, "#a868e0"), (16, "#4a38b8"), (32, "#1d1870")), 0.9, haut=50, de=-60, a=60)
    # la brume, en contrebas
    vapeur = matiere("#cdb6ff", 0.9, lueur=0.22)
    for i in range(120):
        y = h.uniform(3.0, 22)
        sphere(h.uniform(0.7, 1.5), vapeur, (h.uniform(-5, 5), y, -0.9 + 0.045 * y + h.uniform(-0.4, 0.15)), taille=(1.25, 1, 0.8))
    zone((-3.2, -7.5, 5.5), (0, 0, 1.4), 900, "#ffeace", 1.8)
    zone((3.4, -6.5, 2.0), (0.1, 0, 1.3), 260, "#b9a4ff", 2.4)
    projecteur((1.4, 9, 6.6), (-0.2, 0, 1.0), 3800, "#ffe9b8", 40, 0.6, 0.6)
    zone((0.5, 20, 9), (0, 6, 0), 1600, "#b9b4ff", 6)
    zone((0, 6, 8.5), (0, 4, 0), 420, "#a48cff", 5)
    for c in (-1, 1):
        ampoule((c * 3.6, -2.5, 3.2), 60, "#ffb35a", 0.3)
    return reglages(cible=(0, 1.55, 0), distance=8.5, hauteur=4, focale=44, az=(-18, 18), ht=(-1, 16), dist=(3.2, 9.8), z=(-1.3, 1.5), sol=0.14, fin=0.34, contraste=0.4)


# ---------------------------------------------------------------- plus ou moins : la salle de sport
@decor
def sport(PEINDRE):
    n = affiche("plus", [("for i in range(-5, 6):\n    for j in range(-3, 5):", "for i in range(-10, 11):\n    for j in range(-8, 5):"), ("boite((3.7, 3.0, 0.2), matiere(JAUNE, 0.4), (0, -0.1, -0.15)", "boite((6.2, 3.3, 0.2), matiere(JAUNE, 0.4), (0, -0.1, -0.15)"),
                         ("for i in range(9):\n    boite((0.375, 2.7, 0.2)", "for i in range(15):\n    boite((0.375, 3.0, 0.2)"), ("((i - 4) * 0.383, -0.1, -0.1)", "((i - 7) * 0.383, -0.1, -0.1)"),
                         ("forme([(-9, -2.7), (9, -2.7), (9, 6), (-9, 6)]", "forme([(-16, -2.7), (16, -2.7), (16, 7), (-16, 7)]"), ("boite((18, 0.2, 1.1)", "boite((32, 0.2, 1.1)"), ("boite((18, 0.26, 0.12)", "boite((32, 0.26, 0.12)"),
                         ("panneau(16, 12, matiere(\"#8fd8ff\", lueur=1.25), (0, 14, 3))", "panneau(40, 24, matiere(\"#8fd8ff\", lueur=1.0), (0, 16, 3))")], jusqua="# ---------------------------------------------------------------- les poids en fonte")
    MUR, bois, haltere = n["MUR"], n["bois"], n["haltere"]
    corail, jaune, bleu, nuit, blanc = matiere("#ff5a45", 0.35, vernis=0.4), matiere("#ffcf2e", 0.35, vernis=0.4), matiere("#2f7fe0", 0.35, vernis=0.4), matiere("#1d3b46", 0.4), matiere("#fffaf0", 0.4)
    # de part et d'autre : le sac de frappe, les ballons, les disques rangés, les affiches
    for c in (-1, 1):
        for x in (6.9, 8.2, 11.4, 12.7):
            boite((0.14, 0.2, 4.6), bois, (c * x, MUR - 0.45, 1.95), bord=0.04)
        for x0 in (6.9, 11.4):
            for k in range(11):
                tube([(c * x0, MUR - 0.5, 0.1 + k * 0.4), (c * (x0 + 1.3), MUR - 0.5, 0.1 + k * 0.4)], 0.055, bois)
        x = c * 5.3
        boite((2.0, 0.08, 1.5), blanc, (x, MUR - 0.19, 2.75), bord=0.03)
        boite((1.8, 0.08, 1.3), (corail, bleu)[c > 0], (x, MUR - 0.22, 2.75), bord=0.02)
        if c < 0:  # plus
            boite((0.8, 0.08, 0.22), blanc, (x, MUR - 0.26, 2.75), bord=0.02)
            boite((0.22, 0.08, 0.8), blanc, (x, MUR - 0.265, 2.75), bord=0.02)
        else:  # moins
            boite((0.8, 0.08, 0.22), blanc, (x, MUR - 0.26, 2.75), bord=0.02)
    cylindre(0.42, 1.7, corail, (-4.7, 1.9, 1.95), bord=0.12)
    for z in (1.35, 2.55):
        cylindre(0.43, 0.14, blanc, (-4.7, 1.9, z), bord=0.02)
    tube([(-4.7, 1.9, 2.8), (-4.7, 1.9, 7)], 0.04, matiere("#c3ccd2", 0.25, metal=1))
    sphere(0.62, bleu, (4.6, 1.9, 0.38))
    sphere(0.45, jaune, (5.65, 1.4, 0.21))
    sphere(0.3, corail, (4.95, 0.9, 0.06))
    for i, (r, m) in enumerate(((0.62, bleu), (0.52, jaune), (0.42, corail), (0.34, blanc))):
        cylindre(r, 0.16, m, (-6.2 + i * 0.24, 0.9 + i * 0.05, r - 0.24), (0, 78, 0), bord=0.04)
        cylindre(r * 0.3, 0.2, nuit, (-6.2 + i * 0.24, 0.9 + i * 0.05, r - 0.24), (0, 78, 0), bord=0.03)
    zone((-3.4, -5.6, 4.6), (0, 0, 1.5), 600, "#fff0d0", 1.8)
    zone((3.8, -5, 2.2), (0.2, 0, 1.5), 160, "#a9ecff", 2.4)
    zone((0.6, 2.4, 5.2), (0, -0.2, 1.9), 420, "#fff1c4", 1.6)
    zone((-2.6, 1.8, 6.4), (0.5, 4.6, 1.5), 330, "#fff3cf", 1.2)
    for c in (-1, 1):
        zone((c * 8, -2, 6.8), (c * 7, 2.5, 0), 420, "#fff6e4", 3)
    return reglages(cible=(0, 1.45, 0), distance=8.4, hauteur=3, focale=46, az=(-28, 28), ht=(-1, 16), dist=(3.2, 10), z=(-1.0, 1.4), sol=0.2, fin=0.34, contraste=0.34)


# ---------------------------------------------------------------- la tier list : la salle de classe au soleil
@decor
def classe(PEINDRE):
    affiche("tierlist", [("boite((14, 0.2, 9), matiere(\"#cfe3da\", 0.8), (0, 0.42, 4), bord=0)", "boite((15, 0.2, 9), matiere(\"#cfe3da\", 0.8), (0, 0.42, 4), bord=0)"), ("boite((14, 0.12, 0.5)", "boite((15, 0.12, 0.5)"),
                         ("for i in range(-9, 10):", "for i in range(-13, 14):"), ("boite((0.56, 12, 0.1), lame, (i * 0.575, -5.6, -0.05), bord=0.012)", "boite((0.568, 14, 0.1), lame, (i * 0.575, -6.6, -0.05), bord=0)"),
                         ("random.uniform(-0.05, 0.05)", "0"), ('lame = bois("#e2ab66", "#c98b48", (2.5, 0.25, 1), 0.35)', 'lame = matiere(("#dba45f", "#d2984f", "#e2ae6b")[i % 3], 0.35)')], jusqua="# ------------------------------------------------ le Contrôleur")
    mur, blanc, bois = matiere("#cfe3da", 0.8), matiere("#f3efe2", 0.5), matiere("#b9793f", 0.45, vernis=0.2)
    # le mur des fenêtres, à gauche : le soleil y entre ; le mur de droite
    X = -7.3
    boite((0.24, 14, 2.6), mur, (X, -6.6, 1.3), bord=0)
    boite((0.24, 4.2, 9), mur, (X, -1.7, 4.4), bord=0)
    for y in (-3.8, -5.4, -7.0, -8.6, -10.2, -11.8):
        boite((0.2, 0.16, 6.2), blanc, (X, y, 5.6), bord=0.02)
    for z in (2.66, 4.4, 6.1, 7.8):
        boite((0.2, 8.2, 0.16), blanc, (X, -7.8, z), bord=0.02)
    boite((0.5, 8.2, 0.12), blanc, (X + 0.1, -7.8, 2.62), bord=0.03)
    boite((0.24, 14, 9), mur, (7.3, -6.6, 4.4), bord=0)
    for c in (-1, 1):
        boite((0.12, 14, 0.5), blanc, (c * 7.14, -6.6, 0.25), bord=0.03)
    # la bibliothèque, à droite de la pendule
    x = 4.75
    boite((2.7, 0.62, 3.0), bois, (x, 0.02, 1.5), bord=0.05)
    h = random.Random(8)
    for k in range(4):
        z = 0.2 + k * 0.7
        boite((2.44, 0.5, 0.6), matiere("#6d4022", 0.7), (x, -0.09, z + 0.3), bord=0.01)
        u = x - 1.14
        while u < x + 1.0:
            l, t = h.uniform(0.09, 0.17), h.uniform(0.36, 0.53)
            boite((l, 0.34, t), matiere(h.choice(("#dd4a38", "#3a8be0", "#f2a200", "#45ad58", "#f3efe2", "#7d55e8", "#ff8a5b")), 0.5), (u + l / 2, -0.24, z + t / 2 + 0.01), bord=0.015)
            u += l + (0.012 if h.random() < 0.9 else 0.22)
    # le globe, sur son meuble, et la plante
    x = -4.6
    boite((2.2, 0.8, 1.0), bois, (x, -0.1, 0.5), bord=0.05)
    boite((2.34, 0.9, 0.08), blanc, (x, -0.1, 1.03), bord=0.03)
    for c in (-1, 1):
        boite((0.98, 0.04, 0.78), matiere("#cf8f50", 0.45, vernis=0.2), (x + c * 0.52, -0.51, 0.5), bord=0.015)
        sphere(0.045, matiere("#f0b434", 0.25, metal=1), (x + c * 0.12, -0.55, 0.55))
    tour([(0.22, 0), (0.22, 0.05), (0.06, 0.09), (0.04, 0.24)], bois, (x + 0.4, -0.1, 1.07))
    sphere(0.4, matiere("#3a8be0", 0.3, vernis=0.4), (x + 0.4, -0.1, 1.7))
    for a, b, r in ((-20, 25, 0.2), (15, -8, 0.17), (48, 30, 0.13), (-52, -22, 0.15), (30, 58, 0.14)):
        d = Vector((math.sin(math.radians(a)) * math.cos(math.radians(b)), -math.cos(math.radians(a)) * math.cos(math.radians(b)), math.sin(math.radians(b))))
        o = sphere(r, matiere("#57b35f", 0.6), Vector((x + 0.4, -0.1, 1.7)) + d * 0.375, taille=(1, 1, 0.24))
        o.rotation_euler = d.to_track_quat("Z", "Y").to_euler()
    tube([(x + 0.4 + 0.46 * math.sin(math.radians(t)) , -0.1, 1.7 + 0.46 * math.cos(math.radians(t))) for t in range(15, 196, 12)], 0.022, matiere("#f0b434", 0.25, metal=1))
    tour([(0, 0), (0.2, 0), (0.27, 0.36), (0.31, 0.36), (0.31, 0.44), (0.24, 0.44), (0, 0.4)], matiere("#dd6a44", 0.5), (x - 0.6, -0.1, 1.07))
    for i in range(11):
        a, r = i * 2.4, 0.1 + 0.03 * i
        p = Vector((x - 0.6 + r * math.cos(a), -0.1 + r * math.sin(a), 1.62 + 0.05 * (11 - i)))
        o = sphere(0.2, matiere(("#45ad58", "#3a934b", "#66c06a")[i % 3], 0.5), p, taille=(1.35, 0.6, 0.16))
        o.rotation_euler = (0, math.radians(-30), a)
    # trois petits bureaux rangés contre le mur de droite, une affiche à gauche
    for y in (-2.6, -4.6):
        boite((1.1, 1.3, 0.09), matiere("#e2ae6b", 0.35), (6.4, y, 0.98), bord=0.03)
        for a in (-0.45, 0.45):
            for b in (-0.55, 0.55):
                tube([(6.4 + a, y + b, 0.95), (6.4 + a, y + b, 0.02)], 0.035, matiere("#3a8be0", 0.35))
    s = bpy.data.lights.new("soleil", "SUN")
    s.energy, s.color, s.angle = 3.3, lin("#ffe2ab"), math.radians(0.8)
    so = bpy.data.objects.new("soleil", s)
    so.rotation_euler = Vector((1.0, 1.25, -0.75)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.collection.objects.link(so)
    zone((-2.4, -6, 4.2), (0.6, -1, 1.5), 260, "#fff6e6", 2.6)
    zone((4, -4.5, 3), (0.8, -1, 1.5), 150, "#cfe4ff", 2.4)
    zone((2.6, -0.2, 4.4), (0.9, -1.5, 1.9), 160, "#fff0cf", 1.2)
    zone((0, -4, 8), (0, -1, 1.5), 420, "#fff6ea", 5)
    return reglages(cible=(0, 1.6, 0.6), distance=8.3, hauteur=3, focale=46, az=(-24, 24), ht=(0, 16), dist=(3.2, 9.8), z=(0.75, 2.9), sol=0.25, fin=0.26, contraste=0.3)


def construire(nom, PEINDRE):
    random.seed(4)
    return SCENES[nom](PEINDRE)
