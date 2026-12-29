"""Le garde de la Tour de contrôle iPhone : le seul programme qui peut lancer une mise en production pour elle.

Tourne sur le serveur avec l'utilisateur « deploiement » (minax-tour-garde.service) et n'écoute que sur une prise
locale (/run/minax-tour/garde.sock), jamais sur le réseau. La page web (page.py, un autre utilisateur, sans aucun droit)
lui transmet les demandes ; lui seul garde les iPhone reliés, les sessions et les défis, et vérifie chaque signature.

Règles :
  - relier un iPhone demande un code à usage unique (5 minutes), créé depuis le Mac du PO avec la clé de production ;
  - regarder demande une session, ouverte par Face ID ;
  - lancer demande la session ET une signature Face ID toute fraîche, pour cette version, utilisable une seule fois ;
  - seules deux versions peuvent partir : celle qui marche en préproduction, et celle d'avant en production.
Le reste (préproduction obligatoire, retour automatique si la version ne démarre pas) est vérifié par minax-deployer.

    garde.py servir            écoute (service)
    garde.py relier            crée un code et l'affiche (minax-deployer production, clé du Mac)
    garde.py retirer <iphone>  retire un iPhone (idem) : ses sessions et sa clé ne valent plus rien

Bibliothèque standard et openssl seulement : rien à installer, rien à tenir à jour en plus du système.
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
import socketserver
import subprocess
import sys
import tempfile
import threading
import time
import urllib.error
import urllib.request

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
DUREE_CODE = 300
DUREE_DEFI = 120
DUREE_SESSION = 30 * 86400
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

    def prendre(self, defi):
        with self.verrou:
            contenu = self.liste.pop(defi, None)
        if not contenu or contenu["expire"] < maintenant():
            raise Refus("Trop tard, recommence.")
        return contenu


# Les défis pour entrer sont donnés à n'importe qui : une réserve à part, pour ne jamais effacer les autres.
DEFIS_ENTRER = Defis(5000)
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
    """Rend (iPhone, contenu du défi) si la signature est bonne ; le défi est consommé dans tous les cas."""
    client, defi = lire_client(reponse, "webauthn.get")
    contenu = defis.prendre(defi)
    cle = reponse.get("cle")
    if not isinstance(cle, str) or cle not in r["cles"]:
        raise Refus("Cet iPhone n'est pas relié.")
    donnees = de_b64(reponse.get("donnees"))
    verifier_authentificateur(donnees)
    if not signature_valable(r["cles"][cle]["pem"], donnees + hashlib.sha256(client).digest(), de_b64(reponse.get("signature"))):
        raise Refus("Face ID n'a pas été reconnu.")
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


# ——— Versions ———
def version_de(env):
    try:
        with open(os.path.join(ETAT, env + ".version"), encoding="ascii") as f:
            v = f.read().split(" ")[0].strip()
    except OSError:
        return None
    return v if VERSION.fullmatch(v) else None


def possibles():
    """Les versions que l'iPhone peut lancer : {"avancer": …, "revenir": …} (absentes si rien à faire)."""
    pre, prod = version_de("preprod"), version_de("production")
    try:
        with open(os.path.join(ETAT, "historique.log"), encoding="utf-8") as f:
            passees = [ligne.split() for ligne in f]
    except OSError:
        passees = []
    bonnes = [(p[1], p[2]) for p in passees if len(p) == 4 and p[3] == "ok" and VERSION.fullmatch(p[2])
              and os.path.isdir(os.path.join(RACINE, "versions", p[2]))]
    r = {}
    if pre and pre != prod and ("preprod", pre) in bonnes:
        r["avancer"] = pre
    avant = next((v for env, v in reversed(bonnes) if env == "production" and v != prod), None)
    if prod and avant and ("preprod", avant) in [(p[1], p[2]) for p in passees if len(p) == 4 and p[3] == "ok"]:
        r["revenir"] = avant
    return r


# ——— Lancement ———
VERROU_LANCEMENT = threading.Lock()


def chemin_lancement(nom):
    return os.path.join(DOSSIER, nom)


def suivi():
    try:
        with open(chemin_lancement("lancement.json"), encoding="utf-8") as f:
            info = json.load(f)
        with open(chemin_lancement("lancement.log"), encoding="utf-8", errors="replace") as f:
            journal = f.read()[-20000:]
    except (OSError, ValueError):
        return None
    fin = re.search(r"^FIN (\d+)$", journal, re.M)
    code = int(fin[1]) if fin else None
    if not fin and not encore_la(info.get("pid"), info["version"]):
        with open(chemin_lancement("lancement.log"), encoding="utf-8", errors="replace") as f:
            journal = f.read()[-20000:]  # il a pu finir entre les deux lectures
        fin = re.search(r"^FIN (\d+)$", journal, re.M)
        code = int(fin[1]) if fin else 1
        if not fin:
            journal += "ERREUR : la mise en ligne a été interrompue\n"
    return {"version": info["version"], "de": info["de"], "debut": info["debut"], "fini": code is not None, "code": code,
            "journal": re.sub(r"^FIN \d+\n?", "", journal, flags=re.M)}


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
        if version not in possibles().values():
            raise Refus("Cette version ne peut plus partir. Actualise.", 409)
        de = version_de("production")
        noter(f"lancement de {version} (avant : {de}) par {cle[:12]}")
        with open(chemin_lancement("lancement.log"), "w", encoding="utf-8") as sortie:
            # Détaché : la mise en ligne continue si l'iPhone se verrouille ou si ce service redémarre.
            p = subprocess.Popen([LANCEUR, version], stdin=subprocess.DEVNULL, stdout=sortie, stderr=subprocess.STDOUT,
                                 start_new_session=True, cwd="/")
        with open(chemin_lancement("lancement.json"), "w", encoding="utf-8") as f:
            json.dump({"version": version, "de": de, "debut": horodatage(), "pid": p.pid, "cle": cle[:12]}, f)
        threading.Thread(target=p.wait, daemon=True).start()
    return suivi()


# ——— Tableau : la même lecture que la Tour du Mac, gardée quelques secondes ———
CACHE = {"le": 0.0, "tableau": None}
VERROU_CACHE = threading.Lock()


def mesurer(url):
    t = time.monotonic()
    try:
        with urllib.request.urlopen(url, timeout=6) as r:
            code = r.status
    except urllib.error.HTTPError as e:
        code = e.code
    except OSError:
        code = 0
    return {"code": code, "ms": round((time.monotonic() - t) * 1000)}


def tableau():
    with VERROU_CACHE:
        if time.monotonic() - CACHE["le"] > 8 or CACHE["tableau"] is None:
            env = {k: v for k, v in os.environ.items() if k != "SSH_ORIGINAL_COMMAND"}
            try:
                r = subprocess.run([TABLEAU], stdin=subprocess.DEVNULL, capture_output=True, timeout=60, check=True, env=env)
                CACHE["tableau"] = json.loads(r.stdout)
            except (OSError, subprocess.SubprocessError, ValueError):
                raise Refus("L'état du serveur est illisible pour l'instant.", 503) from None
            CACHE["le"] = time.monotonic()
        t = CACHE["tableau"]
    try:
        with open(os.path.join(ETAT, "versions.txt"), encoding="utf-8", errors="replace") as f:
            versions = f.read(400000)
    except OSError:
        versions = ""
    sans_iphones = {k: v for k, v in t.items() if k != "iphones"}
    return {"tableau": sans_iphones, "versions": versions, "sites": {k: mesurer(u) for k, u in SITES.items()},
            "possibles": possibles(), "lancement": suivi()}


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
        if d.get("version") not in possibles().values():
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
            d = json.loads(self.rfile.readline(20000))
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
    else:
        raise Refus("usage : garde.py servir | relier | retirer <iphone>")


if __name__ == "__main__":
    try:
        principal(sys.argv[1:])
    except Refus as refus:
        print(f"ERREUR : {refus}", file=sys.stderr)
        sys.exit(1)
