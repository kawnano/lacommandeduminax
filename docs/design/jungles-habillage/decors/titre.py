"""Le titre en enseigne : de grosses lettres en volume, bordées d'or, avec leurs ampoules. Fond transparent.
python titre.py <sortie.png> <1|2 lignes> [largeur] [passes]"""
import sys
from base import *


def enseigne(lignes, bulbes=True):
    vider()
    ciel("#cdbfae", .55)
    creme, bord = mat("#ffc414", .3, vernis=.6), dore()
    for k, (mot, z, t) in enumerate(lignes):
        # le dos rouge en volume, le bord doré, puis la face jaune posée devant
        lettres(mot, mat("#a01d12", .4, vernis=.3), t, .5, (0, .3, z), police="bungee", arrondi=.05)
        lettres(mot, bord, t, .12, (0, -.02, z), police="bungee", arrondi=.055)
        o = lettres(mot, creme, t, .1, (0, -.13, z), police="bungee", arrondi=.012)
        o.data.offset = -.035 * t
        if bulbes:
            ampoules(mot, t, z)
    lumiere("AREA", (-3, -6, 5), (0, 0, 0), 520, 3, "#fff6e4")
    lumiere("AREA", (4, -5, -1), (0, 0, 0), 160, 3, "#ffc9a8")
    lumiere("AREA", (0, -2, 6), (0, 0, 0), 200, 2, "#ffffff")


def ampoules(mot, t, z):
    """De petites ampoules au milieu de chaque trait, tirées du dessin des lettres."""
    from PIL import Image, ImageDraw, ImageFont
    f = ImageFont.truetype(str(police_ttf("bungee")), 400)
    b = f.getbbox(mot)
    im = Image.new("L", (b[2] + 40, 560), 0)
    ImageDraw.Draw(im).text((20, 20), mot, 255, f)
    a = np.array(im) > 128
    # distance au bord, par érosions successives
    d, q = np.zeros(a.shape, int), a.copy()
    while q.any():
        d += q
        r = q.copy()
        r[1:] &= q[:-1]; r[:-1] &= q[1:]; r[:, 1:] &= q[:, :-1]; r[:, :-1] &= q[:, 1:]
        q = r
    base = 20 + f.getmetrics()[0]
    larg = f.getlength(mot)
    pts = []
    for y, x in sorted(np.argwhere(d >= max(12, .62 * d.max())), key=lambda p: -d[p[0], p[1]] - .001 * ((p[0] + p[1]) % 7)):
        if d[y, x] >= d[max(0, y - 9):y + 10, max(0, x - 9):x + 10].max() and all((x - u) ** 2 + (y - v) ** 2 > 46 ** 2 for u, v in pts):
            pts.append((x, y))
    for x, y in pts:
        ampoule(((x - 20 - larg / 2) / 400 * t, -.2, z + (base - y) / 400 * t), .042 * t, 7, "#fff0c2")


if __name__ == "__main__":
    n = sys.argv[2]
    l, p = int(sys.argv[3]) if len(sys.argv) > 3 else 500, int(sys.argv[4]) if len(sys.argv) > 4 else 24
    if n == "2":
        enseigne([("THE", 1.06, .8), ("JUNGLES", 0, 1.25)])
        camera((0, -12, .72), (0, 0, .72), 60)
        rendre(sys.argv[1], l, round(l * .42), p, True)
    else:
        enseigne([("THE JUNGLES", 0, 1)])
        camera((0, -12, .28), (0, 0, .36), 55)
        rendre(sys.argv[1], l, round(l * .2), p, True)
