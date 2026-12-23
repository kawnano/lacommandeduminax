"""La roue de hamster : de face, ronde au pixel près, à travers laquelle on voit. Axe au centre de l'image ; 880 px de diamètre sur 900."""
from commun import *

random.seed(2)
scene("#8fa8d8", 0.45)
R, C = 4.4, 4.5          # rayon et centre
cadre(9, 9, 13, C)

LAITON = matiere("#f5a52c", 0.28, metal=0.6, lueur=0.05)
ACIER = matiere("#b9c6d8", 0.3, metal=0.55)
FER = matiere("#39445c", 0.4, metal=0.5)
B1, B2 = bois("#c47a36", sens="x"), bois("#a8602a", sens="x")
D1, D2 = bois("#7d4420", sens="x"), bois("#6d3a1c", sens="x")
B3 = matiere("#ffd894", 0.4, vernis=0.4)


def anneau(r1, r2, y, e, n, bord=0.06, ms=(B1, B2)):
    """Un cercle de bois en `n` morceaux, de r1 à r2."""
    for i in range(n):
        a0, a1 = math.tau * i / n + 0.006, math.tau * (i + 1) / n - 0.006
        m = (a0 + a1) / 2
        # chaque morceau est dessiné à plat puis tourné : le fil du bois suit la roue
        ext = [(r2 * math.sin(a - m), r2 * math.cos(a - m)) for a in np.linspace(a0, a1, 14)]
        inte = [(r1 * math.sin(a - m), r1 * math.cos(a - m)) for a in np.linspace(a1, a0, 14)]
        forme(ext + inte, e, ms[i % 2], (0, y, C), (90, math.degrees(m), 0), bord)


def cercle(r, y, e, m, ep=0.07):
    """Un cerclage de métal, à plat sur la tranche."""
    tour([(r - ep, -e / 2), (r, -e / 2), (r, e / 2), (r - ep, e / 2), (r - ep, -e / 2)], m, (0, y, C), (90, 0, 0), cotes=180, bord=0.015)


def arriere():
    y = 1.15
    anneau(3.72, R - 0.07, y, 0.26, 12, 0.08, (D1, D2))
    cercle(R, y, 0.34, FER, 0.09)
    for i in range(36):  # les barreaux où l'on court
        a = math.tau * (i + 0.5) / 36
        cylindre(0.13, 1.5, B3, (3.98 * math.sin(a), 0.38, C + 3.98 * math.cos(a)), (90, 0, 0), bord=0.03)
    for i in range(12):  # les rayons
        a = math.tau * i / 12
        d = Vector((math.sin(a), 0, math.cos(a)))
        o = Vector((0, y - 0.02, C))
        tube([tuple(o + d * 0.4), tuple(o + d * 3.85)], 0.05, ACIER)
        cylindre(0.1, 0.36, LAITON, tuple(o + d * 0.92), (0, math.degrees(a), 0), bord=0.03)
        cylindre(0.1, 0.3, LAITON, tuple(o + d * 3.62), (0, math.degrees(a), 0), bord=0.03)
    # le moyeu
    cylindre(0.82, 0.3, B1, (0, y, C), (90, 0, 0), bord=0.1)
    cylindre(0.64, 0.42, FER, (0, y, C), (90, 0, 0), bord=0.08)
    tore(0.72, 0.075, LAITON, (0, y - 0.17, C), (90, 0, 0))
    for i in range(6):
        a = math.tau * (i + 0.5) / 6
        sphere(0.075, LAITON, (0.44 * math.sin(a), y - 0.22, C + 0.44 * math.cos(a)), taille=(1, 0.6, 1))
    cylindre(0.24, 0.62, ACIER, (0, y, C), (90, 0, 0), bord=0.08)


def avant():
    y = -0.42
    anneau(3.98, R - 0.07, y, 0.3, 12, 0.11)
    cercle(R, y, 0.32, LAITON, 0.09)
    for i in range(24):
        a = math.tau * (i + 0.5) / 24
        sphere(0.07, LAITON, (4.16 * math.sin(a), y - 0.16, C + 4.16 * math.cos(a)), taille=(1, 0.55, 1))


# L'avant est rapproché de la caméra : pour qu'il fasse 880 px, tout est réduit d'autant.
k = (13 - 0.42) / 13
groupe(arriere, (0, 0, C * (1 - k)), taille=k)
devant = groupe(avant, (0, 0, C * (1 - k)), taille=k)

# Une lumière qui vient de partout devant : la roue tourne, ses reflets ne doivent trahir aucun côté.
for i in range(6):
    a = math.tau * (i + 0.5) / 6
    zone((7 * math.sin(a), -9, C + 7 * math.cos(a)), (0, 0, C), 190, "#fff0dc", 2.2)
zone((0, -12, C), (0, 0, C), 90, "#ffe9cf", 3)
calculer("roue", 900, 900, True, grains=64, brouillon=0.8, maxi=90)
calculer("roue-devant", 900, 900, True, grains=48, brouillon=0.8, maxi=70, seulement=devant)
