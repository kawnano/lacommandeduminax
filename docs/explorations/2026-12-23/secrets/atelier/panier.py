"""Le panier où l'on lance les têtes (480 x 440) : `panier.py [fini]`. Deux couches : tout, puis le devant de l'arceau et du filet, qui passe sur les têtes."""
from commun import *

R, HAUT, BAS, RB = 2.0, 3.55, 0.75, 1.15


def panier(devant):
    scene("#d6def5", 0.75)
    cadre(5.4, 4.95, 17, oeil=6.2)
    zone((-4, -6, 8), (0, 0, 2), 520, "#fff4e4", 1.8)
    zone((5, -5, 2), (0, 0, 2), 140, "#a9c0ff", 3)
    zone((2, 5, 6), (0, 0, 2), 300, "#ffffff", 2)
    rouge, corde = matiere("#e0301e", 0.24, vernis=0.5, lueur=0.05), matiere("#fbf7ee", 0.7, lueur=0.06)
    ok = lambda a: not devant or math.sin(a) < 0.02
    tube([(R * math.cos(a), R * math.sin(a), HAUT) for a in [math.pi * (1 + i / 48) if devant else math.tau * i / 96 for i in range(49 if devant else 97)]], 0.15, rouge, lisse=True)
    # Le filet : des cordes croisées qui se resserrent.
    n, etages = 14, 5

    def point(i, k):
        t = k / etages
        r = R * 0.97 + (RB - R * 0.97) * (1 - (1 - t) ** 1.6)
        a = math.tau * (i + (k % 2) * 0.5) / n
        return a, (r * math.cos(a), r * math.sin(a), HAUT - 0.08 - (HAUT - BAS) * t)

    for i in range(n):
        for k in range(etages):
            a, p = point(i, k)
            for j in (0, -1) if k % 2 == 0 else (0, 1):
                b, q = point(i + j, k + 1)
                if ok((a + b) / 2):
                    tube([p, tuple((x + y) / 2 * (1.015 if c < 2 else 1) - (0.05 if c == 2 else 0) for c, (x, y) in enumerate(zip(p, q))), q], 0.05, corde, lisse=True)
            if k and ok(a):
                sphere(0.095, corde, p)
        a, p = point(i, etages)
        if ok(a):
            sphere(0.095, corde, p)
            tube([p, (p[0], p[1], p[2] - 0.28)], 0.05, corde)
    calculer("panier-devant" if devant else "panier", 480, 440, True, grains=40, maxi=30, sur=1.5, brouillon=1, qualite=86)


for d in (False, True):
    panier(d)
