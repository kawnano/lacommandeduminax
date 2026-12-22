"""Plus ou moins : la salle de sport du Gorille, au petit matin. La barre est surchargée, elle plie, il tient. Le « plus » pèse lourd, le « moins » presque rien."""
import math, random
from studio import *
from mathutils import Quaternion

random.seed(7)


# ---------------------------------------------------------------- plier un bras sur 200 degrés sans le déchirer
def affiner(id, expression, regard=(0, 0), fois=2):
    """La même figurine, quatre fois plus de points par tour, arrondis selon leurs normales : les bras se plient sans facettes. Rend son nouvel id."""
    neuf = f"{id}~{fois}"
    f, g = (f"{TMP}/{i}-{expression}-{regard[0]}-{regard[1]}.bin" for i in (id, neuf))
    COU[neuf], HANCHE[neuf] = COU[id], HANCHE[id]
    if os.path.exists(g):
        return neuf
    if not os.path.exists(f):
        subprocess.run(["node", os.path.join(ICI, "figurine.mjs"), id, expression, str(regard[0]), str(regard[1]), f + "~"], check=True)
        os.replace(f + "~", f)
    brut = open(f, "rb").read()
    n, ni = np.frombuffer(brut, np.uint32, 2)
    d = np.frombuffer(brut, np.float32, n * 11, 8).reshape(n, 11).astype(float)
    T = np.frombuffer(brut, np.uint32, ni, 8 + n * 44).reshape(-1, 3).astype(np.int64)
    for _ in range(fois):
        a = np.sort(np.vstack([T[:, [0, 1]], T[:, [1, 2]], T[:, [2, 0]]]), 1)
        u, ou = np.unique(a, axis=0, return_inverse=True)
        ou = ou.reshape(3, -1) + len(d)
        A, B = d[u[:, 0]], d[u[:, 1]]
        m = (A + B) / 2
        p, na, nb = m[:, :3].copy(), A[:, 3:6], B[:, 3:6]
        # Le milieu se pose sur la courbe que dessinent les deux normales (sauf aux arêtes vives).
        pa = p - ((p - A[:, :3]) * na).sum(1)[:, None] * na
        pb = p - ((p - B[:, :3]) * nb).sum(1)[:, None] * nb
        doux = np.clip(((na * nb).sum(1) - 0.2) / 0.4, 0, 1)[:, None]
        m[:, :3] += ((pa + pb) / 2 - p) * 0.75 * doux
        m[:, 3:6] /= np.maximum(np.linalg.norm(m[:, 3:6], axis=1), 1e-6)[:, None]
        d = np.vstack([d, m])
        ab, bc, ca = ou
        T = np.vstack([np.c_[T[:, 0], ab, ca], np.c_[ab, T[:, 1], bc], np.c_[ca, bc, T[:, 2]], np.c_[ab, bc, ca]])
    with open(g + "~", "wb") as s:
        s.write(np.array([len(d), T.size], np.uint32).tobytes() + d.astype(np.float32).tobytes() + T.astype(np.uint32).tobytes())
    os.replace(g + "~", g)
    return neuf


class pli:
    """Plie un membre comme un ressort : ses points suivent une ligne souple qui se courbe peu à peu, sans déchirure même à 180 degrés.
    `axe` : la ligne du membre au repos, de l'épaule à la main ; `r` : son rayon ; `flexions` : (où, longueur du pli, axe multiplié par l'angle en degrés),
    « où » étant une distance le long de l'axe ; `etire` : (début, fin, facteur) pour allonger un morceau ; `dedans(P)` : vrai pour les points permis."""

    def __init__(self, axe, r, flexions, etire=(0, 0, 1), bord=0.08, dedans=None):
        a = np.array(axe, float)
        a = np.vstack([2 * a[0] - a[1], a, 2 * a[-1] - a[-2]])
        c = []
        for i in range(1, len(a) - 2):
            u = np.linspace(0, 1, 40, endpoint=False)[:, None]
            c.append(0.5 * (2 * a[i] + (a[i + 1] - a[i - 1]) * u + (2 * a[i - 1] - 5 * a[i] + 4 * a[i + 1] - a[i + 2]) * u**2 + (3 * a[i] - a[i - 1] - 3 * a[i + 1] + a[i + 2]) * u**3))
        c = np.vstack([*c, a[-2:-1]])
        self.c, self.r, self.bord, self.dedans = c, r, bord, dedans
        pas = np.linalg.norm(np.diff(c, axis=0), axis=1)
        self.s = np.r_[0, np.cumsum(pas)]
        # Au-delà des deux bouts, la ligne continue tout droit.
        av, ap = c[0] - c[1], c[-1] - c[-2]
        self.c = np.vstack([c[0] + av / np.linalg.norm(av) * 0.4, c, c[-1] + ap / np.linalg.norm(ap) * 0.5])
        self.s = np.r_[-0.4, self.s, self.s[-1] + 0.5]
        fin = np.linspace(-0.4, self.s[-1], 400)
        self.c = np.array([np.interp(fin, self.s, self.c[:, k]) for k in range(3)]).T
        self.s = fin
        self.R = np.repeat(np.eye(3)[None], 400, 0)
        for ou, long, (x, y, z) in flexions:
            w = pente(ou - long / 2, ou + long / 2, fin)
            axe_, angle = Vector((x, y, z)).normalized(), math.radians(Vector((x, y, z)).length)
            self.R = np.array([R @ np.array(Quaternion(axe_, angle * k).to_matrix()) for R, k in zip(self.R, w)])
        g = 1 + (etire[2] - 1) * pente(etire[0] - 0.08, etire[0] + 0.08, fin) * (1 - pente(etire[1] - 0.08, etire[1] + 0.08, fin))
        d = np.diff(self.c, axis=0)
        d = np.einsum("nij,nj->ni", self.R[:-1], d) * g[:-1, None]
        self.n = np.vstack([self.c[0], self.c[0] + np.cumsum(d, 0)])

    def __call__(self, P, N):
        pres = np.full(len(P), 9.0)
        ou = np.zeros(len(P), int)
        for i in range(0, len(P), 4000):
            e = np.linalg.norm(P[i : i + 4000, None] - self.c[None], axis=2)
            ou[i : i + 4000], pres[i : i + 4000] = e.argmin(1), e.min(1)
        w = (1 - pente(self.r, self.r + self.bord, pres)) * (self.dedans(P) if self.dedans else 1)
        R = self.R[ou]
        Q = self.n[ou] + np.einsum("nij,nj->ni", R, P - self.c[ou])
        P += (Q - P) * w[:, None]
        N += (np.einsum("nij,nj->ni", R, N) - N) * w[:, None]


# ---------------------------------------------------------------- la salle
MENTHE, JAUNE, CORAIL, NUIT = "#5fcfb6", "#ffcf2e", "#ff5a45", "#1d3b46"
scene("#c9f2e6", 0.24)
camera((0.55, -8.0, 0.55), (0.02, 0, 1.2), 52, flou=((0, -0.5, 1.5), 2.2))

# Le sol en dalles de caoutchouc et le plateau en bois.
for i in range(-5, 6):
    for j in range(-3, 5):
        boite((1.56, 1.56, 0.2), matiere("#2f9c8d" if (i + j) % 2 else "#37a998", 0.7, grain=0.15), (i * 1.58, j * 1.58 + 0.4, -0.34), bord=0.03)
boite((3.7, 3.0, 0.2), matiere(JAUNE, 0.4), (0, -0.1, -0.15), bord=0.06)
for i in range(9):
    boite((0.375, 2.7, 0.2), matiere(["#e9b06f", "#e2a562", "#efba7c"][i % 3], 0.35, vernis=0.4), ((i - 4) * 0.383, -0.1, -0.1), bord=0.018)

# Le mur, sa plinthe, et la grande fenêtre ronde derrière lui.
MUR = 4.6
rond = [(1.75 * math.cos(a), 1.75 * math.sin(a)) for a in (2 * math.pi * i / 96 for i in range(96))]
forme([(-9, -2.7), (9, -2.7), (9, 6), (-9, 6)], 0.3, matiere(MENTHE, 0.75), (0, MUR, 2.45), trous=[rond])
boite((18, 0.2, 1.1), matiere("#38b39f", 0.5), (0, MUR - 0.22, 0.25), bord=0.04)
boite((18, 0.26, 0.12), matiere("#fffaf0", 0.4), (0, MUR - 0.24, 0.84), bord=0.04)
tore(1.78, 0.13, matiere(JAUNE, 0.3, vernis=0.5), (0, MUR - 0.18, 2.45), (90, 0, 0))
for a in (0, 90):
    boite((3.5, 0.09, 0.09), matiere("#fffaf0", 0.4), (0, MUR, 2.45), (0, a, 0), bord=0.02)
panneau(16, 12, matiere("#8fd8ff", lueur=1.25), (0, 14, 3))
for x, z, r in ((-1.1, 2.0, 0.5), (-0.5, 2.15, 0.62), (0.2, 2.0, 0.5), (1.3, 3.3, 0.36), (1.75, 3.4, 0.45), (2.2, 3.3, 0.35)):
    sphere(r, matiere("#ffffff", 0.9, lueur=0.9), (x * 1.25, 11, z + 0.75), taille=(1.3, 0.6, 0.8))

# Les espaliers en bois, de chaque côté.
bois = matiere("#f0b878", 0.45, vernis=0.3)
for c in (-1, 1):
    for x in (2.15, 3.45):
        boite((0.14, 0.2, 4.6), bois, (c * x, MUR - 0.45, 1.95), bord=0.04)
    for k in range(11):
        tube([(c * 2.15, MUR - 0.5, 0.1 + k * 0.4), (c * 3.45, MUR - 0.5, 0.1 + k * 0.4)], 0.055, bois)

# Le râtelier d'haltères, au fond.
def haltere(ou, coul, r=0.17, tourne=(0, 0, 0)):
    x, y, z = ou
    for c in (-1, 1):
        cylindre(r, 0.17, matiere(coul, 0.35, vernis=0.4), (x, y + c * 0.17, z), (90, 0, 0), bord=0.045, cotes=40)
    cylindre(0.045, 0.3, matiere("#e8eef0", 0.25, metal=1), (x, y, z), (90, 0, 0))


for c in (-1, 1):
    for k, z in enumerate((0.42, 0.98)):
        boite((2.0, 0.6, 0.08), matiere("#fffaf0", 0.4), (c * 2.35, 2.9, z - 0.23), (12, 0, 0), bord=0.03)
        for i in range(4):
            haltere((c * 2.35 + (i - 1.5) * 0.46, 2.85, z), [CORAIL, JAUNE, "#2f7fe0", "#ffffff"][(i + k * 2) % 4], 0.2 - k * 0.03)
    for x in (1.42, 3.28):
        boite((0.12, 0.5, 1.3), matiere("#fffaf0", 0.4), (c * x, 2.95, 0.4), bord=0.04)


# Les anneaux de gymnastique, qui pendent du plafond.
for x, z in ((1.42, 3.72), (2.0, 3.66)):
    tore(0.2, 0.045, bois, (x, 2.2, z), (90, 0, 12))
    boite((0.07, 0.03, 3), matiere(CORAIL, 0.6), (x, 2.2, z + 1.7), bord=0.01)

# ---------------------------------------------------------------- les poids en fonte : « plus » est énorme, « moins » minuscule
def poids(ou, t, coul, signe, tourne=0):
    o = [tour([(0, 0), (0.3, 0), (0.42, 0.03), (0.5, 0.12), (0.56, 0.3), (0.57, 0.46), (0.52, 0.66), (0.4, 0.82), (0.26, 0.9), (0, 0.93)], matiere(coul, 0.32, vernis=0.6), ou, (0, 0, tourne), t)]
    a = math.radians(tourne)
    ici = lambda x, y, z: (ou[0] + t * (x * math.cos(a) - y * math.sin(a)), ou[1] + t * (x * math.sin(a) + y * math.cos(a)), ou[2] + t * z)
    tube([ici(*p) for p in ((-0.3, 0, 0.7), (-0.36, 0, 0.98), (-0.27, 0, 1.22), (0, 0, 1.3), (0.27, 0, 1.22), (0.36, 0, 0.98), (0.3, 0, 0.7))], 0.095 * t, matiere(coul, 0.32, vernis=0.6), lisse=True)
    cylindre(0.37, 0.1, matiere("#fffaf0", 0.4), ici(0, -0.52, 0.46), (90, 0, tourne), bord=0.03, taille=t)
    e, l = 0.075, 0.235
    croix = [(-l, -e), (-e, -e), (-e, -l), (e, -l), (e, -e), (l, -e), (l, e), (e, e), (e, l), (-e, l), (-e, e), (-l, e)] if signe else [(-l, -e), (l, -e), (l, e), (-l, e)]
    forme(croix, 0.12, matiere(NUIT, 0.35), ici(0, -0.57, 0.46), (90, 0, tourne), taille=t)
    return o


poids((-1.15, -1.3, -0.24), 0.98, JAUNE, True, 12)
poids((1.2, -1.35, -0.24), 0.56, CORAIL, False, -12)

# ---------------------------------------------------------------- le Gorille et sa barre
def bras(c):
    return pli([(c * 0.6, -0.1, 1.32), (c * 0.76, -0.1, 1.02), (c * 0.87, -0.14, 0.72), (c * 0.79, -0.29, 0.38), (c * 0.735, -0.42, 0.2)], 0.3, [(0.1, 0.5, (0, -c * 88, 0)), (0.6, 0.42, (14, -c * 122, 0))], (0.3, 0.85, 1.34), 0.06,
               lambda P: pente(0.43 + 0.02 * pente(0.7, 0.9, P[:, 2]), 0.5 + 0.12 * pente(0.7, 0.9, P[:, 2]), P[:, 0] * c))


poing = np.array([[0.735, -0.41, 0.2]])
bras(1)(poing, np.zeros((1, 3)))
hx, hy, hz = poing[0]
with sans_salle():
    figurine(affiner("gorille", "effort"), "effort", poses=(bras(1), bras(-1)), grosse_tete=1.1)
    # La barre plie sous la charge, de plus en plus vers les bouts.
    BOUT = 2.0
    plie = lambda x: hz + 0.13 - 0.17 * max(0, (abs(x) - 0.7) / (BOUT - 0.7)) ** 1.7
    acier = matiere("#e6eef2", 0.18, metal=1)
    tube([(x, hy, plie(x)) for x in np.linspace(-BOUT, BOUT, 61)], 0.055, acier)

    def disque(x, r, e, coul):
        c = 1 if x > 0 else -1
        m = matiere(coul, 0.35, vernis=0.5)
        a = math.degrees(math.atan2(plie(x + 0.01) - plie(x - 0.01), 0.02))
        h = e / 2
        profil = [(0.06, -h * 0.7), (r * 0.3, -h * 0.7), (r * 0.34, -h * 0.35), (r * 0.74, -h * 0.35), (r * 0.8, -h), (r - 0.03, -h), (r, -h + 0.03), (r, h - 0.03), (r - 0.03, h), (r * 0.8, h), (r * 0.74, h * 0.35), (r * 0.34, h * 0.35), (r * 0.3, h * 0.7), (0.06, h * 0.7)]
        tour(profil, m, (x, hy, plie(x)), (0, 90 - a, 0), bord=0.012)
        cylindre(r * 0.2, e * 0.9, acier, (x, hy, plie(x)), (0, 90 - a, 0), bord=0.02)

    for c in (-1, 1):
        x = c * (hx + 0.3)
        cylindre(0.08, 0.07, acier, (x - c * 0.03, hy, plie(x)), (0, 90, 0))
        for r, e, coul in ((0.3, 0.085, "#fbfaf4"), (0.4, 0.1, "#22b05e"), (0.4, 0.1, "#22b05e"), (0.5, 0.12, JAUNE), (0.6, 0.135, "#2472e8")):
            x += c * e / 2
            disque(x, r, e, coul)
            x += c * (e / 2 + 0.012)
        cylindre(0.085, 0.09, matiere(CORAIL, 0.3), (x + c * 0.05, hy, plie(x)), (0, 90, 0))
    # La magnésie qui s'échappe des mains.
    for c in (-1, 1):
        for _ in range(20):
            a, d = random.uniform(0, 6.28), random.uniform(0.17, 0.5) * random.uniform(0.6, 1)
            sphere(random.choice((0.006, 0.008, 0.012, 0.016)), matiere("#ffffff", 1, lueur=0.3), (c * hx + math.cos(a) * d, hy - 0.12 + random.uniform(-0.15, 0.1), hz + 0.05 + math.sin(a) * d))
    # La sueur qui saute.
    for x, z, a, t in ((-0.62, 2.12, 50, 1), (-0.78, 1.93, 70, 0.7), (0.62, 2.14, -50, 1), (0.8, 1.96, -72, 0.75), (-0.44, 2.3, 25, 0.75), (0.46, 2.3, -25, 0.7)):
        tour([(0, 0), (0.035, 0.012), (0.05, 0.045), (0.045, 0.085), (0.02, 0.14), (0, 0.18)], matiere("#2fa2ff", 0.1, vernis=1, lueur=0.2), (x, -0.45, z), (180, a, 0), t)

# ---------------------------------------------------------------- la lumière : le soleil du matin, du blanc partout
zone((-3.4, -5.6, 4.6), (0, 0, 1.5), 600, "#fff0d0", 1.5)
zone((3.8, -5, 2.2), (0.2, 0, 1.5), 130, "#a9ecff", 2.4)
zone((0.6, 2.4, 5.2), (0, -0.2, 1.9), 560, "#fff1c4", 1.6)
zone((-2.6, 1.8, 6.4), (0.5, 4.6, 1.5), 330, "#fff3cf", 1.2)
rendre("plus")
