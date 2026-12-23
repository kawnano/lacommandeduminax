"""L'animation : des acteurs (figurines reposées à chaque image), des courbes de temps, et le rendu d'une suite d'images."""
import atexit, json
from kit import *
from kit import _t
from outils import _objet, _maille, _poser, _tourner

IPS = 24
_srv = None


def _visage(**q):
    global _srv
    if _srv is None:
        _srv = subprocess.Popen(["node", os.path.join(os.path.dirname(os.path.abspath(__file__)), "visage.mjs"), RACINE], stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True)
        atexit.register(_srv.kill)
    f = f"{TMP}/visage-{os.getpid()}.bin"
    _srv.stdin.write(json.dumps({**q, "sortie": f}) + "\n"); _srv.stdin.flush()
    assert _srv.stdout.readline().strip() == "ok", q
    return open(f, "rb").read()


# ---- le temps
def borne(x, a=0.0, b=1.0): return max(a, min(b, x))
def rampe(t, a, b): return borne((t - a) / (b - a)) if b > a else float(t >= a)
def doux(t, a=0.0, b=1.0):
    x = rampe(t, a, b); return x * x * (3 - 2 * x)
def vif(t, a, b): return 1 - (1 - rampe(t, a, b)) ** 3
def lent(t, a, b): return rampe(t, a, b) ** 2.4
def rebond(t, a, b, force=1.7):
    """Dépasse un peu puis se pose."""
    x = rampe(t, a, b) - 1; return 1 + (force + 1) * x ** 3 + force * x * x
def melange(a, b, k): return tuple(p + (q - p) * k for p, q in zip(a, b)) if isinstance(a, (tuple, list)) else a + (b - a) * k
def cles(t, *paires, f=doux):
    """Une valeur qui passe par des étapes (temps, valeur)."""
    if t <= paires[0][0]: return paires[0][1]
    for (a, x), (b, y) in zip(paires, paires[1:]):
        if t <= b: return melange(x, y, f(t, a, b))
    return paires[-1][1]
def tremble(t, force, graine=0, vite=7.0):
    from mathutils import noise
    return tuple(noise.noise(Vector((t * vite, graine * 7.3 + i * 3.1, 0.5))) * force for i in range(3))
def cligne(t, *quand):
    return max([0.0] + [1 - abs(t - q - 0.07) / 0.09 for q in quand])


class Acteur:
    """Une figurine qui joue : `poser` la remet en forme, sans recréer sa matière ni son maillage."""

    def __init__(self, id, taille=1.0, garder=None, eclat=1.0, accessoires=None):
        self.id, self.taille, self.garder, self.eclat, self.o, self.accessoires, self.acc = id, taille, garder, eclat, None, accessoires, []
        self.memo = {}

    def poser(self, expr="neutre", vers=None, k=0.0, regard=(0, 0), ferme=0.0, bouche=0.0, ou=(0, 0, 0), tourne=(0, 0, 0), tete=(0, 0, 0), grosse_tete=1.0, jambes=(0, 0), poses=(), t=0.35, ecrase=1.0, taille=None):
        cle = (expr, vers, round(k, 2), round(regard[0], 2), round(regard[1], 2), round(ferme, 2), round(bouche, 3), round(t, 2))
        if cle != getattr(self, "cle", None):
            brut = _visage(id=self.id, a=expr, b=vers or expr, k=cle[2], rx=cle[3], ry=cle[4], t=t, plus={"ferme": cle[5], "bouche": cle[6], "parle": 1})
            n, ni = np.frombuffer(brut, np.uint32, 2)
            self.d = np.frombuffer(brut, np.float32, n * 11, 8).reshape(n, 11).astype(np.float64)
            self.T = np.frombuffer(brut, np.uint32, ni, 8 + n * 44).reshape(-1, 3)
            self.cle = cle
        d, n = self.d, len(self.d)
        P, N = d[:, [0, 2, 1]] * (1, -1, 1), d[:, [3, 5, 4]] * (1, -1, 1)
        if not hasattr(self, "bas"): self.bas = P[:, 2].min()
        bas = self.bas
        P[:, 2] -= bas
        cou, hanche = COU.get(self.id, -0.27) - bas, HANCHE.get(self.id, -1.1) - bas
        if any(jambes):
            pres = (1 - pente(hanche - 0.1, hanche + 0.02, P[:, 2])) * (1 - pente(0.4, 0.5, np.abs(P[:, 0])))
            for a, w in ((jambes[0], pente(-0.03, 0.05, P[:, 0])), (jambes[1], 1 - pente(-0.05, 0.03, P[:, 0]))):
                _tourner(P, N, pres * w, (0, 0, hanche), rotation(-a))
        for p in poses: p(P, N)
        haut = pente(cou - 0.05, cou + 0.05, P[:, 2])
        if any(tete): _tourner(P, N, haut, (0, 0, cou), rotation(*tete))
        if grosse_tete != 1: P += ((P - (0, 0, cou)) * (grosse_tete - 1)) * haut[:, None]
        N /= np.maximum(np.linalg.norm(N, axis=1), 1e-6)[:, None]
        if self.o is None:
            T = self.T
            if self.garder is not None: T = T[self.garder(P)[T].all(1)]
            me = bpy.data.meshes.new(self.id)
            me.vertices.add(n)
            me.vertices.foreach_set("co", P.astype(np.float32).ravel())
            me.loops.add(T.size); me.loops.foreach_set("vertex_index", T.astype(np.int32).ravel())
            me.polygons.add(len(T)); me.polygons.foreach_set("loop_start", np.arange(0, T.size, 3, dtype=np.int32))
            me.update(calc_edges=True); me.shade_smooth()
            me.color_attributes.new("couleur", "FLOAT_COLOR", "POINT")
            for nom in ("brillance", "dehors"): me.attributes.new(nom, "FLOAT", "POINT")
            import studio as _s
            me.materials.append(_s._peau(self.eclat))
            self.o = bpy.data.objects.new(self.id, me)
            bpy.context.scene.collection.objects.link(self.o)
            if self.accessoires:
                avant = set(bpy.data.objects)
                self.accessoires()
                self.acc = [(q, Matrix.LocRotScale(q.location, q.rotation_euler, q.scale)) for q in set(bpy.data.objects) - avant]
        me = self.o.data
        me.vertices.foreach_set("co", P.astype(np.float32).ravel())
        me.normals_split_custom_set_from_vertices(N.astype(np.float32))
        me.attributes["couleur"].data.foreach_set("color", np.c_[d[:, 6:9], np.ones(n)].astype(np.float32).ravel())
        for nom, v in (("brillance", d[:, 9]), ("dehors", d[:, 10])): me.attributes[nom].data.foreach_set("value", v.astype(np.float32))
        me.update()
        T_ = (taille or self.taille)
        e = 1 / math.sqrt(ecrase)
        M = Matrix.LocRotScale(Vector(ou), Euler([math.radians(a) for a in tourne]), Vector((T_ * e, T_ * e, T_ * ecrase)))
        self.o.matrix_basis = M
        if self.acc:  # ce qui est posé sur la tête la suit
            R = rotation(*tete)
            C = Matrix.Translation((0, 0, cou)) @ Matrix([list(map(float, r)) for r in np.array(R)]).to_4x4() @ Matrix.Diagonal((grosse_tete,) * 3 + (1,)) @ Matrix.Translation((0, 0, -cou))
            for q, base in self.acc: q.matrix_basis = M @ C @ base
        return self.o


class Bloc:
    """Un ensemble d'objets qu'on déplace d'un seul tenant."""

    def __init__(self, faire):
        avant = set(bpy.data.objects)
        self.r = faire()
        self.l = [(o, Matrix.LocRotScale(o.location, o.rotation_euler, o.scale)) for o in set(bpy.data.objects) - avant]

    def poser(self, ou=(0, 0, 0), tourne=(0, 0, 0), taille=1.0, avant=None):
        M = Matrix.LocRotScale(Vector(ou), Euler([math.radians(a) for a in tourne]), Vector(taille if isinstance(taille, (tuple, list)) else (taille,) * 3))
        if avant is not None: M = avant @ M
        for o, b in self.l: o.matrix_basis = M @ b
        return M

    def cacher(self, oui=True):
        for o, _ in self.l: o.hide_render = oui


class Pluie:
    """La pluie qui tombe en boucle dans une boîte."""

    def __init__(self, n, mini, maxi, long=0.6, larg=0.006, vent=(0.25, 0, -1), alpha=0.35, couleur="#cfe4ff", vite=9.0):
        r = np.random.default_rng(9)
        self.a, self.b = np.array(mini, float), np.array(maxi, float)
        self.p = r.uniform(self.a, self.b, (n, 3)); self.l = long * r.uniform(0.6, 1.3, n); self.v = vite * r.uniform(0.85, 1.15, n)
        self.d = np.array(vent, float) / np.linalg.norm(vent)
        self.o = traits([(p, p + self.d * l) for p, l in zip(self.p, self.l)], translucide(couleur, alpha * 0.8, 0.9), larg * 0.6)
        self.c = np.zeros(len(self.o.data.vertices) * 3, np.float32); self.o.data.vertices.foreach_get("co", self.c)
        self.c = self.c.reshape(n, 6, 3).astype(float) - self.p[:, None]

    def poser(self, t):
        q = self.p + self.d * (self.v * t)[:, None]
        q = self.a + (q - self.a) % (self.b - self.a)
        self.o.data.vertices.foreach_set("co", (self.c + q[:, None]).astype(np.float32).ravel()); self.o.data.update()


def viser(o, ou, vise, focale=None, roulis=0, flou=None):
    o.location = ou
    o.rotation_euler = (Vector(vise) - Vector(ou)).to_track_quat("-Z", "Y").to_euler()
    if roulis: o.rotation_euler.rotate_axis("Z", math.radians(roulis))
    if focale: o.data.lens = focale
    if flou is not None: o.data.dof.focus_distance = (Vector(flou) - Vector(ou)).length


SCENES = {}


def scene_(duree):
    def f(g):
        SCENES[g.__name__[1:]] = (g, duree)
        return g
    return f


def reglages(large, grains):
    s = bpy.context.scene
    r, c = s.render, s.cycles
    r.resolution_x, r.resolution_y = large, large // 2
    r.use_persistent_data = True
    c.samples, c.use_adaptive_sampling, c.adaptive_threshold = grains, True, 0.08
    c.use_denoising, c.denoiser, c.denoising_input_passes, c.denoising_prefilter = True, "OPENIMAGEDENOISE", "RGB_ALBEDO_NORMAL", "FAST"
    c.max_bounces, c.diffuse_bounces, c.glossy_bounces, c.transmission_bounces, c.transparent_max_bounces, c.volume_bounces = 5, 1, 2, 2, 8, 0
    c.caustics_reflective = c.caustics_refractive = False
    c.sample_clamp_indirect, c.seed = 4, 1
    r.image_settings.file_format, r.image_settings.quality = "JPEG", 95


def jouer(nom, large=1280, grains=10, images=None, pas=1, dossier="/tmp/film/anim"):
    g, duree = SCENES[nom]
    random.seed(5)
    t0 = time.time()
    anime = g()
    reglages(large, grains)
    os.makedirs(f"{dossier}/{nom}", exist_ok=True)
    print(nom, f"décor {time.time() - t0:.0f}s", flush=True)
    for i in images if images is not None else range(0, round(duree * IPS), pas):
        f = f"{dossier}/{nom}/{i:04d}.jpg"
        if images is None and os.path.exists(f): continue
        t0 = time.time()
        anime(i / IPS)
        t1 = time.time()
        bpy.context.scene.render.filepath = f
        bpy.ops.render.render(write_still=True)
        print(nom, i, f"pose {t1 - t0:.1f} rendu {time.time() - t1:.1f}", flush=True)
