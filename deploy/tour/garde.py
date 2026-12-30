"""Le garde de la Tour de contrôle iPhone : le seul programme qui peut lancer une mise en production pour elle.

Tourne sur le serveur avec l'utilisateur « deploiement » (minax-tour-garde.service) et n'écoute que sur une prise
locale (/run/minax-tour/garde.sock), jamais sur le réseau. La page web (page.py, un autre utilisateur, sans aucun droit)
lui transmet les demandes ; lui seul garde les iPhone reliés, les sessions et les défis, et vérifie chaque signature.

Règles :
  - relier un iPhone demande un code à usage unique (5 minutes), créé depuis le Mac du PO avec la clé de production ;
  - regarder demande une session, ouverte par Face ID ;
  - lancer demande la session ET une signature Face ID toute fraîche, pour cette version, utilisable une seule fois ;
  - seules deux versions peuvent partir : celle qui marche en préproduction, et celle d'avant en production ;
  - celle de préproduction doit être dans main, avec la même configuration : le garde tient sa propre copie du dépôt
    public et y lit aussi les titres. La clé de préproduction ne choisit donc rien de ce que lit le PO.
Le reste (préproduction obligatoire, retour automatique si la version ne démarre pas) est vérifié par minax-deployer.

    garde.py servir            écoute (service)
    garde.py relier            crée un code et l'affiche (minax-deployer production, clé du Mac)
    garde.py retirer <iphone>  retire un iPhone (idem) : ses sessions et sa clé ne valent plus rien
    garde.py depot             met à jour la copie du dépôt (installation)

Bibliothèque standard, openssl et git seulement : rien à installer, rien à tenir à jour en plus du système.
"""
import base64
import contextlib
import fcntl
import grp
import hashlib
import hmac
import json
import os
import re
import secrets
import shutil
import signal
import socket
import socketserver
import stat
import subprocess
import sys
import tempfile
import threading
import time
from concurrent.futures import ThreadPoolExecutor
from urllib.parse import urlsplit

RACINE = os.environ.get("MINAX_RACINE", "/srv/minax")
ETAT = os.path.join(RACINE, "etat")
DOSSIER = os.path.join(ETAT, "tour")
PRISE = os.environ.get("MINAX_TOUR_PRISE", "/run/minax-tour/garde.sock")
RP_ID = os.environ.get("MINAX_TOUR_RP", "tour.lacommandeduminax.com")
ORIGINE = os.environ.get("MINAX_TOUR_ORIGINE", "https://" + RP_ID)
TABLEAU = os.environ.get("MINAX_TABLEAU", "/usr/local/bin/minax-tableau")
LANCEUR = os.environ.get("MINAX_TOUR_LANCEUR", "/usr/local/lib/minax-tour/minax-tour-lancer")
SITES = {
    "production": os.environ.get("MINAX_SITE_PRODUCTION", "http://127.0.0.1:3000/api/sante"),
    "preprod": os.environ.get("MINAX_SITE_PREPROD", "http://127.0.0.1:3001/api/sante"),
}
DEPOT = os.path.join(DOSSIER, "depot.git")
SOURCE = os.environ.get("MINAX_TOUR_SOURCE", "https://github.com/kawnano/lacommandeduminax.git")
DUREE_CODE = 300
DUREE_DEFI = 120
DUREE_SESSION = 7 * 86400
CLES_MAX = 5
VERSION = re.compile(r"[0-9a-f]{40}")


class Refus(Exception):
    """Une demande refusée : le message est montré tel quel sur l'iPhone."""

    def __init__(self, message, code=403):
        super().__init__(message)
        self.code = code


# ——— Petits outils ———
def b64(octets):
    return base64.urlsafe_b64encode(octets).rstrip(b"=").decode()


def de_b64(texte, maximum=4096):
    if not isinstance(texte, str) or len(texte) > maximum or not re.fullmatch(r"[A-Za-z0-9_-]*", texte):
        raise Refus("Demande illisible.", 400)
    try:
        return base64.urlsafe_b64decode(texte + "=" * (-len(texte) % 4))
    except ValueError:
        raise Refus("Demande illisible.", 400) from None


def empreinte(texte):
    return hashlib.sha256(texte.encode()).hexdigest()


def maintenant():
    return time.time()


def horodatage():
    return time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())


def executer(commande, duree, env=None):
    """Lance une commande avec une durée totale maximale ; ses enfants s'arrêtent avec elle."""
    with subprocess.Popen(commande, stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.DEVNULL,
                          start_new_session=True, env=env) as p:
        try:
            sortie, _ = p.communicate(timeout=duree)
        except subprocess.TimeoutExpired:
            with contextlib.suppress(OSError):
                os.killpg(p.pid, signal.SIGKILL)
            raise
    if p.returncode != 0:
        raise subprocess.CalledProcessError(p.returncode, commande[0])
    return sortie


# ——— Ce qui est gardé : iPhone reliés, sessions, code en attente (etat/tour/registre.json) ———
@contextlib.contextmanager
def registre():
    """Ouvre le registre sous verrou (le service et les commandes du Mac y touchent), et l'enregistre s'il a changé."""
    os.makedirs(DOSSIER, mode=0o700, exist_ok=True)
    chemin = os.path.join(DOSSIER, "registre.json")
    with open(os.path.join(DOSSIER, "verrou"), "a", encoding="utf-8") as verrou:
        fcntl.flock(verrou, fcntl.LOCK_EX)
        try:
            with open(chemin, encoding="utf-8") as f:
                r = json.load(f)
        except FileNotFoundError:
            r = {"cles": {}, "sessions": {}, "code": None}
        avant = json.dumps(r, sort_keys=True)
        t = maintenant()
        r["sessions"] = {k: s for k, s in r["sessions"].items() if s["expire"] > t and s["cle"] in r["cles"]}
        yield r
        if json.dumps(r, sort_keys=True) != avant:
            fd, tmp = tempfile.mkstemp(dir=DOSSIER)
            with os.fdopen(fd, "w", encoding="utf-8") as f:
                json.dump(r, f)
                f.flush()
                os.fsync(f.fileno())
            os.replace(tmp, chemin)


def noter(texte):
    with open(os.path.join(DOSSIER, "journal.log"), "a", encoding="utf-8") as f:
        f.write(f"{horodatage()} {texte}\n")


# ——— Défis : aléatoires, courts, utilisables une fois. En mémoire : un redémarrage les annule. ———
class Defis:
    def __init__(self, maximum):
        self.maximum = maximum
        self.liste = {}
        self.verrou = threading.Lock()

    def creer(self, **contenu):
        defi = b64(secrets.token_bytes(32))
        with self.verrou:
            t = maintenant()
            for k in [k for k, v in self.liste.items() if v["expire"] < t]:
                del self.liste[k]
            while len(self.liste) >= self.maximum:
                del self.liste[next(iter(self.liste))]
            self.liste[defi] = {**contenu, "expire": t + DUREE_DEFI}
        return defi

    def consommer(self, defi):
        """Rien à faire : prendre() l'a déjà effacé."""

    def prendre(self, defi):
        with self.verrou:
            contenu = self.liste.pop(defi, None)
        if not contenu or contenu["expire"] < maintenant():
            raise Refus("Trop tard, recommence.")
        return contenu


class DefisSignes:
    """Les défis pour entrer sont donnés à n'importe qui : rien n'est gardé, pour qu'en demander des milliers n'efface
    pas celui du PO. Chacun porte sa date et le sceau du garde ; seuls ceux qui ont servi sont retenus."""

    def __init__(self):
        self.cle = secrets.token_bytes(32)
        self.servis = {}
        self.verrou = threading.Lock()

    def sceau(self, corps):
        return hmac.new(self.cle, corps, hashlib.sha256).digest()

    def creer(self):
        corps = secrets.token_bytes(16) + int(maintenant() + DUREE_DEFI).to_bytes(8, "big")
        return b64(corps + self.sceau(corps))

    def prendre(self, defi):
        brut = de_b64(defi, 100)
        corps, sceau = brut[:24], brut[24:]
        if len(brut) != 56 or b64(brut) != defi or not hmac.compare_digest(sceau, self.sceau(corps)):
            raise Refus("Demande refusée.")
        with self.verrou:
            if int.from_bytes(corps[16:], "big") < maintenant() or defi in self.servis:
                raise Refus("Trop tard, recommence.")
        return {}

    def consommer(self, defi):
        with self.verrou:
            if defi in self.servis:
                raise Refus("Trop tard, recommence.")
            t = maintenant()
            self.servis = {k: v for k, v in self.servis.items() if v > t}
            self.servis[defi] = t + DUREE_DEFI


DEFIS_ENTRER = DefisSignes()
DEFIS_LANCER = Defis(50)
DEFIS_RELIER = Defis(50)


# ——— Clés d'accès (WebAuthn, ES256) ———
def lire_client(reponse, genre):
    brut = de_b64(reponse.get("client"))
    try:
        client = json.loads(brut)
    except ValueError:
        raise Refus("Demande illisible.", 400) from None
    if not isinstance(client, dict) or client.get("type") != genre or client.get("origin") != ORIGINE or client.get("crossOrigin") is True:
        raise Refus("Demande refusée.")
    if not isinstance(client.get("challenge"), str):
        raise Refus("Demande refusée.")
    return brut, client["challenge"]


def verifier_authentificateur(donnees):
    if len(donnees) < 37 or not hmac.compare_digest(donnees[:32], hashlib.sha256(RP_ID.encode()).digest()):
        raise Refus("Demande refusée.")
    drapeaux = donnees[32]
    if not drapeaux & 0x01 or not drapeaux & 0x04:  # présent, et reconnu par Face ID ou le code de l'iPhone
        raise Refus("Face ID est obligatoire.")
    return drapeaux


def cle_en_pem(der):
    """Contrôle avec openssl que c'est bien une clé publique P-256, et la rend en PEM."""
    r = subprocess.run(["openssl", "pkey", "-pubin", "-inform", "DER", "-outform", "PEM", "-text"],
                       input=der, capture_output=True, timeout=10, check=False)
    texte = r.stdout.decode("ascii", "replace")
    if r.returncode != 0 or "prime256v1" not in texte:
        raise Refus("Cette clé n'est pas prise en charge.")
    return texte[texte.index("-----BEGIN PUBLIC KEY-----"):texte.index("-----END PUBLIC KEY-----")] + "-----END PUBLIC KEY-----\n"


def signature_valable(pem, donnees, signature):
    with tempfile.TemporaryDirectory(dir=DOSSIER) as d:
        with open(os.path.join(d, "cle"), "w", encoding="ascii") as f:
            f.write(pem)
        with open(os.path.join(d, "signature"), "wb") as f:
            f.write(signature)
        r = subprocess.run(["openssl", "dgst", "-sha256", "-verify", os.path.join(d, "cle"), "-signature", os.path.join(d, "signature")],
                           input=donnees, capture_output=True, timeout=10, check=False)
    return r.returncode == 0


def verifier_signature(r, reponse, defis):
    """Rend (iPhone, contenu du défi) si la signature est bonne ; un défi ne sert qu'une fois."""
    client, defi = lire_client(reponse, "webauthn.get")
    contenu = defis.prendre(defi)
    cle = reponse.get("cle")
    if not isinstance(cle, str) or cle not in r["cles"]:
        raise Refus("Cet iPhone n'est pas relié.")
    donnees = de_b64(reponse.get("donnees"))
    verifier_authentificateur(donnees)
    if not signature_valable(r["cles"][cle]["pem"], donnees + hashlib.sha256(client).digest(), de_b64(reponse.get("signature"))):
        raise Refus("Face ID n'a pas été reconnu.")
    defis.consommer(defi)
    return cle, contenu


# ——— Sessions ———
def ouvrir_session(r, cle):
    jeton = secrets.token_urlsafe(32)
    r["sessions"][empreinte(jeton)] = {"cle": cle, "expire": maintenant() + DUREE_SESSION}
    r["cles"][cle]["vu"] = horodatage()
    return {"jeton": jeton}


def session(r, demande):
    jeton = demande.get("jeton")
    s = r["sessions"].get(empreinte(jeton)) if isinstance(jeton, str) else None
    if not s:
        raise Refus("Entre avec Face ID.", 401)
    return s["cle"]


# ——— Relier et retirer ———
def creer_code():
    code = secrets.token_urlsafe(24)
    with registre() as r:
        if len(r["cles"]) >= CLES_MAX:
            raise Refus("Trop d'appareils reliés : retires-en un d'abord.")
        r["code"] = {"empreinte": empreinte(code), "expire": maintenant() + DUREE_CODE}
        noter("code pour relier un iPhone créé depuis le Mac")
    return code


def verifier_code(r, code):
    attendu = r.get("code")
    if not attendu or attendu["expire"] < maintenant() or not isinstance(code, str) \
            or not hmac.compare_digest(attendu["empreinte"], empreinte(code)):
        raise Refus("Ce code ne marche plus. Fais-en un autre sur ton Mac.")


def retirer(cle):
    with registre() as r:
        if cle not in r["cles"]:
            raise Refus("Cet iPhone n'est pas relié.", 404)
        nom = r["cles"].pop(cle)["nom"]
        r["sessions"] = {k: s for k, s in r["sessions"].items() if s["cle"] != cle}
        noter(f"iPhone retiré : {nom} ({cle[:12]})")


# ——— La copie du dépôt : ce qui est vraiment dans main, et les titres ———
CONFIGURATION = ("compose.yml", "Caddyfile", "postgres/initialiser.sh")
VERROU_DEPOT = threading.Lock()
DERNIER_ESSAI = {"le": -1000.0}


def git(*arguments, duree=10, depot=DEPOT):
    env = {"PATH": os.environ.get("PATH", "/usr/bin:/bin"), "HOME": DOSSIER, "LC_ALL": "C.UTF-8", "GIT_CONFIG_NOSYSTEM": "1",
           "GIT_CONFIG_GLOBAL": "/dev/null", "GIT_TERMINAL_PROMPT": "0", "GIT_NO_LAZY_FETCH": "1"}
    return executer(["git", "-C", depot, "-c", "gc.auto=0", "-c", "maintenance.auto=false", *arguments], duree, env).decode("utf-8", "replace")


def recevoir_main(depot, duree):
    git("fetch", "-q", "--no-tags", "--filter=blob:none", "origin", "+refs/heads/main:refs/heads/main", duree=duree, depot=depot)


def actualiser_depot(duree=15):
    """Les commits et la liste des fichiers de main, sans leur contenu. L'adresse est fixe : aucune donnée n'est envoyée."""
    with open(os.path.join(DOSSIER, "verrou-depot"), "a", encoding="utf-8") as verrou:
        fcntl.flock(verrou, fcntl.LOCK_EX)  # l'installation y touche aussi
        if os.path.isdir(DEPOT):
            try:
                return recevoir_main(DEPOT, duree)
            except (OSError, subprocess.SubprocessError):
                pass  # GitHub injoignable, ou copie abîmée par une coupure : on en refait une à côté
        neuf = DEPOT + ".neuf"
        shutil.rmtree(neuf, ignore_errors=True)
        os.makedirs(neuf, mode=0o700)
        git("init", "-q", "--bare", depot=neuf)
        for k, v in (("url", SOURCE), ("promisor", "true"), ("partialclonefilter", "blob:none")):
            git("config", "remote.origin." + k, v, depot=neuf)
        recevoir_main(neuf, duree)
        shutil.rmtree(DEPOT, ignore_errors=True)
        os.rename(neuf, DEPOT)


def dans_main(version):
    try:
        git("merge-base", "--is-ancestor", version, "refs/heads/main")
        return True
    except (OSError, subprocess.SubprocessError):
        return False


def lire_ordinaire(chemin):
    """Refuse les liens, sur le fichier comme sur les dossiers : ce qui est vérifié doit être ce qui sera appliqué."""
    if os.path.realpath(chemin) != os.path.join(os.path.realpath(RACINE), os.path.relpath(chemin, RACINE)):
        raise OSError("lien")
    with open(os.open(chemin, os.O_RDONLY | os.O_NOFOLLOW | os.O_NONBLOCK), "rb") as f:
        s = os.fstat(f.fileno())
        if not stat.S_ISREG(s.st_mode) or s.st_nlink != 1:
            raise OSError("fichier spécial")
        return f.read(1_000_000)


def meme_configuration(version):
    """La configuration du serveur envoyée avec cette version est-elle, à l'octet près, celle du dépôt ?"""
    for nom in CONFIGURATION:
        try:
            attendu = git("rev-parse", "--verify", f"{version}:deploy/{nom}").strip()
            contenu = lire_ordinaire(os.path.join(RACINE, "versions", version, "config", nom))
        except (OSError, subprocess.SubprocessError):
            return False
        if hashlib.sha1(b"blob %d\0" % len(contenu) + contenu, usedforsecurity=False).hexdigest() != attendu:
            return False
    return True


def verifiee(version):
    with VERROU_DEPOT:
        if not dans_main(version):
            if time.monotonic() - DERNIER_ESSAI["le"] < 30:
                return False
            DERNIER_ESSAI["le"] = time.monotonic()
            try:
                actualiser_depot()
            except (OSError, subprocess.SubprocessError) as e:
                print(f"dépôt illisible : {type(e).__name__}", file=sys.stderr, flush=True)
                return False
            if not dans_main(version):
                return False
        return meme_configuration(version)


def titres():
    """Même format que deploy/mac/commande.sh historique."""
    try:
        total = git("rev-list", "--count", "--first-parent", "refs/heads/main").strip()
        return f"total {total}\n" + git("log", "--first-parent", "-n", "200", "--format=%H%x1f%ct%x1f%s%x1f%b%x1e", "refs/heads/main")[:400000]
    except (OSError, subprocess.SubprocessError):
        return ""


# ——— Versions ———
def en_service(env):
    try:
        with open(os.path.join(ETAT, env + ".version"), encoding="ascii") as f:
            v = f.read().split()
    except (OSError, ValueError):
        return None
    return {"version": v[0], "depuis": v[1] if len(v) > 1 else None} if v and VERSION.fullmatch(v[0]) else None


def version_de(env):
    v = en_service(env)
    return v["version"] if v else None


def passees():
    try:
        with open(os.path.join(ETAT, "historique.log"), encoding="utf-8", errors="replace") as f:
            return [p for p in (ligne.split() for ligne in f) if len(p) == 4 and VERSION.fullmatch(p[2])]
    except OSError:
        return []


def versions():
    """Lu ici, pas dans le tableau : reste juste même si le tableau ne répond pas."""
    return {"production": en_service("production"), "preprod": en_service("preprod"),
            "historique": [dict(zip(("le", "env", "version", "statut"), p)) for p in passees() if p[1] == "production"][-20:]}


def possibles():
    """Les versions que l'iPhone peut lancer : {"avancer": …, "revenir": …} (absentes si rien à faire).
    « a_verifier » : celle de préproduction, pas (encore) reconnue dans main. Elle ne peut pas partir."""
    pre, prod = version_de("preprod"), version_de("production")
    marche = [(p[1], p[2]) for p in passees() if p[3] == "ok"]
    bonnes = [x for x in marche if os.path.isdir(os.path.join(RACINE, "versions", x[1]))]
    r = {}
    if pre and pre != prod and ("preprod", pre) in bonnes:
        r["avancer" if verifiee(pre) else "a_verifier"] = pre
    avant = next((v for env, v in reversed(bonnes) if env == "production" and v != prod), None)
    # Celle-là a déjà été en production : pas besoin du dépôt, pour pouvoir revenir en arrière même sans GitHub.
    if prod and avant and ("preprod", avant) in marche:
        r["revenir"] = avant
    return r


def lancable(version):
    p = possibles()
    return isinstance(version, str) and version in (p.get("avancer"), p.get("revenir"))


# ——— Lancement ———
VERROU_LANCEMENT = threading.Lock()


def chemin_lancement(nom):
    return os.path.join(DOSSIER, nom)


def lire_fin():
    """Le code de fin, écrit à part par minax-tour-lancer : rien de ce qu'affiche une version ne peut l'imiter."""
    try:
        with open(chemin_lancement("lancement.fin"), encoding="ascii") as f:
            return int(f.read())
    except (OSError, ValueError):
        return None


def lire_deroule():
    with open(chemin_lancement("lancement.log"), "rb") as f:
        f.seek(max(0, os.fstat(f.fileno()).st_size - 20000))
        texte = f.read().decode("utf-8", "replace")
    # En cas d'échec, minax-deployer affiche la fin du journal du site : il reste sur le serveur.
    return re.sub(r"(?:^[\w.-]+-\d+ +\|.*\n?)+", "(journal du site gardé sur le serveur)\n", texte, flags=re.M)


def suivi():
    try:
        with open(chemin_lancement("lancement.json"), encoding="utf-8") as f:
            info = json.load(f)
        code = lire_fin()
        interrompue = False
        if code is None and not encore_la(info.get("pid"), info["version"]):
            code = lire_fin()  # il a pu finir entre les deux lectures
            if code is None:
                code, interrompue = 1, True
        journal = lire_deroule() + ("ERREUR : la mise en ligne a été interrompue\n" if interrompue else "")
    except (OSError, ValueError):
        return None
    return {"version": info["version"], "de": info["de"], "debut": info["debut"], "fini": code is not None, "code": code, "journal": journal}


def encore_la(pid, version):
    try:
        with open(f"/proc/{int(pid)}/cmdline", "rb") as f:
            return version.encode() in f.read()
    except (OSError, TypeError, ValueError):
        return False


def lancer(cle, version):
    with VERROU_LANCEMENT:
        en_cours = suivi()
        if en_cours and not en_cours["fini"]:
            raise Refus("Une mise en ligne est déjà en cours.", 409)
        if not lancable(version):
            raise Refus("Cette version ne peut plus partir. Actualise.", 409)
        de = version_de("production")
        noter(f"lancement de {version} (avant : {de}) par {cle[:12]}")
        for nom in ("lancement.json", "lancement.fin"):
            with contextlib.suppress(FileNotFoundError):
                os.unlink(chemin_lancement(nom))
        with open(chemin_lancement("lancement.log"), "w", encoding="utf-8") as sortie:
            # Détaché : la mise en ligne continue si l'iPhone se verrouille ou si ce service redémarre.
            p = subprocess.Popen([LANCEUR, version], stdin=subprocess.DEVNULL, stdout=sortie, stderr=subprocess.STDOUT,
                                 start_new_session=True, cwd="/")
        with open(chemin_lancement("lancement.json"), "w", encoding="utf-8") as f:
            json.dump({"version": version, "de": de, "debut": horodatage(), "pid": p.pid, "cle": cle[:12]}, f)
        threading.Thread(target=p.wait, daemon=True).start()
    return suivi()


# ——— Tableau : la même lecture que la Tour du Mac, gardée quelques secondes ———
MEMOIRE = float(os.environ.get("MINAX_TOUR_MEMOIRE", "8"))  # secondes
CACHE = {"le": 0.0, "tableau": None}
VERROU_CACHE = threading.Lock()


def mesurer(url, duree=6):
    """Demande la page et ne lit que la première ligne de la réponse : ni redirection suivie, ni site qui fait attendre."""
    debut, u, recu = time.monotonic(), urlsplit(url), b""
    try:
        with socket.create_connection((u.hostname, u.port or 80), timeout=duree) as s:
            s.sendall(f"GET {u.path or '/'} HTTP/1.1\r\nHost: {u.netloc}\r\nConnection: close\r\n\r\n".encode())
            while b"\n" not in recu and len(recu) < 1000:
                s.settimeout(max(0.001, debut + duree - time.monotonic()))
                morceau = s.recv(1000)
                if not morceau:
                    break
                recu += morceau
    except OSError:
        recu = b""
    m = re.match(rb"HTTP/1\.[01] (\d{3})[ \r]", recu)
    return {"code": int(m[1]) if m else 0, "ms": round((time.monotonic() - debut) * 1000)}


def lire_tableau():
    """Usage et serveur ; vide si minax-tableau ne répond pas à temps (la page le dit, et peut toujours lancer)."""
    with VERROU_CACHE:
        if time.monotonic() - CACHE["le"] > MEMOIRE or CACHE["tableau"] is None:
            env = {k: v for k, v in os.environ.items() if k != "SSH_ORIGINAL_COMMAND"}
            try:
                CACHE["tableau"] = json.loads(executer([TABLEAU], 20, env))
            except (OSError, subprocess.SubprocessError, ValueError) as e:
                print(f"tableau illisible : {type(e).__name__}", file=sys.stderr, flush=True)
                CACHE["tableau"] = {}
            CACHE["le"] = time.monotonic()
        return CACHE["tableau"]


def tableau():
    with ThreadPoolExecutor(4) as ensemble:
        lu, choix = ensemble.submit(lire_tableau), ensemble.submit(possibles)
        mesures = {k: ensemble.submit(mesurer, u) for k, u in SITES.items()}
        t = lu.result()
        return {"tableau": {"usage": t.get("usage"), "serveur": t.get("serveur"), "versions": versions()},
                "sites": {k: m.result() for k, m in mesures.items()}, "possibles": choix.result(),
                "versions": titres(), "lancement": suivi()}


# ——— Demandes ———
def traiter(d):
    c = d.get("c")
    if c == "defi-entrer":
        return {"defi": DEFIS_ENTRER.creer()}
    if c == "entrer":
        with registre() as r:
            cle, _ = verifier_signature(r, d, DEFIS_ENTRER)
            return ouvrir_session(r, cle)
    if c == "defi-relier":
        with registre() as r:
            verifier_code(r, d.get("code"))
        return {"defi": DEFIS_RELIER.creer()}
    if c == "relier":
        return relier(d)
    # Tout le reste demande une session.
    with registre() as r:
        cle = session(r, d)
        if c == "lancer":
            signee, contenu = verifier_signature(r, d, DEFIS_LANCER)
            if signee != cle or contenu["cle"] != cle or contenu["version"] != d.get("version"):
                raise Refus("Demande refusée.")
        if c == "sortir":
            r["sessions"].pop(empreinte(d["jeton"]), None)
            return {}
    if c == "tableau":
        return tableau()
    if c == "suivi":
        return {"lancement": suivi()}
    if c == "defi-lancer":
        if not lancable(d.get("version")):
            raise Refus("Cette version ne peut plus partir. Actualise.", 409)
        return {"defi": DEFIS_LANCER.creer(cle=cle, version=d["version"]), "cle": cle}
    if c == "lancer":
        return {"lancement": lancer(cle, contenu["version"])}
    if c == "retirer":
        retirer(cle)
        return {}
    raise Refus("Demande inconnue.", 400)


def relier(d):
    client, defi = lire_client(d, "webauthn.create")
    DEFIS_RELIER.prendre(defi)
    donnees = de_b64(d.get("donnees"))
    drapeaux = verifier_authentificateur(donnees)
    if not drapeaux & 0x40 or len(donnees) < 55:  # la clé créée doit être dans la réponse
        raise Refus("Demande refusée.")
    longueur = int.from_bytes(donnees[53:55], "big")
    identifiant = donnees[55:55 + longueur]
    if not 16 <= longueur <= 1023 or len(identifiant) != longueur or b64(identifiant) != d.get("cle"):
        raise Refus("Demande refusée.")
    pem = cle_en_pem(de_b64(d.get("publique")))
    with registre() as r:
        verifier_code(r, d.get("code"))
        if len(r["cles"]) >= CLES_MAX:
            raise Refus("Trop d'appareils reliés : retires-en un depuis ton Mac.")
        r["code"] = None  # usage unique
        nom = "iPad" if d.get("appareil") == "iPad" else "iPhone" if d.get("appareil") == "iPhone" else "Appareil"
        r["cles"][d["cle"]] = {"nom": nom, "pem": pem, "ajoute": horodatage(), "vu": None}
        noter(f"iPhone relié : {nom} ({d['cle'][:12]})")
        return ouvrir_session(r, d["cle"])


class Demande(socketserver.StreamRequestHandler):
    timeout = 10

    def handle(self):
        try:
            try:
                d = json.loads(self.rfile.readline(20000))
                json.dumps(d, ensure_ascii=False).encode()  # refuse les caractères invalides
            except (ValueError, RecursionError):
                d = None
            if not isinstance(d, dict):
                raise Refus("Demande illisible.", 400)
            reponse = {"ok": True, **traiter(d)}
        except Refus as e:
            reponse = {"ok": False, "code": e.code, "erreur": str(e)}
        except Exception as e:  # noqa: BLE001  (ne jamais laisser une demande arrêter le garde, ni en dire trop)
            print(f"erreur interne : {type(e).__name__}: {e}", file=sys.stderr, flush=True)
            reponse = {"ok": False, "code": 500, "erreur": "Le serveur n'a pas pu répondre."}
        with contextlib.suppress(OSError):
            self.wfile.write(json.dumps(reponse).encode() + b"\n")


class Serveur(socketserver.ThreadingMixIn, socketserver.UnixStreamServer):
    daemon_threads = True
    request_queue_size = 64
    places = threading.BoundedSemaphore(40)

    def process_request(self, request, client_address):
        if not self.places.acquire(blocking=False):
            return self.shutdown_request(request)
        return super().process_request(request, client_address)

    def process_request_thread(self, request, client_address):
        try:
            super().process_request_thread(request, client_address)
        finally:
            self.places.release()


def servir():
    os.umask(0o077)
    os.makedirs(DOSSIER, mode=0o700, exist_ok=True)
    with contextlib.suppress(FileNotFoundError):
        os.unlink(PRISE)
    with Serveur(PRISE, Demande) as s:
        # Seule la page (groupe minax-tour) peut parler au garde.
        with contextlib.suppress(KeyError):
            groupe = grp.getgrnam("minax-tour").gr_gid
            os.chown(os.path.dirname(PRISE), -1, groupe)
            os.chown(PRISE, -1, groupe)
        os.chmod(PRISE, 0o660)
        s.serve_forever()


def principal(arguments):
    os.umask(0o077)
    if arguments == ["servir"]:
        servir()
    elif arguments == ["relier"]:
        print("CODE " + creer_code())
    elif len(arguments) == 2 and arguments[0] == "retirer":
        retirer(arguments[1])
        print("Retiré.")
    elif arguments == ["depot"]:
        os.makedirs(DOSSIER, mode=0o700, exist_ok=True)
        try:
            actualiser_depot(120)
        except (OSError, subprocess.SubprocessError):
            raise Refus("la copie du dépôt n'a pas pu être faite (GitHub injoignable ?) ; le garde réessaiera seul") from None
    else:
        raise Refus("usage : garde.py servir | relier | retirer <iphone> | depot")


if __name__ == "__main__":
    try:
        principal(sys.argv[1:])
    except Refus as refus:
        print(f"ERREUR : {refus}", file=sys.stderr)
        sys.exit(1)
