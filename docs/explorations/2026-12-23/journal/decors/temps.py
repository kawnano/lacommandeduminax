"""Les cinq objets des bulletins, détourés : soleil, éclaircies, nuages, averses, orage.

    python temps.py [soleil|eclaircies|nuages|averses|orage] [fini]
"""
from ciel import *

for nom in ("soleil", "eclaircies", "nuages", "averses", "orage"):
    voulus = [a for a in sys.argv[1:] if a != "fini"]
    if voulus and nom not in voulus:
        continue
    scene("#e6e0f0", 0.55)
    ciel(nom, 2.6)
    camera((0, -11, 1.4), (0, 0, 0), 36 * 11.1 / 2.75)
    zone((-3.5, -6, 6.5), (0, 0, 0), 560, "#fff6ea", 2.2)
    zone((5, -3, 2.5), (0, 0, 0), 170, "#ffd9e2", 3)
    zone((2.5, 5, 5), (0, 0, 0), 420, "#d8e2ff", 2.5)
    tirer("temps-" + nom, 320, 320, transparent=True, meta=False, ech=0.8)
