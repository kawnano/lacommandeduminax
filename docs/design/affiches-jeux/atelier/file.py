"""La file : le train du grand huit plonge vers nous dans le soir doré ; chacun son wagon, son numéro, et sa façon de vivre la descente."""
import math, random
from studio import *

random.seed(7)
s = scene("#dfe2ff", 0.62)
camera((0.5, -7.5, 1.7), (0.06, 0, 1.27), 32, flou=((-0.6, -0.9, 1.5), 4.5))
s.camera.rotation_euler.rotate_axis("Z", math.radians(-5))


def ciel(*etapes):
    n = s.world.node_tree
    c, x, r = (n.nodes.new("ShaderNode" + k) for k in ("TexCoord", "SeparateXYZ", "ValToRGB"))
    n.links.new(c.outputs["Generated"], x.inputs[0])
    n.links.new(x.outputs["Z"], r.inputs[0])
    # l'appareil photo voit le dégradé ; les figurines et les wagons reçoivent une lumière claire, pour garder leurs vraies couleurs
    f, g, mel, voit = n.nodes["Background"], n.nodes.new("ShaderNodeBackground"), n.nodes.new("ShaderNodeMixShader"), n.nodes.new("ShaderNodeLightPath")
    n.links.new(r.outputs[0], g.inputs[0])
    n.links.new(voit.outputs["Is Camera Ray"], mel.inputs[0])
    n.links.new(f.outputs[0], mel.inputs[1])
    n.links.new(g.outputs[0], mel.inputs[2])
    n.links.new(mel.outputs[0], n.nodes["World Output"].inputs[0])
    e = r.color_ramp.elements
    e[0].position, e[0].color = etapes[0][0], (*lin(etapes[0][1]), 1)
    e[1].position, e[1].color = etapes[-1][0], (*lin(etapes[-1][1]), 1)
    for p, k in etapes[1:-1]:
        e.new(p).color = (*lin(k), 1)


ciel((0.0, "#fff3b8"), (0.09, "#ffdf8e"), (0.2, "#ffab84"), (0.34, "#ff86a8"), (0.55, "#b884ee"), (0.8, "#7a86f5"))


def soleil(vers, force, couleur, doux=2.0):
    l = bpy.data.lights.new("soleil", "SUN")
    l.energy, l.color, l.angle = force, lin(couleur), math.radians(doux)
    o = bpy.data.objects.new("soleil", l)
    o.rotation_euler = Vector(vers).to_track_quat("-Z", "Y").to_euler()
    bpy.context.scene.collection.objects.link(o)


# ---------------------------------------------------------------- la voie, du bas (sous nos pieds) jusqu'à la crête
POINTS = [(0.6, -9.5, -6.6), (-1.0, -5.2, -3.3), (-1.6, -1.9, -1.05), (-0.9, 0, 0.12), (0.15, 0.95, 0.6), (1.2, 1.8, 1.25), (1.9, 2.9, 2.1), (1.55, 4.2, 3.2), (-0.1, 5.4, 3.95), (-1.4, 7.8, 5.0), (0.6, 11.5, 6.0), (4, 15, 4.0), (9, 18, 1), (17, 19, -2)]


def courbe(pts, n=40):
    q = [Vector(p) for p in pts]
    q = [q[0] * 2 - q[1], *q, q[-1] * 2 - q[-2]]
    out = []
    for i in range(1, len(q) - 2):
        a, b, c, d = q[i - 1 : i + 3]
        for k in range(n):
            t = k / n
            out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t**3))
    return out + [q[-2]]


PENCHE = 0.3  # le roulis dans les virages
VOIE = courbe(POINTS)
LONG = [0.0]
for a, b in zip(VOIE, VOIE[1:]):
    LONG.append(LONG[-1] + (b - a).length)


def repere(i):
    """La voie au point i : sa place et ses axes (droite, arrière, haut), penchée dans les virages."""
    a, b, c = VOIE[max(0, i - 12)], VOIE[i], VOIE[min(len(VOIE) - 1, i + 12)]
    t = (c - a).normalized()  # vers l'arrière du train
    u, v = (b - a).normalized(), (c - b).normalized()
    vir = u.cross(v).z
    r = t.cross(Vector((0, 0, 1))).normalized()
    h = (r.cross(t) + r * vir * -PENCHE).normalized()
    r = t.cross(h).normalized()
    return Matrix(((r.x, t.x, h.x, b.x), (r.y, t.y, h.y, b.y), (r.z, t.z, h.z, b.z), (0, 0, 0, 1)))


def a_distance(d):
    return repere(min(range(len(LONG)), key=lambda i: abs(LONG[i] - d)))


CREME, ROUGE, OR, WAGON = "#fff1da", "#ef3550", "#ffce3d", "#6a45cf"
R = [repere(i) for i in range(0, len(VOIE), 4)]
for x in (-0.62, 0.62):
    tube([m @ Vector((x, 0, 0)) for m in R], 0.085, matiere(CREME, 0.3, vernis=0.4))
tube([m @ Vector((0, 0, -0.62)) for m in R], 0.2, matiere(ROUGE, 0.35, vernis=0.4))
d = 0.2
while d < LONG[-1]:
    m = a_distance(d)
    tube([m @ Vector(p) for p in ((-0.62, 0, -0.03), (-0.3, 0, -0.34), (0, 0, -0.5), (0.3, 0, -0.34), (0.62, 0, -0.03))], 0.06, matiere(ROUGE, 0.35, vernis=0.4))
    d += 0.62
for k in (5.5, 12.5, 17.0, 20.0, 24.0, 28.0):  # les piliers
    m = a_distance(k)
    p = m @ Vector((0, 0, -0.75))
    for c in (-1, 1):
        tube([p, (p.x + c * 1.6, p.y + 0.6, -16)], 0.13, matiere(CREME, 0.4))
    for q in range(1, 6):
        z = p.z - q * 2.3
        e = 1.6 * (p.z - z) / (p.z + 16)
        tube([(p.x - e, p.y + 0.3, z), (p.x + e, p.y + 0.3, z)], 0.07, matiere(CREME, 0.4))


# ---------------------------------------------------------------- un wagon : une coque ronde, son bord doré, son numéro
def coque(profil, m, hx, hy, monte=0.0, n=3.2):
    """Une cuve aux coins ronds : `profil` = [(échelle, hauteur)] ; `monte` : l'arrière plus haut que l'avant."""
    K, v, f = 64, [], []
    for e, z in profil:
        for i in range(K):
            a = 2 * math.pi * i / K
            c, q = math.cos(a), math.sin(a)
            x, y = math.copysign(abs(c) ** (2 / n), c), math.copysign(abs(q) ** (2 / n), q)
            v.append((x * e * hx, y * e * hy, z + monte * pente(-0.5, 1.0, np.float64(y * e)) * pente(0.2, 0.85, np.float64(z))))
    for k in range(len(profil) - 1):
        for i in range(K):
            f.append((k * K + i, k * K + (i + 1) % K, (k + 1) * K + (i + 1) % K, (k + 1) * K + i))
    f.append(tuple(range((len(profil) - 1) * K, len(profil) * K)))
    me = bpy.data.meshes.new("coque")
    me.from_pydata([[float(c) for c in p] for p in v], [], f)
    o = _maille_(me, m)
    return o, v


def _maille_(me, m):
    me.materials.append(m if isinstance(m, bpy.types.Material) else matiere(m))
    me.shade_smooth()
    o = bpy.data.objects.new("v", me)
    bpy.context.scene.collection.objects.link(o)
    return o


def wagon(M, numero, tete=False, corps=WAGON):
    """Dans son repère : x à droite, -y vers l'avant, z vers le haut, posé sur les rails."""
    pieces = []
    P = pieces.append
    c = matiere(corps, 0.28, vernis=0.7)
    hx, hy = 1.0, 0.98
    o, v = coque([(0.55, 0.13), (0.78, 0.13), (0.88, 0.2), (0.95, 0.36), (1.0, 0.62), (1.0, 0.86), (0.985, 0.92), (0.94, 0.92), (0.92, 0.86), (0.9, 0.6), (0.86, 0.32), (0.5, 0.3)], c, hx, hy, 0.42)
    P(o)
    bord = v[6 * 64 : 7 * 64]
    P(tube([(x * 0.99, y * 0.99, z + 0.02) for x, y, z in bord], 0.05, matiere(OR, 0.22, metal=0.25), ferme=True))
    P(tube([(x * 1.0, y * 1.0, z - 0.27) for x, y, z in v[3 * 64 : 4 * 64]], 0.035, matiere(CREME, 0.35), ferme=True))
    # le dossier et son coussin
    P(boite((1.5, 0.22, 1.35), c, (0, 0.8, 1.15), (-8, 0, 0), bord=0.11))
    for i in range(3):  # trois boudins
        P(boite((1.3, 0.24, 0.4), matiere("#ff6a7d", 0.55), (0, 0.6 + i * 0.053, 0.78 + i * 0.375), (-8, 0, 0), bord=0.115))
    # la barre de sécurité
    P(tube([(-0.93, 0.1, 0.95), (-0.9, -0.35, 1.12), (-0.72, -0.56, 1.16), (0.72, -0.56, 1.16), (0.9, -0.35, 1.12), (0.93, 0.1, 0.95)], 0.055, matiere(OR, 0.22, metal=0.25), lisse=True))
    P(cylindre(0.1, 1.05, matiere("#3b2a55", 0.6), (0, -0.57, 1.16), (0, 90, 0), bord=0.05))
    # les roues
    for x in (-0.66, 0.66):
        for y in (-0.55, 0.55):
            P(cylindre(0.2, 0.16, matiere("#33264a", 0.4), (x, y, 0.13), (0, 90, 0), bord=0.05))
            P(cylindre(0.09, 0.19, matiere(OR, 0.3, metal=0.25), (x, y, 0.13), (0, 90, 0), bord=0.03))
    # sur le flanc de la coque : la plaque du numéro, tournée vers nous, et les phares de part et d'autre
    def flanc(o, angle, z, dehors, leve=82):
        q = math.radians(angle)
        e = 0.97 / (abs(math.sin(q)) ** 3.2 + abs(math.cos(q)) ** 3.2) ** (1 / 3.2) + dehors
        bpy.context.view_layer.update()
        o.matrix_world = Matrix.Translation((math.sin(q) * e, -math.cos(q) * e, z)) @ Matrix.Rotation(q, 4, "Z") @ Matrix.Rotation(math.radians(leve), 4, "X") @ o.matrix_world
        P(o)

    v = M.inverted() @ s.camera.matrix_world.translation
    k = max(-42.0, min(42.0, math.degrees(math.atan2(v.x, -v.y))))
    flanc(cylindre(0.46, 0.12, matiere(OR, 0.25, metal=0.25), bord=0.04), k, 0.6, 0.02)
    flanc(cylindre(0.39, 0.12, matiere("#fffaf0", 0.4), bord=0.02), k, 0.6, 0.05)
    flanc(texte(str(numero), matiere("#4b22a8", 0.35), 1.1 if numero < 10 else 0.9, 0.05, tourne=(0, 0, 0)), k, 0.6, 0.12)
    if tete:
        for d in (-55, 55):
            flanc(cylindre(0.17, 0.14, matiere(OR, 0.25, metal=0.25), bord=0.04), k + d, 0.55, 0)
            flanc(sphere(0.125, matiere("#fff3c4", lueur=3), taille=(1, 1, 0.6)), k + d, 0.55, 0.05)
        P(tube([(-0.95, -0.6, 0.17), (-0.8, -0.98, 0.15), (0.8, -0.98, 0.15), (0.95, -0.6, 0.17)], 0.085, matiere(CREME, 0.3, vernis=0.5), lisse=True))
    bpy.context.view_layer.update()
    for o in pieces:
        o.matrix_world = M @ o.matrix_world


class Corps:
    """Sait quels points d'une figurine sont ses bras, ses mains, ses jambes : les pièces d'un seul tenant (main, chaussure, tampon) suivent en bloc,
    sans se déchirer, et le vêtement se plie en douceur. `buste` : (demi-largeur, demi-profondeur) du tronc ; `hanche` : la hauteur du pli."""

    def __init__(self, id, buste=(0.37, 0.37), hanche=0.52, epaule=(0.42, 0.0, 1.02), coude=0.78, cou=None):
        f = f"{TMP}/{id}-neutre-0-0.bin"
        if not os.path.exists(f):
            bpy.data.objects.remove(figurine(id))
        brut = open(f, "rb").read()
        n, ni = np.frombuffer(brut, np.uint32, 2)
        P = np.frombuffer(brut, np.float32, n * 11, 8).reshape(n, 11)[:, [0, 2, 1]].astype(float) * (1, -1, 1)
        P[:, 2] -= P[:, 2].min()
        T = np.frombuffer(brut, np.uint32, ni, 8 + n * 44).reshape(-1, 3).astype(int)
        w = np.unique(np.round(P, 4), axis=0, return_inverse=True)[1].ravel()
        E = w[np.r_[T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]]
        E = E[E[:, 0] != E[:, 1]]
        chef = np.arange(w.max() + 1)
        while True:
            q = chef.copy()
            m = np.minimum(chef[E[:, 0]], chef[E[:, 1]])
            np.minimum.at(q, E[:, 0], m)
            np.minimum.at(q, E[:, 1], m)
            q = q[q]
            if (q == chef).all():
                break
            chef = q
        self.P, self.w, self.E, self.piece = P, w, E, chef[w]
        self.epaule, self.coude, self.hanche = epaule, coude, hanche
        self.haut = cou or epaule[2] + 0.14
        self.poids = {}
        for c in (-1, 1):
            x, y, z = P[:, 0] * c, P[:, 1], P[:, 2]
            hors = (x / buste[0]) ** 2 + (y / buste[1]) ** 2
            self.poids["bras", c] = self._doux((x > 0.29) * (hors > 1.12) * (y < 0.28) * (z < self.haut) * ((z > 0.4) | (x > 0.43)), 7)
            self.poids["avant", c] = self.poids["bras", c] * self._doux(z < coude, 5)
            self.poids["jambe", c] = self._doux((x > 0) * (z < hanche) * (y < 0.24), 3, hanche - 0.05)
            self.poids["pied", c] = self._doux((x > 0) * (z < 0.3) * (y < 0.24), 2, 0.25)
        for c in (-1, 1):  # un bras n'est pas une jambe
            self.poids["jambe", c] = self.poids["jambe", c] * (self.poids["bras", c] < 0.5)
            self.poids["pied", c] = self.poids["pied", c] * (self.poids["bras", c] < 0.5)

    def _doux(self, choix, tours, sous=9.0):
        """0 ou 1 point par point → un poids doux : une petite pièce entière d'un seul poids, une grande lissée le long de sa surface.
        Une pièce qui commence plus haut que `sous` ne bouge pas (le bas du pull ne suit pas les jambes)."""
        n = self.w.max() + 1
        v = np.zeros(n)
        np.maximum.at(v, self.w, choix.astype(float))
        nb = np.maximum(np.bincount(self.E.ravel(), minlength=n), 1)
        for _ in range(tours):
            t = np.bincount(self.E[:, 0], v[self.E[:, 1]], n) + np.bincount(self.E[:, 1], v[self.E[:, 0]], n)
            v = 0.4 * v + 0.6 * t / nb
        v = v[self.w]
        for p in np.unique(self.piece):
            g = self.piece == p
            e = self.P[g].max(0) - self.P[g].min(0)
            if self.P[g, 2].min() > sous:
                v[g] = 0
            elif e[0] < 0.45 and e[1] < 0.5:  # main, chaussure, tampon, mallette
                v[g] = choix[g].mean() > 0.5
        return v

    def _pli(self, nom, c, pivot, tourne):
        def f(P, N):
            _t(P, N, self.poids[nom, c], pivot, rotation(*tourne))

        return f

    def bras(self, c, avant=(0, 0, 0), tout=(0, 0, 0), long=0.0):
        """`avant` plie l'avant-bras au coude, `tout` lève le bras depuis l'épaule, `long` l'étire (un bras de dessin animé)."""
        x, y, z = self.epaule

        def etire(P, N):
            P[:, 2] -= long * self.poids["bras", c] * (1 - pente(self.coude - 0.05, z, P[:, 2]))

        return [self._pli("avant", c, (c * (x + 0.16), y, self.coude), avant), etire, self._pli("bras", c, (c * x, y, z), tout)]

    def tenu(self, c, points, avant=(0, 0, 0), tout=(0, 0, 0), long=0.0):
        """Où vont des points tenus par la main (repère de la figurine)."""
        x, y, z = self.epaule
        P = np.array(points, float).reshape(-1, 3)
        q = (c * (x + 0.16), y, self.coude)
        P = (P - q) @ rotation(*avant).T + q - (0, 0, long)
        q = (c * x, y, z)
        return (P - q) @ rotation(*tout).T + q

    def jambe(self, c, avance, pied=0):
        """`avance` en degrés, positif = devant ; `pied` positif = pointe en bas."""
        return [self._pli("pied", c, (c * 0.2, 0.02, 0.3), (pied, 0, 0)), self._pli("jambe", c, (c * 0.18, 0, self.hanche), (-avance, 0, 0))]


def _t(P, N, w, pivot, R):
    p = np.array(pivot)
    P += ((P - p) @ R.T + p - P) * w[:, None]
    N += (N @ R.T - N) * w[:, None]


# ---------------------------------------------------------------- le train et ses passagers
TETE, PAS = LONG[3 * 40], 2.6
PLACES = [a_distance(TETE + k * PAS) for k in range(4)]
for k, n in enumerate((7, 24, 58, 93)):
    wagon(PLACES[k], n, k == 0)


def assis(k, id, expression, taille=1.0, bas=0.32, penche=-10, corps=25, cote=0.0, recul=0.12, incline=0, dx=0, dz=0, **suite):
    """Une figurine dans le wagon k, calée contre le dossier : le corps se tourne d'un quart vers nous (`corps`), la tête fait le reste.
    `dx`, `dz` : de combien de degrés son visage s'écarte de l'appareil photo ; `incline` : la tête penchée de côté."""
    M = PLACES[k] @ Matrix.Translation((0, recul, bas)) @ Euler([math.radians(penche), math.radians(cote), 0]).to_matrix().to_4x4() @ Matrix.Scale(taille, 4)
    v = M.inverted() @ s.camera.matrix_world.translation - Vector((0, 0, 1.6))
    lacet = math.degrees(math.atan2(v.x, -v.y))
    tour_ = max(-corps, min(corps, lacet))
    o = figurine(id, expression, taille=taille, tete=(-math.degrees(math.atan2(v.z, math.hypot(v.x, v.y))) + dz, incline, lacet - tour_ + dx), **suite)
    o.matrix_world = M @ Matrix.Rotation(math.radians(tour_), 4, "Z")
    return o


def bras_leves(o, manche, bord, peau, epaule=(0.36, 0.02, 0.98), bracelet=None, haut=(1.0, 1.0)):
    """Deux bras en l'air, mains ouvertes, à la place de ceux du modèle (repère de la figurine)."""
    pieces = []
    for c, h in zip((-1, 1), haut):
        x, y, z = epaule
        a, b, m = Vector((c * x, y, z)), Vector((c * (x + 0.36), y - 0.04, z + 0.16)), Vector((c * (x + 0.62), y - 0.14, z + 0.8 * h))
        pieces += [tube([a - (b - a) * 0.4, a, a.lerp(b, 0.62)], 0.155, matiere(manche, 0.5)), tube([a.lerp(b, 0.55), a.lerp(b, 0.68)], 0.168, matiere(bord, 0.5))]
        pieces += [tube([a, b, m], 0.095, matiere(peau, 0.5), lisse=True), sphere(0.14, matiere(peau, 0.5), m + Vector((0, 0, 0.1)), taille=(1, 0.8, 1.05))]
        for i, e in enumerate((-34, -11, 12, 35)):
            r = Euler((0, math.radians(e + c * 8), 0)).to_matrix() @ Vector((0, 0, 1))
            p = m + Vector((0, 0, 0.1))
            pieces.append(tube([p + r * 0.08, p + r * (0.24 if i in (1, 2) else 0.215)], 0.044, matiere(peau, 0.5)))
        pieces.append(tube([m + Vector((-c * 0.08, 0, 0.06)), m + Vector((-c * 0.2, -0.02, 0.14))], 0.046, matiere(peau, 0.5)))
        if bracelet:
            pieces.append(tube([b.lerp(m, 0.62), b.lerp(m, 0.78)], 0.115, matiere(bracelet, 0.6)))
    bpy.context.view_layer.update()
    for q in pieces:
        q.matrix_world = o.matrix_world @ q.matrix_world


champion = Corps("coureur", (0.36, 0.34), 0.45, epaule=(0.38, 0, 1.0), coude=0.8)
sans_bras = ~((np.abs(champion.P[:, 0]) > 0.35) & (champion.P[:, 2] > 0.42) & (champion.P[:, 2] < 1.02) | (champion.P[:, 1] > 0.42) & (champion.P[:, 2] < 1.1))
for p in np.unique(champion.piece):  # la tablette et les bracelets partent avec
    g = champion.piece == p
    m = (champion.P[g].min(0) + champion.P[g].max(0)) / 2
    if abs(m[0]) > 0.36 and m[2] < 1.25:
        sans_bras &= ~g
# FIN POSES
with sans_salle():
    assis(0, "ours", "choque", 0.98, incline=6, grosse_tete=1.08)
    o = assis(1, "coureur", "rire", 1.0, incline=-6, grosse_tete=1.08, garder=lambda P: sans_bras)
    bras_leves(o, "#f2b92c", "#27366f", "#c98d63", bracelet="#e2352a")
    assis(2, "parrain", "blase", 1.0, grosse_tete=1.1)
    assis(3, "nain", "fourire", 1.55, bas=0.45)
    # le miel de l'Ours s'envole
    miel = matiere("#ffab1f", 0.12, vernis=0.8)
    for x, y, z, r in ((0.62, -0.62, 1.36, 0.06), (0.93, -0.55, 1.5, 0.085), (1.12, -0.45, 1.75, 0.06), (1.42, -0.3, 1.98, 0.08)):
        g = sphere(r, miel, taille=(0.85, 0.85, 1.5))
        g.matrix_world = PLACES[0] @ Matrix.Translation((x, y, z)) @ Matrix.Rotation(math.radians(24), 4, "Y") @ Matrix.Diagonal((0.85, 0.85, 1.5, 1))


def ticket(numero, ou, tourne, taille=1.0):
    """Le ticket du jeu : carton doré, deux encoches, son numéro."""
    pts = []
    for cx, cy, a0, a1, r in ((0.5, -0.3, -90, 0, 0.06), (0.56, 0, 270, 90, -0.09), (0.5, 0.3, 0, 90, 0.06), (-0.5, 0.3, 90, 180, 0.06), (-0.56, 0, 90, -90, -0.09), (-0.5, -0.3, 180, 270, 0.06)):
        for i in range(9):
            a = math.radians(a0 + (a1 - a0) * i / 8)
            if r > 0:
                pts.append((cx - math.copysign(r, cx) + (r * math.cos(a)) + math.copysign(0.06, cx), cy - math.copysign(r, cy) + r * math.sin(a) + math.copysign(0.02, cy)))
            else:
                a = math.radians(-90 + 180 * i / 8) if cx > 0 else math.radians(90 - 180 * i / 8)
                pts.append((cx - math.copysign(0.09 * math.cos(a), cx), 0.09 * math.sin(a) * (1 if cx > 0 else 1)))
    M = Matrix.Translation(ou) @ Euler([math.radians(a) for a in tourne]).to_matrix().to_4x4() @ Matrix.Scale(taille, 4)
    for o in (forme(pts, 0.05, matiere("#ffd34d", 0.4), tourne=(90, 0, 0)), boite((0.74, 0.02, 0.42), "#fffaf0", (0, -0.03, 0), bord=0.008), texte(numero, matiere("#4b22a8", 0.4), 0.66, 0.02, ou=(0, -0.045, 0))):
        bpy.context.view_layer.update()
        o.matrix_world = M @ o.matrix_world


ticket("12", (-2.3, 0.6, 3.1), (12, 18, 22), 0.9)
ticket("88", (2.35, 0.2, 1.35), (-14, -24, -20), 0.85)
ticket("41", (-2.3, -1.3, 0.5), (20, -20, 26), 0.65)

# ---------------------------------------------------------------- le parc, tout en bas
bpy.context.view_layer.update()
sol = -16
cylindre(140, 0.4, matiere("#f7a184", 0.9), (0, 90, sol - 0.2), bord=0)
arbres = [sphere(1, matiere(c, 0.9), (0, -60, -40)) for c in ("#e8788a", "#f08d82", "#d9688f", "#ffb184")]
for i in range(110):
    y = random.uniform(27, 115)
    x = random.uniform(-0.75, 0.75) * y + random.uniform(-4, 4)
    r = random.uniform(0.9, 1.9)
    copie(random.choice(arbres), (x, y, sol + r * 0.75), taille=(r, r, r * 1.15))
# la grande roue, au loin, d'un seul ton
roue, X, Y, Z = matiere("#ffd9c4", 0.7), -11.5, 40, 3.5
for q in (-0.7, 0.7):
    tore(9.5, 0.2, roue, (X, Y + q, Z), (90, 0, 0))
for i in range(14):
    a = 2 * math.pi * i / 14
    tube([(X, Y, Z), (X + 9.5 * math.cos(a), Y, Z + 9.5 * math.sin(a))], 0.09, roue)
    tour([(0, -1.6), (0.8, -1.5), (0.95, -0.8), (0.75, -0.2), (0, 0)], roue, (X + 9.5 * math.cos(a), Y, Z + 9.5 * math.sin(a)))
for q in (-1, 1):
    tube([(X, Y + 1, Z), (X + q * 6, Y + 1, sol)], 0.35, roue)

# des nuages roses
nuage = matiere("#ffe9df", 0.9, lueur=0.18)
for x, y, z, k in ((-19, 70, 24, 3.2), (5, 80, 17, 3.0), (24, 70, 6, 3.6)):
    for dx, dz, r in ((-1.9, 0, 0.75), (-0.9, 0.45, 1.05), (0.2, 0.7, 1.25), (1.3, 0.3, 0.95), (2.2, 0, 0.65)):
        sphere(r * k, nuage, (x + dx * k, y, z + dz * k), taille=(1, 0.7, 0.8))

soleil((0.8, 0.6, -0.5), 3.6, "#ffdca6", 3)
zone((-2.4, -7.5, 3.2), (0, 0, 1.6), 420, "#fff4e8", 3)
zone((4.2, 4.6, 7.5), (0.6, 1, 1.8), 900, "#ffb3cf", 3)
rendre("file", salle=True)
